/**
 * Xác thực (authentication: bạn là ai?) và phân quyền (authorization: bạn được làm gì?).
 *
 * Sau khi đăng nhập, server tạo một JWT chứa id người dùng, ký bằng JWT_SECRET,
 * và gửi về trong cookie httpOnly (JavaScript trên trang không đọc được → khó bị đánh cắp qua XSS).
 * Mỗi request sau đó, middleware đọc cookie, kiểm tra chữ ký, rồi tải người dùng từ CSDL
 * (để tài khoản bị khóa hoặc đổi quyền có hiệu lực ngay, không phải chờ token hết hạn).
 */
'use strict';

const jwt = require('jsonwebtoken');
const config = require('../config');
const db = require('../db');
const { HttpError } = require('../utils/http-error');

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: config.isProduction, // chỉ gửi qua HTTPS khi chạy thật
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/'
};

function issueSession(res, user) {
  const token = jwt.sign({ sub: user.id, role: user.role }, config.jwt.secret, { expiresIn: config.jwt.expiresIn });
  res.cookie(config.jwt.cookieName, token, COOKIE_OPTIONS);
}

function clearSession(res) {
  res.clearCookie(config.jwt.cookieName, { ...COOKIE_OPTIONS, maxAge: undefined });
}

/** Gắn req.user nếu có phiên hợp lệ; không có thì req.user = null (không báo lỗi) */
async function loadUser(req, res, next) {
  req.user = null;
  const token = req.cookies && req.cookies[config.jwt.cookieName];
  if (!token) return next();
  let payload;
  try {
    payload = jwt.verify(token, config.jwt.secret);
  } catch (err) {
    // Token sai chữ ký hoặc hết hạn: coi như chưa đăng nhập
    clearSession(res);
    return next();
  }
  let rows;
  try {
    rows = await db.query(
      'SELECT id, full_name, email, phone, address, role, is_active, password_changed_at FROM users WHERE id = ?',
      [payload.sub]
    );
  } catch (err) {
    // Lỗi CSDL (mất kết nối...) không có nghĩa phiên sai: giữ cookie, báo lỗi máy chủ để khách thử lại
    return next(err);
  }
  const u = rows[0];
  // Phiên tạo trước lần đổi mật khẩu gần nhất thì hết hiệu lực (đổi mật khẩu = đăng xuất máy khác)
  const changed = u && u.password_changed_at ? Math.floor(new Date(u.password_changed_at).getTime() / 1000) : 0;
  if (u && u.is_active && !(payload.iat < changed)) {
    delete u.password_changed_at;
    req.user = u;
  } else {
    clearSession(res);
  }
  next();
}

function requireLogin(req, res, next) {
  if (!req.user) return next(new HttpError(401, 'Bạn cần đăng nhập để thực hiện thao tác này.'));
  next();
}

/** Chỉ cho các vai trò được liệt kê, vd requireRole('admin', 'staff') */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new HttpError(401, 'Bạn cần đăng nhập để thực hiện thao tác này.'));
    if (!roles.includes(req.user.role)) return next(new HttpError(403, 'Tài khoản của bạn không có quyền thực hiện thao tác này.'));
    next();
  };
}

module.exports = { issueSession, clearSession, loadUser, requireLogin, requireRole };
