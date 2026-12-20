/**
 * Gửi email qua SMTP (thư viện nodemailer). Cấu hình trong .env: SMTP_HOST, SMTP_PORT, SMTP_USER,
 * SMTP_PASS, MAIL_FROM. Xem docs/05-cai-dat-va-trien-khai.md, mục "Email báo đơn mới".
 *
 * Khi chạy kiểm thử (NODE_ENV=test) không gửi thật: thư được giữ trong `outbox` để bài kiểm thử đọc lại.
 */
'use strict';

const nodemailer = require('nodemailer');
const config = require('../config');

const outbox = [];
let transport = null;

function isConfigured() {
  return config.isTest || Boolean(config.mail.host && config.mail.from);
}

function getTransport() {
  if (!transport) {
    const m = config.mail;
    transport = nodemailer.createTransport({
      host: m.host,
      port: m.port,
      secure: m.secure,
      auth: m.user ? { user: m.user, pass: m.pass } : undefined,
      // Máy chủ thư không trả lời thì bỏ cuộc sau vài giây, không treo tiến trình
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
      // Thư chỉ gồm chữ do máy chủ tạo ra, không cho đọc file hay tải URL đính kèm
      disableFileAccess: true,
      disableUrlAccess: true
    });
  }
  return transport;
}

/** Gửi một thư. msg: { to, subject, text, html } */
async function send(msg) {
  if (config.isTest) {
    outbox.push({ from: config.mail.from || 'test@docapet.local', ...msg });
    return { messageId: `test-${outbox.length}` };
  }
  if (!isConfigured()) throw new Error('Chưa cấu hình SMTP_HOST / MAIL_FROM trong .env');
  return getTransport().sendMail({ from: config.mail.from, ...msg });
}

/** Thử kết nối và đăng nhập máy chủ thư (dùng lúc khởi động và lệnh npm run mail:test) */
async function verify() {
  if (config.isTest) return true;
  return getTransport().verify();
}

module.exports = { send, verify, isConfigured, outbox };
