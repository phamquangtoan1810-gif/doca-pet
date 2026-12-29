/**
 * Nghiệp vụ đơn hàng: tạo đơn, đổi trạng thái, hủy đơn (hoàn kho), định dạng dữ liệu trả về.
 */
'use strict';

const crypto = require('crypto');
const db = require('../db');
const pricing = require('./pricing');
const stock = require('./stock');
const { HttpError } = require('../utils/http-error');
const v = require('../utils/validate');
const customerMail = require('./customer-mail');
// Dùng chung với trình duyệt để hai bên cùng một quy tắc khu vực giao
const { inArea } = require('../../../public/js/delivery');

const STATUS_LABELS = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  preparing: 'Đang chuẩn bị hàng',
  shipping: 'Đang giao hàng',
  completed: 'Đã giao thành công',
  cancelled: 'Đã hủy'
};

// Trạng thái kế tiếp được phép. Đơn đã giao hoặc đã hủy thì không đổi nữa.
const NEXT_STATUSES = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['shipping', 'cancelled'],
  shipping: ['completed', 'cancelled'],
  completed: [],
  cancelled: []
};

const PAYMENT_LABELS = {
  cod: 'Thanh toán khi nhận hàng (COD)',
  vietqr: 'Chuyển khoản VietQR',
  bank: 'Chuyển khoản khi cửa hàng chốt đơn'
};

const PAYMENT_STATUS_LABELS = { unpaid: 'Chưa thanh toán', paid: 'Đã thanh toán', refunded: 'Đã hoàn tiền' };

const MAX_LINES = 50;
const MAX_QTY_PER_LINE = 99;
const MAX_ADDRESS = 255; // độ dài cột orders.address
// Khóa chống gửi trùng do trình duyệt sinh cho mỗi lần đặt (UUID hoặc chuỗi ngẫu nhiên)
const REQUEST_KEY_RE = /^[A-Za-z0-9_-]{16,64}$/;
// Cách thanh toán phải chờ cửa hàng nhận được tiền
const TRANSFER_METHODS = ['vietqr', 'bank'];

/** Mã đơn dạng DC241215-4821 (ngày đặt + 4 số ngẫu nhiên) */
function generateOrderCode(now = new Date()) {
  const yy = String(now.getFullYear()).slice(2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `DC${yy}${mm}${dd}-${crypto.randomInt(1000, 10000)}`;
}

/** Kiểm tra và chuẩn hóa dữ liệu đặt hàng từ trình duyệt */
function parseOrderInput(body) {
  const customer = body.customer || {};
  const name = v.requireText(customer.name, 'Họ tên người nhận', { min: 2, max: 120 });
  const phone = v.normalizePhone(customer.phone);
  if (!v.isValidPhone(phone)) throw new HttpError(400, 'Số điện thoại không hợp lệ (ví dụ: 0908123456).');
  const emailRaw = String(customer.email == null ? '' : customer.email).trim();
  if (emailRaw && !v.isValidEmail(emailRaw)) throw new HttpError(400, 'Email chưa đúng (ví dụ: ten@gmail.com).');
  const address = [
    v.requireText(customer.address, 'Địa chỉ giao hàng', { min: 5, max: 200 }),
    v.optionalText(customer.district, 'Quận/huyện', { max: 80 }),
    v.optionalText(customer.city, 'Tỉnh/thành phố', { max: 80 })
  ].filter(Boolean).join(', ');
  if (address.length > MAX_ADDRESS) {
    throw new HttpError(400, `Địa chỉ giao hàng quá dài (tối đa ${MAX_ADDRESS} ký tự tính cả phường/xã và tỉnh/thành).`);
  }

  const requestKey = body.requestKey == null || body.requestKey === '' ? null : String(body.requestKey);
  if (requestKey && !REQUEST_KEY_RE.test(requestKey)) throw new HttpError(400, 'Mã lần đặt hàng không hợp lệ.');

  if (!Array.isArray(body.items) || body.items.length === 0) throw new HttpError(400, 'Giỏ hàng đang trống.');
  if (body.items.length > MAX_LINES) throw new HttpError(400, `Mỗi đơn tối đa ${MAX_LINES} dòng sản phẩm.`);

  // Gộp các dòng trùng (cùng biến thể + cùng kiểu mua)
  const lineMap = new Map();
  for (const item of body.items) {
    const variantId = v.requireInt(item.variantId, 'Mã biến thể', { min: 1 });
    const quantity = v.requireInt(item.quantity, 'Số lượng', { min: 1, max: MAX_QTY_PER_LINE });
    const subscription = Boolean(item.subscription);
    // Đơn giá khách đang thấy (không bắt buộc): chỉ dùng để phát hiện giá đã đổi, tiền vẫn tính theo CSDL
    const expectedUnitPrice = item.expectedUnitPrice == null || item.expectedUnitPrice === ''
      ? null : v.requireInt(item.expectedUnitPrice, 'Đơn giá', { min: 0 });
    const key = `${variantId}|${subscription}`;
    const prev = lineMap.get(key);
    lineMap.set(key, {
      variantId,
      subscription,
      expectedUnitPrice: prev ? prev.expectedUnitPrice : expectedUnitPrice,
      quantity: (prev ? prev.quantity : 0) + quantity
    });
  }

  const shippingMethod = v.oneOf(body.shippingMethod || 'standard', 'Phương thức giao hàng', Object.keys(pricing.SHOP_RULES.shippingMethods));
  const area = pricing.SHOP_RULES.shippingMethods[shippingMethod].area;
  if (!inArea(customer.city, area)) {
    throw new HttpError(400, `Địa chỉ ngoài ${area.name} không dùng được cách giao này. Vui lòng chọn cách giao khác.`);
  }

  return {
    name,
    phone,
    email: emailRaw ? emailRaw.toLowerCase() : null,
    address,
    deliveryNote: v.optionalText(body.deliveryNote, 'Ghi chú', { max: 500 }),
    shippingMethod,
    paymentMethod: v.oneOf(body.paymentMethod || 'cod', 'Phương thức thanh toán', Object.keys(PAYMENT_LABELS)),
    // Tổng tiền khách đang thấy (không bắt buộc): chỉ dùng để phát hiện số tiền đã đổi, tiền vẫn tính theo CSDL
    expectedTotal: body.expectedTotal == null || body.expectedTotal === ''
      ? null : v.requireInt(body.expectedTotal, 'Tổng tiền', { min: 0 }),
    voucherCode: body.voucherCode ? String(body.voucherCode).trim().toUpperCase().slice(0, 30) : null,
    requestKey,
    lines: [...lineMap.values()]
  };
}

/**
 * Dấu vân tay nội dung một lần đặt: người nhận, SĐT, email, địa chỉ, ghi chú, cách giao, cách thanh toán,
 * mã giảm giá và các dòng hàng (không tính đơn giá và tổng tiền khách thấy, vì tiền do máy chủ tính).
 */
function requestHash(input) {
  const lines = input.lines
    .map((l) => [l.variantId, l.subscription ? 1 : 0, l.quantity])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const data = [input.name, input.phone, input.email, input.address, input.deliveryNote,
    input.shippingMethod, input.paymentMethod, input.voucherCode, lines];
  return crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');
}

/**
 * Tạo đơn trong MỘT transaction:
 *  1. Ghi dòng đơn (kèm requestKey) trước tiên: lần gửi trùng khóa tới cùng lúc phải chờ ở khóa duy nhất
 *     cho tới khi lần đầu xong, nên không đụng tới kho hay mã giảm giá.
 *  2. Khóa các dòng biến thể (SELECT ... FOR UPDATE) để hai người đặt cùng lúc không trừ kho âm.
 *  3. Kiểm tra còn bán, còn đủ hàng.
 *  4. Tính tiền bằng giá trong CSDL (không dùng giá trình duyệt gửi).
 *  5. Kiểm tra voucher, ghi tiền vào đơn, chi tiết đơn, trừ kho, ghi nhật ký kho và lịch sử trạng thái.
 * Gửi lại cùng requestKey (bấm hai lần, mạng chập chờn) với cùng nội dung thì trả về đơn đã tạo, kèm duplicate = true.
 * Cùng khóa nhưng nội dung đã đổi thì báo 409 ORDER_ALREADY_PLACED kèm mã đơn trước, không tạo đơn mới.
 */
async function createOrder(body, user) {
  const input = parseOrderInput(body);
  input.requestHash = input.requestKey ? requestHash(input) : null;

  const findByKey = async () => {
    const rows = await db.query('SELECT order_code, request_hash FROM orders WHERE request_key = ?', [input.requestKey]);
    if (!rows.length) return null;
    if (rows[0].request_hash !== input.requestHash) {
      // Chỉ trả mã đơn: người gửi đúng khóa này là người đã đặt đơn trước, xem chi tiết vẫn phải tra bằng mã + SĐT
      throw new HttpError(409,
        `Lần bấm đặt hàng trước đã tạo đơn ${rows[0].order_code} với thông tin cũ. Đơn với thông tin mới chưa được tạo.`,
        { code: 'ORDER_ALREADY_PLACED', orderCode: rows[0].order_code });
    }
    return { ...(await getOrderByCode(rows[0].order_code)), duplicate: true };
  };
  if (input.requestKey) {
    const existing = await findByKey();
    if (existing) return existing;
  }

  try {
    return await insertOrder(input, user);
  } catch (err) {
    // Hai lần gửi cùng khóa tới gần như cùng lúc: lần sau chờ ở khóa duy nhất của orders.request_key, lần đầu
    // commit thì nó nhận ER_DUP_ENTRY (giao dịch của nó đã hoàn tác, chưa đụng kho hay mã giảm giá)
    if (input.requestKey && err.code === 'ER_DUP_ENTRY' && /request_key/.test(err.message)) {
      const existing = await findByKey();
      if (existing) return existing;
    }
    throw err;
  }
}

async function insertOrder(input, user) {
  return db.withTransaction(async (tx) => {
    // Mã đơn ngẫu nhiên, thử lại nếu trùng (rất hiếm)
    let orderCode = null;
    for (let attempt = 0; attempt < 5 && !orderCode; attempt += 1) {
      const candidate = generateOrderCode();
      const exists = await tx.query('SELECT id FROM orders WHERE order_code = ?', [candidate]);
      if (!exists.length) orderCode = candidate;
    }
    if (!orderCode) throw new HttpError(500, 'Không tạo được mã đơn, vui lòng thử lại.');

    // Ghi dòng đơn trước (tiền ghi sau khi tính xong, cùng giao dịch nên nơi khác không thấy số 0).
    // Lần gửi trùng requestKey tới cùng lúc sẽ chờ ở đây rồi nhận ER_DUP_ENTRY khi lần đầu commit.
    const result = await tx.query(
      `INSERT INTO orders (order_code, request_key, request_hash, user_id, customer_name, phone, customer_email, address,
         delivery_note, shipping_method, payment_method, subtotal, total)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0)`,
      [orderCode, input.requestKey, input.requestHash, user ? user.id : null, input.name, input.phone, input.email,
        input.address, input.deliveryNote, input.shippingMethod, input.paymentMethod]
    );
    const orderId = result.insertId;

    const variantIds = [...new Set(input.lines.map((l) => l.variantId))];
    const variantRows = await tx.query(
      `SELECT v.id, v.label, v.price, v.cost_price, v.stock, v.is_active, p.id AS product_id, p.code, p.name,
         p.is_active AS product_active, p.category_id
       FROM product_variants v JOIN products p ON p.id = v.product_id
       WHERE v.id IN (?) FOR UPDATE`,
      [variantIds]
    );
    const variants = new Map(variantRows.map((r) => [r.id, r]));

    // Danh mục của các món: đọc bằng câu riêng, không khóa, để các đơn cùng danh mục không phải chờ nhau
    const categoryIds = [...new Set(variantRows.map((r) => r.category_id))];
    const categories = new Map((categoryIds.length
      ? await tx.query('SELECT id, is_food, is_active FROM categories WHERE id IN (?)', [categoryIds])
      : []).map((c) => [c.id, c]));

    // Tổng số lượng cần cho mỗi biến thể (mua lẻ + định kỳ cộng lại)
    const needed = new Map();
    for (const line of input.lines) needed.set(line.variantId, (needed.get(line.variantId) || 0) + line.quantity);

    // Hàng đã quá hạn dùng còn trong kho thì không bán
    const today = stock.todayVN();
    const expired = await stock.expiredQtyByVariant(tx, variantIds, { today, forUpdate: true });
    for (const [variantId, qty] of needed) {
      const row = variants.get(variantId);
      // Ẩn quy cách, sản phẩm hay cả danh mục đều là ngừng bán, giống điều kiện hiện món ở catalog.js
      if (!row || !row.is_active || !row.product_active || !categories.get(row.category_id).is_active) {
        throw new HttpError(409, 'Có sản phẩm trong giỏ đã ngừng bán. Vui lòng xóa khỏi giỏ và thử lại.');
      }
      const sellable = Math.max(0, row.stock - (expired.get(variantId) || 0));
      if (sellable < qty) {
        throw new HttpError(409, `"${row.name} – ${row.label}" chỉ còn ${sellable} sản phẩm.`);
      }
    }

    // Giao định kỳ chỉ có cho đồ ăn (giao diện cũng chỉ hiện lựa chọn này ở món thuộc nhóm đồ ăn).
    for (const line of input.lines) {
      const row = variants.get(line.variantId);
      if (line.subscription && !categories.get(row.category_id).is_food) {
        throw new HttpError(400, `"${row.name}" không có lựa chọn giao định kỳ. Vui lòng xóa món khỏi giỏ rồi thêm lại.`);
      }
    }

    const pricedLines = input.lines.map((line) => {
      const row = variants.get(line.variantId);
      return { ...line, row, unitPrice: pricing.unitPriceFor(row.price, line.subscription) };
    });

    // Giá đã đổi so với lúc khách xem: không tạo đơn, trả giá mới để khách xem lại rồi đặt lần nữa
    const priceChanges = pricedLines
      .filter((l) => l.expectedUnitPrice != null && l.expectedUnitPrice !== l.unitPrice)
      .map((l) => ({
        variantId: l.variantId,
        subscription: l.subscription,
        name: l.row.name,
        label: l.row.label,
        oldPrice: l.expectedUnitPrice,
        newPrice: l.unitPrice
      }));
    if (priceChanges.length) {
      throw new HttpError(409, 'Giá một số sản phẩm đã thay đổi. Vui lòng xem lại tổng tiền rồi bấm đặt hàng lần nữa.',
        { code: 'PRICE_CHANGED', priceChanges });
    }
    const subtotal = pricedLines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);

    let voucher = null;
    if (input.voucherCode) {
      const rows = await tx.query('SELECT * FROM vouchers WHERE code = ? FOR UPDATE', [input.voucherCode]);
      const check = pricing.checkVoucher(rows[0], subtotal);
      if (!check.ok) throw new HttpError(400, check.message);
      voucher = rows[0];
    }

    const totals = pricing.computeTotals(pricedLines, voucher, input.shippingMethod);
    // Giá từng món không đổi nhưng tổng vẫn khác số khách thấy (vd mã giảm giá vừa bị sửa): không tạo đơn,
    // trả số tiền và quy tắc mã mới để khách xem lại rồi đặt lần nữa
    if (input.expectedTotal != null && input.expectedTotal !== totals.total) {
      const vnd = (n) => `${n.toLocaleString('vi-VN')}đ`;
      throw new HttpError(409,
        `Tổng tiền đã thay đổi từ ${vnd(input.expectedTotal)} thành ${vnd(totals.total)}. Vui lòng xem lại rồi bấm "Đặt hàng" lần nữa để xác nhận.`,
        { code: 'TOTAL_CHANGED', oldTotal: input.expectedTotal, newTotal: totals.total, voucher: voucher ? pricing.voucherRule(voucher) : null });
    }
    await tx.query(
      `UPDATE orders SET shipping_method = ?, voucher_code = ?, subtotal = ?, discount = ?, shipping_fee = ?, total = ?
       WHERE id = ?`,
      [totals.shippingMethod, voucher ? voucher.code : null, totals.subtotal, totals.discount, totals.shippingFee,
        totals.total, orderId]
    );

    for (const line of pricedLines) {
      await tx.query(
        `INSERT INTO order_items (order_id, product_id, variant_id, product_code, product_name, variant_label,
           unit_price, unit_cost, quantity, subscription, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [orderId, line.row.product_id, line.variantId, line.row.code, line.row.name, line.row.label,
          line.unitPrice, line.row.cost_price, line.quantity, line.subscription ? 1 : 0, line.unitPrice * line.quantity]
      );
    }

    for (const [variantId, qty] of needed) {
      await stock.allocateForOrder(tx, orderId, variantId, qty, today);
      await tx.query('UPDATE product_variants SET stock = stock - ? WHERE id = ?', [qty, variantId]);
      await tx.query(
        `INSERT INTO inventory_logs (variant_id, change_qty, stock_after, reason, order_id, user_id)
         VALUES (?, ?, ?, 'order', ?, ?)`,
        [variantId, -qty, variants.get(variantId).stock - qty, orderId, user ? user.id : null]
      );
    }

    if (voucher) await tx.query('UPDATE vouchers SET used_count = used_count + 1 WHERE id = ?', [voucher.id]);
    await tx.query(
      `INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, note)
       VALUES (?, NULL, 'pending', ?, 'Khách đặt hàng')`,
      [orderId, user ? user.id : null]
    );

    return getOrderByCode(orderCode, tx);
  });
}

/** Định dạng đơn hàng trả về trình duyệt (giữ tên trường như frontend đang dùng) */
function toOrderDto(order, items, history) {
  return {
    orderId: order.order_code,
    createdAt: new Date(order.created_at).toISOString(),
    statusCode: order.status,
    status: STATUS_LABELS[order.status],
    paymentStatus: order.payment_status,
    paymentStatusLabel: PAYMENT_STATUS_LABELS[order.payment_status],
    customer: {
      name: order.customer_name,
      phone: order.phone,
      address: order.address,
      paymentCode: order.payment_method,
      paymentMethod: PAYMENT_LABELS[order.payment_method]
    },
    shippingMethod: order.shipping_method,
    shippingLabel: pricing.SHOP_RULES.shippingMethods[order.shipping_method].label,
    deliveryNote: order.delivery_note || '',
    promoCode: order.voucher_code || '',
    items: items.map((it) => ({
      productId: it.product_code,
      variantId: it.variant_id,
      name: it.product_name,
      variantLabel: it.variant_label,
      unitPrice: it.unit_price,
      quantity: it.quantity,
      subscription: Boolean(it.subscription)
    })),
    subtotal: order.subtotal,
    discount: order.discount,
    shippingFee: order.shipping_fee,
    finalTotal: order.total,
    canCancel: order.status === 'pending',
    history: (history || []).map((h) => ({
      status: h.to_status,
      label: STATUS_LABELS[h.to_status],
      note: h.note || '',
      at: new Date(h.created_at).toISOString()
    }))
  };
}

async function getOrderByCode(code, conn = db) {
  const rows = await conn.query('SELECT * FROM orders WHERE order_code = ?', [code]);
  if (!rows.length) return null;
  const items = await conn.query('SELECT * FROM order_items WHERE order_id = ? ORDER BY id', [rows[0].id]);
  const history = await conn.query('SELECT * FROM order_status_history WHERE order_id = ? ORDER BY id', [rows[0].id]);
  return { row: rows[0], items, dto: toOrderDto(rows[0], items, history) };
}

/** Danh sách đơn kèm chi tiết, dùng cho lịch sử đơn của khách */
async function listOrdersForUser(userId) {
  const orders = await db.query('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 100', [userId]);
  if (!orders.length) return [];
  const items = await db.query('SELECT * FROM order_items WHERE order_id IN (?) ORDER BY id', [orders.map((o) => o.id)]);
  return orders.map((o) => toOrderDto(o, items.filter((it) => it.order_id === o.id), []));
}

/**
 * Đổi trạng thái đơn theo đúng quy trình. Hủy đơn thì hoàn lại tồn kho và lượt dùng voucher.
 * @param {string} code mã đơn
 * @param {string} toStatus trạng thái mới
 * @param {{ userId?: number, note?: string, onlyFrom?: string[], onlyFromMessage?: string }} opts
 *   onlyFrom: chỉ đổi khi đơn đang ở một trong các trạng thái này. Kiểm tra SAU khi đã khóa dòng đơn,
 *   nên khách hủy đúng lúc nhân viên xác nhận thì chỉ một bên thành công.
 */
async function changeStatus(code, toStatus, { userId = null, note = null, onlyFrom = null, onlyFromMessage = null } = {}) {
  v.oneOf(toStatus, 'Trạng thái', Object.keys(STATUS_LABELS));
  const updated = await db.withTransaction(async (tx) => {
    const rows = await tx.query('SELECT * FROM orders WHERE order_code = ? FOR UPDATE', [code]);
    if (!rows.length) throw new HttpError(404, 'Không tìm thấy đơn hàng.');
    const order = rows[0];
    if (onlyFrom && !onlyFrom.includes(order.status)) {
      throw new HttpError(409, onlyFromMessage || `Đơn đang ở trạng thái "${STATUS_LABELS[order.status]}".`);
    }
    if (!NEXT_STATUSES[order.status].includes(toStatus)) {
      throw new HttpError(409, `Không thể chuyển đơn từ "${STATUS_LABELS[order.status]}" sang "${STATUS_LABELS[toStatus]}".`);
    }

    await tx.query('UPDATE orders SET status = ? WHERE id = ?', [toStatus, order.id]);

    if (toStatus === 'completed' && order.payment_method === 'cod') {
      // Giao COD thành công nghĩa là shipper đã thu tiền. Đơn đã ghi hoàn tiền thì giữ nguyên
      await tx.query("UPDATE orders SET payment_status = 'paid' WHERE id = ? AND payment_status = 'unpaid'", [order.id]);
    }

    if (toStatus === 'cancelled') {
      const items = await tx.query(
        'SELECT variant_id, SUM(quantity) AS qty FROM order_items WHERE order_id = ? AND variant_id IS NOT NULL GROUP BY variant_id',
        [order.id]
      );
      for (const it of items) {
        await tx.query('UPDATE product_variants SET stock = stock + ? WHERE id = ?', [it.qty, it.variant_id]);
        const [after] = await tx.query('SELECT stock FROM product_variants WHERE id = ?', [it.variant_id]);
        await tx.query(
          `INSERT INTO inventory_logs (variant_id, change_qty, stock_after, reason, order_id, user_id, note)
           VALUES (?, ?, ?, 'cancel', ?, ?, 'Hoàn kho do hủy đơn')`,
          [it.variant_id, Number(it.qty), after.stock, order.id, userId]
        );
      }
      await stock.restoreForOrder(tx, order.id);
      if (order.voucher_code) {
        await tx.query('UPDATE vouchers SET used_count = GREATEST(used_count - 1, 0) WHERE code = ?', [order.voucher_code]);
      }
    }

    await tx.query(
      'INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, note) VALUES (?, ?, ?, ?, ?)',
      [order.id, order.status, toStatus, userId, note]
    );
    return getOrderByCode(code, tx);
  });
  // Thư báo khách chạy nền sau khi đã lưu xong; lỗi gửi thư không ảnh hưởng việc đổi trạng thái
  customerMail.onStatusChanged(updated);
  return updated;
}

/**
 * Đổi tình trạng thanh toán. Kiểm tra SAU khi đã khóa dòng đơn, để không lệch khi đơn bị hủy đúng lúc đó.
 *  - "Đã hoàn tiền" chỉ ghi được khi đơn đã thu tiền; đơn đã ghi hoàn thì được sửa lại số tiền, lý do.
 *  - Đơn COD đã hủy không đánh dấu "Đã thanh toán" được (hàng chưa giao thì chưa thu tiền). Đơn chuyển khoản đã hủy
 *    vẫn được: khách chuyển tiền rồi mới hủy thì phải ghi đã nhận tiền trước khi ghi hoàn.
 * @param {string} code mã đơn
 * @param {string} status unpaid | paid | refunded
 * @param {{ userId: number, isAdmin: boolean, refundAmount?: any, refundReason?: any }} opts
 */
async function changePayment(code, status, { userId, isAdmin, refundAmount, refundReason }) {
  v.oneOf(status, 'Trạng thái thanh toán', Object.keys(PAYMENT_STATUS_LABELS));
  await db.withTransaction(async (tx) => {
    const [order] = await tx.query(
      'SELECT id, total, status, payment_method, payment_status FROM orders WHERE order_code = ? FOR UPDATE', [code]);
    if (!order) throw new HttpError(404, 'Không tìm thấy đơn hàng.');
    if (status === 'refunded') {
      if (!isAdmin) throw new HttpError(403, 'Chỉ quản trị viên được ghi hoàn tiền.');
      if (order.payment_status === 'unpaid') {
        throw new HttpError(409, 'Đơn chưa thu tiền nên không ghi hoàn tiền được. Nếu cửa hàng đã nhận tiền, hãy chuyển sang "Đã thanh toán" trước.');
      }
      const amount = Number(refundAmount);
      if (!Number.isInteger(amount) || amount < 1 || amount > order.total) {
        throw new HttpError(400, `Số tiền hoàn phải từ 1đ đến ${order.total.toLocaleString('vi-VN')}đ (tổng tiền đơn).`);
      }
      const reason = v.requireText(refundReason, 'Lý do hoàn tiền', { min: 3, max: 255 });
      await tx.query(
        `UPDATE orders SET payment_status = 'refunded', refund_amount = ?, refund_reason = ?,
           refunded_at = UTC_TIMESTAMP(), refunded_by = ? WHERE id = ?`,
        [amount, reason, userId, order.id]
      );
      return;
    }
    if (order.payment_status === 'refunded' && !isAdmin) throw new HttpError(403, 'Chỉ quản trị viên được bỏ trạng thái đã hoàn tiền.');
    if (status === 'paid' && order.status === 'cancelled' && order.payment_method === 'cod') {
      throw new HttpError(409, 'Đơn COD đã hủy, chưa giao hàng nên không đánh dấu "Đã thanh toán" được.');
    }
    await tx.query(
      `UPDATE orders SET payment_status = ?, refund_amount = NULL, refund_reason = NULL, refunded_at = NULL, refunded_by = NULL
       WHERE id = ?`,
      [status, order.id]
    );
  });
}

/** Trong các mã đơn đưa vào, những đơn thanh toán chuyển khoản mà cửa hàng chưa ghi nhận đã nhận tiền */
async function unpaidTransferCodes(codes) {
  if (!codes.length) return [];
  const rows = await db.query(
    `SELECT order_code FROM orders WHERE order_code IN (?) AND payment_method IN (?) AND payment_status = 'unpaid' ORDER BY id`,
    [codes, TRANSFER_METHODS]
  );
  return rows.map((r) => r.order_code);
}

module.exports = {
  STATUS_LABELS,
  NEXT_STATUSES,
  PAYMENT_LABELS,
  PAYMENT_STATUS_LABELS,
  generateOrderCode,
  parseOrderInput,
  createOrder,
  getOrderByCode,
  listOrdersForUser,
  changeStatus,
  changePayment,
  unpaidTransferCodes,
  toOrderDto
};
