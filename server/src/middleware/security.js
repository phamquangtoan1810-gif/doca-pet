/**
 * Các lớp bảo vệ cơ bản:
 *  - securityHeaders: header HTTP chống nhúng trang vào iframe lạ, chống đoán kiểu file...
 *  - rateLimit: giới hạn số lần thử trong một khoảng thời gian (chống dò mật khẩu).
 *    Bản này lưu trong bộ nhớ, đủ cho một máy chủ; chạy nhiều máy chủ thì cần Redis.
 */
'use strict';

const config = require('../config');
const { clientIp } = require('../utils/client-ip');

function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.removeHeader('X-Powered-By');
  if (config.noindex) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
}

function rateLimit({ windowMs, max, message, enableInTest = false }) {
  // Bộ kiểm thử gửi rất nhiều request liên tiếp nên mặc định tắt giới hạn khi NODE_ENV=test
  if (config.isTest && !enableInTest) return (req, res, next) => next();
  const hits = new Map(); // key -> { count, resetAt }
  return (req, res, next) => {
    const key = clientIp(req, config.clientIpHeader);
    const now = Date.now();
    const entry = hits.get(key);
    if (!entry || entry.resetAt < now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    entry.count += 1;
    if (entry.count > max) {
      res.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1000));
      return res.status(429).json({ error: message });
    }
    next();
  };
}

module.exports = { securityHeaders, rateLimit, requestIp: (req) => clientIp(req, config.clientIpHeader) };
