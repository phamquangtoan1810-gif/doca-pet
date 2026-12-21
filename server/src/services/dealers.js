/**
 * Đăng ký làm đại lý: kiểm tra dữ liệu form, lưu, liệt kê cho trang quản trị,
 * và báo cho cửa hàng qua email (cùng người nhận với email báo đơn mới).
 */
'use strict';

const config = require('../config');
const db = require('../db');
const mailer = require('./mailer');
const { HttpError } = require('../utils/http-error');
const v = require('../utils/validate');

const BUSINESS_TYPES = {
  pet_shop: 'Cửa hàng thú cưng',
  phong_kham: 'Phòng khám thú y',
  spa: 'Spa, khách sạn thú cưng',
  online: 'Bán online',
  khac: 'Khác'
};
const INTERESTS = { thuc_an: 'Thức ăn', do_dung: 'Đồ dùng' };
const LICENSES = { co: 'Đã có đăng ký kinh doanh', dang_lam: 'Đang làm thủ tục', chua: 'Chưa có' };
const STATUSES = { new: 'Mới', contacting: 'Đang liên hệ', signed: 'Đã ký', rejected: 'Không hợp tác' };

/** Đọc body form, trả về dữ liệu đã kiểm tra hoặc ném HttpError 400 */
function parseApplication(body) {
  const phone = v.normalizePhone(body.phone || '');
  if (!v.isValidPhone(phone)) throw new HttpError(400, 'Số điện thoại không hợp lệ.');
  const email = body.email ? String(body.email).trim() : null;
  if (email && !v.isValidEmail(email)) throw new HttpError(400, 'Email không hợp lệ.');
  const list = Array.isArray(body.interests) ? body.interests : String(body.interests || '').split(',');
  const interests = [...new Set(list.map((x) => String(x).trim()).filter(Boolean))];
  if (!interests.length || interests.some((x) => !INTERESTS[x])) throw new HttpError(400, 'Vui lòng chọn nhóm hàng muốn nhập.');
  return {
    shopName: v.requireText(body.shopName, 'Tên cửa hàng', { min: 2, max: 160 }),
    contactName: v.requireText(body.contactName, 'Người liên hệ', { min: 2, max: 120 }),
    phone,
    email,
    province: v.requireText(body.province, 'Tỉnh/thành', { min: 2, max: 80 }),
    businessType: v.oneOf(body.businessType, 'Loại hình kinh doanh', Object.keys(BUSINESS_TYPES)),
    interests: interests.join(','),
    license: v.oneOf(body.license, 'Đăng ký kinh doanh', Object.keys(LICENSES)),
    note: v.optionalText(body.note, 'Ghi chú', { max: 1000 })
  };
}

async function create(body) {
  const a = parseApplication(body);
  const result = await db.query(
    `INSERT INTO dealer_applications (shop_name, contact_name, phone, email, province, business_type, interests, license, note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [a.shopName, a.contactName, a.phone, a.email, a.province, a.businessType, a.interests, a.license, a.note]
  );
  return { id: result.insertId, ...a, createdAt: new Date().toISOString() };
}

function toDto(r) {
  return {
    id: r.id, shopName: r.shop_name, contactName: r.contact_name, phone: r.phone, email: r.email,
    province: r.province, businessType: r.business_type, businessTypeLabel: BUSINESS_TYPES[r.business_type],
    interests: r.interests.split(','), interestLabels: r.interests.split(',').map((x) => INTERESTS[x] || x),
    license: r.license, licenseLabel: LICENSES[r.license], note: r.note,
    status: r.status, statusLabel: STATUSES[r.status], adminNote: r.admin_note,
    createdAt: new Date(r.created_at).toISOString()
  };
}

async function list({ status } = {}) {
  const where = status && STATUSES[status] ? 'WHERE status = ?' : '';
  const rows = await db.query(
    `SELECT * FROM dealer_applications ${where}
     ORDER BY FIELD(status, 'new', 'contacting', 'signed', 'rejected'), id DESC LIMIT 300`,
    where ? [status] : []
  );
  return rows.map(toDto);
}

async function update(id, body) {
  const status = v.oneOf(body.status, 'Trạng thái', Object.keys(STATUSES));
  const adminNote = v.optionalText(body.adminNote, 'Ghi chú nội bộ', { max: 500 });
  const result = await db.query('UPDATE dealer_applications SET status = ?, admin_note = ? WHERE id = ?', [status, adminNote, id]);
  if (!result.affectedRows) throw new HttpError(404, 'Không tìm thấy đơn đăng ký.');
}

// ---------- Email báo cửa hàng ----------
function isEmailEnabled() {
  return config.mail.orderNotifyTo.length > 0 && mailer.isConfigured();
}

function escapeHtml(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
const oneLine = (text, max = 80) => {
  const s = String(text == null ? '' : text).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
};

/** Nội dung thư cho một đơn đăng ký (dạng create() trả về). Tách riêng để kiểm thử. */
function buildEmail(a) {
  const base = config.siteUrl || `http://localhost:${config.port}`;
  const link = `${base}/admin/#dealers`;
  const rows = [
    ['Cửa hàng', a.shopName],
    ['Người liên hệ', a.contactName],
    ['Điện thoại', a.phone],
    ...(a.email ? [['Email', a.email]] : []),
    ['Tỉnh/thành', a.province],
    ['Loại hình', BUSINESS_TYPES[a.businessType]],
    ['Muốn nhập', a.interests.split(',').map((x) => INTERESTS[x]).join(', ')],
    ['Đăng ký kinh doanh', LICENSES[a.license]],
    ...(a.note ? [['Ghi chú', a.note]] : [])
  ];
  const subject = oneLine(`Đăng ký đại lý · ${oneLine(a.shopName, 50)} · ${oneLine(a.province, 30)}`, 120);
  const text = ['Có đơn đăng ký làm đại lý mới trên website DOCA PET.', '', ...rows.map(([k, val]) => `${k}: ${val}`), '', `Xem trong trang quản trị: ${link}`].join('\n');
  const td = 'padding:6px 10px;border-bottom:1px solid #E4E4E4;vertical-align:top';
  const html = `<!DOCTYPE html><html lang="vi"><body style="margin:0;padding:16px;background:#F4F4F4;font-family:Arial,sans-serif;color:#111;font-size:14px;line-height:1.5">
<div style="max-width:600px;margin:0 auto;background:#fff;border:1px solid #E4E4E4;border-radius:6px;padding:20px">
<p style="margin:0 0 4px;font-size:18px;font-weight:bold">Đăng ký đại lý: ${escapeHtml(a.shopName)}</p>
<p style="margin:0 0 16px;color:#555">Có đơn đăng ký làm đại lý mới trên website DOCA PET.</p>
<table style="width:100%;border-collapse:collapse;margin-bottom:16px">
${rows.map(([k, val]) => `<tr><td style="${td};color:#555;width:150px">${escapeHtml(k)}</td><td style="${td}">${escapeHtml(val)}</td></tr>`).join('\n')}
</table>
<p style="margin:0"><a href="${escapeHtml(link)}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:10px 18px;border-radius:6px;font-weight:bold">Mở trang quản trị</a></p>
</div></body></html>`;
  return { to: config.mail.orderNotifyTo.join(', '), subject, text, html };
}

/** Gọi sau khi lưu xong. Chạy nền, lỗi gửi thư chỉ ghi log. */
function onCreated(application) {
  if (!isEmailEnabled()) return;
  setImmediate(() => {
    mailer.send(buildEmail(application)).catch((err) => {
      console.error(`Không gửi được email báo đăng ký đại lý #${application.id}: ${err.message}`);
    });
  });
}

module.exports = { BUSINESS_TYPES, INTERESTS, LICENSES, STATUSES, parseApplication, create, list, update, buildEmail, onCreated };
