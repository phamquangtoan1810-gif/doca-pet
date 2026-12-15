/**
 * Băm mật khẩu bằng scrypt (có sẵn trong Node, không cần thư viện ngoài).
 * Không bao giờ lưu mật khẩu gốc. Mỗi mật khẩu có "muối" (salt) ngẫu nhiên riêng,
 * nên hai người cùng mật khẩu vẫn ra hai chuỗi băm khác nhau.
 * Định dạng lưu: scrypt$<salt hex>$<hash hex>
 */
'use strict';

const crypto = require('crypto');

const KEY_LENGTH = 64;

function scryptAsync(password, salt) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, KEY_LENGTH, (err, key) => (err ? reject(err) : resolve(key)));
  });
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scryptAsync(password, salt);
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`;
}

async function verifyPassword(password, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const salt = Buffer.from(parts[1], 'hex');
  const expected = Buffer.from(parts[2], 'hex');
  const actual = await scryptAsync(password, salt);
  // So sánh thời gian hằng để không lộ thông tin qua thời gian phản hồi
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

module.exports = { hashPassword, verifyPassword };
