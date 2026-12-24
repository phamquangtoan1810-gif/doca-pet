/**
 * Kiểm thử giao diện trên trình duyệt thật (Chrome headless).
 * Chạy: npm run test:e2e        (cần MySQL đang chạy, file .env đã cấu hình, máy có Chrome)
 *
 * Script tự làm mọi bước chuẩn bị:
 *  - xóa và tạo lại CSDL kiểm thử (DB_NAME_TEST), nạp dữ liệu mẫu;
 *  - tạo tài khoản quản trị với mật khẩu ngẫu nhiên (chỉ dùng trong lần chạy này);
 *  - mở máy chủ ở một cổng trống, mở Chrome, chạy các kịch bản, chụp ảnh vào server/tests/e2e/shots/.
 * Kết thúc với mã lỗi 1 nếu có kịch bản hỏng hoặc trang có lỗi JavaScript / lỗi mạng ngoài dự kiến.
 */
'use strict';

const crypto = require('crypto');
const path = require('path');

process.env.NODE_ENV = 'test';
process.env.ADMIN_EMAIL = 'admin.e2e@docapet.local';
process.env.ADMIN_PASSWORD = crypto.randomBytes(12).toString('base64url');
// Email báo đơn mới: khi NODE_ENV=test thư không gửi thật mà nằm trong mailer.outbox
process.env.ORDER_NOTIFY_EMAILS = 'bep.e2e@docapet.local';

const { initDatabase } = require('../../database/init');
const { seed } = require('../../database/seed/seed');
const db = require('../../src/db');
const { createApp } = require('../../src/app');
const { Browser, sleep } = require('./cdp');
const scenarios = require('./scenarios');

const SHOTS = path.join(__dirname, 'shots');

(async () => {
  await initDatabase({ reset: true });
  await seed();

  const server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const browser = new Browser();
  browser.baseUrl = baseUrl;
  await browser.launch();

  const results = [];
  const ctx = {
    b: browser,
    sleep,
    db,
    admin: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD },
    shot: (name, opts) => browser.shot(path.join(SHOTS, name + '.png'), opts),
    async check(name, fn) {
      try {
        const info = await fn();
        results.push(['ĐẠT', name, info || '']);
      } catch (e) {
        results.push(['LỖI', name, e.message]);
      }
    }
  };

  let crashed = null;
  try {
    for (const run of scenarios) await run(ctx);
  } catch (e) {
    crashed = e;
  }

  await browser.close();
  server.close();
  await db.pool.end();

  console.log('\n===== KẾT QUẢ =====');
  for (const [s, n, i] of results) console.log(`${s.padEnd(4)} ${n}${i ? '  →  ' + i : ''}`);
  const passed = results.filter((r) => r[0] === 'ĐẠT').length;
  console.log(`\n${passed}/${results.length} đạt`);
  const problems = [...new Set(browser.problems)];
  console.log('\n===== LỖI CONSOLE / MẠNG =====');
  console.log(problems.length ? problems.join('\n') : '(không có)');
  if (browser.dialogs.length) console.log('\n===== HỘP THOẠI ĐÃ TỰ ĐÓNG =====\n' + browser.dialogs.join('\n'));
  if (crashed) console.error('\nKịch bản dừng giữa chừng:', crashed);
  console.log(`\nẢnh chụp: ${SHOTS}`);

  process.exit(crashed || passed !== results.length || problems.length ? 1 : 0);
})().catch((e) => {
  console.error('Không chạy được kiểm thử giao diện:', e);
  process.exit(1);
});
