/**
 * Đăng ký, đăng nhập, đăng xuất, xem/sửa hồ sơ, đổi mật khẩu.
 */
'use strict';

const express = require('express');
const db = require('../db');
const { hashPassword, verifyPassword } = require('../utils/password');
const { HttpError, asyncHandler } = require('../utils/http-error');
const v = require('../utils/validate');
const { issueSession, clearSession, requireLogin } = require('../middleware/auth');
const { rateLimit, requestIp } = require('../middleware/security');
const passwordReset = require('../services/password-reset');

const router = express.Router();

const MIN_PASSWORD = 8;

function publicUser(u) {
  return { id: u.id, fullName: u.full_name, email: u.email, phone: u.phone || '', address: u.address || '', role: u.role };
}

function checkPasswordStrength(password) {
  const p = String(password || '');
  if (p.length < MIN_PASSWORD) throw new HttpError(400, `Mật khẩu phải có ít nhất ${MIN_PASSWORD} ký tự.`);
  if (p.length > 100) throw new HttpError(400, 'Mật khẩu quá dài.');
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) throw new HttpError(400, 'Mật khẩu cần có cả chữ và số.');
  return p;
}

// Giới hạn thử đăng nhập: 10 lần / 15 phút cho mỗi địa chỉ IP
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: 'Bạn đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.' });

router.post('/register', rateLimit({ windowMs: 60 * 60 * 1000, max: 20, message: 'Quá nhiều lượt đăng ký, vui lòng thử lại sau.' }),
  asyncHandler(async (req, res) => {
    const fullName = v.requireText(req.body.fullName, 'Họ tên', { min: 2, max: 120 });
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!v.isValidEmail(email)) throw new HttpError(400, 'Email không hợp lệ.');
    const phone = req.body.phone ? v.normalizePhone(req.body.phone) : null;
    if (phone && !v.isValidPhone(phone)) throw new HttpError(400, 'Số điện thoại không hợp lệ.');
    const password = checkPasswordStrength(req.body.password);

    const exists = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (exists.length) throw new HttpError(409, 'Email này đã được đăng ký. Bạn hãy đăng nhập hoặc dùng email khác.');

    const result = await db.query(
      "INSERT INTO users (full_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, 'customer')",
      [fullName, email, phone, await hashPassword(password)]
    );
    const [user] = await db.query('SELECT * FROM users WHERE id = ?', [result.insertId]);
    issueSession(res, user);
    res.status(201).json({ user: publicUser(user) });
  }));

router.post('/login', loginLimiter, asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const rows = await db.query('SELECT * FROM users WHERE email = ?', [email]);
  const user = rows[0];
  // Cùng một thông báo cho "sai email" và "sai mật khẩu" để không lộ email nào đã đăng ký
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    throw new HttpError(401, 'Email hoặc mật khẩu không đúng.');
  }
  if (!user.is_active) throw new HttpError(403, 'Tài khoản đã bị khóa. Vui lòng liên hệ cửa hàng.');
  issueSession(res, user);
  res.json({ user: publicUser(user) });
}));

router.post('/logout', (req, res) => {
  clearSession(res);
  res.json({ message: 'Đã đăng xuất.' });
});

// Trả về người dùng hiện tại, hoặc user: null nếu chưa đăng nhập (không báo lỗi)
router.get('/me', (req, res) => {
  res.json({ user: req.user ? publicUser(req.user) : null });
});

router.put('/me', requireLogin, asyncHandler(async (req, res) => {
  const fullName = v.requireText(req.body.fullName, 'Họ tên', { min: 2, max: 120 });
  const phone = req.body.phone ? v.normalizePhone(req.body.phone) : null;
  if (phone && !v.isValidPhone(phone)) throw new HttpError(400, 'Số điện thoại không hợp lệ.');
  // Địa chỉ giao hàng nay nằm trong sổ địa chỉ; chỉ sửa cột cũ khi trình duyệt gửi kèm
  if ('address' in req.body) {
    const address = v.optionalText(req.body.address, 'Địa chỉ', { max: 255 });
    await db.query('UPDATE users SET full_name = ?, phone = ?, address = ? WHERE id = ?', [fullName, phone, address, req.user.id]);
  } else {
    await db.query('UPDATE users SET full_name = ?, phone = ? WHERE id = ?', [fullName, phone, req.user.id]);
  }
  const [user] = await db.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
  res.json({ user: publicUser(user) });
}));

router.put('/password', requireLogin, loginLimiter, asyncHandler(async (req, res) => {
  const [user] = await db.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  if (!(await verifyPassword(String(req.body.currentPassword || ''), user.password_hash))) {
    throw new HttpError(400, 'Mật khẩu hiện tại không đúng.');
  }
  const newPassword = checkPasswordStrength(req.body.newPassword);
  const changedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
  await db.query('UPDATE users SET password_hash = ?, password_changed_at = ? WHERE id = ?',
    [await hashPassword(newPassword), changedAt, req.user.id]);
  // Các máy khác bị đăng xuất; máy đang dùng nhận phiên mới để không bị đăng xuất theo
  issueSession(res, req.user);
  await passwordReset.afterPasswordChanged(req.user, changedAt);
  res.json({ message: 'Đã đổi mật khẩu. Các thiết bị khác đã bị đăng xuất.' });
}));

// ---------- Quên mật khẩu (chỉ tài khoản khách hàng) ----------

const FORGOT_MESSAGE = 'Nếu email này đã đăng ký tài khoản khách hàng, bạn sẽ nhận được thư có link đặt lại mật khẩu trong vài phút. '
  + `Link có hiệu lực ${passwordReset.TOKEN_TTL_MINUTES} phút. Nhớ xem cả mục Spam.`;

router.post('/forgot-password',
  rateLimit({ windowMs: 15 * 60 * 1000, max: 5, message: 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau 15 phút.' }),
  asyncHandler(async (req, res) => {
    if (!passwordReset.isEnabled()) {
      throw new HttpError(503, 'Cửa hàng chưa bật chức năng lấy lại mật khẩu qua email. Bạn vui lòng liên hệ cửa hàng để được hỗ trợ.');
    }
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!v.isValidEmail(email)) throw new HttpError(400, 'Email không hợp lệ.');
    await passwordReset.requestReset(email, requestIp(req));
    // Cùng một câu trả lời dù email có tài khoản hay không, để không dò được email nào đã đăng ký
    res.json({ message: FORGOT_MESSAGE });
  }));

const resetLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: 'Quá nhiều lần thử. Vui lòng thử lại sau 15 phút.' });
const BAD_LINK = 'Link đặt lại mật khẩu không đúng, đã hết hạn hoặc đã được dùng. Bạn hãy gửi yêu cầu mới.';

router.post('/reset-password/check', resetLimiter, asyncHandler(async (req, res) => {
  if (!(await passwordReset.checkToken(req.body.token))) throw new HttpError(400, BAD_LINK);
  res.json({ ok: true });
}));

router.post('/reset-password', resetLimiter, asyncHandler(async (req, res) => {
  const token = req.body.token;
  if (!(await passwordReset.checkToken(token))) throw new HttpError(400, BAD_LINK);
  const password = checkPasswordStrength(req.body.password);
  const user = await passwordReset.resetPassword(token, await hashPassword(password));
  if (!user) throw new HttpError(400, BAD_LINK);
  issueSession(res, user);
  res.json({ message: 'Đã đặt mật khẩu mới. Các thiết bị khác đã bị đăng xuất.', user: publicUser(user) });
}));

module.exports = router;
