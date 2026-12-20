/**
 * Đặt lại mật khẩu tài khoản quản trị theo ADMIN_EMAIL / ADMIN_PASSWORD trong file .env.
 *   npm run admin:password
 *
 * Dùng khi quên mật khẩu quản trị: lệnh db:seed chỉ tạo tài khoản quản trị khi chưa có,
 * nên sửa ADMIN_PASSWORD trong .env sau đó không làm đổi mật khẩu đã lưu.
 * Lệnh này không in mật khẩu ra màn hình. Nếu chưa có tài khoản quản trị với email đó thì tạo mới.
 */
'use strict';

const config = require('../src/config');
const db = require('../src/db');
const { hashPassword } = require('../src/utils/password');

async function resetAdminPassword() {
  const email = String(config.admin.email || '').trim().toLowerCase();
  const password = config.admin.password;
  if (!password || password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new Error('Hãy điền ADMIN_PASSWORD trong file .env: ít nhất 8 ký tự, có cả chữ và số. Sau đó chạy lại lệnh.');
  }
  const hash = await hashPassword(password);
  const rows = await db.query('SELECT id, role FROM users WHERE email = ?', [email]);
  if (!rows.length) {
    await db.query(
      "INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, 'admin')",
      ['Quản trị viên DOCA PET', email, hash]
    );
    return `Đã tạo tài khoản quản trị ${email} trong CSDL ${config.db.database}.`;
  }
  if (rows[0].role !== 'admin') {
    throw new Error(`Email ${email} đang là tài khoản ${rows[0].role}, không phải quản trị viên. Đổi ADMIN_EMAIL trong .env hoặc nâng quyền trong trang quản trị.`);
  }
  // Mở khóa luôn nếu tài khoản đang bị khóa
  // password_changed_at: các phiên đăng nhập cũ của tài khoản này bị hủy
  await db.query('UPDATE users SET password_hash = ?, is_active = 1, password_changed_at = ? WHERE id = ?',
    [hash, new Date(Math.floor(Date.now() / 1000) * 1000), rows[0].id]);
  return `Đã đặt lại mật khẩu cho ${email} trong CSDL ${config.db.database} (lấy từ ADMIN_PASSWORD trong .env).`;
}

if (require.main === module) {
  resetAdminPassword()
    .then((msg) => console.log(msg))
    .catch((err) => {
      console.error(err.code === 'ECONNREFUSED' ? 'Không kết nối được MySQL. Hãy bật MySQL trong XAMPP rồi chạy lại.' : err.message);
      process.exitCode = 1;
    })
    .finally(() => db.pool.end());
}

module.exports = { resetAdminPassword };
