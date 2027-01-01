/**
 * API trang quản trị. Mọi route ở đây yêu cầu đăng nhập với vai trò staff hoặc admin.
 *  - staff:  đơn hàng, sản phẩm, kho, khách hàng, liên hệ, đăng ký đại lý, thống kê
 *  - admin:  thêm quyền quản lý danh mục, voucher, tài khoản & phân quyền
 */
'use strict';

const express = require('express');
const db = require('../db');
const catalog = require('../services/catalog');
const orders = require('../services/orders');
const reports = require('../services/reports');
const pricing = require('../services/pricing');
const stock = require('../services/stock');
const config = require('../config');
const { hashPassword } = require('../utils/password');
const { HttpError, asyncHandler } = require('../utils/http-error');
const v = require('../utils/validate');
const { requireRole } = require('../middleware/auth');
const dealers = require('../services/dealers');
const passwordReset = require('../services/password-reset');
const { requestIp } = require('../middleware/security');

const router = express.Router();
router.use(requireRole('staff', 'admin'));
const adminOnly = requireRole('admin');

const LOW_STOCK = 10;
// Đơn chuyển khoản quá 24 giờ chưa nhận tiền (khớp TRANSFER_WAIT_HOURS ở phần đối soát)
const TRANSFER_OVERDUE_SQL = `(SELECT COUNT(*) FROM orders WHERE payment_method IN ('vietqr', 'bank') AND payment_status = 'unpaid'
  AND status <> 'cancelled' AND created_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 24 HOUR))`;
// CSDL lưu giờ UTC; thống kê theo ngày cần tính theo giờ Việt Nam (UTC+7), nếu không đơn đặt lúc 0h–7h sáng bị tính sang ngày hôm trước
const SHOP_TZ = "+07:00";

// ==================== THỐNG KÊ ====================
router.get('/stats', asyncHandler(async (req, res) => {
  const days = v.requireInt(req.query.days || 30, 'Số ngày', { min: 1, max: 365 });
  const since = `DATE_SUB(UTC_TIMESTAMP(), INTERVAL ${days} DAY)`; // days đã kiểm tra là số nguyên

  const [summary] = await db.query(
    `SELECT COUNT(*) AS orders,
            COALESCE(SUM(CASE WHEN status <> 'cancelled' THEN total END), 0) AS revenue,
            COALESCE(SUM(CASE WHEN status = 'completed' THEN total END), 0) AS completed_revenue,
            SUM(status = 'cancelled') AS cancelled
     FROM orders WHERE created_at >= ${since}`
  );
  const byStatus = await db.query('SELECT status, COUNT(*) AS count FROM orders GROUP BY status');
  const daily = await db.query(
    `SELECT DATE_FORMAT(CONVERT_TZ(created_at, '+00:00', '${SHOP_TZ}'), '%Y-%m-%d') AS day, COUNT(*) AS orders,
            COALESCE(SUM(CASE WHEN status <> 'cancelled' THEN total END), 0) AS revenue
     FROM orders WHERE created_at >= ${since} GROUP BY day ORDER BY day`
  );
  const topProducts = await db.query(
    `SELECT oi.product_code, oi.product_name, SUM(oi.quantity) AS quantity, SUM(oi.line_total) AS revenue
     FROM order_items oi JOIN orders o ON o.id = oi.order_id
     WHERE o.status <> 'cancelled' AND o.created_at >= ${since}
     GROUP BY oi.product_code, oi.product_name ORDER BY quantity DESC LIMIT 5`
  );
  const [extra] = await db.query(
    `SELECT (SELECT COUNT(*) FROM product_variants WHERE is_active = 1 AND stock <= ?) AS low_stock,
            (SELECT COUNT(*) FROM users WHERE role = 'customer') AS customers,
            (SELECT COUNT(*) FROM users WHERE role = 'customer' AND created_at >= ${since}) AS new_customers,
            (SELECT COUNT(*) FROM orders WHERE status = 'pending') AS pending_orders,
            (SELECT COUNT(*) FROM contact_messages WHERE is_handled = 0) AS open_messages,
            (SELECT COUNT(*) FROM dealer_applications WHERE status = 'new') AS new_dealers,
            (SELECT COUNT(*) FROM stock_batches WHERE qty_left > 0 AND expires_on < ?) AS expired_batches,
            (SELECT COUNT(*) FROM stock_batches WHERE qty_left > 0 AND expires_on >= ? AND expires_on <= ?) AS expiring_batches,
            ${TRANSFER_OVERDUE_SQL} AS transfers_overdue,
            (SELECT COUNT(*) FROM orders WHERE payment_method = 'cod' AND status = 'completed' AND cod_settled_at IS NULL) AS cod_count,
            (SELECT COALESCE(SUM(total), 0) FROM orders WHERE payment_method = 'cod' AND status = 'completed' AND cod_settled_at IS NULL) AS cod_total`,
    [LOW_STOCK, stock.todayVN(), stock.todayVN(), stock.addDays(stock.todayVN(), stock.EXPIRY_WARN_DAYS)]
  );

  res.json({
    days,
    orders: summary.orders,
    revenue: Number(summary.revenue),
    completedRevenue: Number(summary.completed_revenue),
    cancelled: Number(summary.cancelled || 0),
    averageOrder: summary.orders ? Math.round(Number(summary.revenue) / Math.max(1, summary.orders - Number(summary.cancelled || 0))) : 0,
    byStatus: byStatus.map((r) => ({ status: r.status, label: orders.STATUS_LABELS[r.status], count: r.count })),
    daily: daily.map((r) => ({ day: r.day, orders: r.orders, revenue: Number(r.revenue) })),
    topProducts: topProducts.map((r) => ({ code: r.product_code, name: r.product_name, quantity: Number(r.quantity), revenue: Number(r.revenue) })),
    lowStock: extra.low_stock,
    lowStockThreshold: LOW_STOCK,
    customers: extra.customers,
    newCustomers: extra.new_customers,
    pendingOrders: extra.pending_orders,
    openMessages: extra.open_messages,
    newDealers: extra.new_dealers,
    expiredBatches: extra.expired_batches,
    expiringBatches: extra.expiring_batches,
    expiryWarnDays: stock.EXPIRY_WARN_DAYS,
    ...(req.user.role === 'admin' ? {
      transfersOverdue: extra.transfers_overdue,
      codUnsettledCount: extra.cod_count,
      codUnsettledTotal: Number(extra.cod_total),
      transferWaitHours: TRANSFER_WAIT_HOURS
    } : {})
  });
}));

// ==================== BÁO CÁO DOANH THU ====================
// ?from=YYYY-MM-DD&to=YYYY-MM-DD (giờ Việt Nam, tính cả hai ngày)
router.get('/reports/revenue', asyncHandler(async (req, res) => {
  res.json(await reports.revenueReport(reports.parseRange(req.query)));
}));

// Lãi gộp: chỉ quản trị viên (nhân viên không xem giá vốn)
router.get('/reports/profit', adminOnly, asyncHandler(async (req, res) => {
  res.json(await reports.profitReport(reports.parseRange(req.query)));
}));

// ?from&to&type=daily (theo ngày) | orders (từng đơn)
router.get('/reports/revenue.csv', asyncHandler(async (req, res) => {
  const range = reports.parseRange(req.query);
  const type = v.oneOf(req.query.type || 'daily', 'Loại báo cáo', ['daily', 'orders']);
  const csv = type === 'daily'
    ? reports.dailyCsv(await reports.revenueReport(range))
    : reports.ordersCsv(await reports.ordersInRange(range));
  const name = `doanh-thu-${type === 'daily' ? 'theo-ngay' : 'don-hang'}_${range.from}_${range.to}.csv`;
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', `attachment; filename="${name}"`);
  res.set('Cache-Control', 'no-store');
  res.send(csv);
}));

// ==================== SẢN PHẨM ====================
function parseProductBody(body) {
  const species = v.oneOf(body.species || 'chung', 'Loài', ['cho', 'meo', 'chung']);
  const needs = Array.isArray(body.needs) ? body.needs.filter((n) => catalog.NEED_LABELS[n]) : [];
  return {
    sku: v.requireText(body.sku, 'Mã SKU', { max: 30 }).toUpperCase(),
    name: v.requireText(body.name, 'Tên sản phẩm', { min: 3, max: 160 }),
    categoryId: v.requireInt(body.categoryId, 'Danh mục', { min: 1 }),
    species,
    needs,
    mainIngredients: v.optionalText(body.mainIngredients, 'Thành phần', { max: 2000 }),
    shortDesc: v.optionalText(body.shortDesc, 'Mô tả ngắn', { max: 500 }),
    imageUrl: v.optionalText(body.imageUrl, 'Ảnh', { max: 500 }),
    featured: Boolean(body.featured)
  };
}

function parseVariantBody(body, { requireStock = false } = {}) {
  v.requireObject(body, 'Quy cách');
  const price = v.requireInt(body.price, 'Giá bán', { min: 1000, max: 100000000 });
  const empty = (x) => x === '' || x == null;
  const compareAtPrice = empty(body.compareAtPrice) ? null
    : v.requireInt(body.compareAtPrice, 'Giá so sánh', { min: 1000, max: 100000000 });
  if (compareAtPrice !== null && compareAtPrice <= price) {
    throw new HttpError(400, 'Giá so sánh (giá gốc) phải lớn hơn giá bán. Để trống nếu không giảm giá.');
  }
  return {
    label: v.requireText(body.label, 'Quy cách', { max: 60 }),
    grams: empty(body.grams) ? null : v.requireInt(body.grams, 'Khối lượng (g)', { min: 1, max: 100000 }),
    price,
    compareAtPrice,
    stock: requireStock ? v.requireInt(body.stock || 0, 'Tồn kho', { min: 0, max: 100000 }) : undefined,
    isActive: body.isActive === undefined ? true : Boolean(body.isActive)
  };
}

async function findCategory(id) {
  const [cat] = await db.query('SELECT id, slug FROM categories WHERE id = ?', [id]);
  if (!cat) throw new HttpError(400, 'Danh mục không tồn tại.');
  return cat;
}

/** Lỗi trùng khóa UNIQUE của MySQL → thông báo dễ hiểu */
function translateDuplicate(err, message) {
  if (err && err.code === 'ER_DUP_ENTRY') throw new HttpError(409, message);
  throw err;
}

router.get('/products', asyncHandler(async (req, res) => {
  res.json(await catalog.listProducts({ includeInactive: true }));
}));

router.post('/products', asyncHandler(async (req, res) => {
  const p = parseProductBody(req.body);
  if (req.body.variants != null && !Array.isArray(req.body.variants)) throw new HttpError(400, 'Danh sách quy cách không hợp lệ.');
  const variants = (req.body.variants || []).map((vb) => parseVariantBody(vb, { requireStock: true }));
  if (!variants.length) throw new HttpError(400, 'Sản phẩm cần ít nhất một quy cách (khối lượng / kích cỡ) và giá bán.');
  const cat = await findCategory(p.categoryId);

  const code = await db.withTransaction(async (tx) => {
    // Mã công khai tiếp theo: dp-107, dp-108...
    const [last] = await tx.query("SELECT MAX(CAST(SUBSTRING(code, 4) AS UNSIGNED)) AS n FROM products WHERE code LIKE 'dp-%' FOR UPDATE");
    const newCode = `dp-${String((last.n || 0) + 1).padStart(3, '0')}`;
    const result = await tx.query(
      `INSERT INTO products (code, sku, name, category_id, species, needs, main_ingredients, short_desc,
         image_url, fallback_image, is_featured)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [newCode, p.sku, p.name, p.categoryId, p.species, JSON.stringify(p.needs), p.mainIngredients, p.shortDesc,
        p.imageUrl, `assets/fallback/${cat.slug}.svg`, p.featured ? 1 : 0]
    ).catch((err) => translateDuplicate(err, 'Mã SKU đã tồn tại.'));
    for (let i = 0; i < variants.length; i += 1) {
      const vr = variants[i];
      const ins = await tx.query(
        'INSERT INTO product_variants (product_id, label, grams, price, compare_at_price, stock, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [result.insertId, vr.label, vr.grams, vr.price, vr.compareAtPrice, vr.stock, i]
      ).catch((err) => translateDuplicate(err, `Quy cách "${vr.label}" bị trùng.`));
      if (vr.stock > 0) {
        await tx.query(
          "INSERT INTO inventory_logs (variant_id, change_qty, stock_after, reason, user_id, note) VALUES (?, ?, ?, 'import', ?, 'Tồn kho ban đầu')",
          [ins.insertId, vr.stock, vr.stock, req.user.id]
        );
      }
    }
    return newCode;
  });
  res.status(201).json({ code });
}));

router.put('/products/:id', asyncHandler(async (req, res) => {
  const id = v.requireInt(req.params.id, 'Mã sản phẩm', { min: 1 });
  const p = parseProductBody(req.body);
  await findCategory(p.categoryId);
  const result = await db.query(
    `UPDATE products SET sku = ?, name = ?, category_id = ?, species = ?, needs = ?, main_ingredients = ?,
       short_desc = ?, image_url = ?, is_featured = ? WHERE id = ?`,
    [p.sku, p.name, p.categoryId, p.species, JSON.stringify(p.needs), p.mainIngredients, p.shortDesc,
      p.imageUrl, p.featured ? 1 : 0, id]
  ).catch((err) => translateDuplicate(err, 'Mã SKU đã tồn tại.'));
  if (!result.affectedRows) throw new HttpError(404, 'Không tìm thấy sản phẩm.');
  res.json({ message: 'Đã lưu sản phẩm.' });
}));

// Ẩn / hiện sản phẩm (không xóa hẳn để giữ lịch sử đơn hàng cũ)
router.patch('/products/:id/active', asyncHandler(async (req, res) => {
  const id = v.requireInt(req.params.id, 'Mã sản phẩm', { min: 1 });
  const result = await db.query('UPDATE products SET is_active = ? WHERE id = ?', [req.body.isActive ? 1 : 0, id]);
  if (!result.affectedRows) throw new HttpError(404, 'Không tìm thấy sản phẩm.');
  res.json({ message: req.body.isActive ? 'Đã mở bán sản phẩm.' : 'Đã ẩn sản phẩm.' });
}));

router.post('/products/:id/variants', asyncHandler(async (req, res) => {
  const productId = v.requireInt(req.params.id, 'Mã sản phẩm', { min: 1 });
  const vr = parseVariantBody(req.body, { requireStock: true });
  const [prod] = await db.query('SELECT id FROM products WHERE id = ?', [productId]);
  if (!prod) throw new HttpError(404, 'Không tìm thấy sản phẩm.');
  const [{ n }] = await db.query('SELECT COUNT(*) AS n FROM product_variants WHERE product_id = ?', [productId]);
  const ins = await db.query(
    'INSERT INTO product_variants (product_id, label, grams, price, compare_at_price, stock, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [productId, vr.label, vr.grams, vr.price, vr.compareAtPrice, vr.stock, n]
  ).catch((err) => translateDuplicate(err, `Quy cách "${vr.label}" đã có.`));
  if (vr.stock > 0) {
    await db.query(
      "INSERT INTO inventory_logs (variant_id, change_qty, stock_after, reason, user_id, note) VALUES (?, ?, ?, 'import', ?, 'Tồn kho ban đầu')",
      [ins.insertId, vr.stock, vr.stock, req.user.id]
    );
  }
  res.status(201).json({ id: ins.insertId });
}));

// Sửa quy cách / giá / trạng thái bán. Tồn kho KHÔNG sửa ở đây mà qua phiếu nhập/điều chỉnh để có nhật ký
router.put('/variants/:id', asyncHandler(async (req, res) => {
  const id = v.requireInt(req.params.id, 'Mã quy cách', { min: 1 });
  const vr = parseVariantBody(req.body);
  const result = await db.query(
    'UPDATE product_variants SET label = ?, grams = ?, price = ?, compare_at_price = ?, is_active = ? WHERE id = ?',
    [vr.label, vr.grams, vr.price, vr.compareAtPrice, vr.isActive ? 1 : 0, id]
  ).catch((err) => translateDuplicate(err, `Quy cách "${vr.label}" bị trùng.`));
  if (!result.affectedRows) throw new HttpError(404, 'Không tìm thấy quy cách.');
  res.json({ message: 'Đã lưu giá và quy cách.' });
}));

// ==================== KHO HÀNG ====================
// Nhập kho (có thể kèm lô: hạn dùng, ngày sản xuất, mã lô), điều chỉnh khi kiểm kê, hoặc hủy hàng chưa gán lô.
// Hủy hàng thuộc một lô cụ thể dùng POST /batches/:id/dispose.
router.post('/variants/:id/stock', asyncHandler(async (req, res) => {
  const id = v.requireInt(req.params.id, 'Mã quy cách', { min: 1 });
  const change = v.requireInt(req.body.change, 'Số lượng thay đổi', { min: -100000, max: 100000 });
  if (change === 0) throw new HttpError(400, 'Số lượng thay đổi phải khác 0.');
  const reason = v.oneOf(req.body.reason || (change > 0 ? 'import' : 'adjust'), 'Lý do', ['import', 'adjust', 'dispose']);
  const note = v.optionalText(req.body.note, 'Ghi chú', { max: 255 });
  if (reason === 'import' && change < 0) throw new HttpError(400, 'Nhập kho cần số dương. Giảm kho thì chọn Điều chỉnh hoặc Hủy hàng.');
  if (reason === 'dispose' && change > 0) throw new HttpError(400, 'Hủy hàng cần số âm (số lượng bị hủy).');
  const disposeReason = reason === 'dispose'
    ? v.oneOf(req.body.disposeReason || 'other', 'Lý do hủy', Object.keys(stock.DISPOSE_REASONS)) : null;
  const batch = reason === 'import' ? stock.parseBatchInput(req.body) : null;
  const unitCost = reason === 'import' ? stock.parseUnitCost(req.body.unitCost) : null;

  const stockAfter = await db.withTransaction(async (tx) => {
    const [row] = await tx.query('SELECT stock, cost_price FROM product_variants WHERE id = ? FOR UPDATE', [id]);
    if (!row) throw new HttpError(404, 'Không tìm thấy quy cách.');
    const next = row.stock + change;
    if (next < 0) throw new HttpError(400, `Tồn kho hiện có ${row.stock}, không thể giảm ${-change}.`);
    let batchId = null;
    if (batch) {
      const r = await tx.query(
        `INSERT INTO stock_batches (variant_id, batch_code, produced_on, expires_on, qty_in, qty_left, unit_cost, note, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, batch.batchCode, batch.producedOn, batch.expiresOn, change, change, unitCost, note, req.user.id]
      );
      batchId = r.insertId;
    }
    if (change < 0) await stock.reduceUnassigned(tx, id, -change, row.stock);
    // Nhập có giá nhập: giá vốn tính lại theo bình quân gia quyền
    const cost = reason === 'import' ? stock.averageCost(row.cost_price, row.stock, unitCost, change) : row.cost_price;
    await tx.query('UPDATE product_variants SET stock = ?, cost_price = ? WHERE id = ?', [next, cost, id]);
    await tx.query(
      `INSERT INTO inventory_logs (variant_id, change_qty, stock_after, reason, dispose_reason, batch_id, unit_cost, user_id, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, change, next, reason, disposeReason, batchId, reason === 'import' ? unitCost : (reason === 'dispose' ? row.cost_price : null), req.user.id, note]
    );
    return next;
  });
  res.json({ stock: stockAfter });
}));

// Đặt giá vốn trực tiếp, cho hàng đang có trong kho từ trước khi ghi giá nhập. Để trống = xóa giá vốn.
// Chỉ ảnh hưởng đơn đặt từ lúc này; đơn cũ giữ giá vốn lúc bán.
router.patch('/variants/:id/cost', adminOnly, asyncHandler(async (req, res) => {
  const id = v.requireInt(req.params.id, 'Mã quy cách', { min: 1 });
  const cost = stock.parseUnitCost(req.body.costPrice);
  const result = await db.query('UPDATE product_variants SET cost_price = ? WHERE id = ?', [cost, id]);
  if (!result.affectedRows) throw new HttpError(404, 'Không tìm thấy quy cách.');
  res.json({ costPrice: cost, message: cost === null ? 'Đã xóa giá vốn.' : 'Đã lưu giá vốn.' });
}));

// ==================== LÔ HÀNG, HẠN DÙNG, HÀNG HỦY ====================
const BATCH_SELECT = `
  SELECT b.id, b.variant_id, b.batch_code, DATE_FORMAT(b.produced_on, '%Y-%m-%d') AS produced_on,
         DATE_FORMAT(b.expires_on, '%Y-%m-%d') AS expires_on, b.qty_in, b.qty_left, b.note, b.created_at,
         v.label, v.price, p.code, p.name AS product_name, u.full_name AS created_by_name
  FROM stock_batches b
  JOIN product_variants v ON v.id = b.variant_id JOIN products p ON p.id = v.product_id
  LEFT JOIN users u ON u.id = b.created_by`;

function toBatchDto(r, today) {
  return {
    id: r.id, variantId: r.variant_id, batchCode: r.batch_code || '', producedOn: r.produced_on, expiresOn: r.expires_on,
    qtyIn: r.qty_in, qtyLeft: r.qty_left, note: r.note || '', createdAt: new Date(r.created_at).toISOString(),
    createdBy: r.created_by_name || '', productCode: r.code, productName: r.product_name, label: r.label, price: r.price,
    state: stock.expiryState(r.expires_on, today),
    daysLeft: Math.round((Date.parse(r.expires_on + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000)
  };
}

// ?state=all|expired|soon (mặc định: lô còn hàng, hạn gần nhất trước); ?variantId= để xem lô của một quy cách
router.get('/batches', asyncHandler(async (req, res) => {
  const today = stock.todayVN();
  const where = ['b.qty_left > 0'];
  const params = [];
  const state = v.oneOf(req.query.state || 'all', 'Lọc', ['all', 'expired', 'soon']);
  if (state === 'expired') { where.push('b.expires_on < ?'); params.push(today); }
  if (state === 'soon') { where.push('b.expires_on >= ? AND b.expires_on <= ?'); params.push(today, stock.addDays(today, stock.EXPIRY_WARN_DAYS)); }
  if (req.query.variantId) { where.push('b.variant_id = ?'); params.push(v.requireInt(req.query.variantId, 'Mã quy cách', { min: 1 })); }
  const rows = await db.query(`${BATCH_SELECT} WHERE ${where.join(' AND ')} ORDER BY b.expires_on, b.id LIMIT 500`, params);
  res.json({ today, warnDays: stock.EXPIRY_WARN_DAYS, reasons: stock.DISPOSE_REASONS, items: rows.map((r) => toBatchDto(r, today)) });
}));

// Chi tiết một lô: các đơn đã lấy hàng từ lô (truy xuất khi cần thu hồi) và các lần hủy
router.get('/batches/:id', asyncHandler(async (req, res) => {
  const id = v.requireInt(req.params.id, 'Mã lô', { min: 1 });
  const today = stock.todayVN();
  const [row] = await db.query(`${BATCH_SELECT} WHERE b.id = ?`, [id]);
  if (!row) throw new HttpError(404, 'Không tìm thấy lô hàng.');
  const orderRows = await db.query(
    `SELECT o.order_code, o.customer_name, o.phone, o.status, o.created_at, SUM(a.qty) AS qty
     FROM order_batch_items a JOIN orders o ON o.id = a.order_id
     WHERE a.batch_id = ? GROUP BY o.id ORDER BY o.created_at DESC`,
    [id]
  );
  const disposals = await db.query(
    `SELECT l.change_qty, l.dispose_reason, l.note, l.created_at, u.full_name
     FROM inventory_logs l LEFT JOIN users u ON u.id = l.user_id
     WHERE l.batch_id = ? AND l.reason = 'dispose' ORDER BY l.id DESC`,
    [id]
  );
  res.json({
    ...toBatchDto(row, today),
    reasons: stock.DISPOSE_REASONS,
    orders: orderRows.map((o) => ({
      orderId: o.order_code, customerName: o.customer_name, phone: o.phone, qty: Number(o.qty),
      statusCode: o.status, status: orders.STATUS_LABELS[o.status], createdAt: new Date(o.created_at).toISOString()
    })),
    disposals: disposals.map((d) => ({
      qty: -d.change_qty, reason: d.dispose_reason, reasonLabel: stock.DISPOSE_REASON_LABELS[d.dispose_reason] || d.dispose_reason,
      note: d.note || '', userName: d.full_name || '', at: new Date(d.created_at).toISOString()
    }))
  });
}));

router.post('/batches/:id/dispose', asyncHandler(async (req, res) => {
  const id = v.requireInt(req.params.id, 'Mã lô', { min: 1 });
  const qty = v.requireInt(req.body.qty, 'Số lượng hủy', { min: 1, max: 100000 });
  const reason = v.oneOf(req.body.reason, 'Lý do hủy', Object.keys(stock.DISPOSE_REASONS));
  const note = v.optionalText(req.body.note, 'Ghi chú', { max: 255 });
  const stockAfter = await db.withTransaction((tx) => stock.disposeBatch(tx, id, { qty, reason, note, userId: req.user.id }));
  res.json({ stock: stockAfter, message: `Đã ghi hủy ${qty} sản phẩm.` });
}));

// Báo cáo hàng hủy ?from=YYYY-MM-DD&to=YYYY-MM-DD (giờ Việt Nam). Giá trị tính theo giá vốn lúc hủy;
// hàng hủy khi chưa có giá vốn thì tạm tính theo giá bán hiện tại và đánh dấu atPrice.
router.get('/disposals', asyncHandler(async (req, res) => {
  const range = reports.parseRange(req.query);
  // Giá vốn chỉ dành cho quản trị viên: nhân viên thấy giá trị hàng hủy theo giá bán
  const seesCost = req.user.role === 'admin';
  const useCost = (r) => seesCost && r.unit_cost != null;
  const rows = await db.query(
    `SELECT l.id, l.change_qty, l.dispose_reason, l.unit_cost, l.note, l.created_at, v.label, v.price, p.code, p.name AS product_name,
            b.batch_code, DATE_FORMAT(b.expires_on, '%Y-%m-%d') AS expires_on, u.full_name
     FROM inventory_logs l
     JOIN product_variants v ON v.id = l.variant_id JOIN products p ON p.id = v.product_id
     LEFT JOIN stock_batches b ON b.id = l.batch_id LEFT JOIN users u ON u.id = l.user_id
     WHERE l.reason = 'dispose' AND l.created_at >= ? AND l.created_at < ?
     ORDER BY l.id DESC`,
    [range.start, range.end]
  );
  const items = rows.map((r) => ({
    id: r.id, at: new Date(r.created_at).toISOString(), productCode: r.code, productName: r.product_name, label: r.label,
    qty: -r.change_qty, value: -r.change_qty * (useCost(r) ? r.unit_cost : r.price), atPrice: !useCost(r),
    reason: r.dispose_reason,
    reasonLabel: stock.DISPOSE_REASON_LABELS[r.dispose_reason] || 'Lý do khác', batchCode: r.batch_code || '',
    expiresOn: r.expires_on || '', userName: r.full_name || '', note: r.note || ''
  }));
  const byReason = Object.keys(stock.DISPOSE_REASON_LABELS).map((key) => {
    const list = items.filter((it) => (it.reason || 'other') === key);
    return { reason: key, label: stock.DISPOSE_REASON_LABELS[key], qty: list.reduce((s, it) => s + it.qty, 0), value: list.reduce((s, it) => s + it.value, 0) };
  }).filter((r) => r.qty > 0);
  res.json({
    from: range.from, to: range.to, items, byReason,
    totalQty: items.reduce((s, it) => s + it.qty, 0),
    totalValue: items.reduce((s, it) => s + it.value, 0),
    atPriceQty: items.filter((it) => it.atPrice).reduce((s, it) => s + it.qty, 0)
  });
}));

router.get('/inventory', asyncHandler(async (req, res) => {
  const today = stock.todayVN();
  const soon = stock.addDays(today, stock.EXPIRY_WARN_DAYS);
  const rows = await db.query(
    `SELECT v.id, v.label, v.price, v.cost_price, v.stock, v.is_active, p.id AS product_id, p.code, p.name, p.is_active AS product_active,
            c.name AS category_name,
            COALESCE(SUM(b.qty_left), 0) AS batched,
            COALESCE(SUM(CASE WHEN b.expires_on < ? THEN b.qty_left END), 0) AS expired,
            COALESCE(SUM(CASE WHEN b.expires_on >= ? AND b.expires_on <= ? THEN b.qty_left END), 0) AS soon,
            DATE_FORMAT(MIN(CASE WHEN b.expires_on >= ? THEN b.expires_on END), '%Y-%m-%d') AS next_expiry
     FROM product_variants v JOIN products p ON p.id = v.product_id JOIN categories c ON c.id = p.category_id
     LEFT JOIN stock_batches b ON b.variant_id = v.id AND b.qty_left > 0
     GROUP BY v.id, v.label, v.price, v.cost_price, v.stock, v.is_active, p.id, p.code, p.name, p.is_active, c.name, v.sort_order
     ORDER BY v.stock ASC, p.id, v.sort_order`,
    [today, today, soon, today]
  );
  const showCost = req.user.role === 'admin';
  res.json({
    threshold: LOW_STOCK,
    warnDays: stock.EXPIRY_WARN_DAYS,
    reasons: stock.DISPOSE_REASONS,
    showCost,
    items: rows.map((r) => ({
      variantId: r.id, label: r.label, price: r.price, stock: r.stock,
      ...(showCost ? { costPrice: r.cost_price } : {}),
      batched: Number(r.batched), unassigned: r.stock - Number(r.batched),
      expired: Number(r.expired), expiringSoon: Number(r.soon), nextExpiry: r.next_expiry || null,
      isActive: Boolean(r.is_active && r.product_active),
      productId: r.product_id, productCode: r.code, productName: r.name, category: r.category_name
    }))
  });
}));

router.get('/inventory/logs', asyncHandler(async (req, res) => {
  const rows = await db.query(
    `SELECT l.*, v.label, p.name AS product_name, p.code, u.full_name AS user_name, o.order_code,
            b.batch_code, DATE_FORMAT(b.expires_on, '%Y-%m-%d') AS batch_expires_on
     FROM inventory_logs l
     JOIN product_variants v ON v.id = l.variant_id JOIN products p ON p.id = v.product_id
     LEFT JOIN users u ON u.id = l.user_id LEFT JOIN orders o ON o.id = l.order_id
     LEFT JOIN stock_batches b ON b.id = l.batch_id
     ORDER BY l.id DESC LIMIT 200`
  );
  res.json(rows.map((r) => ({
    id: r.id, at: new Date(r.created_at).toISOString(), productCode: r.code, productName: r.product_name,
    label: r.label, change: r.change_qty, stockAfter: r.stock_after, reason: r.reason,
    disposeReason: r.dispose_reason ? (stock.DISPOSE_REASON_LABELS[r.dispose_reason] || r.dispose_reason) : '',
    batchId: r.batch_id, batchCode: r.batch_code || '', batchExpiresOn: r.batch_expires_on || '',
    orderCode: r.order_code, userName: r.user_name, note: r.note
  })));
}));

// ==================== DANH MỤC (admin) ====================
router.get('/categories', asyncHandler(async (req, res) => {
  res.json(await catalog.listCategories({ includeInactive: true }));
}));

function parseCategory(body) {
  const slug = v.requireText(body.slug, 'Đường dẫn (slug)', { min: 2, max: 60 }).toLowerCase();
  if (!/^[a-z0-9-]+$/.test(slug)) throw new HttpError(400, 'Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang.');
  return {
    slug,
    name: v.requireText(body.name, 'Tên danh mục', { max: 120 }),
    description: v.optionalText(body.description, 'Mô tả', { max: 255 }),
    isFood: body.isFood ? 1 : 0,
    group: v.optionalText(body.group, 'Nhóm', { max: 60 }),
    sortOrder: v.requireInt(body.sortOrder || 0, 'Thứ tự', { min: 0, max: 999 }),
    isActive: body.isActive === undefined ? 1 : (body.isActive ? 1 : 0)
  };
}

router.post('/categories', adminOnly, asyncHandler(async (req, res) => {
  const c = parseCategory(req.body);
  const result = await db.query(
    'INSERT INTO categories (slug, name, description, is_food, group_name, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [c.slug, c.name, c.description, c.isFood, c.group, c.sortOrder, c.isActive]
  ).catch((err) => translateDuplicate(err, 'Slug danh mục đã tồn tại.'));
  res.status(201).json({ id: result.insertId });
}));

router.put('/categories/:id', adminOnly, asyncHandler(async (req, res) => {
  const id = v.requireInt(req.params.id, 'Mã danh mục', { min: 1 });
  const c = parseCategory(req.body);
  const result = await db.query(
    'UPDATE categories SET slug = ?, name = ?, description = ?, is_food = ?, group_name = ?, sort_order = ?, is_active = ? WHERE id = ?',
    [c.slug, c.name, c.description, c.isFood, c.group, c.sortOrder, c.isActive, id]
  ).catch((err) => translateDuplicate(err, 'Slug danh mục đã tồn tại.'));
  if (!result.affectedRows) throw new HttpError(404, 'Không tìm thấy danh mục.');
  res.json({ message: 'Đã lưu danh mục.' });
}));

// ==================== ĐƠN HÀNG ====================
const MAX_BATCH = 50; // số đơn tối đa cho một lần in phiếu hoặc đổi trạng thái hàng loạt

/** Đọc danh sách mã đơn (mảng hoặc chuỗi "A,B,C"): viết hoa, bỏ trùng, giữ thứ tự */
function readOrderCodes(raw) {
  const list = Array.isArray(raw) ? raw : String(raw || '').split(',');
  const codes = [...new Set(list.map((c) => String(c).trim().toUpperCase()).filter(Boolean))];
  if (!codes.length) throw new HttpError(400, 'Chưa chọn đơn hàng nào.');
  if (codes.length > MAX_BATCH) throw new HttpError(400, `Mỗi lần chọn tối đa ${MAX_BATCH} đơn.`);
  if (codes.some((c) => !/^[A-Z0-9-]{1,30}$/.test(c))) throw new HttpError(400, 'Mã đơn không hợp lệ.');
  return codes;
}

// Trang quản trị hỏi định kỳ (khoảng 30 giây) để báo đơn mới.
// Lần đầu không gửi afterId: chỉ nhận mốc lastId. Các lần sau gửi lastId đã biết để lấy đơn mới hơn.
router.get('/orders/pulse', asyncHandler(async (req, res) => {
  const afterId = req.query.afterId === undefined || req.query.afterId === ''
    ? null : v.requireInt(req.query.afterId, 'Mốc đơn hàng', { min: 0 });
  const [c] = await db.query(
    `SELECT (SELECT COALESCE(MAX(id), 0) FROM orders) AS last_id,
            (SELECT COUNT(*) FROM orders WHERE status = 'pending') AS pending_orders,
            (SELECT COUNT(*) FROM contact_messages WHERE is_handled = 0) AS open_messages,
            (SELECT COUNT(*) FROM dealer_applications WHERE status = 'new') AS new_dealers,
            (SELECT COUNT(*) FROM stock_batches WHERE qty_left > 0 AND expires_on <= ?) AS batches_to_check,
            ${TRANSFER_OVERDUE_SQL} AS transfers_overdue`,
    [stock.addDays(stock.todayVN(), stock.EXPIRY_WARN_DAYS)]
  );
  let newOrders = [];
  let newCount = 0;
  if (afterId !== null) {
    const [n] = await db.query('SELECT COUNT(*) AS n FROM orders WHERE id > ?', [afterId]);
    newCount = n.n;
    newOrders = await db.query(
      `SELECT order_code, customer_name, total, shipping_method, created_at
       FROM orders WHERE id > ? ORDER BY id DESC LIMIT 5`,
      [afterId]
    );
  }
  res.json({
    lastId: Number(c.last_id),
    pendingOrders: c.pending_orders,
    openMessages: c.open_messages,
    newDealers: c.new_dealers,
    batchesToCheck: c.batches_to_check,
    ...(req.user.role === 'admin' ? { transfersOverdue: c.transfers_overdue } : {}),
    newCount,
    newOrders: newOrders.map((r) => ({
      orderId: r.order_code,
      customerName: r.customer_name,
      total: r.total,
      shippingMethod: r.shipping_method,
      shippingLabel: (pricing.SHOP_RULES.shippingMethods[r.shipping_method] || {}).label || r.shipping_method,
      createdAt: new Date(r.created_at).toISOString()
    }))
  });
}));

// Dữ liệu in phiếu giao hàng: ?codes=A,B,C (theo đúng thứ tự gửi lên)
router.get('/orders/print', asyncHandler(async (req, res) => {
  const codes = readOrderCodes(req.query.codes);
  const found = [];
  const missing = [];
  for (const code of codes) {
    const order = await orders.getOrderByCode(code);
    if (order) found.push(order.dto); else missing.push(code);
  }
  if (!found.length) throw new HttpError(404, 'Không tìm thấy đơn hàng.');
  res.json({ orders: found, missing, shop: config.shop, printedAt: new Date().toISOString() });
}));

// Đổi trạng thái nhiều đơn một lần. Mỗi đơn kiểm tra quy trình riêng: đơn không chuyển được thì báo lại,
// các đơn khác vẫn được cập nhật. Không cho hủy hàng loạt (hủy làm từng đơn để ghi lý do, tránh bấm nhầm).
router.post('/orders/bulk-status', asyncHandler(async (req, res) => {
  const codes = readOrderCodes(req.body.codes);
  const status = v.oneOf(req.body.status, 'Trạng thái', Object.keys(orders.STATUS_LABELS));
  if (status === 'cancelled' || status === 'pending') throw new HttpError(400, 'Hủy đơn cần làm từng đơn để ghi lý do.');
  const note = v.optionalText(req.body.note, 'Ghi chú', { max: 255 });
  await warnUnpaidTransfers(codes, status, req.body.confirmUnpaid);
  const updated = [];
  const failed = [];
  for (const code of codes) {
    try {
      await orders.changeStatus(code, status, { userId: req.user.id, note });
      updated.push(code);
    } catch (err) {
      if (!(err instanceof HttpError)) throw err;
      failed.push({ orderId: code, error: err.message });
    }
  }
  res.json({ status, statusLabel: orders.STATUS_LABELS[status], updated, failed });
}));

router.get('/orders', asyncHandler(async (req, res) => {
  const page = v.requireInt(req.query.page || 1, 'Trang', { min: 1, max: 10000 });
  const pageSize = v.requireInt(req.query.pageSize || 20, 'Số dòng', { min: 1, max: 100 });
  const where = [];
  const params = [];
  if (req.query.status) {
    where.push('status = ?');
    params.push(v.oneOf(req.query.status, 'Trạng thái', Object.keys(orders.STATUS_LABELS)));
  }
  if (req.query.q) {
    // % và _ là ký tự đại diện của LIKE: thoát đi để tìm đúng chữ đã gõ
    const q = `%${String(req.query.q).trim().replace(/[\\%_]/g, '\\$&')}%`;
    where.push('(order_code LIKE ? OR phone LIKE ? OR customer_name LIKE ?)');
    params.push(q, q, q);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [{ total }] = await db.query(`SELECT COUNT(*) AS total FROM orders ${whereSql}`, params);
  const rows = await db.query(
    `SELECT order_code, customer_name, phone, status, payment_method, payment_status, total, created_at
     FROM orders ${whereSql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
    [...params, pageSize, (page - 1) * pageSize]
  );
  res.json({
    page, pageSize, total,
    items: rows.map((r) => ({
      orderId: r.order_code, customerName: r.customer_name, phone: r.phone,
      statusCode: r.status, status: orders.STATUS_LABELS[r.status],
      paymentMethod: orders.PAYMENT_LABELS[r.payment_method],
      paymentStatus: r.payment_status, paymentStatusLabel: orders.PAYMENT_STATUS_LABELS[r.payment_status],
      total: r.total, createdAt: new Date(r.created_at).toISOString()
    }))
  });
}));

router.get('/orders/:code', asyncHandler(async (req, res) => {
  const order = await orders.getOrderByCode(String(req.params.code).toUpperCase());
  if (!order) throw new HttpError(404, 'Không tìm thấy đơn hàng.');
  const o = order.row;
  const names = await userNames([o.cod_settled_by, o.refunded_by]);
  const money = {
    codSettledAt: o.cod_settled_at ? new Date(o.cod_settled_at).toISOString() : null,
    codSettleNote: o.cod_settle_note || '',
    codSettledBy: names.get(o.cod_settled_by) || '',
    refundAmount: o.refund_amount,
    refundReason: o.refund_reason || '',
    refundedAt: o.refunded_at ? new Date(o.refunded_at).toISOString() : null,
    refundedBy: names.get(o.refunded_by) || ''
  };
  if (req.user.role === 'admin') {
    // Lãi gộp của đơn: tiền hàng sau giảm giá − giá vốn lúc bán (chỉ khi mọi dòng đều có giá vốn)
    const known = order.items.every((it) => it.unit_cost != null);
    const cogs = order.items.reduce((s, it) => s + (it.unit_cost || 0) * it.quantity, 0);
    money.cogs = known ? cogs : null;
    money.grossProfit = known ? o.subtotal - o.discount - cogs : null;
  }
  res.json({
    ...order.dto,
    nextStatuses: orders.NEXT_STATUSES[o.status].map((s) => ({ status: s, label: orders.STATUS_LABELS[s] })),
    userId: o.user_id,
    customerEmail: o.customer_email || '',
    paymentMethodCode: o.payment_method,
    money
  });
}));

/**
 * Đơn chuyển khoản chưa ghi nhận đã nhận tiền mà chuyển sang "Đang giao hàng": hỏi lại trước (409 kèm
 * code UNPAID_TRANSFER), nhân viên xác nhận thì gửi lại với confirmUnpaid = true. Chỉ cảnh báo, không chặn hẳn:
 * có giao trước khi nhận tiền hay không là quyết định của cửa hàng.
 */
async function warnUnpaidTransfers(codes, status, confirmed) {
  if (status !== 'shipping' || confirmed === true) return;
  const unpaid = await orders.unpaidTransferCodes(codes);
  if (!unpaid.length) return;
  const which = unpaid.length === 1 ? `Đơn ${unpaid[0]}` : `${unpaid.length} đơn (${unpaid.join(', ')})`;
  throw new HttpError(409,
    `${which} thanh toán chuyển khoản nhưng cửa hàng chưa ghi nhận đã nhận tiền. Vẫn chuyển sang "Đang giao hàng"?`,
    { code: 'UNPAID_TRANSFER', orders: unpaid });
}

router.patch('/orders/:code/status', asyncHandler(async (req, res) => {
  await warnUnpaidTransfers([String(req.params.code).toUpperCase()], req.body.status, req.body.confirmUnpaid);
  const updated = await orders.changeStatus(String(req.params.code).toUpperCase(), req.body.status, {
    userId: req.user.id,
    note: v.optionalText(req.body.note, 'Ghi chú', { max: 255 })
  });
  res.json(updated.dto);
}));

// Đổi tình trạng thanh toán. Ghi "Đã hoàn tiền" cần số tiền hoàn và lý do; việc này và việc bỏ trạng thái
// đã hoàn tiền chỉ quản trị viên làm được.
router.patch('/orders/:code/payment', asyncHandler(async (req, res) => {
  const status = v.oneOf(req.body.paymentStatus, 'Trạng thái thanh toán', Object.keys(orders.PAYMENT_STATUS_LABELS));
  const code = String(req.params.code).toUpperCase();
  const isAdmin = req.user.role === 'admin';
  const message = await db.withTransaction(async (tx) => {
    // Khóa dòng đơn: tình trạng thanh toán không đổi giữa lúc kiểm tra và lúc ghi
    const [order] = await tx.query('SELECT id, total, status, payment_method, payment_status FROM orders WHERE order_code = ? FOR UPDATE', [code]);
    if (!order) throw new HttpError(404, 'Không tìm thấy đơn hàng.');
    if (status === 'refunded') {
      if (!isAdmin) throw new HttpError(403, 'Chỉ quản trị viên được ghi hoàn tiền.');
      // Chưa thu tiền thì không có gì để hoàn: ghi vào sẽ làm sai đối soát và lãi gộp
      if (order.payment_status === 'unpaid') {
        throw new HttpError(409, 'Đơn chưa thanh toán nên không ghi hoàn tiền được. Nếu cửa hàng đã nhận tiền, chuyển đơn sang "Đã thanh toán" trước.');
      }
      const amount = Number(req.body.refundAmount);
      if (!Number.isInteger(amount) || amount < 1 || amount > order.total) {
        throw new HttpError(400, `Số tiền hoàn phải từ 1đ đến ${order.total.toLocaleString('vi-VN')}đ (tổng tiền đơn).`);
      }
      const reason = v.requireText(req.body.refundReason, 'Lý do hoàn tiền', { min: 3, max: 255 });
      await tx.query(
        `UPDATE orders SET payment_status = 'refunded', refund_amount = ?, refund_reason = ?,
           refunded_at = UTC_TIMESTAMP(), refunded_by = ? WHERE id = ?`,
        [amount, reason, req.user.id, order.id]
      );
      return 'Đã ghi hoàn tiền.';
    }
    if (order.payment_status === 'refunded' && !isAdmin) throw new HttpError(403, 'Chỉ quản trị viên được bỏ trạng thái đã hoàn tiền.');
    // COD hủy trước khi giao xong thì chưa thu đồng nào. Đơn chuyển khoản đã hủy vẫn ghi được, để ghi hoàn tiền sau đó
    if (status === 'paid' && order.payment_status === 'unpaid' && order.status === 'cancelled' && order.payment_method === 'cod') {
      throw new HttpError(409, 'Đơn COD đã hủy, chưa giao hàng nên không đánh dấu "Đã thanh toán" được.');
    }
    await tx.query(
      `UPDATE orders SET payment_status = ?, refund_amount = NULL, refund_reason = NULL, refunded_at = NULL, refunded_by = NULL
       WHERE id = ?`,
      [status, order.id]
    );
    return 'Đã cập nhật thanh toán.';
  });
  res.json({ message });
}));

// ==================== ĐỐI SOÁT TIỀN (quản trị viên) ====================
// Chuyển khoản chưa nhận tiền sau ngần này giờ thì cần gọi khách hoặc hủy đơn
const TRANSFER_WAIT_HOURS = 24;

async function userNames(ids) {
  const list = [...new Set(ids.filter(Boolean))];
  if (!list.length) return new Map();
  const rows = await db.query('SELECT id, full_name FROM users WHERE id IN (?)', [list]);
  return new Map(rows.map((r) => [r.id, r.full_name]));
}

const iso = (d) => (d ? new Date(d).toISOString() : null);

// ?from&to: kỳ xem tiền COD đã nhận và tiền đã hoàn (theo ngày ghi nhận, giờ Việt Nam)
router.get('/reconcile', adminOnly, asyncHandler(async (req, res) => {
  const range = reports.parseRange(req.query);
  const cod = await db.query(
    `SELECT o.order_code, o.customer_name, o.phone, o.total, o.shipping_method,
            (SELECT MAX(h.created_at) FROM order_status_history h WHERE h.order_id = o.id AND h.to_status = 'completed') AS completed_at
     FROM orders o
     WHERE o.payment_method = 'cod' AND o.status = 'completed' AND o.cod_settled_at IS NULL
     ORDER BY completed_at, o.id LIMIT 500`
  );
  const transfers = await db.query(
    `SELECT order_code, customer_name, phone, total, payment_method, status, created_at,
            TIMESTAMPDIFF(HOUR, created_at, UTC_TIMESTAMP()) AS hours
     FROM orders
     WHERE payment_method IN ('vietqr', 'bank') AND payment_status = 'unpaid' AND status <> 'cancelled'
     ORDER BY created_at LIMIT 500`
  );
  const settled = await db.query(
    `SELECT o.order_code, o.customer_name, o.total, o.cod_settled_at, o.cod_settle_note, u.full_name
     FROM orders o LEFT JOIN users u ON u.id = o.cod_settled_by
     WHERE o.cod_settled_at >= ? AND o.cod_settled_at < ? ORDER BY o.cod_settled_at DESC, o.id DESC`,
    [range.start, range.end]
  );
  const refunds = await db.query(
    `SELECT o.order_code, o.customer_name, o.total, o.status, o.refund_amount, o.refund_reason, o.refunded_at, u.full_name
     FROM orders o LEFT JOIN users u ON u.id = o.refunded_by
     WHERE o.payment_status = 'refunded' AND o.refunded_at >= ? AND o.refunded_at < ? ORDER BY o.refunded_at DESC`,
    [range.start, range.end]
  );
  const sum = (list, key) => list.reduce((s, r) => s + Number(r[key] || 0), 0);
  res.json({
    from: range.from,
    to: range.to,
    waitHours: TRANSFER_WAIT_HOURS,
    codPending: cod.map((r) => ({
      orderId: r.order_code, customerName: r.customer_name, phone: r.phone, total: r.total,
      shippingMethod: r.shipping_method, completedAt: iso(r.completed_at)
    })),
    codPendingTotal: sum(cod, 'total'),
    transfers: transfers.map((r) => ({
      orderId: r.order_code, customerName: r.customer_name, phone: r.phone, total: r.total,
      paymentMethod: orders.PAYMENT_LABELS[r.payment_method] || r.payment_method,
      status: orders.STATUS_LABELS[r.status], statusCode: r.status,
      createdAt: iso(r.created_at), hours: Number(r.hours), overdue: Number(r.hours) >= TRANSFER_WAIT_HOURS
    })),
    settled: settled.map((r) => ({
      orderId: r.order_code, customerName: r.customer_name, total: r.total,
      settledAt: iso(r.cod_settled_at), note: r.cod_settle_note || '', userName: r.full_name || ''
    })),
    settledTotal: sum(settled, 'total'),
    refunds: refunds.map((r) => ({
      orderId: r.order_code, customerName: r.customer_name, total: r.total, status: orders.STATUS_LABELS[r.status],
      amount: r.refund_amount, reason: r.refund_reason || '', refundedAt: iso(r.refunded_at), userName: r.full_name || ''
    })),
    refundTotal: sum(refunds, 'refund_amount')
  });
}));

// Ghi nhận đã nhận tiền COD cho nhiều đơn: { codes: [...], note: 'mã phiên đối soát của bên giao hàng' }
router.post('/reconcile/cod', adminOnly, asyncHandler(async (req, res) => {
  const codes = readOrderCodes(req.body.codes);
  const note = v.optionalText(req.body.note, 'Ghi chú đối soát', { max: 120 });
  const result = await db.withTransaction(async (tx) => {
    const rows = await tx.query(
      'SELECT id, order_code, payment_method, status, total, cod_settled_at FROM orders WHERE order_code IN (?) FOR UPDATE',
      [codes]
    );
    const byCode = new Map(rows.map((r) => [r.order_code, r]));
    const updated = [];
    const failed = [];
    let amount = 0;
    for (const code of codes) {
      const r = byCode.get(code);
      let why = null;
      if (!r) why = 'Không tìm thấy đơn.';
      else if (r.payment_method !== 'cod') why = 'Không phải đơn thu tiền khi nhận hàng.';
      else if (r.status !== 'completed') why = 'Đơn chưa giao xong.';
      else if (r.cod_settled_at) why = 'Đã ghi nhận tiền trước đó.';
      if (why) { failed.push({ orderId: code, error: why }); continue; }
      updated.push(code);
      amount += r.total;
    }
    if (updated.length) {
      await tx.query(
        'UPDATE orders SET cod_settled_at = UTC_TIMESTAMP(), cod_settled_by = ?, cod_settle_note = ? WHERE order_code IN (?)',
        [req.user.id, note, updated]
      );
    }
    return { updated, failed, amount };
  });
  res.json(result);
}));

// Bỏ ghi nhận (bấm nhầm)
router.delete('/reconcile/cod/:code', adminOnly, asyncHandler(async (req, res) => {
  const result = await db.query(
    'UPDATE orders SET cod_settled_at = NULL, cod_settled_by = NULL, cod_settle_note = NULL WHERE order_code = ? AND cod_settled_at IS NOT NULL',
    [String(req.params.code).toUpperCase()]
  );
  if (!result.affectedRows) throw new HttpError(404, 'Đơn này chưa được ghi nhận tiền COD.');
  res.json({ message: 'Đã bỏ ghi nhận tiền COD.' });
}));

// ==================== KHÁCH HÀNG ====================
router.get('/customers', asyncHandler(async (req, res) => {
  const members = await db.query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.is_active, u.created_at,
            COUNT(o.id) AS order_count,
            COALESCE(SUM(CASE WHEN o.status <> 'cancelled' THEN o.total END), 0) AS total_spent,
            MAX(o.created_at) AS last_order_at
     FROM users u LEFT JOIN orders o ON o.user_id = u.id
     WHERE u.role = 'customer'
     GROUP BY u.id, u.full_name, u.email, u.phone, u.is_active, u.created_at
     ORDER BY total_spent DESC, u.id DESC`
  );
  // Khách đặt không cần tài khoản: gom theo số điện thoại
  const guests = await db.query(
    `SELECT phone, MAX(customer_name) AS full_name, COUNT(*) AS order_count,
            COALESCE(SUM(CASE WHEN status <> 'cancelled' THEN total END), 0) AS total_spent,
            MAX(created_at) AS last_order_at
     FROM orders WHERE user_id IS NULL GROUP BY phone ORDER BY total_spent DESC`
  );
  const iso = (d) => (d ? new Date(d).toISOString() : null);
  res.json({
    members: members.map((m) => ({
      id: m.id, fullName: m.full_name, email: m.email, phone: m.phone, isActive: Boolean(m.is_active),
      createdAt: iso(m.created_at), orderCount: m.order_count, totalSpent: Number(m.total_spent), lastOrderAt: iso(m.last_order_at)
    })),
    guests: guests.map((g) => ({
      phone: g.phone, fullName: g.full_name, orderCount: g.order_count, totalSpent: Number(g.total_spent), lastOrderAt: iso(g.last_order_at)
    }))
  });
}));

router.get('/customers/:id', asyncHandler(async (req, res) => {
  const id = v.requireInt(req.params.id, 'Mã khách hàng', { min: 1 });
  const [u] = await db.query("SELECT id, full_name, email, phone, address, is_active, created_at FROM users WHERE id = ? AND role = 'customer'", [id]);
  if (!u) throw new HttpError(404, 'Không tìm thấy khách hàng.');
  res.json({
    id: u.id, fullName: u.full_name, email: u.email, phone: u.phone, address: u.address,
    isActive: Boolean(u.is_active), createdAt: new Date(u.created_at).toISOString(),
    orders: await orders.listOrdersForUser(u.id)
  });
}));

// Khách quên mật khẩu mà website chưa gửi được email: quản trị viên tạo link rồi tự gửi cho khách
router.post('/customers/:id/reset-link', adminOnly, asyncHandler(async (req, res) => {
  const id = v.requireInt(req.params.id, 'Mã khách hàng', { min: 1 });
  res.status(201).json(await passwordReset.createLinkByAdmin(id, requestIp(req)));
}));

// ==================== VOUCHER (admin) ====================
function parseVoucher(body) {
  const code = v.requireText(body.code, 'Mã voucher', { min: 3, max: 30 }).toUpperCase();
  if (!/^[A-Z0-9_-]+$/.test(code)) throw new HttpError(400, 'Mã voucher chỉ gồm chữ in hoa không dấu, số, "-" và "_".');
  const discountType = v.oneOf(body.discountType, 'Loại giảm', ['percent', 'fixed']);
  const discountValue = discountType === 'percent'
    ? v.requireInt(body.discountValue, 'Phần trăm giảm', { min: 1, max: 100 })
    : v.requireInt(body.discountValue, 'Số tiền giảm', { min: 1000, max: 100000000 });
  const toDate = (val, field) => {
    if (!val) return null;
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) throw new HttpError(400, `${field} không hợp lệ.`);
    return d;
  };
  const startsAt = toDate(body.startsAt, 'Ngày bắt đầu');
  const endsAt = toDate(body.endsAt, 'Ngày kết thúc');
  if (startsAt && endsAt && endsAt <= startsAt) throw new HttpError(400, 'Ngày kết thúc phải sau ngày bắt đầu.');
  return {
    code,
    description: v.optionalText(body.description, 'Mô tả', { max: 255 }),
    discountType,
    discountValue,
    minSubtotal: v.requireInt(body.minSubtotal || 0, 'Đơn tối thiểu', { min: 0, max: 100000000 }),
    maxDiscount: body.maxDiscount ? v.requireInt(body.maxDiscount, 'Giảm tối đa', { min: 1000, max: 100000000 }) : null,
    usageLimit: body.usageLimit ? v.requireInt(body.usageLimit, 'Số lượt dùng', { min: 1, max: 1000000 }) : null,
    startsAt,
    endsAt,
    isActive: body.isActive === undefined ? 1 : (body.isActive ? 1 : 0)
  };
}

router.get('/vouchers', adminOnly, asyncHandler(async (req, res) => {
  const rows = await db.query('SELECT * FROM vouchers ORDER BY id DESC');
  res.json(rows.map((r) => ({
    id: r.id, code: r.code, description: r.description, discountType: r.discount_type, discountValue: r.discount_value,
    minSubtotal: r.min_subtotal, maxDiscount: r.max_discount, usageLimit: r.usage_limit, usedCount: r.used_count,
    startsAt: r.starts_at ? new Date(r.starts_at).toISOString() : null,
    endsAt: r.ends_at ? new Date(r.ends_at).toISOString() : null,
    isActive: Boolean(r.is_active)
  })));
}));

router.post('/vouchers', adminOnly, asyncHandler(async (req, res) => {
  const x = parseVoucher(req.body);
  const result = await db.query(
    `INSERT INTO vouchers (code, description, discount_type, discount_value, min_subtotal, max_discount,
       usage_limit, starts_at, ends_at, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [x.code, x.description, x.discountType, x.discountValue, x.minSubtotal, x.maxDiscount, x.usageLimit, x.startsAt, x.endsAt, x.isActive]
  ).catch((err) => translateDuplicate(err, 'Mã voucher đã tồn tại.'));
  res.status(201).json({ id: result.insertId });
}));

router.put('/vouchers/:id', adminOnly, asyncHandler(async (req, res) => {
  const id = v.requireInt(req.params.id, 'Mã voucher', { min: 1 });
  const x = parseVoucher(req.body);
  const result = await db.query(
    `UPDATE vouchers SET code = ?, description = ?, discount_type = ?, discount_value = ?, min_subtotal = ?,
       max_discount = ?, usage_limit = ?, starts_at = ?, ends_at = ?, is_active = ? WHERE id = ?`,
    [x.code, x.description, x.discountType, x.discountValue, x.minSubtotal, x.maxDiscount, x.usageLimit, x.startsAt, x.endsAt, x.isActive, id]
  ).catch((err) => translateDuplicate(err, 'Mã voucher đã tồn tại.'));
  if (!result.affectedRows) throw new HttpError(404, 'Không tìm thấy voucher.');
  res.json({ message: 'Đã lưu voucher.' });
}));

// ==================== TÀI KHOẢN & PHÂN QUYỀN (admin) ====================
router.get('/users', adminOnly, asyncHandler(async (req, res) => {
  const rows = await db.query(
    "SELECT id, full_name, email, phone, role, is_active, created_at FROM users ORDER BY FIELD(role, 'admin', 'staff', 'customer'), id"
  );
  res.json(rows.map((u) => ({
    id: u.id, fullName: u.full_name, email: u.email, phone: u.phone, role: u.role,
    isActive: Boolean(u.is_active), createdAt: new Date(u.created_at).toISOString()
  })));
}));

// Tạo tài khoản nhân viên / quản trị
router.post('/users', adminOnly, asyncHandler(async (req, res) => {
  const fullName = v.requireText(req.body.fullName, 'Họ tên', { min: 2, max: 120 });
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!v.isValidEmail(email)) throw new HttpError(400, 'Email không hợp lệ.');
  const role = v.oneOf(req.body.role, 'Vai trò', ['staff', 'admin']);
  const password = String(req.body.password || '');
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new HttpError(400, 'Mật khẩu cần ít nhất 8 ký tự, có cả chữ và số.');
  }
  const result = await db.query(
    'INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)',
    [fullName, email, await hashPassword(password), role]
  ).catch((err) => translateDuplicate(err, 'Email đã được dùng cho tài khoản khác.'));
  res.status(201).json({ id: result.insertId });
}));

router.patch('/users/:id', adminOnly, asyncHandler(async (req, res) => {
  const id = v.requireInt(req.params.id, 'Mã tài khoản', { min: 1 });
  // Không cho tự hạ quyền hoặc tự khóa mình, tránh hệ thống mất hết quản trị viên
  if (id === req.user.id) throw new HttpError(400, 'Bạn không thể tự đổi quyền hoặc khóa tài khoản của chính mình.');
  const role = v.oneOf(req.body.role, 'Vai trò', ['customer', 'staff', 'admin']);
  // Không gửi isActive thì giữ nguyên trạng thái khóa, chỉ đổi vai trò
  const isActive = req.body.isActive == null ? null : (req.body.isActive ? 1 : 0);
  const result = await db.query('UPDATE users SET role = ?, is_active = COALESCE(?, is_active) WHERE id = ?', [role, isActive, id]);
  if (!result.affectedRows) throw new HttpError(404, 'Không tìm thấy tài khoản.');
  res.json({ message: 'Đã cập nhật tài khoản.' });
}));

// ==================== ĐẠI LÝ ====================
router.get('/dealers', asyncHandler(async (req, res) => {
  res.json(await dealers.list({ status: req.query.status }));
}));

router.patch('/dealers/:id', asyncHandler(async (req, res) => {
  const id = v.requireInt(req.params.id, 'Mã đơn đăng ký', { min: 1 });
  await dealers.update(id, req.body || {});
  res.json({ message: 'Đã cập nhật đơn đăng ký.' });
}));

// ==================== LIÊN HỆ ====================
router.get('/contacts', asyncHandler(async (req, res) => {
  const rows = await db.query('SELECT * FROM contact_messages ORDER BY is_handled ASC, id DESC LIMIT 200');
  res.json(rows.map((r) => ({
    id: r.id, fullName: r.full_name, phone: r.phone, email: r.email, message: r.message,
    isHandled: Boolean(r.is_handled), createdAt: new Date(r.created_at).toISOString()
  })));
}));

router.patch('/contacts/:id', asyncHandler(async (req, res) => {
  const id = v.requireInt(req.params.id, 'Mã tin nhắn', { min: 1 });
  const result = await db.query('UPDATE contact_messages SET is_handled = ? WHERE id = ?', [req.body.isHandled ? 1 : 0, id]);
  if (!result.affectedRows) throw new HttpError(404, 'Không tìm thấy tin nhắn.');
  res.json({ message: 'Đã cập nhật.' });
}));

module.exports = router;
