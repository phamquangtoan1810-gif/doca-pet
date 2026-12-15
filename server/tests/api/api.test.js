/**
 * Kiểm thử API với CSDL thật (CSDL riêng DB_NAME_TEST, bị XÓA và tạo lại mỗi lần chạy).
 * Chạy: npm run test:api   (cần MySQL đang chạy và file .env đã cấu hình)
 *
 * Mỗi test tương ứng một test case trong docs/04-kiem-thu.md (mã TC-xx ghi ở tên test).
 */
'use strict';

process.env.NODE_ENV = 'test';
process.env.ADMIN_EMAIL = 'admin.test@docapet.local';
process.env.ADMIN_PASSWORD = 'AdminTest123';

const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { initDatabase } = require('../../database/init');
const { seed } = require('../../database/seed/seed');
const db = require('../../src/db');
const { createApp } = require('../../src/app');

const app = createApp();
let product; // một món thức ăn có sẵn để đặt hàng
let variant;

/** Agent giữ cookie giữa các request, giống một trình duyệt */
function browser() {
  return request.agent(app);
}

async function stockOf(variantId) {
  const [row] = await db.query('SELECT stock FROM product_variants WHERE id = ?', [variantId]);
  return row.stock;
}

const customer = { name: 'Khách Kiểm Thử', phone: '0908123456', address: '12 Lê Lợi, Phường Bến Nghé', district: 'Quận 1', city: 'TP.HCM' };

test.before(async () => {
  await initDatabase({ reset: true });
  await seed();
  const res = await request(app).get('/api/products/dp-001');
  product = res.body;
  variant = product.variants[0];
});

test.after(async () => {
  await db.pool.end();
});

test('TC-01 danh sách sản phẩm trả về 106 món kèm biến thể và tồn kho', async () => {
  const res = await request(app).get('/api/products').expect(200);
  assert.equal(res.body.products.length, 106);
  assert.ok(res.body.products[0].variants[0].id);
  assert.equal(typeof res.body.products[0].variants[0].stock, 'number');
  assert.equal(res.body.categories.length, 6);
});

test('TC-03 /api/config trả quy tắc giá và thông tin cửa hàng, không lộ cấu hình bí mật', async () => {
  const res = await request(app).get('/api/config').expect(200);
  assert.equal(typeof res.body.freeShipThreshold, 'number');
  assert.ok(res.body.shippingMethods.standard);
  assert.ok(res.body.shippingMethods[res.body.defaultShipping], 'cách giao mặc định phải có trong danh sách');
  assert.equal(res.body.shop.name, 'DOCA PET');
  for (const key of ['address', 'hotline', 'email', 'hours']) assert.equal(typeof res.body.shop[key], 'string');
  const raw = JSON.stringify(res.body);
  assert.doesNotMatch(raw, /secret|password|jwt/i);
});

test('TC-04 nâng cấp CSDL cũ: thêm bảng, cột còn thiếu, chạy lại không đổi gì', async () => {
  const { migrate } = require('../../database/migrate');
  await db.query('ALTER TABLE product_variants DROP COLUMN compare_at_price');
  await db.query('DROP TABLE user_addresses');
  assert.deepEqual(await migrate(db.query), ['user_addresses', 'product_variants.compare_at_price']);
  assert.deepEqual(await migrate(db.query), []);
  await request(app).get('/api/products/dp-001').expect(200);
});

test('TC-02 sản phẩm không tồn tại trả 404', async () => {
  await request(app).get('/api/products/khong-co').expect(404);
  await request(app).get('/api/khong-co-api').expect(404);
});

test('TC-10 đăng ký, đăng nhập, xem hồ sơ, đăng xuất', async () => {
  const b = browser();
  await b.post('/api/auth/register').send({ fullName: 'Minh Anh', email: 'minhanh@example.com', password: 'matkhau123' }).expect(201);
  const me = await b.get('/api/auth/me').expect(200);
  assert.equal(me.body.user.email, 'minhanh@example.com');
  assert.equal(me.body.user.role, 'customer');
  await b.post('/api/auth/logout').expect(200);
  assert.equal((await b.get('/api/auth/me')).body.user, null);
  await b.post('/api/auth/login').send({ email: 'MinhAnh@example.com', password: 'matkhau123' }).expect(200);
});

test('TC-11 đăng ký sai: email trùng, mật khẩu yếu, email sai định dạng', async () => {
  await request(app).post('/api/auth/register').send({ fullName: 'Trùng', email: 'minhanh@example.com', password: 'matkhau123' }).expect(409);
  await request(app).post('/api/auth/register').send({ fullName: 'Yếu', email: 'yeu@example.com', password: '123' }).expect(400);
  await request(app).post('/api/auth/register').send({ fullName: 'Sai', email: 'khong-phai-email', password: 'matkhau123' }).expect(400);
});

test('TC-12 đăng nhập sai mật khẩu báo chung chung, không lộ email', async () => {
  const wrongPass = await request(app).post('/api/auth/login').send({ email: 'minhanh@example.com', password: 'sai123456' }).expect(401);
  const wrongEmail = await request(app).post('/api/auth/login').send({ email: 'ai@example.com', password: 'sai123456' }).expect(401);
  assert.equal(wrongPass.body.error, wrongEmail.body.error);
});

test('TC-20 đặt hàng thành công: server tự tính tiền và trừ kho', async () => {
  const before = await stockOf(variant.id);
  const res = await request(app).post('/api/orders').send({
    customer,
    items: [{ variantId: variant.id, quantity: 2, price: 1 }], // "price: 1" giả mạo phải bị bỏ qua
    shippingMethod: 'standard',
    paymentMethod: 'cod'
  }).expect(201);
  assert.match(res.body.orderId, /^DC\d{6}-\d{4}$/);
  assert.equal(res.body.subtotal, variant.price * 2);
  assert.equal(res.body.items[0].unitPrice, variant.price);
  assert.equal(res.body.statusCode, 'pending');
  assert.equal(await stockOf(variant.id), before - 2);
});

test('TC-21 đặt quá số lượng tồn kho bị từ chối, kho không đổi', async () => {
  const before = await stockOf(variant.id);
  const res = await request(app).post('/api/orders').send({
    customer, items: [{ variantId: variant.id, quantity: 99 }], paymentMethod: 'cod'
  }).expect(409);
  assert.match(res.body.error, /chỉ còn/);
  assert.equal(await stockOf(variant.id), before);
});

test('TC-22 dữ liệu đặt hàng không hợp lệ trả 400', async () => {
  const send = (body) => request(app).post('/api/orders').send(body);
  await send({ customer, items: [] }).expect(400);
  await send({ customer: { ...customer, phone: 'abc' }, items: [{ variantId: variant.id, quantity: 1 }] }).expect(400);
  await send({ customer, items: [{ variantId: variant.id, quantity: -3 }] }).expect(400);
  await send({ customer, items: [{ variantId: 999999, quantity: 1 }] }).expect(409);
  await request(app).post('/api/orders').set('Content-Type', 'application/json').send('{khong phai json').expect(400);
});

test('TC-30 voucher: kiểm tra hợp lệ, không hợp lệ, chưa đủ đơn tối thiểu', async () => {
  const ok = await request(app).post('/api/vouchers/check').send({ code: 'doca10', subtotal: 200000 }).expect(200);
  assert.equal(ok.body.discount, 20000);
  await request(app).post('/api/vouchers/check').send({ code: 'KHONGCO', subtotal: 200000 }).expect(400);
  await request(app).post('/api/vouchers/check').send({ code: 'BEPMOI', subtotal: 100000 }).expect(400);
});

test('TC-31 đặt hàng có voucher: giảm đúng và tăng lượt dùng', async () => {
  const res = await request(app).post('/api/orders').send({
    customer, items: [{ variantId: variant.id, quantity: 1 }], voucherCode: 'DOCA10', paymentMethod: 'vietqr'
  }).expect(201);
  assert.equal(res.body.discount, Math.round(variant.price * 0.1 / 1000) * 1000);
  const [v] = await db.query("SELECT used_count FROM vouchers WHERE code = 'DOCA10'");
  assert.equal(v.used_count, 1);
});

test('TC-40 tra cứu đơn cần đúng cả mã đơn và số điện thoại', async () => {
  const created = await request(app).post('/api/orders').send({ customer, items: [{ variantId: variant.id, quantity: 1 }] }).expect(201);
  const code = created.body.orderId;
  await request(app).get('/api/orders/lookup').query({ code, phone: '0908 123 456' }).expect(200);
  await request(app).get('/api/orders/lookup').query({ code, phone: '0999999999' }).expect(404);
  await request(app).get('/api/orders/lookup').query({ code }).expect(404);
});

test('TC-41 khách tự hủy đơn chờ xác nhận: hoàn kho; hủy lần 2 bị chặn', async () => {
  const before = await stockOf(variant.id);
  const created = await request(app).post('/api/orders').send({ customer, items: [{ variantId: variant.id, quantity: 3 }] }).expect(201);
  assert.equal(await stockOf(variant.id), before - 3);
  const cancelled = await request(app).post(`/api/orders/${created.body.orderId}/cancel`).send({ phone: customer.phone }).expect(200);
  assert.equal(cancelled.body.statusCode, 'cancelled');
  assert.equal(await stockOf(variant.id), before);
  await request(app).post(`/api/orders/${created.body.orderId}/cancel`).send({ phone: customer.phone }).expect(409);
});

test('TC-42 khách đăng nhập thấy đơn của mình trong lịch sử', async () => {
  const b = browser();
  await b.post('/api/auth/register').send({ fullName: 'Có Tài Khoản', email: 'cotaikhoan@example.com', password: 'matkhau123' }).expect(201);
  await b.post('/api/orders').send({ customer, items: [{ variantId: variant.id, quantity: 1 }] }).expect(201);
  const mine = await b.get('/api/orders/me').expect(200);
  assert.equal(mine.body.length, 1);
  await request(app).get('/api/orders/me').expect(401);
});

test('TC-43 sổ địa chỉ: địa chỉ đầu tiên là mặc định, đổi mặc định, xóa mặc định thì địa chỉ khác lên thay', async () => {
  await request(app).get('/api/account/addresses').expect(401);
  const b = browser();
  await b.post('/api/auth/register').send({ fullName: 'Sổ Địa Chỉ', email: 'sodiachi@example.com', password: 'matkhau123' }).expect(201);
  const home = { recipientName: 'Sổ Địa Chỉ', phone: '0908 111 222', street: '5 Nguyễn Huệ', district: 'Quận 1', city: 'TP. Hồ Chí Minh' };
  let list = (await b.post('/api/account/addresses').send(home).expect(201)).body;
  assert.equal(list.length, 1);
  assert.equal(list[0].isDefault, true);
  assert.equal(list[0].phone, '0908111222');

  list = (await b.post('/api/account/addresses').send({ ...home, street: '9 Pasteur, công ty' }).expect(201)).body;
  assert.equal(list.length, 2);
  assert.equal(list.filter((a) => a.isDefault).length, 1);
  const office = list.find((a) => a.street.startsWith('9 Pasteur'));
  assert.equal(office.isDefault, false);

  list = (await b.post(`/api/account/addresses/${office.id}/default`).expect(200)).body;
  assert.equal(list[0].id, office.id, 'địa chỉ mặc định đứng đầu danh sách');
  assert.equal(list.filter((a) => a.isDefault).length, 1);

  list = (await b.put(`/api/account/addresses/${office.id}`).send({ ...home, street: '10 Pasteur' }).expect(200)).body;
  assert.equal(list.find((a) => a.id === office.id).street, '10 Pasteur');
  assert.equal(list.find((a) => a.id === office.id).isDefault, true, 'sửa không làm mất mặc định');

  list = (await b.delete(`/api/account/addresses/${office.id}`).expect(200)).body;
  assert.equal(list.length, 1);
  assert.equal(list[0].isDefault, true);
});

test('TC-44 sổ địa chỉ: kiểm tra dữ liệu, tối đa 10 địa chỉ, không sửa/xóa được địa chỉ của người khác', async () => {
  const owner = browser();
  await owner.post('/api/auth/register').send({ fullName: 'Chủ Địa Chỉ', email: 'chudiachi@example.com', password: 'matkhau123' }).expect(201);
  const base = { recipientName: 'Chủ Địa Chỉ', phone: '0908333444', street: '1 Hai Bà Trưng', district: 'Quận 3', city: 'TP. Hồ Chí Minh' };
  await owner.post('/api/account/addresses').send({ ...base, phone: '12345' }).expect(400);
  await owner.post('/api/account/addresses').send({ ...base, district: '' }).expect(400);
  await owner.post('/api/account/addresses').send({ ...base, street: 'abc' }).expect(400);
  let list;
  for (let i = 0; i < 10; i += 1) {
    list = (await owner.post('/api/account/addresses').send({ ...base, street: `${i + 1} Hai Bà Trưng` }).expect(201)).body;
  }
  assert.equal(list.length, 10);
  const full = await owner.post('/api/account/addresses').send(base).expect(409);
  assert.match(full.body.error, /tối đa 10/);

  const other = browser();
  await other.post('/api/auth/register').send({ fullName: 'Người Khác', email: 'nguoikhac@example.com', password: 'matkhau123' }).expect(201);
  const id = list[0].id;
  await other.put(`/api/account/addresses/${id}`).send(base).expect(404);
  await other.post(`/api/account/addresses/${id}/default`).expect(404);
  await other.delete(`/api/account/addresses/${id}`).expect(404);
  assert.equal((await other.get('/api/account/addresses').expect(200)).body.length, 0);
  assert.equal((await owner.get('/api/account/addresses').expect(200)).body.length, 10);
});

test('TC-45 sửa hồ sơ không gửi địa chỉ thì giữ nguyên địa chỉ cũ', async () => {
  const b = browser();
  await b.post('/api/auth/register').send({ fullName: 'Hồ Sơ Cũ', email: 'hosocu@example.com', password: 'matkhau123' }).expect(201);
  await b.put('/api/auth/me').send({ fullName: 'Hồ Sơ Cũ', phone: '', address: '7 Lý Tự Trọng' }).expect(200);
  const res = await b.put('/api/auth/me').send({ fullName: 'Hồ Sơ Mới', phone: '0908555666' }).expect(200);
  assert.equal(res.body.user.fullName, 'Hồ Sơ Mới');
  assert.equal(res.body.user.address, '7 Lý Tự Trọng');
});

test('TC-50 phân quyền: khách vãng lai 401, khách hàng 403 ở API quản trị', async () => {
  await request(app).get('/api/admin/stats').expect(401);
  const b = browser();
  await b.post('/api/auth/login').send({ email: 'minhanh@example.com', password: 'matkhau123' }).expect(200);
  await b.get('/api/admin/stats').expect(403);
  await b.get('/api/admin/orders').expect(403);
});

async function loginAdmin() {
  const b = browser();
  await b.post('/api/auth/login').send({ email: 'admin.test@docapet.local', password: 'AdminTest123' }).expect(200);
  return b;
}

test('TC-51 quản trị: đổi trạng thái đúng quy trình, chặn nhảy cóc', async () => {
  const admin = await loginAdmin();
  const created = await request(app).post('/api/orders').send({ customer, items: [{ variantId: variant.id, quantity: 1 }], paymentMethod: 'cod' }).expect(201);
  const code = created.body.orderId;
  await admin.patch(`/api/admin/orders/${code}/status`).send({ status: 'completed' }).expect(409);
  for (const s of ['confirmed', 'preparing', 'shipping', 'completed']) {
    await admin.patch(`/api/admin/orders/${code}/status`).send({ status: s }).expect(200);
  }
  const detail = await admin.get(`/api/admin/orders/${code}`).expect(200);
  assert.equal(detail.body.paymentStatus, 'paid'); // COD giao xong coi như đã thu tiền
  assert.equal(detail.body.history.length, 5);
  await admin.patch(`/api/admin/orders/${code}/status`).send({ status: 'cancelled' }).expect(409);
});

test('TC-52 quản trị: nhập kho có nhật ký, không cho kho âm', async () => {
  const admin = await loginAdmin();
  const before = await stockOf(variant.id);
  const res = await admin.post(`/api/admin/variants/${variant.id}/stock`).send({ change: 20, reason: 'import', note: 'Nhập mẻ mới' }).expect(200);
  assert.equal(res.body.stock, before + 20);
  await admin.post(`/api/admin/variants/${variant.id}/stock`).send({ change: -100000 }).expect(400);
  const logs = await admin.get('/api/admin/inventory/logs').expect(200);
  assert.equal(logs.body[0].change, 20);
});

test('TC-53 quản trị: đổi giá có hiệu lực ngay cho đơn mới, đơn cũ giữ giá cũ', async () => {
  const admin = await loginAdmin();
  const oldOrder = await request(app).post('/api/orders').send({ customer, items: [{ variantId: variant.id, quantity: 1 }] }).expect(201);
  await admin.put(`/api/admin/variants/${variant.id}`).send({ label: variant.label, grams: variant.grams, price: 70000, isActive: true }).expect(200);
  const newOrder = await request(app).post('/api/orders').send({ customer, items: [{ variantId: variant.id, quantity: 1 }] }).expect(201);
  assert.equal(newOrder.body.items[0].unitPrice, 70000);
  const again = await admin.get(`/api/admin/orders/${oldOrder.body.orderId}`).expect(200);
  assert.equal(again.body.items[0].unitPrice, variant.price);
});

test('TC-58 quản trị: giá gốc (giá so sánh) phải lớn hơn giá bán, để trống thì bỏ; đơn hàng vẫn tính giá bán', async () => {
  const admin = await loginAdmin();
  const base = { label: variant.label, grams: variant.grams, price: 70000, isActive: true };
  await admin.put(`/api/admin/variants/${variant.id}`).send({ ...base, compareAtPrice: 70000 }).expect(400);
  await admin.put(`/api/admin/variants/${variant.id}`).send({ ...base, compareAtPrice: 85000 }).expect(200);
  let shown = (await request(app).get('/api/products/' + product.id).expect(200)).body.variants.find((x) => x.id === variant.id);
  assert.equal(shown.compareAtPrice, 85000);
  const order = await request(app).post('/api/orders').send({ customer, items: [{ variantId: variant.id, quantity: 1 }] }).expect(201);
  assert.equal(order.body.items[0].unitPrice, 70000);
  await admin.put(`/api/admin/variants/${variant.id}`).send({ ...base, compareAtPrice: '' }).expect(200);
  shown = (await request(app).get('/api/products/' + product.id).expect(200)).body.variants.find((x) => x.id === variant.id);
  assert.equal(shown.compareAtPrice, null);
});

test('TC-54 quản trị: thêm sản phẩm mới, ẩn sản phẩm', async () => {
  const admin = await loginAdmin();
  const cats = await admin.get('/api/admin/categories').expect(200);
  const created = await admin.post('/api/admin/products').send({
    sku: 'TEST-01', name: 'Sản phẩm kiểm thử', categoryId: cats.body[0].id, species: 'cho',
    variants: [{ label: '200g', grams: 200, price: 45000, stock: 10 }]
  }).expect(201);
  assert.equal(created.body.code, 'dp-107');
  await admin.post('/api/admin/products').send({ sku: 'TEST-01', name: 'Trùng SKU', categoryId: cats.body[0].id, variants: [{ label: 'x', price: 10000 }] }).expect(409);
  const list = await admin.get('/api/admin/products').expect(200);
  const p = list.body.find((x) => x.id === 'dp-107');
  await admin.patch(`/api/admin/products/${p.dbId}/active`).send({ isActive: false }).expect(200);
  await request(app).get('/api/products/dp-107').expect(404);
});

test('TC-55 quản trị: tạo voucher, nhân viên không được quản lý voucher và tài khoản', async () => {
  const admin = await loginAdmin();
  await admin.post('/api/admin/vouchers').send({ code: 'TET2027', discountType: 'fixed', discountValue: 50000, minSubtotal: 300000 }).expect(201);
  await admin.post('/api/admin/vouchers').send({ code: 'TET2027', discountType: 'fixed', discountValue: 50000 }).expect(409);
  await admin.post('/api/admin/users').send({ fullName: 'Nhân Viên', email: 'nhanvien@docapet.local', password: 'NhanVien123', role: 'staff' }).expect(201);
  const staff = browser();
  await staff.post('/api/auth/login').send({ email: 'nhanvien@docapet.local', password: 'NhanVien123' }).expect(200);
  await staff.get('/api/admin/orders').expect(200);
  await staff.get('/api/admin/vouchers').expect(403);
  await staff.get('/api/admin/users').expect(403);
});

test('TC-56 quản trị: không tự khóa tài khoản của chính mình; tài khoản bị khóa không đăng nhập được', async () => {
  const admin = await loginAdmin();
  const me = await admin.get('/api/auth/me');
  await admin.patch(`/api/admin/users/${me.body.user.id}`).send({ role: 'customer', isActive: false }).expect(400);
  const users = await admin.get('/api/admin/users').expect(200);
  const target = users.body.find((u) => u.email === 'minhanh@example.com');
  await admin.patch(`/api/admin/users/${target.id}`).send({ role: 'customer', isActive: false }).expect(200);
  await request(app).post('/api/auth/login').send({ email: 'minhanh@example.com', password: 'matkhau123' }).expect(403);
});

test('TC-57 thống kê trả về doanh thu và đơn theo trạng thái', async () => {
  const admin = await loginAdmin();
  const res = await admin.get('/api/admin/stats?days=30').expect(200);
  assert.ok(res.body.orders >= 5);
  assert.ok(res.body.revenue > 0);
  assert.ok(res.body.byStatus.some((s) => s.status === 'cancelled'));
});

test('TC-60 chống SQL Injection ở ô tìm kiếm đơn hàng', async () => {
  const admin = await loginAdmin();
  const res = await admin.get('/api/admin/orders').query({ q: "' OR 1=1 --" }).expect(200);
  assert.equal(res.body.total, 0);
  const [{ n }] = await db.query('SELECT COUNT(*) AS n FROM orders');
  assert.ok(n > 0); // bảng vẫn nguyên vẹn
});

test('TC-61 form liên hệ: lưu tin nhắn hợp lệ, từ chối thiếu thông tin liên lạc', async () => {
  await request(app).post('/api/contact').send({ fullName: 'Chị Lan', phone: '0912345678', message: 'Tư vấn khẩu phần cho mèo 4kg' }).expect(201);
  await request(app).post('/api/contact').send({ fullName: 'Chị Lan', message: 'Không để lại liên lạc' }).expect(400);
});

/** Lấy nội dung JSON-LD trong trang (thẻ script type="application/ld+json") */
function jsonLdOf(html) {
  const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  return m ? JSON.parse(m[1]) : null;
}

test('TC-70 trang sản phẩm: máy chủ chèn tiêu đề, mô tả, canonical, Open Graph, JSON-LD (không có điểm đánh giá)', async () => {
  // Lấy dữ liệu mới nhất (các kiểm thử trước có đổi giá)
  const product = (await request(app).get('/api/products/dp-001').expect(200)).body;
  const res = await request(app).get('/product.html?id=dp-001').expect(200).expect('Content-Type', /html/);
  const html = res.text;
  assert.match(html, new RegExp(`<title>${product.name} — DOCA PET</title>`));
  assert.equal((html.match(/<title>/g) || []).length, 1);
  assert.equal((html.match(/name="description"/g) || []).length, 1);
  assert.match(html, /<link rel="canonical" href="http:\/\/127\.0\.0\.1:\d+\/product\.html\?id=dp-001">/);
  assert.match(html, /<meta property="og:type" content="product">/);
  assert.doesNotMatch(html, /noindex/);
  const ld = jsonLdOf(html);
  assert.equal(ld['@type'], 'Product');
  assert.equal(ld.name, product.name);
  assert.equal(ld.sku, product.sku);
  assert.equal(ld.offers.priceCurrency, 'VND');
  const prices = product.variants.map((v) => v.price);
  if (prices.length > 1) {
    assert.equal(ld.offers['@type'], 'AggregateOffer');
    assert.equal(ld.offers.lowPrice, Math.min(...prices));
    assert.equal(ld.offers.highPrice, Math.max(...prices));
  }
  assert.equal(ld.aggregateRating, undefined);
  assert.equal(ld.review, undefined);
  // Đường dẫn không đuôi .html cũng ra cùng nội dung
  const short = await request(app).get('/product?id=dp-001').expect(200);
  assert.equal(jsonLdOf(short.text).sku, product.sku);
});

test('TC-71 trang sản phẩm: mã sai trả 404 + noindex; hàng mẫu có noindex; ký tự đặc biệt không làm vỡ trang', async () => {
  const missing = await request(app).get('/product.html?id=khong-co').expect(404);
  assert.match(missing.text, /<meta name="robots" content="noindex">/);
  assert.match(missing.text, /id="productDetailContainer"/, 'vẫn trả trang để JavaScript báo không tìm thấy');
  await request(app).get('/product.html').expect(404);

  const sample = await request(app).get('/product.html?id=dp-101').expect(200);
  assert.match(sample.text, /<meta name="robots" content="noindex">/);

  const [row] = await db.query('SELECT short_desc FROM products WHERE code = ?', ['dp-002']);
  await db.query('UPDATE products SET short_desc = ? WHERE code = ?', ['Món "đặc biệt" </script><script>alert(1)</script> & ngon', 'dp-002']);
  try {
    const html = (await request(app).get('/product.html?id=dp-002').expect(200)).text;
    assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
    assert.match(html, /content="Món &quot;đặc biệt&quot; &lt;\/script&gt;/);
    assert.match(jsonLdOf(html).description, /<\/script><script>alert\(1\)/, 'JSON-LD vẫn đọc ra đúng nội dung gốc');
  } finally {
    await db.query('UPDATE products SET short_desc = ? WHERE code = ?', [row.short_desc, 'dp-002']);
  }
});

test('TC-72 sitemap.xml: có trang công khai, danh mục, sản phẩm đang bán; không có hàng mẫu, sản phẩm ẩn, trang riêng tư', async () => {
  const res = await request(app).get('/sitemap.xml').expect(200).expect('Content-Type', /xml/);
  const xml = res.text;
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.some((l) => l.endsWith('/product.html?id=dp-001')));
  assert.ok(locs.some((l) => l.endsWith('/collections.html?category=pate')));
  assert.ok(locs.some((l) => l.endsWith('/khau-phan.html')));
  assert.ok(!locs.some((l) => /dp-10[1-6]/.test(l)), 'không có hàng mẫu');
  assert.ok(!locs.some((l) => /account|checkout|login|tracking|admin/.test(l)));
  const [{ n }] = await db.query(
    `SELECT COUNT(*) AS n FROM products p JOIN categories c ON c.id = p.category_id
     WHERE p.is_active = 1 AND c.is_active = 1 AND p.is_sample = 0`
  );
  assert.equal(locs.filter((l) => l.includes('/product.html?id=')).length, Number(n));
  assert.match(xml, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
});

test('TC-73 robots.txt chặn trang riêng tư và chỉ tới sitemap', async () => {
  const res = await request(app).get('/robots.txt').expect(200).expect('Content-Type', /text\/plain/);
  for (const p of ['/admin/', '/api/', '/checkout.html', '/account.html']) assert.match(res.text, new RegExp('Disallow: ' + p.replace(/[./]/g, '\\$&')));
  assert.match(res.text, /Sitemap: http:\/\/127\.0\.0\.1:\d+\/sitemap\.xml/);
});

test('TC-74 bộ nhớ đệm: HTML/CSS/JS hỏi lại máy chủ (304 khi không đổi), ảnh trong assets giữ 7 ngày', async () => {
  const css = await request(app).get('/css/base.css').expect(200);
  assert.equal(css.headers['cache-control'], 'no-cache');
  assert.ok(css.headers.etag);
  await request(app).get('/css/base.css').set('If-None-Match', css.headers.etag).expect(304);
  assert.equal((await request(app).get('/index.html').expect(200)).headers['cache-control'], 'no-cache');
  assert.equal((await request(app).get('/assets/fallback/pate.svg').expect(200)).headers['cache-control'], 'public, max-age=604800');
});
