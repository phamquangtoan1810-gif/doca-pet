/**
 * Thư báo trạng thái đơn cho khách: đã nhận đơn, đã xác nhận, đang giao, đã giao, đã hủy.
 * "Đang chuẩn bị hàng" không gửi thư để khách không nhận quá nhiều thư cho một đơn.
 *
 * Chỉ gửi khi khách có nhập email lúc đặt hàng, đã cấu hình SMTP, và CUSTOMER_ORDER_EMAILS khác false.
 * Gửi sau khi đơn đã lưu xong và chạy nền: lỗi gửi thư chỉ ghi nhật ký, không làm hỏng đơn.
 *
 * Thư không ghi địa chỉ và số điện thoại: nếu khách gõ nhầm email thì người lạ nhận thư
 * cũng không biết nhà khách ở đâu. Khách xem đủ thông tin ở trang tra cứu đơn.
 */
'use strict';

const config = require('../config');
const mailer = require('./mailer');
const pricing = require('./pricing');
const { escapeHtml, oneLine, vnd, vnTime } = require('./notify');
const delivery = require('../../../public/js/delivery');

// Trạng thái có gửi thư → tiêu đề và câu mở đầu
const KINDS = {
  pending: {
    title: 'DOCA PET đã nhận đơn',
    lead: 'Cảm ơn bạn đã đặt hàng. Đơn đang chờ cửa hàng xác nhận.'
  },
  confirmed: {
    title: 'Đơn đã được xác nhận',
    lead: 'Cửa hàng đã xác nhận đơn của bạn và sẽ chuẩn bị hàng.'
  },
  shipping: {
    title: 'Đơn đang được giao',
    lead: 'Đơn của bạn đã rời cửa hàng và đang trên đường giao.'
  },
  completed: {
    title: 'Đơn đã giao thành công',
    lead: 'Đơn của bạn đã được giao. Cảm ơn bạn đã mua hàng tại DOCA PET.'
  },
  cancelled: {
    title: 'Đơn đã bị hủy',
    lead: 'Đơn của bạn đã bị hủy.'
  }
};

function isEnabled() {
  return config.mail.customerUpdates && mailer.isConfigured();
}

/** Đường dẫn trang tra cứu đơn. Chưa khai báo SITE_URL thì không gắn link (tránh gửi link localhost cho khách). */
function trackingLink(code, baseUrl = config.siteUrl) {
  return baseUrl ? `${baseUrl}/tracking.html?code=${encodeURIComponent(code)}` : null;
}

function contactLine() {
  const shop = config.shop;
  const parts = [];
  if (shop.hotline) parts.push(`hotline ${shop.hotline}`);
  if (shop.email) parts.push(`email ${shop.email}`);
  return parts.length ? `Cần hỗ trợ, bạn liên hệ cửa hàng qua ${parts.join(' hoặc ')}.` : 'Cần hỗ trợ, bạn trả lời thư này hoặc liên hệ cửa hàng qua trang Liên hệ trên website.';
}

/** Câu riêng theo trạng thái (thanh toán, ngày nhận dự kiến) */
function extraLines(status, order, row, now) {
  const lines = [];
  if (status === 'pending') {
    const method = pricing.SHOP_RULES.shippingMethods[order.shippingMethod];
    const est = delivery.estimate(method, pricing.SHOP_RULES.deliveryHours, new Date(order.createdAt));
    if (est) lines.push(`Dự kiến nhận hàng: ${delivery.format(est, now)}.`);
  }
  if (status === 'shipping' && row.payment_method === 'cod' && row.payment_status === 'unpaid') {
    lines.push(`Bạn chuẩn bị ${vnd(order.finalTotal)} để trả cho người giao khi nhận hàng.`);
  }
  if (status === 'cancelled' && row.payment_status === 'paid') {
    lines.push('Đơn này đã được ghi nhận thanh toán. Bạn liên hệ cửa hàng để được hỗ trợ về khoản tiền đã trả.');
  }
  return lines;
}

/**
 * Tạo nội dung thư từ kết quả orders.getOrderByCode ({ row, dto }).
 * Trả về null nếu trạng thái này không gửi thư hoặc đơn không có email.
 */
function buildStatusEmail({ row, dto }, { baseUrl = config.siteUrl, now = new Date() } = {}) {
  const kind = KINDS[dto.statusCode];
  if (!kind || !row.customer_email) return null;
  const order = dto;
  const link = trackingLink(order.orderId, baseUrl);
  const subject = oneLine(`${kind.title} ${order.orderId}`, 120);
  const extra = extraLines(dto.statusCode, order, row, now);
  const items = order.items.map((it) => ({
    name: `${it.name} (${it.variantLabel})${it.subscription ? ' · giao định kỳ' : ''}`,
    qty: it.quantity,
    total: it.unitPrice * it.quantity
  }));
  const info = [
    ['Mã đơn', order.orderId],
    ['Ngày đặt', vnTime(order.createdAt)],
    ['Người nhận', order.customer.name],
    ['Trạng thái', order.status],
    ['Giao hàng', order.shippingLabel],
    ['Thanh toán', `${order.customer.paymentMethod} · ${order.paymentStatusLabel}`],
    ['Tổng cộng', vnd(order.finalTotal)]
  ];
  const lookupHint = link
    ? `Xem đơn: ${link} (nhập số điện thoại nhận hàng để mở đơn).`
    : 'Bạn xem đơn ở trang Tra cứu đơn trên website, bằng mã đơn và số điện thoại nhận hàng.';

  const text = [
    `${kind.title} ${order.orderId}`,
    '',
    kind.lead,
    ...extra,
    '',
    ...info.map(([k, val]) => `${k}: ${val}`),
    '',
    'Món đã đặt:',
    ...items.map((l) => `- ${l.name} × ${l.qty} = ${vnd(l.total)}`),
    '',
    lookupHint,
    contactLine(),
    '',
    'Thư này được gửi tự động vì bạn đã nhập email khi đặt hàng tại DOCA PET.'
  ].join('\n');

  const td = 'padding:6px 10px;border-bottom:1px solid #E5E5E5;vertical-align:top';
  const html = `<!DOCTYPE html><html lang="vi"><body style="margin:0;padding:16px;background:#F5F5F5;font-family:Arial,sans-serif;color:#111111;font-size:14px;line-height:1.5">
<div style="max-width:600px;margin:0 auto;background:#fff;border:1px solid #E5E5E5;border-radius:6px;padding:20px">
<p style="margin:0 0 4px;font-size:18px;font-weight:bold">${escapeHtml(kind.title)} ${escapeHtml(order.orderId)}</p>
<p style="margin:0 0 12px;color:#555555">${escapeHtml(kind.lead)}</p>
${extra.map((l) => `<p style="margin:0 0 12px;font-weight:bold">${escapeHtml(l)}</p>`).join('\n')}
<table style="width:100%;border-collapse:collapse;margin-bottom:16px">
${info.map(([k, val]) => `<tr><td style="${td};color:#555555;width:130px">${escapeHtml(k)}</td><td style="${td}">${escapeHtml(val)}</td></tr>`).join('\n')}
</table>
<table style="width:100%;border-collapse:collapse;margin-bottom:16px">
<tr><th style="${td};text-align:left">Món</th><th style="${td};text-align:right">SL</th><th style="${td};text-align:right">Thành tiền</th></tr>
${items.map((l) => `<tr><td style="${td}">${escapeHtml(l.name)}</td><td style="${td};text-align:right">${l.qty}</td><td style="${td};text-align:right;white-space:nowrap">${escapeHtml(vnd(l.total))}</td></tr>`).join('\n')}
</table>
${link
    ? `<p style="margin:0 0 8px"><a href="${escapeHtml(link)}" style="display:inline-block;background:#111111;color:#fff;text-decoration:none;padding:10px 18px;border-radius:6px;font-weight:bold">Xem đơn hàng</a></p>
<p style="margin:0 0 12px;color:#555555;font-size:13px">Nhập số điện thoại nhận hàng để mở đơn.</p>`
    : `<p style="margin:0 0 12px">${escapeHtml(lookupHint)}</p>`}
<p style="margin:0 0 12px">${escapeHtml(contactLine())}</p>
<p style="margin:0;color:#555555;font-size:12px">Thư này được gửi tự động vì bạn đã nhập email khi đặt hàng tại DOCA PET.</p>
</div></body></html>`;

  const msg = { to: row.customer_email, subject, text, html };
  if (config.shop.email) msg.replyTo = config.shop.email;
  return msg;
}

/** Gửi thư cho đơn (kết quả getOrderByCode). Không chờ, không ném lỗi ra ngoài. */
function sendLater(order) {
  if (!order || !isEnabled()) return;
  const msg = buildStatusEmail(order);
  if (!msg) return;
  setImmediate(() => {
    mailer.send(msg).catch((err) => {
      console.error(`Không gửi được thư báo khách đơn ${order.dto.orderId} (${order.dto.statusCode}): ${err.message}`);
    });
  });
}

module.exports = {
  KINDS,
  isEnabled,
  trackingLink,
  buildStatusEmail,
  onOrderCreated: sendLater,
  onStatusChanged: sendLater
};
