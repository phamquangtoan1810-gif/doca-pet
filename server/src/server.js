/**
 * Điểm khởi chạy: kiểm tra kết nối CSDL rồi mở cổng web.
 *   npm start      chạy bình thường
 *   npm run dev    tự khởi động lại khi sửa code
 */
'use strict';

const config = require('./config');
const db = require('./db');
const { createApp } = require('./app');
const { migrate } = require('../database/migrate');
const mailer = require('./services/mailer');
const notify = require('./services/notify');

async function start() {
  try {
    await db.query('SELECT 1');
  } catch (err) {
    console.error(`Không kết nối được MySQL (${config.db.user}@${config.db.host}:${config.db.port}/${config.db.database}).`);
    console.error(`Chi tiết: ${err.message}`);
    console.error('Kiểm tra: MySQL đã chạy chưa, thông tin trong .env đúng chưa, đã chạy "npm run db:init" chưa.');
    process.exit(1);
  }

  // CSDL tạo từ phiên bản cũ: thêm cột còn thiếu (không đụng dữ liệu)
  try {
    const added = await migrate(db.query);
    if (added.length) console.log('Đã nâng cấp CSDL, thêm cột: ' + added.join(', '));
  } catch (err) {
    console.error('Không nâng cấp được cấu trúc CSDL: ' + err.message);
    process.exit(1);
  }

  // Thiếu SITE_URL thì canonical, sitemap lấy tên miền từ header Host của yêu cầu (người gửi tự đặt được)
  if (config.isProduction && !config.siteUrl) {
    console.warn('Cảnh báo: chưa khai báo SITE_URL trong .env. Hãy điền tên miền thật (vd https://docapet.vn) cho sitemap và thẻ chia sẻ.');
  }

  // Email báo đơn mới: thử đăng nhập máy chủ thư ngay lúc bật để thấy lỗi cấu hình sớm
  if (config.mail.orderNotifyTo.length && !config.mail.host) {
    console.warn('Cảnh báo: đã có ORDER_NOTIFY_EMAILS nhưng thiếu SMTP_HOST trong .env, chưa gửi được email báo đơn mới.');
  } else if (notify.isEnabled()) {
    console.log(`Email báo đơn mới: gửi tới ${config.mail.orderNotifyTo.join(', ')}`);
    mailer.verify().catch((err) => {
      console.warn(`Cảnh báo: chưa đăng nhập được máy chủ thư (${err.message}). Đơn mới sẽ không được báo qua email. Kiểm tra SMTP_* trong .env rồi chạy "npm run mail:test".`);
    });
  } else {
    console.log('Email báo đơn mới: chưa bật (điền SMTP_* và ORDER_NOTIFY_EMAILS trong .env để bật).');
  }
  if (!mailer.isConfigured()) {
    console.log('Quên mật khẩu qua email: chưa bật (điền SMTP_* trong .env để bật).');
  }

  const app = createApp();
  app.listen(config.port, () => {
    console.log(`DOCA PET đang chạy tại http://localhost:${config.port}`);
    console.log(`Trang quản trị:     http://localhost:${config.port}/admin/`);
  });
}

start();
