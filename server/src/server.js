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

  const app = createApp();
  app.listen(config.port, () => {
    console.log(`DOCA PET đang chạy tại http://localhost:${config.port}`);
    console.log(`Trang quản trị:     http://localhost:${config.port}/admin/`);
  });
}

start();
