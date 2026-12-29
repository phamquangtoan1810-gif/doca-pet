/**
 * Quên mật khẩu: gửi link đặt lại mật khẩu qua email cho khách hàng.
 *
 * - Link chứa một mã ngẫu nhiên 32 byte. CSDL chỉ lưu SHA-256 của mã, nên người đọc được CSDL
 *   cũng không dùng được link.
 * - Link hết hạn sau 30 phút, dùng được một lần. Đặt lại xong thì mọi link khác của tài khoản đó
 *   cũng hết hiệu lực, và các phiên đăng nhập cũ bị hủy (xem password_changed_at trong middleware/auth.js).
 * - Mỗi tài khoản nhận tối đa 3 thư mỗi giờ.
 * - Chỉ áp dụng cho tài khoản khách hàng đang hoạt động. Nhân viên, quản trị viên đổi mật khẩu
 *   qua quản trị viên (hoặc lệnh npm run admin:password).
 * - Cần cấu hình email (SMTP_* trong .env), xem docs/05 mục 2. Chưa có email thì quản trị viên tạo link
 *   cho khách ở trang quản trị rồi tự gửi (createLinkByAdmin); link đó theo đúng các quy tắc trên.
 */
'use strict';

const crypto = require('crypto');
const config = require('../config');
const db = require('../db');
const mailer = require('./mailer');
const { HttpError } = require('../utils/http-error');

const TOKEN_TTL_MINUTES = 30;
const MAX_PER_HOUR = 3;

function isEnabled() {
  return mailer.isConfigured();
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

/** Mã trong link: 43 ký tự base64url. Từ chối sớm chuỗi sai dạng, không cần hỏi CSDL. */
function looksLikeToken(token) {
  return typeof token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(token);
}

function siteBase() {
  return config.siteUrl || `http://localhost:${config.port}`;
}

function resetPath(token) {
  // Mã nằm sau dấu #: trình duyệt không gửi phần này lên máy chủ hay sang trang khác,
  // nên mã không nằm trong log máy chủ và header Referer.
  return `/reset-password.html#token=${token}`;
}

function resetLink(token) {
  return siteBase() + resetPath(token);
}

function escapeHtml(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function vnTime(date) {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false
  }).format(date);
}

function wrapHtml(inner) {
  return `<!DOCTYPE html><html lang="vi"><body style="margin:0;padding:16px;background:#FAF7F2;font-family:Arial,sans-serif;color:#1F2421;font-size:14px;line-height:1.6">
<div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #E6E0D6;border-radius:6px;padding:24px">
${inner}
<p style="margin:24px 0 0;color:#5C6660;font-size:12px">Thư tự động từ website DOCA PET, vui lòng không trả lời thư này.</p>
</div></body></html>`;
}

function buildResetEmail(user, token) {
  const link = resetLink(token);
  const text = [
    `Chào ${user.full_name},`,
    '',
    'Bạn (hoặc ai đó) vừa yêu cầu đặt lại mật khẩu tài khoản DOCA PET của email này.',
    `Mở link dưới đây để đặt mật khẩu mới. Link có hiệu lực ${TOKEN_TTL_MINUTES} phút và chỉ dùng được một lần:`,
    '',
    link,
    '',
    'Nếu bạn không yêu cầu, hãy bỏ qua thư này. Mật khẩu hiện tại vẫn giữ nguyên.'
  ].join('\n');
  const html = wrapHtml(`<p style="margin:0 0 12px;font-size:18px;font-weight:bold;color:#2D4A3E">Đặt lại mật khẩu</p>
<p style="margin:0 0 12px">Chào ${escapeHtml(user.full_name)},</p>
<p style="margin:0 0 16px">Bạn (hoặc ai đó) vừa yêu cầu đặt lại mật khẩu tài khoản DOCA PET của email này. Bấm nút dưới đây để đặt mật khẩu mới. Link có hiệu lực ${TOKEN_TTL_MINUTES} phút và chỉ dùng được một lần.</p>
<p style="margin:0 0 16px"><a href="${escapeHtml(link)}" style="display:inline-block;background:#2D4A3E;color:#fff;text-decoration:none;padding:10px 18px;border-radius:6px;font-weight:bold">Đặt mật khẩu mới</a></p>
<p style="margin:0 0 16px;color:#5C6660;font-size:13px;word-break:break-all">Nếu nút không bấm được, chép link này vào trình duyệt:<br>${escapeHtml(link)}</p>
<p style="margin:0">Nếu bạn không yêu cầu, hãy bỏ qua thư này. Mật khẩu hiện tại vẫn giữ nguyên.</p>`);
  return { to: user.email, subject: 'Đặt lại mật khẩu tài khoản DOCA PET', text, html };
}

function buildChangedEmail(user, when) {
  const contact = config.shop && config.shop.hotline ? ` hoặc gọi ${config.shop.hotline}` : '';
  const text = [
    `Chào ${user.full_name},`,
    '',
    `Mật khẩu tài khoản DOCA PET của bạn vừa được đổi lúc ${vnTime(when)} (giờ Việt Nam).`,
    'Các thiết bị khác đang đăng nhập tài khoản này đã bị đăng xuất.',
    '',
    `Nếu không phải bạn đổi, hãy dùng chức năng "Quên mật khẩu" để đặt lại ngay${contact}.`,
    `${siteBase()}/forgot-password.html`
  ].join('\n');
  const html = wrapHtml(`<p style="margin:0 0 12px;font-size:18px;font-weight:bold;color:#2D4A3E">Mật khẩu đã được đổi</p>
<p style="margin:0 0 12px">Chào ${escapeHtml(user.full_name)},</p>
<p style="margin:0 0 12px">Mật khẩu tài khoản DOCA PET của bạn vừa được đổi lúc <b>${escapeHtml(vnTime(when))}</b> (giờ Việt Nam). Các thiết bị khác đang đăng nhập tài khoản này đã bị đăng xuất.</p>
<p style="margin:0">Nếu không phải bạn đổi, hãy <a href="${escapeHtml(siteBase())}/forgot-password.html" style="color:#A8553A">đặt lại mật khẩu ngay</a>${escapeHtml(contact)}.</p>`);
  return { to: user.email, subject: 'Mật khẩu tài khoản DOCA PET đã được đổi', text, html };
}

/** Gửi thư chạy nền; lỗi chỉ ghi log (không lộ cho người gửi yêu cầu email có tồn tại hay không) */
function sendInBackground(msg, what) {
  setImmediate(() => {
    mailer.send(msg).catch((err) => {
      console.error(`Không gửi được email ${what} tới tài khoản: ${err.message}`);
    });
  });
}

/**
 * Tạo link và gửi thư nếu email thuộc một khách hàng đang hoạt động.
 * Trả về lý do để ghi log / kiểm thử; route KHÔNG trả lý do này cho trình duyệt.
 */
async function requestReset(email, ip) {
  const [user] = await db.query('SELECT id, full_name, email, role, is_active FROM users WHERE email = ?', [email]);
  if (!user) return { sent: false, reason: 'no-user' };
  if (user.role !== 'customer') return { sent: false, reason: 'not-customer' };
  if (!user.is_active) return { sent: false, reason: 'inactive' };

  const [recent] = await db.query(
    'SELECT COUNT(*) AS n FROM password_resets WHERE user_id = ? AND created_at > UTC_TIMESTAMP() - INTERVAL 1 HOUR',
    [user.id]
  );
  if (recent.n >= MAX_PER_HOUR) return { sent: false, reason: 'too-many' };

  const token = await issueToken(db, user.id, ip);
  sendInBackground(buildResetEmail(user, token), 'đặt lại mật khẩu');
  return { sent: true };
}

/** Tạo mã mới, lưu SHA-256 của mã. Trả mã gốc để ghép vào link. */
async function issueToken(conn, userId, ip) {
  const token = crypto.randomBytes(32).toString('base64url');
  await conn.query(
    `INSERT INTO password_resets (user_id, token_hash, expires_at, request_ip, created_at)
     VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL ${TOKEN_TTL_MINUTES} MINUTE, ?, UTC_TIMESTAMP())`,
    [userId, hashToken(token), String(ip || '').slice(0, 45) || null]
  );
  return token;
}

/**
 * Quản trị viên tạo link cho khách đã xác minh qua điện thoại, rồi tự gửi cho khách. Không cần cấu hình email.
 * Các link cũ chưa dùng của tài khoản hết hiệu lực, để lỡ gửi nhầm thì chỉ cần tạo link mới.
 * Trả đường dẫn không kèm tên miền: trang quản trị ghép với địa chỉ đang mở, không phụ thuộc SITE_URL.
 */
async function createLinkByAdmin(userId, ip) {
  return db.withTransaction(async (conn) => {
    const [user] = await conn.query('SELECT id, role, is_active FROM users WHERE id = ? FOR UPDATE', [userId]);
    if (!user || user.role !== 'customer') throw new HttpError(404, 'Không tìm thấy khách hàng.');
    if (!user.is_active) throw new HttpError(409, 'Tài khoản đang bị khóa. Mở khóa ở mục Tài khoản & quyền trước khi tạo link.');
    await conn.query('UPDATE password_resets SET used_at = UTC_TIMESTAMP() WHERE user_id = ? AND used_at IS NULL', [user.id]);
    const token = await issueToken(conn, user.id, ip);
    return { path: resetPath(token), minutes: TOKEN_TTL_MINUTES };
  });
}

/** Link còn dùng được không (để trang đặt mật khẩu báo sớm link hỏng / hết hạn) */
async function checkToken(token) {
  if (!looksLikeToken(token)) return false;
  const rows = await db.query(
    `SELECT 1 FROM password_resets r JOIN users u ON u.id = r.user_id
     WHERE r.token_hash = ? AND r.used_at IS NULL AND r.expires_at > UTC_TIMESTAMP()
       AND u.is_active = 1 AND u.role = 'customer'`,
    [hashToken(token)]
  );
  return rows.length > 0;
}

/**
 * Đặt mật khẩu mới bằng link. passwordHash đã băm sẵn.
 * Trả về người dùng (để đăng nhập luôn), hoặc null nếu link sai / hết hạn / đã dùng.
 */
async function resetPassword(token, passwordHash) {
  if (!looksLikeToken(token)) return null;
  const changedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
  const user = await db.withTransaction(async (conn) => {
    // Khóa dòng để hai request cùng một link không cùng đổi được mật khẩu
    const rows = await conn.query(
      `SELECT r.id, r.user_id FROM password_resets r JOIN users u ON u.id = r.user_id
       WHERE r.token_hash = ? AND r.used_at IS NULL AND r.expires_at > UTC_TIMESTAMP()
         AND u.is_active = 1 AND u.role = 'customer'
       FOR UPDATE`,
      [hashToken(token)]
    );
    if (!rows.length) return null;
    const userId = rows[0].user_id;
    await conn.query('UPDATE users SET password_hash = ?, password_changed_at = ? WHERE id = ?', [passwordHash, changedAt, userId]);
    // Dùng xong thì mọi link khác của tài khoản này cũng hết hiệu lực
    await conn.query('UPDATE password_resets SET used_at = UTC_TIMESTAMP() WHERE user_id = ? AND used_at IS NULL', [userId]);
    const [u] = await conn.query('SELECT * FROM users WHERE id = ?', [userId]);
    return u;
  });
  if (user && isEnabled()) sendInBackground(buildChangedEmail(user, changedAt), 'báo đã đổi mật khẩu');
  return user;
}

/** Sau khi khách tự đổi mật khẩu trong trang tài khoản: hủy link đặt lại còn treo, báo qua email */
async function afterPasswordChanged(user, changedAt) {
  await db.query('UPDATE password_resets SET used_at = UTC_TIMESTAMP() WHERE user_id = ? AND used_at IS NULL', [user.id]);
  if (isEnabled()) sendInBackground(buildChangedEmail(user, changedAt), 'báo đã đổi mật khẩu');
}

module.exports = {
  TOKEN_TTL_MINUTES, MAX_PER_HOUR,
  isEnabled, hashToken, resetLink, buildResetEmail, buildChangedEmail,
  requestReset, createLinkByAdmin, checkToken, resetPassword, afterPasswordChanged
};
