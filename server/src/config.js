/**
 * Đọc cấu hình từ file .env (thư viện dotenv) và kiểm tra các giá trị bắt buộc.
 * Mọi nơi khác trong server lấy cấu hình từ đây, không đọc process.env trực tiếp.
 */
'use strict';

const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });

const env = process.env.NODE_ENV || 'development';
const isTest = env === 'test';

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Thiếu biến môi trường ${name}. Xem hướng dẫn trong file .env.example`);
  }
  return value;
}

const jwtSecret = isTest ? (process.env.JWT_SECRET || 'test-secret-chi-dung-khi-kiem-thu-0000') : required('JWT_SECRET');
if (jwtSecret.length < 32) {
  throw new Error('JWT_SECRET phải dài ít nhất 32 ký tự');
}

module.exports = {
  env,
  isProduction: env === 'production',
  isTest,
  port: Number(process.env.PORT) || 3000,
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    // Khi chạy kiểm thử dùng CSDL riêng để không đụng dữ liệu đang phát triển
    database: isTest ? (process.env.DB_NAME_TEST || 'doca_pet_test') : (process.env.DB_NAME || 'doca_pet')
  },
  jwt: {
    secret: jwtSecret,
    expiresIn: '7d',
    cookieName: 'doca_token'
  },
  // Tài khoản nhận chuyển khoản để tạo mã VietQR. Bỏ trống thì trang web không hiện mã QR.
  bank: {
    bankId: process.env.BANK_ID || "",
    accountNo: process.env.BANK_ACCOUNT_NO || "",
    accountName: process.env.BANK_ACCOUNT_NAME || ""
  },
  admin: {
    email: process.env.ADMIN_EMAIL || 'admin@docapet.local',
    password: process.env.ADMIN_PASSWORD || ''
  }
};
