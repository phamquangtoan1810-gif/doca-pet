/**
 * Lô hàng, hạn dùng và hàng hủy.
 *
 * Quy ước:
 *  - product_variants.stock vẫn là tổng số đang có trong kho (kể cả hàng đã quá hạn chưa hủy).
 *  - stock_batches: mỗi lần nhập có hạn dùng là một lô; qty_left là số còn lại của lô.
 *    Tổng qty_left của một quy cách luôn ≤ stock. Phần chênh là hàng "chưa gán lô"
 *    (hàng nhập trước khi có lô, hoặc đồ dùng không có hạn dùng).
 *  - Hàng đã quá hạn (expires_on < hôm nay, giờ Việt Nam) không được bán: số khách thấy là stock − phần quá hạn.
 *  - Bán hàng lấy lô hạn gần nhất trước (FEFO), bỏ qua lô quá hạn, hết lô mới lấy phần chưa gán lô.
 *    order_batch_items ghi đơn nào lấy bao nhiêu từ lô nào, để hủy đơn thì trả đúng lô
 *    và để truy được lô đã giao cho khách nào.
 *  - Hàng hủy (hết hạn, hỏng, lỗi chất lượng...) ghi vào inventory_logs với reason = 'dispose'.
 */
'use strict';

const { HttpError } = require('../utils/http-error');
// Không nạp reports.js ở đây: reports → orders → stock sẽ thành vòng phụ thuộc
const TZ_OFFSET_MS = 7 * 3600 * 1000;
/** Hôm nay theo giờ Việt Nam, dạng 'YYYY-MM-DD' */
function todayVN(now = Date.now()) {
  return new Date(now + TZ_OFFSET_MS).toISOString().slice(0, 10);
}

/** Số ngày trước hạn dùng thì báo "sắp hết hạn" */
const EXPIRY_WARN_DAYS = 7;

// Lý do chọn được khi ghi hủy hàng
const DISPOSE_REASONS = {
  expired: 'Hết hạn',
  damaged: 'Hỏng bao bì, rách túi',
  quality: 'Lỗi chất lượng',
  other: 'Lý do khác'
};

// Tên hiển thị, gồm cả lý do cũ không còn chọn được (thời bán đồ ăn tươi) để bản ghi cũ vẫn hiện đúng tên
const DISPOSE_REASON_LABELS = {
  ...DISPOSE_REASONS,
  thawed: 'Mất lạnh, rã đông'
};

/** 'YYYY-MM-DD' cộng thêm số ngày */
function addDays(day, n) {
  const d = new Date(day + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Chuỗi ngày từ CSDL (DATE có thể về dạng Date hoặc chuỗi) → 'YYYY-MM-DD' */
function dayOf(value) {
  if (!value) return null;
  // db.js đặt timezone 'Z': cột DATE được đọc thành Date lúc 00:00 UTC của đúng ngày đó
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

/** Trạng thái hạn dùng của một lô so với hôm nay */
function expiryState(expiresOn, today = todayVN()) {
  if (expiresOn < today) return 'expired';
  if (expiresOn <= addDays(today, EXPIRY_WARN_DAYS)) return 'soon';
  return 'ok';
}

/** Số đang quá hạn (chưa hủy) của từng quy cách. forUpdate: khóa các lô để trừ kho an toàn */
async function expiredQtyByVariant(conn, variantIds, { today = todayVN(), forUpdate = false } = {}) {
  const map = new Map();
  if (!variantIds.length) return map;
  const rows = await conn.query(
    `SELECT variant_id, SUM(qty_left) AS qty FROM stock_batches
     WHERE variant_id IN (?) AND qty_left > 0 AND expires_on < ? GROUP BY variant_id${forUpdate ? ' FOR UPDATE' : ''}`,
    [variantIds, today]
  );
  for (const r of rows) map.set(r.variant_id, Number(r.qty));
  return map;
}

/**
 * Trừ lô cho một dòng bán hàng: lô còn hạn, hạn gần nhất trước. Thiếu thì phần còn lại lấy từ hàng chưa gán lô
 * (đã kiểm tra đủ hàng bán được ở bước trước). Gọi trong transaction đã khóa dòng product_variants.
 */
async function allocateForOrder(tx, orderId, variantId, qty, today = todayVN()) {
  let need = qty;
  const batches = await tx.query(
    `SELECT id, qty_left FROM stock_batches
     WHERE variant_id = ? AND qty_left > 0 AND expires_on >= ?
     ORDER BY expires_on, id FOR UPDATE`,
    [variantId, today]
  );
  for (const b of batches) {
    if (need <= 0) break;
    const take = Math.min(need, b.qty_left);
    await tx.query('UPDATE stock_batches SET qty_left = qty_left - ? WHERE id = ?', [take, b.id]);
    await tx.query(
      'INSERT INTO order_batch_items (order_id, batch_id, variant_id, qty) VALUES (?, ?, ?, ?)',
      [orderId, b.id, variantId, take]
    );
    need -= take;
  }
}

/** Hủy đơn: trả số đã lấy về đúng lô cũ */
async function restoreForOrder(tx, orderId) {
  const rows = await tx.query('SELECT batch_id, qty FROM order_batch_items WHERE order_id = ? FOR UPDATE', [orderId]);
  for (const r of rows) {
    await tx.query('UPDATE stock_batches SET qty_left = qty_left + ? WHERE id = ?', [r.qty, r.batch_id]);
  }
  await tx.query('DELETE FROM order_batch_items WHERE order_id = ?', [orderId]);
}

/**
 * Giảm kho không theo lô cụ thể (kiểm kê thấy thiếu, hủy hàng chưa gán lô):
 * lấy phần chưa gán lô trước; còn thiếu thì trừ các lô, lô quá hạn rồi đến hạn gần nhất,
 * để tổng các lô không vượt quá tồn kho.
 */
async function reduceUnassigned(tx, variantId, qty, stockBefore) {
  const [sum] = await tx.query('SELECT COALESCE(SUM(qty_left), 0) AS q FROM stock_batches WHERE variant_id = ? FOR UPDATE', [variantId]);
  const unassigned = stockBefore - Number(sum.q);
  let need = qty - Math.max(0, unassigned);
  if (need <= 0) return;
  const batches = await tx.query(
    'SELECT id, qty_left FROM stock_batches WHERE variant_id = ? AND qty_left > 0 ORDER BY expires_on, id FOR UPDATE',
    [variantId]
  );
  for (const b of batches) {
    if (need <= 0) break;
    const take = Math.min(need, b.qty_left);
    await tx.query('UPDATE stock_batches SET qty_left = qty_left - ? WHERE id = ?', [take, b.id]);
    need -= take;
  }
}

/** Kiểm tra dữ liệu lô khi nhập kho. Trả null nếu không nhập hạn dùng (hàng không theo lô). */
function parseBatchInput(body, today = todayVN()) {
  const expiresOn = body.expiresOn ? String(body.expiresOn).trim() : '';
  const producedOn = body.producedOn ? String(body.producedOn).trim() : '';
  const batchCode = body.batchCode ? String(body.batchCode).trim() : '';
  if (!expiresOn) {
    if (producedOn || batchCode) throw new HttpError(400, 'Nhập hạn dùng cho lô hàng.');
    return null;
  }
  const isDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().startsWith(s);
  if (!isDay(expiresOn)) throw new HttpError(400, 'Hạn dùng không hợp lệ.');
  if (producedOn && !isDay(producedOn)) throw new HttpError(400, 'Ngày sản xuất không hợp lệ.');
  if (producedOn && producedOn > expiresOn) throw new HttpError(400, 'Ngày sản xuất phải trước hạn dùng.');
  if (producedOn && producedOn > today) throw new HttpError(400, 'Ngày sản xuất không được sau hôm nay.');
  if (expiresOn < today) throw new HttpError(400, 'Hạn dùng đã qua, không nhập lô này vào kho bán.');
  if (batchCode.length > 40) throw new HttpError(400, 'Mã lô tối đa 40 ký tự.');
  return { expiresOn, producedOn: producedOn || null, batchCode: batchCode || null };
}

/** Hủy một phần hoặc toàn bộ lô. Trả tồn kho mới của quy cách. */
async function disposeBatch(tx, batchId, { qty, reason, note, userId }) {
  // Khóa quy cách trước rồi mới khóa lô, cùng thứ tự với lúc đặt hàng, để hai bên không khóa chéo nhau (deadlock).
  // Đọc trước không khóa để biết lô thuộc quy cách nào (quy cách của lô không bao giờ đổi).
  const [found] = await tx.query('SELECT variant_id FROM stock_batches WHERE id = ?', [batchId]);
  if (!found) throw new HttpError(404, 'Không tìm thấy lô hàng.');
  const [variant] = await tx.query('SELECT stock, cost_price FROM product_variants WHERE id = ? FOR UPDATE', [found.variant_id]);
  const [batch] = await tx.query('SELECT * FROM stock_batches WHERE id = ? FOR UPDATE', [batchId]);
  if (!variant || !batch) throw new HttpError(404, 'Không tìm thấy lô hàng.');
  if (qty > batch.qty_left) throw new HttpError(400, `Lô này chỉ còn ${batch.qty_left}, không hủy ${qty} được.`);
  const next = variant.stock - qty;
  await tx.query('UPDATE stock_batches SET qty_left = qty_left - ? WHERE id = ?', [qty, batchId]);
  await tx.query('UPDATE product_variants SET stock = ? WHERE id = ?', [next, batch.variant_id]);
  await tx.query(
    `INSERT INTO inventory_logs (variant_id, change_qty, stock_after, reason, dispose_reason, batch_id, unit_cost, user_id, note)
     VALUES (?, ?, ?, 'dispose', ?, ?, ?, ?, ?)`,
    [batch.variant_id, -qty, next, reason, batchId, batch.unit_cost != null ? batch.unit_cost : variant.cost_price, userId, note]
  );
  return next;
}

/**
 * Giá vốn bình quân gia quyền sau khi nhập thêm hàng.
 * Chưa có giá vốn cũ, hoặc kho đang trống, thì lấy luôn giá nhập mới. Không ghi giá nhập thì giữ giá vốn cũ.
 * @param {number|null} oldCost giá vốn hiện tại
 * @param {number} oldQty tồn kho trước khi nhập
 * @param {number|null} unitCost giá nhập 1 sản phẩm của lần nhập này
 * @param {number} qty số lượng nhập
 */
function averageCost(oldCost, oldQty, unitCost, qty) {
  if (unitCost == null) return oldCost == null ? null : oldCost;
  if (oldCost == null || oldQty <= 0) return unitCost;
  return Math.round((oldCost * oldQty + unitCost * qty) / (oldQty + qty));
}

/** Giá nhập gửi lên ('' hoặc không gửi = không ghi giá) */
function parseUnitCost(value) {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 100000000) {
    throw new HttpError(400, 'Giá nhập phải là số nguyên từ 0 đến 100.000.000đ.');
  }
  return n;
}

module.exports = {
  averageCost,
  parseUnitCost,
  EXPIRY_WARN_DAYS,
  DISPOSE_REASONS,
  DISPOSE_REASON_LABELS,
  todayVN,
  addDays,
  dayOf,
  expiryState,
  expiredQtyByVariant,
  allocateForOrder,
  restoreForOrder,
  reduceUnassigned,
  parseBatchInput,
  disposeBatch
};
