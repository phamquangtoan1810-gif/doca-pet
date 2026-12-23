/**
 * Báo cáo doanh thu theo khoảng ngày và xuất CSV.
 *
 * Quy ước (giống trang Tổng quan):
 *  - Ngày tính theo giờ Việt Nam (UTC+7) và theo NGÀY ĐẶT ĐƠN.
 *  - Doanh thu = tổng tiền khách phải trả (`total`) của các đơn KHÔNG bị hủy,
 *    gồm cả đơn đang xử lý. Cột "Đã giao xong" chỉ tính đơn ở trạng thái completed.
 */
'use strict';

const db = require('../db');
const orders = require('./orders');
const { HttpError } = require('../utils/http-error');

const SHOP_TZ = '+07:00';
const TZ_OFFSET_MS = 7 * 3600 * 1000;
const DAY_MS = 86400 * 1000;
const MAX_DAYS = 366;

/** 'YYYY-MM-DD' → số ms UTC của 0h ngày đó theo lịch (chưa tính múi giờ); sai định dạng/ngày không có thật → null */
function parseDay(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(text || ''));
  if (!m) return null;
  const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  // 2026-02-30 sẽ bị Date đẩy sang tháng 3 → coi là sai
  return new Date(ms).toISOString().slice(0, 10) === text ? ms : null;
}

function dayKey(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Ngày hôm nay theo giờ Việt Nam */
function todayVN(now = Date.now()) {
  return dayKey(now + TZ_OFFSET_MS);
}

/** ms → 'YYYY-MM-DD HH:MM:SS' để so sánh với cột DATETIME (lưu UTC) */
function sqlUtc(ms) {
  return new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
}

/**
 * Kiểm tra khoảng ngày từ query (?from=YYYY-MM-DD&to=YYYY-MM-DD).
 * Trả về mốc UTC [start, end) tương ứng 0h ngày `from` đến 0h ngày sau `to`, giờ Việt Nam.
 */
function parseRange(query) {
  const fromMs = parseDay(query.from);
  const toMs = parseDay(query.to);
  if (fromMs === null || toMs === null) {
    throw new HttpError(400, 'Ngày bắt đầu và ngày kết thúc phải có dạng YYYY-MM-DD.');
  }
  if (fromMs > toMs) throw new HttpError(400, 'Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.');
  const days = Math.round((toMs - fromMs) / DAY_MS) + 1;
  if (days > MAX_DAYS) throw new HttpError(400, `Mỗi lần xem tối đa ${MAX_DAYS} ngày.`);
  return {
    from: query.from,
    to: query.to,
    days,
    start: sqlUtc(fromMs - TZ_OFFSET_MS),
    end: sqlUtc(toMs + DAY_MS - TZ_OFFSET_MS),
    fromMs
  };
}

const NOT_CANCELLED = (col) => `CASE WHEN status <> 'cancelled' THEN ${col} END`;

async function revenueReport(range) {
  const params = [range.start, range.end];
  const where = 'created_at >= ? AND created_at < ?';

  const [sum] = await db.query(
    `SELECT COUNT(*) AS orders,
            COALESCE(SUM(status = 'cancelled'), 0) AS cancelled,
            COALESCE(SUM(${NOT_CANCELLED('subtotal')}), 0) AS subtotal,
            COALESCE(SUM(${NOT_CANCELLED('discount')}), 0) AS discount,
            COALESCE(SUM(${NOT_CANCELLED('shipping_fee')}), 0) AS shipping,
            COALESCE(SUM(${NOT_CANCELLED('total')}), 0) AS revenue,
            COALESCE(SUM(CASE WHEN status = 'completed' THEN total END), 0) AS completed,
            COALESCE(SUM(CASE WHEN status <> 'cancelled' AND payment_status = 'paid' THEN total END), 0) AS paid
     FROM orders WHERE ${where}`,
    params
  );

  const dailyRows = await db.query(
    `SELECT DATE_FORMAT(CONVERT_TZ(created_at, '+00:00', '${SHOP_TZ}'), '%Y-%m-%d') AS day,
            COUNT(*) AS orders,
            COALESCE(SUM(status = 'cancelled'), 0) AS cancelled,
            COALESCE(SUM(${NOT_CANCELLED('subtotal')}), 0) AS subtotal,
            COALESCE(SUM(${NOT_CANCELLED('discount')}), 0) AS discount,
            COALESCE(SUM(${NOT_CANCELLED('shipping_fee')}), 0) AS shipping,
            COALESCE(SUM(${NOT_CANCELLED('total')}), 0) AS revenue
     FROM orders WHERE ${where} GROUP BY day ORDER BY day`,
    params
  );

  const byPayment = await db.query(
    `SELECT payment_method, COUNT(*) AS orders, COALESCE(SUM(total), 0) AS revenue
     FROM orders WHERE ${where} AND status <> 'cancelled'
     GROUP BY payment_method ORDER BY revenue DESC`,
    params
  );

  const topProducts = await db.query(
    `SELECT oi.product_code, oi.product_name, SUM(oi.quantity) AS quantity, SUM(oi.line_total) AS revenue
     FROM order_items oi JOIN orders o ON o.id = oi.order_id
     WHERE o.status <> 'cancelled' AND o.created_at >= ? AND o.created_at < ?
     GROUP BY oi.product_code, oi.product_name ORDER BY revenue DESC, quantity DESC LIMIT 10`,
    params
  );

  // Điền đủ từng ngày trong kỳ (ngày không có đơn = 0)
  const byDay = {};
  dailyRows.forEach((r) => { byDay[r.day] = r; });
  const daily = [];
  for (let i = 0; i < range.days; i += 1) {
    const day = dayKey(range.fromMs + i * DAY_MS);
    const r = byDay[day] || {};
    daily.push({
      day,
      orders: Number(r.orders || 0),
      cancelled: Number(r.cancelled || 0),
      subtotal: Number(r.subtotal || 0),
      discount: Number(r.discount || 0),
      shipping: Number(r.shipping || 0),
      revenue: Number(r.revenue || 0)
    });
  }

  const orderCount = Number(sum.orders);
  const cancelled = Number(sum.cancelled);
  const revenue = Number(sum.revenue);
  return {
    from: range.from,
    to: range.to,
    days: range.days,
    summary: {
      orders: orderCount,
      cancelled,
      subtotal: Number(sum.subtotal),
      discount: Number(sum.discount),
      shipping: Number(sum.shipping),
      revenue,
      completedRevenue: Number(sum.completed),
      paidRevenue: Number(sum.paid),
      averageOrder: orderCount - cancelled > 0 ? Math.round(revenue / (orderCount - cancelled)) : 0
    },
    daily,
    byPayment: byPayment.map((r) => ({
      method: r.payment_method,
      label: orders.PAYMENT_LABELS[r.payment_method] || r.payment_method,
      orders: Number(r.orders),
      revenue: Number(r.revenue)
    })),
    topProducts: topProducts.map((r) => ({
      code: r.product_code,
      name: r.product_name,
      quantity: Number(r.quantity),
      revenue: Number(r.revenue)
    }))
  };
}

/** Biên lãi gộp dưới mức này thì đánh dấu "lãi thấp" (tạm chọn, chờ cửa hàng xác nhận) */
const LOW_MARGIN = 0.2;

/**
 * Lãi gộp trong kỳ (theo ngày đặt đơn, đơn không bị hủy, giống báo cáo doanh thu).
 *  - Tiền hàng thực thu của mỗi dòng = thành tiền × (tiền hàng − giảm giá) / tiền hàng (chia giảm giá theo tỷ lệ).
 *  - Giá vốn = giá vốn lúc bán × số lượng. Dòng bán khi chưa có giá vốn không tính lãi, báo riêng.
 *  - Không tính phí giao (khoản thu hộ cho đơn vị vận chuyển), chưa trừ chi phí khác.
 *  - Hàng hủy trong kỳ tính theo giá vốn lúc hủy; tiền hoàn cho khách của các đơn trong kỳ trừ riêng.
 */
async function profitReport(range) {
  const params = [range.start, range.end];
  const lineSql = `
    SELECT DATE_FORMAT(CONVERT_TZ(o.created_at, '+00:00', '${SHOP_TZ}'), '%Y-%m-%d') AS day,
           oi.product_code, oi.product_name, c.name AS category,
           oi.quantity, oi.unit_cost,
           oi.line_total * (o.subtotal - o.discount) / o.subtotal AS net
    FROM order_items oi JOIN orders o ON o.id = oi.order_id
    LEFT JOIN products p ON p.id = oi.product_id LEFT JOIN categories c ON c.id = p.category_id
    WHERE o.status <> 'cancelled' AND o.subtotal > 0 AND o.created_at >= ? AND o.created_at < ?`;
  const lines = await db.query(lineSql, params);

  const blank = () => ({ quantity: 0, netSales: 0, costedSales: 0, cogs: 0, uncostedSales: 0 });
  const add = (acc, l) => {
    const net = Number(l.net);
    acc.quantity += Number(l.quantity);
    acc.netSales += net;
    if (l.unit_cost == null) acc.uncostedSales += net;
    else { acc.costedSales += net; acc.cogs += Number(l.unit_cost) * Number(l.quantity); }
    return acc;
  };
  const finish = (acc) => {
    const r = {
      quantity: acc.quantity,
      netSales: Math.round(acc.netSales),
      costedSales: Math.round(acc.costedSales),
      cogs: Math.round(acc.cogs),
      uncostedSales: Math.round(acc.uncostedSales)
    };
    r.grossProfit = r.costedSales - r.cogs;
    r.margin = r.costedSales > 0 ? r.grossProfit / r.costedSales : null;
    return r;
  };

  const total = blank();
  const byDay = new Map();
  const byProduct = new Map();
  const byCategory = new Map();
  for (const l of lines) {
    add(total, l);
    if (!byDay.has(l.day)) byDay.set(l.day, blank());
    add(byDay.get(l.day), l);
    if (!byProduct.has(l.product_code)) byProduct.set(l.product_code, Object.assign(blank(), { name: l.product_name }));
    add(byProduct.get(l.product_code), l);
    const cat = l.category || 'Không rõ danh mục';
    if (!byCategory.has(cat)) byCategory.set(cat, blank());
    add(byCategory.get(cat), l);
  }

  const [disposal] = await db.query(
    `SELECT COALESCE(SUM(CASE WHEN unit_cost IS NOT NULL THEN -change_qty * unit_cost END), 0) AS cost,
            COALESCE(SUM(CASE WHEN unit_cost IS NULL THEN -change_qty END), 0) AS uncosted_qty
     FROM inventory_logs WHERE reason = 'dispose' AND created_at >= ? AND created_at < ?`,
    params
  );
  const [refund] = await db.query(
    `SELECT COALESCE(SUM(refund_amount), 0) AS amount, COUNT(*) AS orders
     FROM orders WHERE payment_status = 'refunded' AND status <> 'cancelled' AND created_at >= ? AND created_at < ?`,
    params
  );

  const summary = finish(total);
  summary.disposalCost = Number(disposal.cost);
  summary.disposalUncostedQty = Number(disposal.uncosted_qty);
  summary.refunds = Number(refund.amount);
  summary.refundOrders = Number(refund.orders);
  summary.profitAfterLosses = summary.grossProfit - summary.disposalCost - summary.refunds;

  const products = [...byProduct.entries()].map(([code, acc]) => {
    const r = finish(acc);
    return { code, name: acc.name, ...r, missingCost: r.uncostedSales > 0, lowMargin: r.margin !== null && r.margin < LOW_MARGIN };
  }).sort((a, b) => b.quantity - a.quantity || b.netSales - a.netSales);

  return {
    from: range.from,
    to: range.to,
    days: range.days,
    lowMargin: LOW_MARGIN,
    summary,
    daily: [...byDay.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([day, acc]) => ({ day, ...finish(acc) })),
    byCategory: [...byCategory.entries()].map(([name, acc]) => ({ name, ...finish(acc) })).sort((a, b) => b.netSales - a.netSales),
    products
  };
}

/** Danh sách đơn trong kỳ (kể cả đơn hủy, có cột trạng thái) cho file CSV */
async function ordersInRange(range) {
  return db.query(
    `SELECT order_code, DATE_FORMAT(CONVERT_TZ(created_at, '+00:00', '${SHOP_TZ}'), '%Y-%m-%d %H:%i') AS placed_at,
            customer_name, phone, status, payment_method, payment_status, voucher_code,
            subtotal, discount, shipping_fee, total
     FROM orders WHERE created_at >= ? AND created_at < ? ORDER BY created_at, id`,
    [range.start, range.end]
  );
}

// ==================== CSV ====================

/**
 * Một ô CSV theo RFC 4180. Chữ bắt đầu bằng = + - @ (hoặc tab/CR) được thêm dấu ' phía trước
 * để Excel không hiểu là công thức (tên khách do người dùng tự nhập).
 * Số giữ nguyên để Excel cộng được.
 */
function csvCell(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return String(value);
  if (value instanceof ExcelText) {
    // ="0908123456": Excel giữ nguyên số 0 ở đầu (mở thẳng file CSV thì Excel coi là số và bỏ số 0)
    return '"=""' + value.text.replace(/"/g, '') + '"""';
  }
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

/** Chuỗi toàn chữ số (số điện thoại) cần Excel hiểu là chữ */
class ExcelText {
  constructor(text) { this.text = String(text == null ? '' : text); }
}

/** BOM để Excel nhận đúng UTF-8 (tiếng Việt có dấu), xuống dòng CRLF */
function toCsv(header, rows) {
  return '﻿' + [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

function dailyCsv(report) {
  const rows = report.daily.map((d) => [d.day, d.orders, d.cancelled, d.subtotal, d.discount, d.shipping, d.revenue]);
  const s = report.summary;
  rows.push(['Tổng', s.orders, s.cancelled, s.subtotal, s.discount, s.shipping, s.revenue]);
  return toCsv(
    ['Ngày', 'Số đơn', 'Đơn hủy', 'Tiền hàng (đ)', 'Giảm giá (đ)', 'Phí giao (đ)', 'Doanh thu (đ)'],
    rows
  );
}

function ordersCsv(list) {
  return toCsv(
    ['Mã đơn', 'Thời gian đặt', 'Khách hàng', 'Số điện thoại', 'Trạng thái', 'Thanh toán', 'Tình trạng thanh toán',
      'Mã giảm giá', 'Tiền hàng (đ)', 'Giảm giá (đ)', 'Phí giao (đ)', 'Tổng (đ)'],
    list.map((o) => [
      o.order_code, o.placed_at, o.customer_name, /^\+?\d+$/.test(o.phone) ? new ExcelText(o.phone) : o.phone,
      orders.STATUS_LABELS[o.status] || o.status,
      orders.PAYMENT_LABELS[o.payment_method] || o.payment_method,
      orders.PAYMENT_STATUS_LABELS[o.payment_status] || o.payment_status,
      o.voucher_code || '',
      Number(o.subtotal), Number(o.discount), Number(o.shipping_fee), Number(o.total)
    ])
  );
}

module.exports = { LOW_MARGIN, profitReport, ExcelText, MAX_DAYS, parseDay, parseRange, todayVN, revenueReport, ordersInRange, csvCell, toCsv, dailyCsv, ordersCsv };
