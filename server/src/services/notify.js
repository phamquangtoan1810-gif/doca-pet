/**
 * Báo đơn mới cho cửa hàng qua email.
 * Người nhận: ORDER_NOTIFY_EMAILS trong .env (nhiều địa chỉ cách nhau bằng dấu phẩy).
 *
 * Gửi sau khi đơn đã lưu xong và chạy nền: khách không phải chờ, gửi thư lỗi cũng không làm hỏng đơn.
 * Nếu thư không tới, nhân viên vẫn thấy đơn trong trang quản trị như trước.
 */
'use strict';

const config = require('../config');
const mailer = require('./mailer');

function isEnabled() {
  return config.mail.orderNotifyTo.length > 0 && mailer.isConfigured();
}

const vnd = (n) => `${Number(n || 0).toLocaleString('vi-VN')}đ`;

function escapeHtml(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Một dòng chữ, bỏ ký tự điều khiển (xuống dòng...) để không chèn được thêm tiêu đề thư */
function oneLine(text, max = 80) {
  const s = String(text == null ? '' : text).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

function vnTime(iso) {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false
  }).format(new Date(iso));
}

function adminLink(code) {
  const base = config.siteUrl || `http://localhost:${config.port}`;
  return `${base}/admin/#orders?q=${encodeURIComponent(code)}`;
}

/** Tạo nội dung thư từ đơn hàng (dạng orders.toOrderDto). Tách riêng để kiểm thử. */
function buildNewOrderEmail(order) {
  const c = order.customer;
  const link = adminLink(order.orderId);
  const lines = order.items.map((it) => ({
    name: `${it.name} (${it.variantLabel})${it.subscription ? ' · giao định kỳ' : ''}`,
    qty: it.quantity,
    total: it.unitPrice * it.quantity
  }));
  const money = [
    ['Tạm tính', vnd(order.subtotal)],
    ...(order.discount > 0 ? [[`Giảm giá${order.promoCode ? ` (${order.promoCode})` : ''}`, `-${vnd(order.discount)}`]] : []),
    [order.shippingLabel, order.shippingFee === 0 ? 'Miễn phí' : vnd(order.shippingFee)],
    ['Tổng cộng', vnd(order.finalTotal)]
  ];
  const info = [
    ['Mã đơn', order.orderId],
    ['Thời gian đặt', vnTime(order.createdAt)],
    ['Khách hàng', `${c.name} · ${c.phone}`],
    ['Địa chỉ', c.address],
    ['Giao hàng', order.shippingLabel],
    ['Thanh toán', c.paymentMethod],
    ...(order.deliveryNote ? [['Ghi chú của khách', order.deliveryNote]] : [])
  ];

  const subject = oneLine(`Đơn mới ${order.orderId} · ${vnd(order.finalTotal)} · ${oneLine(c.name, 40)}`, 120);

  const text = [
    'Có đơn hàng mới trên website DOCA PET.',
    '',
    ...info.map(([k, v]) => `${k}: ${v}`),
    '',
    'Món đã đặt:',
    ...lines.map((l) => `- ${l.name} × ${l.qty} = ${vnd(l.total)}`),
    '',
    ...money.map(([k, v]) => `${k}: ${v}`),
    '',
    `Xử lý đơn: ${link}`
  ].join('\n');

  const td = 'padding:6px 10px;border-bottom:1px solid #E6E0D6;vertical-align:top';
  const html = `<!DOCTYPE html><html lang="vi"><body style="margin:0;padding:16px;background:#FAF7F2;font-family:Arial,sans-serif;color:#1F2421;font-size:14px;line-height:1.5">
<div style="max-width:600px;margin:0 auto;background:#fff;border:1px solid #E6E0D6;border-radius:6px;padding:20px">
<p style="margin:0 0 4px;font-size:18px;font-weight:bold;color:#2D4A3E">Đơn mới ${escapeHtml(order.orderId)}</p>
<p style="margin:0 0 16px;color:#5C6660">Có đơn hàng mới trên website DOCA PET.</p>
<table style="width:100%;border-collapse:collapse;margin-bottom:16px">
${info.map(([k, v]) => `<tr><td style="${td};color:#5C6660;width:140px">${escapeHtml(k)}</td><td style="${td}">${escapeHtml(v)}</td></tr>`).join('\n')}
</table>
<table style="width:100%;border-collapse:collapse;margin-bottom:16px">
<tr><th style="${td};text-align:left">Món</th><th style="${td};text-align:right">SL</th><th style="${td};text-align:right">Thành tiền</th></tr>
${lines.map((l) => `<tr><td style="${td}">${escapeHtml(l.name)}</td><td style="${td};text-align:right">${l.qty}</td><td style="${td};text-align:right;white-space:nowrap">${escapeHtml(vnd(l.total))}</td></tr>`).join('\n')}
${money.map(([k, v], i) => `<tr><td colspan="2" style="${td};text-align:right${i === money.length - 1 ? ';font-weight:bold' : ''}">${escapeHtml(k)}</td><td style="${td};text-align:right;white-space:nowrap${i === money.length - 1 ? ';font-weight:bold' : ''}">${escapeHtml(v)}</td></tr>`).join('\n')}
</table>
<p style="margin:0"><a href="${escapeHtml(link)}" style="display:inline-block;background:#2D4A3E;color:#fff;text-decoration:none;padding:10px 18px;border-radius:6px;font-weight:bold">Mở đơn trong trang quản trị</a></p>
</div></body></html>`;

  return { to: config.mail.orderNotifyTo.join(', '), subject, text, html };
}

async function notifyNewOrder(order) {
  if (!isEnabled()) return { skipped: true };
  return mailer.send(buildNewOrderEmail(order));
}

/** Gọi sau khi tạo đơn xong. Không chờ, không ném lỗi ra ngoài. */
function onOrderCreated(order) {
  if (!isEnabled()) return;
  setImmediate(() => {
    notifyNewOrder(order).catch((err) => {
      console.error(`Không gửi được email báo đơn mới ${order.orderId}: ${err.message}`);
    });
  });
}

module.exports = { isEnabled, buildNewOrderEmail, notifyNewOrder, onOrderCreated, adminLink, escapeHtml, oneLine, vnd, vnTime };
