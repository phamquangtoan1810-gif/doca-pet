/**
 * Chuẩn bị dữ liệu để tập và trình bày demo trên máy cá nhân.
 *
 *   npm run demo:prepare   XÓA rồi tạo lại CSDL demo riêng (mặc định doca_pet_demo), nạp sản phẩm
 *                          và đặt sẵn 5 đơn ở 5 trạng thái khác nhau. In mã đơn để dùng khi trình bày.
 *   npm run demo:start     Mở website trên CSDL demo đó (http://localhost:3000).
 *   npm run demo:wake      Đánh thức bản demo trên Render (bản miễn phí ngủ sau ~15 phút không ai vào):
 *                          gọi /api/health tới khi trả lời. Chạy 5–10 phút trước giờ trình bày.
 *                          Địa chỉ khác: npm run demo:wake -- https://ten-mien-khac
 *
 * CSDL demo tách khỏi CSDL đang phát triển (DB_NAME trong .env) nên chạy lại bao nhiêu lần cũng không
 * đụng dữ liệu khác. Chỉ chạy khi MySQL nằm trên chính máy này: không bao giờ xóa CSDL trên mạng (TiDB).
 * Tài khoản quản trị lấy từ ADMIN_EMAIL / ADMIN_PASSWORD trong .env như lệnh db:reset.
 * Đơn mẫu đặt qua đúng nghiệp vụ của website (tính tiền, trừ kho, lịch sử trạng thái), khách ghi rõ
 * là "Khách demo", không có email nên không gửi thư cho ai.
 */
'use strict';

const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });

const DEFAULT_DEMO_URL = 'https://doca-pet.onrender.com';

/** Gọi /api/health tới khi máy chủ trả lời (tối đa 3 phút) */
async function wake(base) {
  const url = base.replace(/\/+$/, '') + '/api/health';
  const started = Date.now();
  console.log('Đang đánh thức ' + url + ' ...');
  while (Date.now() - started < 3 * 60 * 1000) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (res.ok) {
        console.log('Máy chủ đã sẵn sàng sau ' + Math.round((Date.now() - started) / 1000) + ' giây.');
        return;
      }
    } catch { /* máy chủ còn đang khởi động */ }
    await new Promise((r) => setTimeout(r, 5000));
  }
  console.error('Sau 3 phút máy chủ vẫn chưa trả lời. Kiểm tra trang quản lý Render hoặc dùng bản chạy trên máy.');
  process.exitCode = 1;
}

if (process.argv[2] === 'wake') {
  wake(process.argv[3] || process.env.DEMO_URL || DEFAULT_DEMO_URL);
  return;
}

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '::1'];
const host = process.env.DB_HOST || 'localhost';
if (!LOCAL_HOSTS.includes(host) || process.env.DB_SSL === 'true') {
  console.error(`Dừng: CSDL đang trỏ tới "${host}", không phải MySQL trên máy này. Lệnh demo chỉ chạy với MySQL cục bộ.`);
  process.exit(1);
}
const demoDb = process.env.DB_NAME_DEMO || 'doca_pet_demo';
if (demoDb === (process.env.DB_NAME || 'doca_pet')) {
  console.error('Dừng: DB_NAME_DEMO trùng với DB_NAME. Hãy đặt tên CSDL demo khác để không xóa dữ liệu đang dùng.');
  process.exit(1);
}
// Phải đặt trước khi nạp config.js / db.js để cả hai dùng CSDL demo
process.env.DB_NAME = demoDb;

const mode = process.argv[2];

// Mỗi đơn: [tên khách, số điện thoại, cách thanh toán, trạng thái cuối, các dòng [mã sản phẩm, thứ tự quy cách, số lượng]]
const ORDERS = [
  ['Khách demo An', '0900000001', 'cod', 'pending', [['dp-144', 0, 2], ['dp-150', 0, 1]]],
  ['Khách demo Bình', '0900000002', 'bank', 'confirmed', [['dp-132', 1, 1]]],
  ['Khách demo Chi', '0900000003', 'cod', 'preparing', [['dp-136', 0, 2], ['dp-161', 0, 1]]],
  ['Khách demo Dũng', '0900000004', 'cod', 'shipping', [['dp-140', 0, 1]]],
  ['Khách demo Em', '0900000005', 'cod', 'completed', [['dp-144', 2, 3], ['dp-155', 0, 1]]]
];
const PATH_TO = {
  pending: [],
  confirmed: ['confirmed'],
  preparing: ['confirmed', 'preparing'],
  shipping: ['confirmed', 'preparing', 'shipping'],
  completed: ['confirmed', 'preparing', 'shipping', 'completed']
};

async function prepare() {
  const { initDatabase } = require('../database/init');
  const { seed } = require('../database/seed/seed');
  const db = require('../src/db');
  const orders = require('../src/services/orders');
  try {
    await initDatabase({ reset: true });
    await seed();
    const [active] = await db.query(
      `SELECT COUNT(DISTINCT p.id) AS products, COUNT(v.id) AS variants FROM products p
       JOIN categories c ON c.id = p.category_id AND c.is_active = 1
       JOIN product_variants v ON v.product_id = p.id AND v.is_active = 1 WHERE p.is_active = 1`);
    console.log(`Đã tạo lại CSDL demo "${demoDb}": ${active.products} sản phẩm đang bán, ${active.variants} quy cách.`);

    const [admin] = await db.query("SELECT id FROM users WHERE role = 'admin' ORDER BY id LIMIT 1");
    const variantId = async (code, index) => {
      const rows = await db.query(
        `SELECT v.id FROM product_variants v JOIN products p ON p.id = v.product_id
         WHERE p.code = ? AND p.is_active = 1 AND v.is_active = 1 ORDER BY v.sort_order, v.id`, [code]);
      if (!rows[index]) throw new Error(`Không tìm thấy quy cách số ${index + 1} của sản phẩm ${code}`);
      return rows[index].id;
    };

    const made = [];
    for (const [name, phone, paymentMethod, finalStatus, lines] of ORDERS) {
      const items = [];
      for (const [code, index, quantity] of lines) items.push({ variantId: await variantId(code, index), quantity });
      const order = await orders.createOrder({
        customer: { name, phone, address: '12 Lê Văn Khương', district: 'Quận 12', city: 'TP. Hồ Chí Minh' },
        items, shippingMethod: 'standard', paymentMethod, deliveryNote: 'Đơn demo để trình bày'
      }, null);
      for (const status of PATH_TO[finalStatus]) {
        await orders.changeStatus(order.dto.orderId, status, { userId: admin ? admin.id : null, note: 'Đơn demo' });
      }
      made.push({ code: order.dto.orderId, phone, status: orders.STATUS_LABELS[finalStatus], total: order.dto.finalTotal });
    }

    console.log('\nĐơn demo (tra cứu ở /tracking.html bằng mã đơn + số điện thoại):');
    for (const o of made) {
      console.log(`  ${o.code}  ${o.phone}  ${o.status.padEnd(20)} ${Number(o.total).toLocaleString('vi-VN')}đ`);
    }
    console.log('\nMở website trên CSDL demo: npm run demo:start  (rồi vào http://localhost:3000)');
  } finally {
    await db.pool.end();
  }
}

if (mode === 'prepare') {
  prepare().catch((err) => {
    console.error('Chuẩn bị dữ liệu demo thất bại:', err.message);
    process.exitCode = 1;
  });
} else if (mode === 'start') {
  console.log(`Website đang dùng CSDL demo "${demoDb}".`);
  require('../src/server');
} else {
  console.error('Cách dùng: npm run demo:prepare | demo:start | demo:wake');
  process.exitCode = 1;
}
