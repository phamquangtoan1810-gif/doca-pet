/**
 * Đọc cấu hình từ file .env (thư viện dotenv) và kiểm tra các giá trị bắt buộc.
 * Mọi nơi khác trong server lấy cấu hình từ đây, không đọc process.env trực tiếp.
 */
'use strict';

const path = require('path');
const { parseTrustProxy } = require('./utils/trust-proxy');
const { parseClientIpHeader } = require('./utils/client-ip');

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
  // Địa chỉ website khi chạy thật (vd https://docapet.vn), dùng cho canonical, sitemap, Open Graph.
  // Bỏ trống thì lấy theo địa chỉ trình duyệt đang gọi.
  siteUrl: String(process.env.SITE_URL || '').trim().replace(/\/+$/, ''),
  // Bản demo trên mạng: SITE_NOINDEX=true để công cụ tìm kiếm không đưa trang vào kết quả
  noindex: process.env.SITE_NOINDEX === 'true',
  // Có tin header X-Forwarded-For không (giới hạn tần suất đếm theo IP). Xem utils/trust-proxy.js
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY, process.env.RENDER === 'true'),
  // Header chứa IP thật do proxy đặt (trên Render: cf-connecting-ip). Xem utils/client-ip.js
  clientIpHeader: parseClientIpHeader(process.env.CLIENT_IP_HEADER, process.env.RENDER === 'true'),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    // Khi chạy kiểm thử dùng CSDL riêng để không đụng dữ liệu đang phát triển
    database: isTest ? (process.env.DB_NAME_TEST || 'doca_pet_test') : (process.env.DB_NAME || 'doca_pet'),
    // CSDL trên mạng (vd TiDB Cloud) bắt buộc kết nối mã hóa: đặt DB_SSL=true.
    // Kiểm tra chứng chỉ của máy chủ CSDL bằng bộ chứng chỉ gốc có sẵn trong Node.
    ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined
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
  // Thông tin cửa hàng hiện ở footer, trang Giới thiệu, trang Liên hệ. Mục nào trống thì trang ghi "Đang cập nhật".
  // Giá trị mặc định: tên, mã số thuế, trụ sở theo đăng ký doanh nghiệp (masothue.com, MST 0319020113);
  // địa chỉ cửa hàng, hotline, giờ mở cửa theo trang danh bạ oneday.com.vn, chờ công ty xác nhận (docs/09).
  shop: {
    name: process.env.SHOP_NAME || 'DOCA PET',
    legalName: process.env.SHOP_LEGAL_NAME || 'CÔNG TY TNHH DOCA PET PLUS',
    englishName: process.env.SHOP_ENGLISH_NAME || 'DOCA PET PLUS COMPANY LIMITED',
    taxCode: process.env.SHOP_TAX_CODE || '0319020113',
    legalAddress: process.env.SHOP_LEGAL_ADDRESS || '567/126/31 Lê Văn Khương, Quận 12, TP. Hồ Chí Minh',
    address: process.env.SHOP_ADDRESS || '281 Lê Văn Khương, P. Hiệp Thành, Q.12, TP. Hồ Chí Minh',
    hotline: process.env.SHOP_HOTLINE || '0934 282 779',
    email: process.env.SHOP_EMAIL || '',
    hours: process.env.SHOP_HOURS || '9:00 – 22:00',
    zalo: process.env.SHOP_ZALO_URL || ''
  },
  admin: {
    email: process.env.ADMIN_EMAIL || 'admin@docapet.local',
    password: process.env.ADMIN_PASSWORD || ''
  },
  // Gửi email báo đơn mới cho cửa hàng (SMTP). Bỏ trống SMTP_HOST hoặc ORDER_NOTIFY_EMAILS thì không gửi.
  mail: (() => {
    const port = Number(process.env.SMTP_PORT) || 587;
    const user = String(process.env.SMTP_USER || '').trim();
    return {
      host: String(process.env.SMTP_HOST || '').trim(),
      port,
      // 465 dùng TLS ngay từ đầu; 587 bắt đầu thường rồi nâng lên TLS (STARTTLS)
      secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465,
      user,
      pass: process.env.SMTP_PASS || '',
      from: String(process.env.MAIL_FROM || user).trim(),
      orderNotifyTo: String(process.env.ORDER_NOTIFY_EMAILS || '')
        .split(',').map((s) => s.trim()).filter(Boolean),
      // Thư báo trạng thái đơn cho khách (khách có nhập email). Đặt false để tắt.
      customerUpdates: process.env.CUSTOMER_ORDER_EMAILS !== 'false'
    };
  })()
};
