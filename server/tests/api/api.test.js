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
process.env.BANK_ID = 'VCB'; // tài khoản giả để thử đơn VietQR
process.env.BANK_ACCOUNT_NO = '0000000000';
process.env.ORDER_NOTIFY_EMAILS = 'bep.test@docapet.local'; // thư không gửi thật, nằm trong mailer.outbox

const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { initDatabase } = require('../../database/init');
const { seed } = require('../../database/seed/seed');
const db = require('../../src/db');
const { createApp } = require('../../src/app');
const mailer = require('../../src/services/mailer');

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
  const res = await request(app).get('/api/products/dp-144');
  product = res.body;
  variant = product.variants[0];
});

test.after(async () => {
  await db.pool.end();
});

test('TC-01 danh sách sản phẩm trả về 55 món hàng thật kèm biến thể và tồn kho, món cũ và món mẫu bị ẩn', async () => {
  const res = await request(app).get('/api/products').expect(200);
  assert.equal(res.body.products.length, 55);
  const codes = res.body.products.map((p) => p.id);
  assert.ok(!codes.includes('dp-001') && !codes.includes('dp-101'), 'món bếp cũ và món mẫu không còn bán');
  assert.ok(res.body.products.every((p) => !p.isSample));
  assert.ok(res.body.products[0].variants[0].id);
  assert.equal(typeof res.body.products[0].variants[0].stock, 'number');
  assert.equal(res.body.categories.length, 17);
  const groups = [...new Set(res.body.categories.filter((c) => !c.isFood).map((c) => c.group))];
  assert.deepEqual(groups, ['Phụ kiện & đồ dùng', 'Vệ sinh', 'Sức khỏe', 'Đồ chơi']);
  assert.ok(res.body.categories.filter((c) => c.isFood).every((c) => c.group === null));
});

test('TC-03 /api/config trả quy tắc giá và thông tin cửa hàng, không lộ cấu hình bí mật', async () => {
  const res = await request(app).get('/api/config').expect(200);
  assert.equal(typeof res.body.freeShipThreshold, 'number');
  assert.ok(res.body.shippingMethods.standard);
  assert.ok(res.body.shippingMethods[res.body.defaultShipping], 'cách giao mặc định phải có trong danh sách');
  assert.ok(res.body.deliveryHours && res.body.deliveryHours.open < res.body.deliveryHours.cutoff, 'giờ nhận đơn để tính ngày dự kiến');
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
  await request(app).get('/api/products/dp-144').expect(200);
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

test('TC-21b giao hỏa tốc ngoài TP.HCM bị từ chối, kho không đổi; trong TP.HCM thì đặt được', async () => {
  const before = await stockOf(variant.id);
  const res = await request(app).post('/api/orders').send({
    customer: { ...customer, city: 'Hà Nội' }, items: [{ variantId: variant.id, quantity: 1 }], shippingMethod: 'express', paymentMethod: 'cod'
  }).expect(400);
  assert.match(res.body.error, /ngoài TP\.HCM không dùng được/);
  assert.equal(await stockOf(variant.id), before);
  const ok = await request(app).post('/api/orders').send({
    customer, items: [{ variantId: variant.id, quantity: 1 }], shippingMethod: 'express', paymentMethod: 'cod'
  }).expect(201);
  assert.equal(ok.body.shippingMethod, 'express');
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
  assert.equal(created.body.code, 'dp-182');
  await admin.post('/api/admin/products').send({ sku: 'TEST-01', name: 'Trùng SKU', categoryId: cats.body[0].id, variants: [{ label: 'x', price: 10000 }] }).expect(409);
  const list = await admin.get('/api/admin/products').expect(200);
  const p = list.body.find((x) => x.id === 'dp-182');
  await admin.patch(`/api/admin/products/${p.dbId}/active`).send({ isActive: false }).expect(200);
  await request(app).get('/api/products/dp-182').expect(404);
});

test('TC-54b quản trị: danh mục mới có nhóm, sửa nhóm và bỏ nhóm', async () => {
  const admin = await loginAdmin();
  const made = await admin.post('/api/admin/categories').send({ slug: 'thu-nhom', name: 'Thử nhóm', group: 'Vệ sinh', sortOrder: 50, isActive: true }).expect(201);
  let cat = (await admin.get('/api/admin/categories').expect(200)).body.find((c) => c.slug === 'thu-nhom');
  assert.equal(cat.group, 'Vệ sinh');
  assert.equal(cat.isFood, false);
  await admin.put('/api/admin/categories/' + (made.body.id || cat.id)).send({ slug: 'thu-nhom', name: 'Thử nhóm', group: '', sortOrder: 50, isActive: false }).expect(200);
  cat = (await admin.get('/api/admin/categories').expect(200)).body.find((c) => c.slug === 'thu-nhom');
  assert.equal(cat.group, null);
  await admin.post('/api/admin/categories').send({ slug: 'thu-nhom-2', name: 'Quá dài', group: 'x'.repeat(61) }).expect(400);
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
  const product = (await request(app).get('/api/products/dp-144').expect(200)).body;
  const res = await request(app).get('/product.html?id=dp-144').expect(200).expect('Content-Type', /html/);
  const html = res.text;
  assert.match(html, new RegExp(`<title>${product.name} — DOCA PET</title>`));
  assert.equal((html.match(/<title>/g) || []).length, 1);
  assert.equal((html.match(/name="description"/g) || []).length, 1);
  assert.match(html, /<link rel="canonical" href="http:\/\/127\.0\.0\.1:\d+\/product\.html\?id=dp-144">/);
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
  // Phần đầu trang được điền sẵn (ảnh tải ngay, không phải chờ JavaScript)
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  assert.ok(html.includes(`<h1 class="pd-title" id="detailTitle">${esc(product.name)}</h1>`));
  assert.ok(html.includes(`<span id="crumbName">${esc(product.name)}</span>`));
  assert.ok(html.includes(`<a href="/collections.html?category=${product.category}" id="crumbCategory">${esc(product.categoryLabel)}</a>`));
  assert.ok(html.includes(`<p class="pd-sku" id="detailSku">Mã sản phẩm: ${product.sku}</p>`));
  assert.match(html, new RegExp(`<img id="mainProductImg" src="${esc(product.image).replace(/[.?*+()[\]]/g, '\\$&')}" srcset="[^"]+/400/[^"]+ 400w, [^"]+ 800w" sizes="[^"]+" alt="[^"]+" width="800" height="800" fetchpriority="high">`));
  // Đường dẫn không đuôi .html cũng ra cùng nội dung
  const short = await request(app).get('/product?id=dp-144').expect(200);
  assert.equal(jsonLdOf(short.text).sku, product.sku);
});

test('TC-71 trang sản phẩm: mã sai trả 404 + noindex; hàng mẫu có noindex; ký tự đặc biệt không làm vỡ trang', async () => {
  const missing = await request(app).get('/product.html?id=khong-co').expect(404);
  assert.match(missing.text, /<meta name="robots" content="noindex">/);
  assert.match(missing.text, /id="productDetailContainer"/, 'vẫn trả trang để JavaScript báo không tìm thấy');
  assert.match(missing.text, /<img id="mainProductImg" alt="" [^>]* hidden>/);
  assert.match(missing.text, /id="detailTitle">Đang tải sản phẩm…</);
  await request(app).get('/product.html').expect(404);

  // Món mẫu đang ẩn: bật tạm để kiểm tra trang hàng mẫu có noindex
  await db.query("UPDATE products SET is_active = 1 WHERE code = 'dp-101'");
  try {
    const sample = await request(app).get('/product.html?id=dp-101').expect(200);
    assert.match(sample.text, /<meta name="robots" content="noindex">/);
  } finally {
    await db.query("UPDATE products SET is_active = 0 WHERE code = 'dp-101'");
  }
  // Món đã ẩn thì trang chi tiết trả 404
  await request(app).get('/product.html?id=dp-001').expect(404);

  const [row] = await db.query('SELECT short_desc FROM products WHERE code = ?', ['dp-145']);
  await db.query('UPDATE products SET short_desc = ? WHERE code = ?', ['Món "đặc biệt" </script><script>alert(1)</script> & ngon', 'dp-145']);
  try {
    const html = (await request(app).get('/product.html?id=dp-145').expect(200)).text;
    assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
    assert.match(html, /content="Món &quot;đặc biệt&quot; &lt;\/script&gt;/);
    assert.match(html, /id="detailSubtitle">Món &quot;đặc biệt&quot; &lt;\/script&gt;&lt;script&gt;alert\(1\)/);
    assert.match(jsonLdOf(html).description, /<\/script><script>alert\(1\)/, 'JSON-LD vẫn đọc ra đúng nội dung gốc');
  } finally {
    await db.query('UPDATE products SET short_desc = ? WHERE code = ?', [row.short_desc, 'dp-145']);
  }
});

test('TC-72 sitemap.xml: có trang công khai, danh mục, sản phẩm đang bán; không có hàng mẫu, sản phẩm ẩn, trang riêng tư', async () => {
  const res = await request(app).get('/sitemap.xml').expect(200).expect('Content-Type', /xml/);
  const xml = res.text;
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.some((l) => l.endsWith('/product.html?id=dp-144')));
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

// ==================== BÁO CÁO DOANH THU ====================
// Đơn mẫu năm 2020 (không trùng đơn thật của các test khác). Giờ lưu UTC; giờ Việt Nam = UTC+7.
async function insertReportOrders() {
  const rows = [
    // VN 09/03 23:59 → thuộc ngày 09/03
    ['RPT-D', '2020-03-09 16:59:59', 'Khách D', '0908000444', 'completed', 'cod', 'paid', 70000, 0, 0, 70000],
    // VN 10/03 00:30 → ngày 10/03 (theo UTC là 09/03)
    ['RPT-A', '2020-03-09 17:30:00', '=HYPERLINK("http://x")', '0908000111', 'completed', 'vietqr', 'paid', 200000, 20000, 30000, 210000],
    // VN 10/03 23:59
    ['RPT-B', '2020-03-10 16:59:00', 'Lê, "Bé" Na', '0908000222', 'pending', 'cod', 'unpaid', 100000, 0, 0, 100000],
    // VN 11/03 00:00, đơn hủy
    ['RPT-C', '2020-03-10 17:00:00', 'Khách C', '0908000333', 'cancelled', 'cod', 'unpaid', 50000, 0, 0, 50000]
  ];
  for (const r of rows) {
    await db.query(
      `INSERT INTO orders (order_code, created_at, customer_name, phone, address, status, payment_method, payment_status, subtotal, discount, shipping_fee, total)
       VALUES (?, ?, ?, ?, '1 Đường Thử', ?, ?, ?, ?, ?, ?, ?)`,
      [r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10]]
    );
  }
  const [a] = await db.query("SELECT id FROM orders WHERE order_code = 'RPT-A'");
  await db.query(
    `INSERT INTO order_items (order_id, product_code, product_name, variant_label, unit_price, quantity, line_total)
     VALUES (?, 'dp-144', 'Món kiểm thử báo cáo', '500g', 100000, 2, 200000)`,
    [a.id]
  );
}

test('TC-75 báo cáo doanh thu: tính theo ngày giờ Việt Nam, không tính đơn hủy, có tiền hàng/giảm giá/phí giao', async () => {
  await insertReportOrders();
  const admin = await loginAdmin();

  const one = (await admin.get('/api/admin/reports/revenue').query({ from: '2020-03-10', to: '2020-03-10' }).expect(200)).body;
  assert.deepEqual(one.summary, {
    orders: 2, cancelled: 0, subtotal: 300000, discount: 20000, shipping: 30000, revenue: 310000,
    completedRevenue: 210000, paidRevenue: 210000, averageOrder: 155000
  });
  assert.deepEqual(one.byPayment.map((p) => [p.method, p.orders, p.revenue]), [['vietqr', 1, 210000], ['cod', 1, 100000]]);
  assert.deepEqual(one.topProducts, [{ code: 'dp-144', name: 'Món kiểm thử báo cáo', quantity: 2, revenue: 200000 }]);

  const prev = (await admin.get('/api/admin/reports/revenue').query({ from: '2020-03-09', to: '2020-03-09' }).expect(200)).body;
  assert.equal(prev.summary.orders, 1, 'đơn 0h30 sáng 10/03 không bị tính sang 09/03');
  assert.equal(prev.summary.revenue, 70000);

  const range = (await admin.get('/api/admin/reports/revenue').query({ from: '2020-03-08', to: '2020-03-11' }).expect(200)).body;
  assert.equal(range.days, 4);
  assert.deepEqual(range.daily.map((d) => [d.day, d.orders, d.cancelled, d.revenue]), [
    ['2020-03-08', 0, 0, 0], ['2020-03-09', 1, 0, 70000], ['2020-03-10', 2, 0, 310000], ['2020-03-11', 1, 1, 0]
  ]);
  assert.equal(range.summary.revenue, range.daily.reduce((s, d) => s + d.revenue, 0));
  assert.equal(range.summary.cancelled, 1);
});

test('TC-76 báo cáo doanh thu: kiểm tra khoảng ngày, chỉ nhân viên/quản trị xem được', async () => {
  const admin = await loginAdmin();
  for (const q of [{}, { from: '2020-03-10' }, { from: '10/03/2020', to: '2020-03-11' }, { from: '2020-02-30', to: '2020-03-01' },
    { from: '2020-03-11', to: '2020-03-10' }, { from: '2020-01-01', to: '2021-01-02' }]) {
    const res = await admin.get('/api/admin/reports/revenue').query(q).expect(400);
    assert.ok(res.body.error);
  }
  await admin.get('/api/admin/reports/revenue').query({ from: '2020-01-01', to: '2020-12-31' }).expect(200); // 366 ngày (năm nhuận)
  await admin.get('/api/admin/reports/revenue.csv').query({ from: '2020-03-10', to: '2020-03-10', type: 'xyz' }).expect(400);

  const q = { from: '2020-03-10', to: '2020-03-10' };
  await request(app).get('/api/admin/reports/revenue').query(q).expect(401);
  await request(app).get('/api/admin/reports/revenue.csv').query(q).expect(401);
  const shopper = browser();
  await shopper.post('/api/auth/register').send({ fullName: 'Khách Báo Cáo', email: 'khach.baocao@example.com', phone: '0907000999', password: 'KhachHang123' }).expect(201);
  await shopper.get('/api/admin/reports/revenue').query(q).expect(403);
  const staff = browser();
  await staff.post('/api/auth/login').send({ email: 'nhanvien@docapet.local', password: 'NhanVien123' }).expect(200);
  await staff.get('/api/admin/reports/revenue').query(q).expect(200);
});

test('TC-77 xuất CSV theo ngày: UTF-8 có BOM, đủ từng ngày, dòng Tổng khớp báo cáo', async () => {
  const admin = await loginAdmin();
  const res = await admin.get('/api/admin/reports/revenue.csv').query({ from: '2020-03-08', to: '2020-03-11' })
    .buffer(true).parse((r, cb) => { let d = ''; r.setEncoding('utf8'); r.on('data', (c) => { d += c; }); r.on('end', () => cb(null, d)); })
    .expect(200).expect('Content-Type', /text\/csv; charset=utf-8/);
  assert.match(res.headers['content-disposition'], /attachment; filename="doanh-thu-theo-ngay_2020-03-08_2020-03-11\.csv"/);
  assert.equal(res.headers['cache-control'], 'no-store');
  const text = res.body;
  assert.equal(text.charCodeAt(0), 0xfeff, 'có BOM để Excel đọc đúng tiếng Việt');
  const lines = text.slice(1).split('\r\n');
  assert.equal(lines.pop(), '', 'kết thúc bằng CRLF');
  assert.deepEqual(lines, [
    'Ngày,Số đơn,Đơn hủy,Tiền hàng (đ),Giảm giá (đ),Phí giao (đ),Doanh thu (đ)',
    '2020-03-08,0,0,0,0,0,0',
    '2020-03-09,1,0,70000,0,0,70000',
    '2020-03-10,2,0,300000,20000,30000,310000',
    '2020-03-11,1,1,0,0,0,0',
    'Tổng,4,1,370000,20000,30000,380000'
  ]);
});

test('TC-78 xuất CSV từng đơn: có cả đơn hủy, ký tự đặc biệt được bọc đúng, chặn công thức, giữ số 0 đầu SĐT', async () => {
  const admin = await loginAdmin();
  const res = await admin.get('/api/admin/reports/revenue.csv').query({ from: '2020-03-10', to: '2020-03-11', type: 'orders' })
    .buffer(true).parse((r, cb) => { let d = ''; r.setEncoding('utf8'); r.on('data', (c) => { d += c; }); r.on('end', () => cb(null, d)); })
    .expect(200);
  assert.match(res.headers['content-disposition'], /doanh-thu-don-hang_2020-03-10_2020-03-11\.csv/);
  const lines = res.body.slice(1).split('\r\n').filter(Boolean);
  assert.equal(lines.length, 4); // tiêu đề + 3 đơn
  assert.match(lines[0], /^Mã đơn,Thời gian đặt,Khách hàng,Số điện thoại,Trạng thái,/);
  assert.equal(lines[1], `RPT-A,2020-03-10 00:30,"'=HYPERLINK(""http://x"")","=""0908000111""",Đã giao thành công,Chuyển khoản VietQR,Đã thanh toán,,200000,20000,30000,210000`);
  assert.ok(lines[2].startsWith('RPT-B,2020-03-10 23:59,"Lê, ""Bé"" Na",'));
  assert.ok(lines[3].startsWith('RPT-C,2020-03-11 00:00,Khách C,') && lines[3].includes(',Đã hủy,'));
});

test('TC-79 nén gzip: danh sách sản phẩm và trang chi tiết được nén khi trình duyệt nhận gzip', async () => {
  const gz = await request(app).get('/api/products').set('Accept-Encoding', 'gzip').expect(200);
  assert.equal(gz.headers['content-encoding'], 'gzip');
  assert.match(gz.headers.vary, /Accept-Encoding/);
  assert.equal(gz.body.products.length, 55, 'giải nén ra đúng dữ liệu');

  const plain = await request(app).get('/api/products').set('Accept-Encoding', 'identity').expect(200);
  assert.equal(plain.headers['content-encoding'], undefined);
  assert.equal(plain.body.products.length, 55);

  const page = await request(app).get('/product.html?id=dp-144').set('Accept-Encoding', 'gzip').expect(200);
  assert.equal(page.headers['content-encoding'], 'gzip');
  assert.match(page.text, /<title>[^<]*Pate/);

  const small = await request(app).get('/api/health').set('Accept-Encoding', 'gzip').expect(200);
  assert.equal(small.headers['content-encoding'], undefined, 'phản hồi dưới 1 KB không nén');
});

test('TC-80 nén gzip với file tĩnh: ETag yếu vẫn trả 304; không nén video tải một phần và request HEAD', async () => {
  const css = await request(app).get('/css/tokens.css').set('Accept-Encoding', 'gzip').expect(200);
  assert.equal(css.headers['content-encoding'], 'gzip');
  assert.equal(css.headers['content-length'], undefined);
  assert.match(css.headers.etag, /^W\//);
  await request(app).get('/css/tokens.css').set('Accept-Encoding', 'gzip').set('If-None-Match', css.headers.etag).expect(304);

  const head = await request(app).head('/css/tokens.css').set('Accept-Encoding', 'gzip').expect(200);
  assert.equal(head.headers['content-encoding'], undefined);

  const video = await request(app).get('/assets/video/hero.mp4').set('Accept-Encoding', 'gzip').set('Range', 'bytes=0-99').expect(206);
  assert.equal(video.headers['content-encoding'], undefined);
  assert.equal(video.headers['content-range'].startsWith('bytes 0-99/'), true);
});

test('TC-81 email báo đơn mới: đặt hàng xong có một thư cho bếp; gửi thư lỗi thì đơn vẫn tạo được', async () => {
  const before = mailer.outbox.length;
  const res = await request(app).post('/api/orders').send({ customer, items: [{ variantId: variant.id, quantity: 2 }] }).expect(201);
  await new Promise((r) => setTimeout(r, 50)); // thư gửi nền sau khi đã trả kết quả cho khách
  const sent = mailer.outbox.slice(before);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'bep.test@docapet.local');
  assert.ok(sent[0].subject.includes(res.body.orderId), sent[0].subject);
  assert.ok(sent[0].subject.includes(customer.name));
  assert.ok(sent[0].text.includes(`#orders?q=${res.body.orderId}`));
  assert.ok(sent[0].html.includes(product.name));

  // Đơn không hợp lệ thì không có thư
  await request(app).post('/api/orders').send({ customer, items: [] }).expect(400);
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(mailer.outbox.length, before + 1);

  // Máy chủ thư hỏng: khách vẫn đặt được, lỗi chỉ ghi vào log
  const realSend = mailer.send;
  const realError = console.error;
  const logged = [];
  mailer.send = async () => { throw new Error('SMTP giả lập hỏng'); };
  console.error = (...args) => logged.push(args.join(' '));
  try {
    const ok = await request(app).post('/api/orders').send({ customer, items: [{ variantId: variant.id, quantity: 1 }] }).expect(201);
    await new Promise((r) => setTimeout(r, 50));
    assert.ok(logged.some((l) => l.includes(ok.body.orderId) && l.includes('SMTP giả lập hỏng')), JSON.stringify(logged));
    const [row] = await db.query('SELECT status FROM orders WHERE order_code = ?', [ok.body.orderId]);
    assert.equal(row.status, 'pending');
  } finally {
    mailer.send = realSend;
    console.error = realError;
  }
});

// ---------- Quên mật khẩu ----------
const crypto = require('crypto');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const mailsTo = (email) => mailer.outbox.filter((m) => m.to === email);
const tokenOf = (mail) => (mail.text.match(/#token=([A-Za-z0-9_-]{43})/) || [])[1];

test('TC-82 quên mật khẩu: cùng một câu trả lời cho mọi email; chỉ gửi thư cho khách hàng đang hoạt động; tối đa 3 thư/giờ', async () => {
  const email = 'quenmk@example.com';
  await request(app).post('/api/auth/register').send({ fullName: 'Quên Mật Khẩu', email, password: 'matkhau123' }).expect(201);
  const send = (e) => request(app).post('/api/auth/forgot-password').send({ email: e });

  const unknown = await send('chua-dang-ky@example.com').expect(200);
  const known = await send(email.toUpperCase()).expect(200);
  const staff = await send('admin.test@docapet.local').expect(200);
  assert.equal(known.body.message, unknown.body.message);
  assert.equal(staff.body.message, unknown.body.message);
  await send('khong-phai-email').expect(400);
  await wait(50);

  assert.equal(mailsTo('chua-dang-ky@example.com').length, 0);
  assert.equal(mailsTo('admin.test@docapet.local').length, 0);
  const mails = mailsTo(email);
  assert.equal(mails.length, 1);
  const token = tokenOf(mails[0]);
  assert.ok(token, mails[0].text);
  assert.ok(mails[0].html.includes(`/reset-password.html#token=${token}`));
  assert.match(mails[0].text, /30 phút/);

  // CSDL chỉ giữ SHA-256 của mã, không giữ mã gốc
  const rows = await db.query('SELECT r.token_hash FROM password_resets r JOIN users u ON u.id = r.user_id WHERE u.email = ?', [email]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].token_hash, crypto.createHash('sha256').update(token).digest('hex'));
  assert.notEqual(rows[0].token_hash, token);

  // Gửi thêm 3 lần trong một giờ: chỉ thêm 2 thư (tổng 3), câu trả lời vẫn như cũ
  for (let i = 0; i < 3; i++) assert.equal((await send(email).expect(200)).body.message, unknown.body.message);
  await wait(50);
  assert.equal(mailsTo(email).length, 3);

  // Tài khoản bị khóa: không gửi
  await request(app).post('/api/auth/register').send({ fullName: 'Bị Khóa', email: 'bikhoa@example.com', password: 'matkhau123' }).expect(201);
  await db.query("UPDATE users SET is_active = 0 WHERE email = 'bikhoa@example.com'");
  await send('bikhoa@example.com').expect(200);
  await wait(50);
  assert.equal(mailsTo('bikhoa@example.com').length, 0);
});

test('TC-83 đặt mật khẩu mới bằng link: đăng nhập được bằng mật khẩu mới; link dùng một lần, hết hạn sau 30 phút', async () => {
  const email = 'datlaimk@example.com';
  await request(app).post('/api/auth/register').send({ fullName: 'Đặt Lại', email, password: 'matkhau123' }).expect(201);
  await request(app).post('/api/auth/forgot-password').send({ email }).expect(200);
  await request(app).post('/api/auth/forgot-password').send({ email }).expect(200);
  await wait(50);
  const [first, second] = mailsTo(email).map(tokenOf);
  assert.ok(first && second && first !== second);

  await request(app).post('/api/auth/reset-password/check').send({ token: 'abc' }).expect(400);
  await request(app).post('/api/auth/reset-password/check').send({ token: 'x'.repeat(43) }).expect(400);
  await request(app).post('/api/auth/reset-password/check').send({ token: second }).expect(200);

  // Mật khẩu yếu: báo lỗi, link vẫn dùng được
  await request(app).post('/api/auth/reset-password').send({ token: second, password: '12345678' }).expect(400);

  const b = browser();
  const ok = await b.post('/api/auth/reset-password').send({ token: second, password: 'matkhaumoi456' }).expect(200);
  assert.equal(ok.body.user.email, email);
  assert.equal((await b.get('/api/auth/me').expect(200)).body.user.email, email); // đăng nhập luôn

  await request(app).post('/api/auth/login').send({ email, password: 'matkhau123' }).expect(401);
  await request(app).post('/api/auth/login').send({ email, password: 'matkhaumoi456' }).expect(200);

  // Dùng lại link, hoặc dùng link cũ hơn của cùng tài khoản: đều hết hiệu lực
  await request(app).post('/api/auth/reset-password').send({ token: second, password: 'matkhaukhac789' }).expect(400);
  await request(app).post('/api/auth/reset-password').send({ token: first, password: 'matkhaukhac789' }).expect(400);

  // Có thư báo "mật khẩu đã được đổi"
  await wait(50);
  assert.ok(mailsTo(email).some((m) => /đã được đổi/.test(m.subject)));

  // Link quá 30 phút
  await request(app).post('/api/auth/forgot-password').send({ email }).expect(200);
  await wait(50);
  const third = tokenOf(mailsTo(email).filter((m) => /Đặt lại/.test(m.subject)).pop());
  await db.query('UPDATE password_resets SET expires_at = UTC_TIMESTAMP() - INTERVAL 1 MINUTE WHERE token_hash = ?',
    [crypto.createHash('sha256').update(third).digest('hex')]);
  await request(app).post('/api/auth/reset-password').send({ token: third, password: 'matkhaukhac789' }).expect(400);
  await request(app).post('/api/auth/login').send({ email, password: 'matkhaumoi456' }).expect(200);
});

test('TC-84 đổi hoặc đặt lại mật khẩu thì các phiên đăng nhập cũ ở máy khác bị đăng xuất', async () => {
  const email = 'nhieumay@example.com';
  const phone = browser();
  const laptop = browser();
  await phone.post('/api/auth/register').send({ fullName: 'Nhiều Máy', email, password: 'matkhau123' }).expect(201);
  await laptop.post('/api/auth/login').send({ email, password: 'matkhau123' }).expect(200);
  await wait(1100); // phiên được tính theo giây, cần phiên cũ tạo trước lần đổi ít nhất 1 giây

  // Tự đổi mật khẩu trên điện thoại: điện thoại vẫn đăng nhập, laptop bị đăng xuất
  await phone.put('/api/auth/password').send({ currentPassword: 'matkhau123', newPassword: 'matkhau234' }).expect(200);
  assert.equal((await phone.get('/api/auth/me')).body.user.email, email);
  assert.equal((await laptop.get('/api/auth/me')).body.user, null);
  await laptop.get('/api/account/addresses').expect(401);

  // Đặt lại bằng link quên mật khẩu: điện thoại cũng bị đăng xuất
  await wait(1100);
  await request(app).post('/api/auth/forgot-password').send({ email }).expect(200);
  await wait(50);
  const token = tokenOf(mailsTo(email).filter((m) => /Đặt lại/.test(m.subject)).pop());
  await request(app).post('/api/auth/reset-password').send({ token, password: 'matkhau345' }).expect(200);
  assert.equal((await phone.get('/api/auth/me')).body.user, null);
  await request(app).post('/api/auth/login').send({ email, password: 'matkhau345' }).expect(200);
});

// ==================== Đăng ký đại lý ====================
const dealer = {
  shopName: 'Pet Shop Kiểm Thử', contactName: 'Chị Lan', phone: '0912 345 678', email: 'lan.petshop@example.com',
  province: 'Đà Nẵng', businessType: 'pet_shop', interests: ['thuc_an', 'do_dung'], license: 'co', note: 'Đã có tủ đông'
};

test('TC-85 đăng ký đại lý: lưu đơn, chuẩn hóa SĐT, gửi một thư cho cửa hàng; dữ liệu sai bị từ chối', async () => {
  const before = mailer.outbox.length;
  const res = await request(app).post('/api/dealers').send(dealer).expect(201);
  assert.ok(res.body.id);
  await wait(50); // thư gửi nền sau khi trả lời
  const sent = mailer.outbox.slice(before);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'bep.test@docapet.local');
  assert.match(sent[0].subject, /Đăng ký đại lý · Pet Shop Kiểm Thử · Đà Nẵng/);
  assert.match(sent[0].text, /Muốn nhập: Thức ăn, Đồ dùng/);
  const [row] = await db.query('SELECT phone, interests, status FROM dealer_applications WHERE id = ?', [res.body.id]);
  assert.deepEqual({ ...row }, { phone: '0912345678', interests: 'thuc_an,do_dung', status: 'new' });

  await request(app).post('/api/dealers').send({ ...dealer, phone: '12345' }).expect(400);
  await request(app).post('/api/dealers').send({ ...dealer, businessType: 'sieu_thi' }).expect(400);
  await request(app).post('/api/dealers').send({ ...dealer, interests: [] }).expect(400);
  await request(app).post('/api/dealers').send({ ...dealer, interests: ['thuoc'] }).expect(400);
  await request(app).post('/api/dealers').send({ ...dealer, license: '' }).expect(400);
  await request(app).post('/api/dealers').send({ ...dealer, shopName: '' }).expect(400);
  // Tiêu đề thư không bị chèn dòng mới từ tên cửa hàng
  const { buildEmail } = require('../../src/services/dealers');
  assert.doesNotMatch(buildEmail({ ...dealer, phone: '0912345678', interests: 'thuc_an', shopName: 'A\r\nBcc: x@y.z' }).subject, /[\r\n]/);
  assert.match(buildEmail({ ...dealer, phone: '0912345678', interests: 'thuc_an', shopName: '<b>x</b>' }).html, /&lt;b&gt;x&lt;\/b&gt;/);
});

test('TC-86 quản trị đại lý: nhân viên xem và cập nhật trạng thái; khách và người chưa đăng nhập bị chặn', async () => {
  await request(app).get('/api/admin/dealers').expect(401);
  const created = await request(app).post('/api/dealers').send({ ...dealer, shopName: 'Spa Kiểm Thử', businessType: 'spa', interests: 'do_dung', license: 'dang_lam' }).expect(201);
  const staff = browser();
  await staff.post('/api/auth/login').send({ email: 'nhanvien@docapet.local', password: 'NhanVien123' }).expect(200);
  let list = (await staff.get('/api/admin/dealers').expect(200)).body;
  const d = list.find((x) => x.id === created.body.id);
  assert.equal(d.businessTypeLabel, 'Spa, khách sạn thú cưng');
  assert.deepEqual(d.interestLabels, ['Đồ dùng']);
  assert.equal(d.statusLabel, 'Mới');
  await staff.patch('/api/admin/dealers/' + d.id).send({ status: 'contacting', adminNote: 'Đã gọi, hẹn gửi bảng giá' }).expect(200);
  await staff.patch('/api/admin/dealers/' + d.id).send({ status: 'xong' }).expect(400);
  await staff.patch('/api/admin/dealers/999999').send({ status: 'signed' }).expect(404);
  list = (await staff.get('/api/admin/dealers?status=contacting').expect(200)).body;
  assert.ok(list.every((x) => x.status === 'contacting'));
  assert.equal(list.find((x) => x.id === d.id).adminNote, 'Đã gọi, hẹn gửi bảng giá');
  const stats = (await staff.get('/api/admin/stats').expect(200)).body;
  assert.equal(typeof stats.newDealers, 'number');

  const cust = browser();
  await cust.post('/api/auth/register').send({ fullName: 'Khách Đại Lý', email: 'khach.daily@example.com', phone: '0933111222', password: 'KhachHang123' }).expect(201);
  await cust.get('/api/admin/dealers').expect(403);
});

test('TC-87 báo đơn mới: lần đầu chỉ lấy mốc, có đơn mới thì trả về đơn đó; khách bị chặn', async () => {
  await request(app).get('/api/admin/orders/pulse').expect(401);
  const admin = await loginAdmin();
  const first = (await admin.get('/api/admin/orders/pulse').expect(200)).body;
  assert.equal(first.newCount, 0);
  assert.equal(typeof first.lastId, 'number');
  assert.equal(typeof first.pendingOrders, 'number');
  const created = await request(app).post('/api/orders').send({ customer, items: [{ variantId: variant.id, quantity: 1 }], shippingMethod: 'express', paymentMethod: 'cod' }).expect(201);
  const next = (await admin.get('/api/admin/orders/pulse?afterId=' + first.lastId).expect(200)).body;
  assert.equal(next.newCount, 1);
  assert.equal(next.newOrders[0].orderId, created.body.orderId);
  assert.equal(next.newOrders[0].shippingMethod, 'express');
  assert.ok(next.lastId > first.lastId);
  const none = (await admin.get('/api/admin/orders/pulse?afterId=' + next.lastId).expect(200)).body;
  assert.equal(none.newCount, 0);
  await admin.get('/api/admin/orders/pulse?afterId=-1').expect(400);
  const cust = browser();
  await cust.post('/api/auth/register').send({ fullName: 'Khách Báo Đơn', email: 'khach.baodon@example.com', phone: '0933222333', password: 'KhachHang123' }).expect(201);
  await cust.get('/api/admin/orders/pulse').expect(403);
});

test('TC-88 in phiếu giao: trả đơn theo đúng thứ tự, báo mã không có; giới hạn số đơn', async () => {
  const admin = await loginAdmin();
  const a = (await request(app).post('/api/orders').send({ customer, items: [{ variantId: variant.id, quantity: 2 }], paymentMethod: 'cod' }).expect(201)).body.orderId;
  const b = (await request(app).post('/api/orders').send({ customer, items: [{ variantId: variant.id, quantity: 1 }], paymentMethod: 'cod', deliveryNote: 'Giao sau 17h' }).expect(201)).body.orderId;
  const res = (await admin.get(`/api/admin/orders/print?codes=${b},${a.toLowerCase()},KHONGCO-1,${b}`).expect(200)).body;
  assert.deepEqual(res.orders.map((o) => o.orderId), [b, a]);
  assert.deepEqual(res.missing, ['KHONGCO-1']);
  assert.equal(res.orders[0].deliveryNote, 'Giao sau 17h');
  assert.equal(res.orders[1].items[0].quantity, 2);
  assert.equal(typeof res.shop.name, 'string');
  await admin.get('/api/admin/orders/print?codes=').expect(400);
  await admin.get('/api/admin/orders/print?codes=KHONGCO-1').expect(404);
  await admin.get('/api/admin/orders/print?codes=' + Array.from({ length: 51 }, (_, i) => 'DC000000-' + (1000 + i)).join(',')).expect(400);
  await request(app).get('/api/admin/orders/print?codes=' + a).expect(401);
});

test('TC-89 đổi trạng thái hàng loạt: đơn đúng quy trình được chuyển, đơn sai báo lại; không cho hủy hàng loạt', async () => {
  const staff = browser();
  await staff.post('/api/auth/login').send({ email: 'nhanvien@docapet.local', password: 'NhanVien123' }).expect(200);
  const make = async () => (await request(app).post('/api/orders').send({ customer, items: [{ variantId: variant.id, quantity: 1 }], paymentMethod: 'cod' }).expect(201)).body.orderId;
  const a = await make();
  const b = await make();
  await staff.patch(`/api/admin/orders/${b}/status`).send({ status: 'confirmed' }).expect(200);
  const res = (await staff.post('/api/admin/orders/bulk-status').send({ codes: [a, b, 'DC000000-0000'], status: 'confirmed', note: 'Gọi xác nhận buổi sáng' }).expect(200)).body;
  assert.deepEqual(res.updated, [a]);
  assert.deepEqual(res.failed.map((f) => f.orderId), [b, 'DC000000-0000']);
  assert.match(res.failed[0].error, /Không thể chuyển/);
  const detail = (await staff.get(`/api/admin/orders/${a}`).expect(200)).body;
  assert.equal(detail.statusCode, 'confirmed');
  assert.equal(detail.history.pop().note, 'Gọi xác nhận buổi sáng');
  await staff.post('/api/admin/orders/bulk-status').send({ codes: [a], status: 'cancelled' }).expect(400);
  await staff.post('/api/admin/orders/bulk-status').send({ codes: [], status: 'confirmed' }).expect(400);
  await staff.post('/api/admin/orders/bulk-status').send({ codes: [a], status: 'xong' }).expect(400);
  await request(app).post('/api/admin/orders/bulk-status').send({ codes: [a], status: 'preparing' }).expect(401);
});

// ---------- Lô hàng, hạn dùng, hàng hủy ----------
const stockLib = require('../../src/services/stock');

/** Một quy cách riêng cho từng ca kiểm thử: đặt tồn kho đúng số cần, xóa lô cũ */
async function freshVariant(index, stockQty) {
  const rows = await db.query('SELECT v.id, v.price FROM product_variants v JOIN products p ON p.id = v.product_id WHERE v.is_active = 1 AND p.is_active = 1 ORDER BY v.id LIMIT 1 OFFSET ?', [index]);
  const v = rows[0];
  await db.query('DELETE FROM stock_batches WHERE variant_id = ?', [v.id]);
  await db.query('UPDATE product_variants SET stock = ? WHERE id = ?', [stockQty, v.id]);
  return v;
}
async function batchesOf(admin, variantId) {
  return (await admin.get('/api/admin/batches?variantId=' + variantId).expect(200)).body.items;
}
async function sellableOf(variantId) {
  const list = (await request(app).get('/api/products').expect(200)).body.products;
  for (const p of list) for (const v of p.variants) if (v.id === variantId) return v.stock;
  return null;
}

test('TC-90 nhập lô: bán lấy lô hạn gần nhất trước, hủy đơn trả đúng lô, truy được đơn đã lấy từ lô', async () => {
  const admin = await loginAdmin();
  const v = await freshVariant(20, 0);
  const today = stockLib.todayVN();
  await admin.post(`/api/admin/variants/${v.id}/stock`).send({ change: 3, reason: 'import', expiresOn: stockLib.addDays(today, 20), batchCode: 'LO-XA' }).expect(200);
  await admin.post(`/api/admin/variants/${v.id}/stock`).send({ change: 2, reason: 'import', expiresOn: stockLib.addDays(today, 10), producedOn: today, batchCode: 'LO-GAN' }).expect(200);
  let batches = await batchesOf(admin, v.id);
  assert.deepEqual(batches.map((b) => b.batchCode), ['LO-GAN', 'LO-XA']); // hạn gần nhất đứng trước

  const order = (await request(app).post('/api/orders').send({ customer, items: [{ variantId: v.id, quantity: 3 }], paymentMethod: 'cod' }).expect(201)).body.orderId;
  batches = await batchesOf(admin, v.id);
  assert.deepEqual(batches.map((b) => [b.batchCode, b.qtyLeft]), [['LO-XA', 2]]); // LO-GAN hết (2), LO-XA còn 2
  const gan = (await db.query("SELECT id FROM stock_batches WHERE variant_id = ? AND batch_code = 'LO-GAN'", [v.id]))[0].id;
  const detail = (await admin.get('/api/admin/batches/' + gan).expect(200)).body;
  assert.deepEqual(detail.orders.map((o) => [o.orderId, o.qty]), [[order, 2]]);

  await admin.patch(`/api/admin/orders/${order}/status`).send({ status: 'cancelled' }).expect(200);
  batches = await batchesOf(admin, v.id);
  assert.deepEqual(batches.map((b) => [b.batchCode, b.qtyLeft]), [['LO-GAN', 2], ['LO-XA', 3]]);
  assert.equal(await stockOf(v.id), 5);
});

test('TC-91 hàng quá hạn: không bán được, cảnh báo ở tổng quan; ghi hủy theo lô và có trong báo cáo hàng hủy', async () => {
  const admin = await loginAdmin();
  const v = await freshVariant(21, 6);
  const today = stockLib.todayVN();
  // Lô đã quá hạn (giả lập thời gian trôi qua: API không cho nhập lô đã hết hạn)
  await admin.post(`/api/admin/variants/${v.id}/stock`).send({ change: 1, reason: 'import', expiresOn: stockLib.addDays(today, -1) }).expect(400);
  const r = await db.query('INSERT INTO stock_batches (variant_id, batch_code, expires_on, qty_in, qty_left) VALUES (?, ?, ?, 4, 4)', [v.id, 'LO-CU', stockLib.addDays(today, -2)]);
  assert.equal(await sellableOf(v.id), 2); // 6 trong kho, 4 quá hạn
  const res = await request(app).post('/api/orders').send({ customer, items: [{ variantId: v.id, quantity: 3 }], paymentMethod: 'cod' }).expect(409);
  assert.match(res.body.error, /chỉ còn 2/);
  const stats = (await admin.get('/api/admin/stats').expect(200)).body;
  assert.ok(stats.expiredBatches >= 1);
  const expiredList = (await admin.get('/api/admin/batches?state=expired').expect(200)).body.items;
  assert.ok(expiredList.some((b) => b.id === r.insertId && b.state === 'expired' && b.daysLeft === -2));

  await admin.post(`/api/admin/batches/${r.insertId}/dispose`).send({ qty: 5, reason: 'expired' }).expect(400);
  await admin.post(`/api/admin/batches/${r.insertId}/dispose`).send({ qty: 4, reason: 'xau' }).expect(400);
  // "Mất lạnh, rã đông" là lý do cũ thời bán đồ ăn tươi, không còn chọn được
  await admin.post(`/api/admin/batches/${r.insertId}/dispose`).send({ qty: 4, reason: 'thawed' }).expect(400);
  const done = (await admin.post(`/api/admin/batches/${r.insertId}/dispose`).send({ qty: 4, reason: 'expired', note: 'Kiểm kho cuối tuần' }).expect(200)).body;
  assert.equal(done.stock, 2);
  assert.equal(await sellableOf(v.id), 2);
  const report = (await admin.get(`/api/admin/disposals?from=${today}&to=${today}`).expect(200)).body;
  const line = report.items.find((it) => it.batchCode === 'LO-CU');
  assert.equal(line.qty, 4);
  assert.equal(line.value, 4 * v.price);
  assert.equal(line.reasonLabel, 'Hết hạn');
  assert.ok(report.byReason.find((x) => x.reason === 'expired').qty >= 4);
  const logs = (await admin.get('/api/admin/inventory/logs').expect(200)).body;
  assert.equal(logs[0].reason, 'dispose');
  assert.equal(logs[0].disposeReason, 'Hết hạn');
});

test('TC-92 kiểm kê và hủy hàng chưa gán lô: tổng các lô không vượt tồn kho; dữ liệu lô sai bị từ chối', async () => {
  const admin = await loginAdmin();
  const v = await freshVariant(22, 2);
  const today = stockLib.todayVN();
  await admin.post(`/api/admin/variants/${v.id}/stock`).send({ change: 3, reason: 'import', expiresOn: stockLib.addDays(today, 30) }).expect(200);
  // Tồn 5: lô 3, chưa gán lô 2. Kiểm kê thiếu 3: trừ hết phần chưa gán lô rồi trừ lô 1
  await admin.post(`/api/admin/variants/${v.id}/stock`).send({ change: -3, reason: 'adjust', note: 'Kiểm kê' }).expect(200);
  assert.equal(await stockOf(v.id), 2);
  assert.equal((await batchesOf(admin, v.id))[0].qtyLeft, 2);
  const inv = (await admin.get('/api/admin/inventory').expect(200)).body.items.find((it) => it.variantId === v.id);
  assert.equal(inv.unassigned, 0);
  assert.equal(inv.batched, 2);
  // Hủy hàng không theo lô
  await admin.post(`/api/admin/variants/${v.id}/stock`).send({ change: -1, reason: 'dispose', disposeReason: 'damaged' }).expect(200);
  assert.equal(await stockOf(v.id), 1);
  assert.equal((await batchesOf(admin, v.id))[0].qtyLeft, 1);

  const bad = (body) => admin.post(`/api/admin/variants/${v.id}/stock`).send(body).expect(400);
  await bad({ change: 2, reason: 'dispose' });
  await bad({ change: -2, reason: 'import' });
  await bad({ change: 2, reason: 'import', expiresOn: stockLib.addDays(today, 5), producedOn: stockLib.addDays(today, 6) });
  await bad({ change: 2, reason: 'import', batchCode: 'KHONG-HSD' });
  await bad({ change: 2, reason: 'import', expiresOn: '2026-02-30' });
  await bad({ change: -1, reason: 'dispose', disposeReason: 'khong-ro' });
});

// ---------- Giá vốn, lãi gộp, đối soát tiền ----------
async function staffLogin() {
  const staff = browser();
  await staff.post('/api/auth/login').send({ email: 'nhanvien@docapet.local', password: 'NhanVien123' }).expect(200);
  return staff;
}
async function placeOrder(variantId, quantity, paymentMethod = 'cod') {
  return (await request(app).post('/api/orders').send({ customer, items: [{ variantId, quantity }], paymentMethod }).expect(201)).body.orderId;
}
async function completeOrder(admin, code) {
  for (const status of ['confirmed', 'preparing', 'shipping', 'completed']) {
    await admin.patch(`/api/admin/orders/${code}/status`).send({ status }).expect(200);
  }
}

test('TC-93 giá vốn: nhập có giá nhập tính bình quân, đơn giữ giá vốn lúc bán, báo cáo lãi gộp; nhân viên không xem được', async () => {
  const admin = await loginAdmin();
  const v = await freshVariant(23, 0);
  await db.query('UPDATE product_variants SET cost_price = NULL WHERE id = ?', [v.id]);
  const today = stockLib.todayVN();
  await admin.post(`/api/admin/variants/${v.id}/stock`).send({ change: 10, reason: 'import', unitCost: 20000 }).expect(200);
  await admin.post(`/api/admin/variants/${v.id}/stock`).send({ change: 30, reason: 'import', unitCost: 24000, expiresOn: stockLib.addDays(today, 30) }).expect(200);
  await admin.post(`/api/admin/variants/${v.id}/stock`).send({ change: 1, reason: 'import', unitCost: -5 }).expect(400);
  let inv = (await admin.get('/api/admin/inventory').expect(200)).body;
  assert.equal(inv.showCost, true);
  assert.equal(inv.items.find((it) => it.variantId === v.id).costPrice, 23000); // (10×20.000 + 30×24.000) / 40

  const code = await placeOrder(v.id, 2);
  const [line] = await db.query('SELECT oi.unit_cost FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE o.order_code = ?', [code]);
  assert.equal(line.unit_cost, 23000);
  // Đổi giá vốn sau khi bán: đơn cũ giữ nguyên giá vốn lúc bán
  await admin.patch(`/api/admin/variants/${v.id}/cost`).send({ costPrice: 25000 }).expect(200);
  await admin.patch(`/api/admin/variants/${v.id}/cost`).send({ costPrice: 'abc' }).expect(400);
  const detail = (await admin.get(`/api/admin/orders/${code}`).expect(200)).body;
  assert.equal(detail.money.cogs, 46000);
  assert.equal(detail.money.grossProfit, 2 * v.price - 46000);

  const report = (await admin.get(`/api/admin/reports/profit?from=${today}&to=${today}`).expect(200)).body;
  const p = report.products.find((x) => x.quantity >= 2 && x.cogs >= 46000);
  assert.ok(p, 'có dòng sản phẩm vừa bán');
  assert.equal(report.summary.grossProfit, report.summary.costedSales - report.summary.cogs);
  assert.ok(report.summary.uncostedSales >= 0);

  const staff = await staffLogin();
  await staff.get(`/api/admin/reports/profit?from=${today}&to=${today}`).expect(403);
  await staff.patch(`/api/admin/variants/${v.id}/cost`).send({ costPrice: 1 }).expect(403);
  inv = (await staff.get('/api/admin/inventory').expect(200)).body;
  assert.equal(inv.showCost, false);
  assert.equal(inv.items[0].costPrice, undefined);
  const staffDetail = (await staff.get(`/api/admin/orders/${code}`).expect(200)).body;
  assert.equal(staffDetail.money.grossProfit, undefined);
});

test('TC-94 đối soát COD: chỉ đơn COD đã giao chờ nhận tiền; ghi nhận nhiều đơn, bỏ ghi nhận; hàng hủy tính theo giá vốn', async () => {
  const admin = await loginAdmin();
  const v = await freshVariant(24, 20);
  await admin.patch(`/api/admin/variants/${v.id}/cost`).send({ costPrice: 15000 }).expect(200);
  const done = await placeOrder(v.id, 1);
  const open = await placeOrder(v.id, 1);
  await completeOrder(admin, done);
  const today = stockLib.todayVN();
  let rec = (await admin.get(`/api/admin/reconcile?from=${today}&to=${today}`).expect(200)).body;
  assert.ok(rec.codPending.some((o) => o.orderId === done && o.completedAt));
  assert.ok(!rec.codPending.some((o) => o.orderId === open), 'đơn chưa giao không nằm trong danh sách');
  const before = (await admin.get('/api/admin/stats').expect(200)).body;
  assert.ok(before.codUnsettledCount >= 1);

  const res = (await admin.post('/api/admin/reconcile/cod').send({ codes: [done, open], note: 'Phiên GHN 23/12' }).expect(200)).body;
  assert.deepEqual(res.updated, [done]);
  assert.equal(res.failed[0].orderId, open);
  assert.equal(res.amount, (await admin.get(`/api/admin/orders/${done}`).expect(200)).body.finalTotal);
  rec = (await admin.get(`/api/admin/reconcile?from=${today}&to=${today}`).expect(200)).body;
  assert.ok(!rec.codPending.some((o) => o.orderId === done));
  assert.equal(rec.settled.find((s) => s.orderId === done).note, 'Phiên GHN 23/12');
  const again = (await admin.post('/api/admin/reconcile/cod').send({ codes: [done] }).expect(200)).body;
  assert.match(again.failed[0].error, /trước đó/);
  const detail = (await admin.get(`/api/admin/orders/${done}`).expect(200)).body;
  assert.ok(detail.money.codSettledAt);
  assert.equal(detail.paymentMethodCode, 'cod');

  await admin.delete(`/api/admin/reconcile/cod/${done}`).expect(200);
  await admin.delete(`/api/admin/reconcile/cod/${done}`).expect(404);
  rec = (await admin.get(`/api/admin/reconcile?from=${today}&to=${today}`).expect(200)).body;
  assert.ok(rec.codPending.some((o) => o.orderId === done));

  const staff = await staffLogin();
  await staff.get(`/api/admin/reconcile?from=${today}&to=${today}`).expect(403);
  await staff.post('/api/admin/reconcile/cod').send({ codes: [done] }).expect(403);

  // Hủy hàng không theo lô: giá trị theo giá vốn lúc hủy
  await admin.post(`/api/admin/variants/${v.id}/stock`).send({ change: -2, reason: 'dispose', disposeReason: 'damaged' }).expect(200);
  const disp = (await admin.get(`/api/admin/disposals?from=${today}&to=${today}`).expect(200)).body;
  const it = disp.items.find((x) => x.productCode && x.qty === 2 && x.value === 30000);
  assert.ok(it, 'hàng hủy tính 2 × 15.000đ');
  assert.equal(it.atPrice, false);
});

test('TC-95 hoàn tiền cần số tiền và lý do, chỉ quản trị viên; chuyển khoản chờ quá 24 giờ được báo', async () => {
  const admin = await loginAdmin();
  const v = await freshVariant(25, 10);
  const code = await placeOrder(v.id, 1, 'bank');
  const total = (await admin.get(`/api/admin/orders/${code}`).expect(200)).body.finalTotal;
  const pay = (body) => admin.patch(`/api/admin/orders/${code}/payment`).send(body);
  await pay({ paymentStatus: 'paid' }).expect(200);
  await pay({ paymentStatus: 'refunded' }).expect(400);
  await pay({ paymentStatus: 'refunded', refundAmount: total + 1, refundReason: 'Khách đổi ý' }).expect(400);
  await pay({ paymentStatus: 'refunded', refundAmount: 20000, refundReason: '' }).expect(400);
  const staff = await staffLogin();
  await staff.patch(`/api/admin/orders/${code}/payment`).send({ paymentStatus: 'refunded', refundAmount: 1000, refundReason: 'Thử' }).expect(403);
  await pay({ paymentStatus: 'refunded', refundAmount: 20000, refundReason: 'Một hộp bị móp khi giao' }).expect(200);
  await staff.patch(`/api/admin/orders/${code}/payment`).send({ paymentStatus: 'paid' }).expect(403);
  const detail = (await admin.get(`/api/admin/orders/${code}`).expect(200)).body;
  assert.equal(detail.money.refundAmount, 20000);
  assert.equal(detail.money.refundReason, 'Một hộp bị móp khi giao');
  const today = stockLib.todayVN();
  const rec = (await admin.get(`/api/admin/reconcile?from=${today}&to=${today}`).expect(200)).body;
  assert.equal(rec.refunds.find((r) => r.orderId === code).amount, 20000);
  const profit = (await admin.get(`/api/admin/reports/profit?from=${today}&to=${today}`).expect(200)).body;
  assert.ok(profit.summary.refunds >= 20000);
  // Bỏ trạng thái hoàn tiền thì xóa thông tin hoàn
  await pay({ paymentStatus: 'paid' }).expect(200);
  assert.equal((await admin.get(`/api/admin/orders/${code}`).expect(200)).body.money.refundAmount, null);

  // Đơn chuyển khoản chưa trả tiền, đặt từ 25 giờ trước
  const late = await placeOrder(v.id, 1, 'vietqr');
  await db.query('UPDATE orders SET created_at = DATE_SUB(UTC_TIMESTAMP(), INTERVAL 25 HOUR) WHERE order_code = ?', [late]);
  const rec2 = (await admin.get(`/api/admin/reconcile?from=${today}&to=${today}`).expect(200)).body;
  const t = rec2.transfers.find((x) => x.orderId === late);
  assert.equal(t.overdue, true);
  assert.ok(t.hours >= 24);
  assert.ok(!rec2.transfers.some((x) => x.orderId === code), 'đơn đã thanh toán không nằm trong danh sách chờ');
  const stats = (await admin.get('/api/admin/stats').expect(200)).body;
  assert.ok(stats.transfersOverdue >= 1);
  const pulse = (await admin.get('/api/admin/orders/pulse').expect(200)).body;
  assert.ok(pulse.transfersOverdue >= 1);
  assert.equal((await staff.get('/api/admin/orders/pulse').expect(200)).body.transfersOverdue, undefined);
});

// ---------- Thư báo trạng thái đơn cho khách ----------
test('TC-96 thư báo khách: nhận đơn, xác nhận, đang giao, đã giao; bếp chuẩn bị không gửi; khách tự hủy có thư; không email thì không thư; email sai bị từ chối', async () => {
  const admin = await loginAdmin();
  const v = await freshVariant(24, 20);
  const wait = () => new Promise((r) => setTimeout(r, 50));
  const email = 'khach.tc96@example.com';
  const mails = () => mailer.outbox.filter((m) => m.to === email);

  await request(app).post('/api/orders').send({ customer: { ...customer, email: 'khong-phai-email' }, items: [{ variantId: v.id, quantity: 1 }] }).expect(400);

  const created = (await request(app).post('/api/orders')
    .send({ customer: { ...customer, email: '  Khach.TC96@Example.com ' }, items: [{ variantId: v.id, quantity: 1 }] }).expect(201)).body;
  const code = created.orderId;
  await wait();
  assert.equal(mails().length, 1, 'email được chuẩn hóa chữ thường');
  assert.ok(mails()[0].subject.includes('đã nhận đơn') && mails()[0].subject.includes(code), mails()[0].subject);
  assert.ok(!mails()[0].text.includes(customer.phone), 'thư không ghi số điện thoại');
  const detail = (await admin.get(`/api/admin/orders/${code}`).expect(200)).body;
  assert.equal(detail.customerEmail, email);

  for (const status of ['confirmed', 'preparing', 'shipping', 'completed']) {
    await admin.patch(`/api/admin/orders/${code}/status`).send({ status }).expect(200);
  }
  await wait();
  const subjects = mails().map((m) => m.subject);
  assert.deepEqual(subjects.map((s) => s.replace(` ${code}`, '')),
    ['DOCA PET đã nhận đơn', 'Đơn đã được xác nhận', 'Đơn đang được giao', 'Đơn đã giao thành công']);
  assert.match(mails()[2].text, /chuẩn bị/); // COD chưa trả tiền lúc đang giao

  // Khách tự hủy: có thư báo hủy
  const other = (await request(app).post('/api/orders')
    .send({ customer: { ...customer, email }, items: [{ variantId: v.id, quantity: 1 }] }).expect(201)).body.orderId;
  await request(app).post(`/api/orders/${other}/cancel`).send({ phone: customer.phone }).expect(200);
  await wait();
  assert.ok(mails().some((m) => m.subject === `Đơn đã bị hủy ${other}`));

  // Đổi trạng thái hàng loạt cũng gửi thư cho từng đơn
  const bulk = (await request(app).post('/api/orders')
    .send({ customer: { ...customer, email }, items: [{ variantId: v.id, quantity: 1 }] }).expect(201)).body.orderId;
  await admin.post('/api/admin/orders/bulk-status').send({ codes: [bulk], status: 'confirmed' }).expect(200);
  await wait();
  assert.ok(mails().some((m) => m.subject === `Đơn đã được xác nhận ${bulk}`));

  // Không nhập email: không có thư cho khách (chỉ thư báo cửa hàng)
  const before = mailer.outbox.length;
  const plain = (await request(app).post('/api/orders').send({ customer, items: [{ variantId: v.id, quantity: 1 }] }).expect(201)).body.orderId;
  await admin.patch(`/api/admin/orders/${plain}/status`).send({ status: 'confirmed' }).expect(200);
  await wait();
  assert.deepEqual(mailer.outbox.slice(before).map((m) => m.to), ['bep.test@docapet.local']);

  // Máy chủ thư hỏng: trạng thái vẫn đổi được, lỗi chỉ ghi log
  const realSend = mailer.send;
  const realError = console.error;
  const logged = [];
  mailer.send = async () => { throw new Error('SMTP giả lập hỏng'); };
  console.error = (...args) => logged.push(args.join(' '));
  try {
    await admin.patch(`/api/admin/orders/${bulk}/status`).send({ status: 'preparing' }).expect(200);
    await admin.patch(`/api/admin/orders/${bulk}/status`).send({ status: 'shipping' }).expect(200);
    await wait();
    assert.ok(logged.some((l) => l.includes(bulk) && l.includes('SMTP giả lập hỏng')), JSON.stringify(logged));
  } finally {
    mailer.send = realSend;
    console.error = realError;
  }
});

// ==================== Sửa lỗi ngày 26/12/2026 (sau kỳ thực tập) ====================
const pricingLib = require('../../src/services/pricing');
const configLib = require('../../src/config');

test('TC-97 nhiều người đặt cùng lúc: kho 5, 12 đơn gửi đồng thời thì đúng 5 đơn thành công, kho còn 0', async () => {
  const v = await freshVariant(30, 5);
  const results = await Promise.all(Array.from({ length: 12 }, () =>
    request(app).post('/api/orders').send({ customer, items: [{ variantId: v.id, quantity: 1 }], paymentMethod: 'cod' })));
  const codes = results.map((r) => r.status).sort();
  assert.equal(codes.filter((s) => s === 201).length, 5, JSON.stringify(codes));
  assert.equal(codes.filter((s) => s === 409).length, 7, JSON.stringify(codes));
  assert.equal(await stockOf(v.id), 0);
  const [sold] = await db.query('SELECT COALESCE(SUM(quantity), 0) AS q FROM order_items WHERE variant_id = ?', [v.id]);
  assert.equal(Number(sold.q), 5);
});

test('TC-98 khách hủy đúng lúc nhân viên xác nhận: chỉ một bên thành công; nhân viên vẫn hủy được đơn đã xác nhận', async () => {
  const admin = await loginAdmin();
  const v = await freshVariant(31, 50);
  let confirmedWins = 0;
  let cancelWins = 0;
  for (let i = 0; i < 15; i += 1) {
    const code = await placeOrder(v.id, 1);
    const [confirm, cancel] = await Promise.all([
      admin.patch(`/api/admin/orders/${code}/status`).send({ status: 'confirmed' }),
      request(app).post(`/api/orders/${code}/cancel`).send({ phone: customer.phone })
    ]);
    assert.equal([confirm.status, cancel.status].filter((s) => s === 200).length, 1, `${code}: ${confirm.status}/${cancel.status}`);
    const [row] = await db.query('SELECT status FROM orders WHERE order_code = ?', [code]);
    if (confirm.status === 200) {
      confirmedWins += 1;
      assert.equal(row.status, 'confirmed');
      assert.equal(cancel.status, 409);
      assert.match(cancel.body.error, /đã được cửa hàng xác nhận/);
    } else {
      cancelWins += 1;
      assert.equal(row.status, 'cancelled');
      assert.equal(confirm.status, 409);
    }
  }
  assert.equal(confirmedWins + cancelWins, 15);
  // Nhân viên hủy đơn đã xác nhận như trước
  const code = await placeOrder(v.id, 1);
  await admin.patch(`/api/admin/orders/${code}/status`).send({ status: 'confirmed' }).expect(200);
  await request(app).post(`/api/orders/${code}/cancel`).send({ phone: customer.phone }).expect(409);
  await admin.patch(`/api/admin/orders/${code}/status`).send({ status: 'cancelled' }).expect(200);
});

test('TC-99 giao định kỳ chỉ áp dụng cho đồ ăn: phụ kiện gửi subscription bị từ chối, đồ ăn được giảm 10%', async () => {
  const [acc] = await db.query(
    `SELECT v.id, v.price FROM product_variants v JOIN products p ON p.id = v.product_id JOIN categories c ON c.id = p.category_id
     WHERE c.is_food = 0 AND v.is_active = 1 AND p.is_active = 1 ORDER BY v.id LIMIT 1`);
  assert.ok(acc, 'có ít nhất một phụ kiện đang bán');
  await db.query('UPDATE product_variants SET stock = 10 WHERE id = ?', [acc.id]);
  const res = await request(app).post('/api/orders').send({ customer, items: [{ variantId: acc.id, quantity: 1, subscription: true }] }).expect(400);
  assert.match(res.body.error, /không có lựa chọn giao định kỳ/);
  assert.equal(await stockOf(acc.id), 10);
  // Phụ kiện mua lẻ vẫn đặt được, đúng giá gốc
  const plain = await request(app).post('/api/orders').send({ customer, items: [{ variantId: acc.id, quantity: 1 }] }).expect(201);
  assert.equal(plain.body.items[0].unitPrice, acc.price);
  // Đồ ăn giao định kỳ: giảm 10% (đọc giá hiện tại, TC-53 đã đổi giá món này)
  const [{ price: foodPrice }] = await db.query('SELECT price FROM product_variants WHERE id = ?', [variant.id]);
  const food = await request(app).post('/api/orders').send({ customer, items: [{ variantId: variant.id, quantity: 1, subscription: true }] }).expect(201);
  assert.equal(food.body.items[0].unitPrice, pricingLib.unitPriceFor(foodPrice, true));
  assert.ok(food.body.items[0].unitPrice < foodPrice);
});

test('TC-100 số điện thoại +84 và 0 là một: đặt bằng +84 tra bằng 0, đơn cũ lưu +84 vẫn tra và hủy được', async () => {
  const v = await freshVariant(32, 10);
  const created = await request(app).post('/api/orders')
    .send({ customer: { ...customer, phone: '+84 908 765 432' }, items: [{ variantId: v.id, quantity: 1 }] }).expect(201);
  const code = created.body.orderId;
  assert.equal(created.body.customer.phone, '0908765432');
  await request(app).get('/api/orders/lookup').query({ code, phone: '0908765432' }).expect(200);
  await request(app).get('/api/orders/lookup').query({ code, phone: '+84908765432' }).expect(200);
  await request(app).get('/api/orders/lookup').query({ code, phone: '0908765433' }).expect(404);
  // Đơn tạo trước khi sửa lỗi còn lưu dạng +84
  await db.query('UPDATE orders SET phone = ? WHERE order_code = ?', ['+84908765432', code]);
  await request(app).get('/api/orders/lookup').query({ code, phone: '0908 765 432' }).expect(200);
  await request(app).post(`/api/orders/${code}/cancel`).send({ phone: '0908765432' }).expect(200);
  // Tài khoản: số +84 được lưu về dạng 0
  const b = browser();
  await b.post('/api/auth/register').send({ fullName: 'Số Quốc Tế', email: 'so84@example.com', password: 'matkhau123', phone: '+84 912 345 678' }).expect(201);
  const me = (await b.get('/api/auth/me').expect(200)).body.user;
  assert.equal(me.phone, '0912345678');
});

test('TC-101 lỗi CSDL khi đọc phiên không xóa cookie đăng nhập; token sai mới xóa', async () => {
  const b = browser();
  await b.post('/api/auth/register').send({ fullName: 'Phiên Bền', email: 'phienben@example.com', password: 'matkhau123' }).expect(201);
  const realQuery = db.query;
  db.query = async (sql, params) => {
    if (/FROM users WHERE id = \?/.test(sql)) throw new Error('Mất kết nối CSDL (giả lập)');
    return realQuery(sql, params);
  };
  let res;
  try {
    res = await b.get('/api/auth/me');
  } finally {
    db.query = realQuery;
  }
  assert.equal(res.status, 500);
  assert.ok(!(res.headers['set-cookie'] || []).some((c) => c.startsWith(configLib.jwt.cookieName + '=')), 'không xóa cookie');
  // CSDL hoạt động lại: vẫn đăng nhập, không phải đăng nhập lại
  assert.equal((await b.get('/api/auth/me').expect(200)).body.user.email, 'phienben@example.com');
  // Token sai chữ ký: xóa cookie như cũ
  const bad = await request(app).get('/api/auth/me').set('Cookie', `${configLib.jwt.cookieName}=abc.def.ghi`).expect(200);
  assert.equal(bad.body.user, null);
  assert.ok((bad.headers['set-cookie'] || []).some((c) => c.startsWith(configLib.jwt.cookieName + '=;')));
});

test('TC-102 đơn chuyển khoản chưa nhận tiền chuyển sang "Đang giao": hỏi lại, xác nhận thì cho qua (cả đổi hàng loạt)', async () => {
  const admin = await loginAdmin();
  const v = await freshVariant(33, 20);
  const toPreparing = async (code) => {
    for (const status of ['confirmed', 'preparing']) await admin.patch(`/api/admin/orders/${code}/status`).send({ status }).expect(200);
  };
  const bank = await placeOrder(v.id, 1, 'bank');
  await toPreparing(bank);
  const warn = await admin.patch(`/api/admin/orders/${bank}/status`).send({ status: 'shipping' }).expect(409);
  assert.equal(warn.body.code, 'UNPAID_TRANSFER');
  assert.deepEqual(warn.body.orders, [bank]);
  assert.match(warn.body.error, /chưa ghi nhận đã nhận tiền/);
  assert.equal((await admin.get(`/api/admin/orders/${bank}`).expect(200)).body.statusCode, 'preparing');
  await admin.patch(`/api/admin/orders/${bank}/status`).send({ status: 'shipping', confirmUnpaid: true }).expect(200);

  // Đã ghi nhận tiền thì không hỏi; COD không hỏi
  const paid = await placeOrder(v.id, 1, 'vietqr');
  await toPreparing(paid);
  await admin.patch(`/api/admin/orders/${paid}/payment`).send({ paymentStatus: 'paid' }).expect(200);
  await admin.patch(`/api/admin/orders/${paid}/status`).send({ status: 'shipping' }).expect(200);

  // Hàng loạt: có một đơn chuyển khoản chưa trả thì hỏi lại, chưa đổi đơn nào
  const qr = await placeOrder(v.id, 1, 'vietqr');
  const cod = await placeOrder(v.id, 1, 'cod');
  await toPreparing(qr);
  await toPreparing(cod);
  const bulkWarn = await admin.post('/api/admin/orders/bulk-status').send({ codes: [cod, qr], status: 'shipping' }).expect(409);
  assert.equal(bulkWarn.body.code, 'UNPAID_TRANSFER');
  assert.deepEqual(bulkWarn.body.orders, [qr]);
  assert.equal((await admin.get(`/api/admin/orders/${cod}`).expect(200)).body.statusCode, 'preparing');
  const bulk = await admin.post('/api/admin/orders/bulk-status').send({ codes: [cod, qr], status: 'shipping', confirmUnpaid: true }).expect(200);
  assert.deepEqual(bulk.body.updated.sort(), [cod, qr].sort());
});

test('TC-103 gửi trùng cùng khóa chỉ tạo một đơn, trừ kho một lần, báo cửa hàng một lần', async () => {
  const v = await freshVariant(34, 10);
  const requestKey = require('crypto').randomUUID();
  const body = { customer, items: [{ variantId: v.id, quantity: 2 }], paymentMethod: 'cod', requestKey };
  const [a, b] = await Promise.all([request(app).post('/api/orders').send(body), request(app).post('/api/orders').send(body)]);
  assert.deepEqual([a.status, b.status].sort(), [200, 201]);
  assert.equal(a.body.orderId, b.body.orderId);
  const again = await request(app).post('/api/orders').send(body).expect(200);
  assert.equal(again.body.orderId, a.body.orderId);
  assert.equal(await stockOf(v.id), 8);
  const [count] = await db.query('SELECT COUNT(*) AS n FROM orders WHERE request_key = ?', [requestKey]);
  assert.equal(Number(count.n), 1);
  await wait(80);
  assert.equal(mailer.outbox.filter((m) => m.subject.includes(a.body.orderId)).length, 1);
  // Khóa khác là đơn khác; khóa sai dạng bị từ chối
  await request(app).post('/api/orders').send({ ...body, requestKey: require('crypto').randomUUID() }).expect(201);
  await request(app).post('/api/orders').send({ ...body, requestKey: 'ngan' }).expect(400);
});

test('TC-104 địa chỉ quá dài trả 400, dữ liệu gửi lên quá lớn trả 413 (không còn lỗi 500)', async () => {
  const v = await freshVariant(35, 10);
  const longAddress = { ...customer, address: 'Số 12 ' + 'đường rất dài '.repeat(13), district: 'Phường ' + 'Tân '.repeat(18) };
  assert.ok(longAddress.address.length <= 200 && longAddress.district.length <= 80);
  const res = await request(app).post('/api/orders').send({ customer: longAddress, items: [{ variantId: v.id, quantity: 1 }] }).expect(400);
  assert.match(res.body.error, /Địa chỉ giao hàng quá dài/);
  assert.equal(await stockOf(v.id), 10);
  const big = await request(app).post('/api/orders').set('Content-Type', 'application/json')
    .send(JSON.stringify({ customer, deliveryNote: 'x'.repeat(150 * 1024), items: [{ variantId: v.id, quantity: 1 }] })).expect(413);
  assert.equal(big.body.error, 'Dữ liệu gửi lên quá lớn.');
});

test('TC-105 giá đổi sau khi khách mở trang: báo giá mới, không tạo đơn; khách xác nhận giá mới thì đặt được', async () => {
  const v = await freshVariant(36, 10);
  const oldPrice = v.price;
  const newPrice = oldPrice + 5000;
  await db.query('UPDATE product_variants SET price = ? WHERE id = ?', [newPrice, v.id]);
  try {
    const [{ n: before }] = await db.query('SELECT COUNT(*) AS n FROM orders');
    const res = await request(app).post('/api/orders')
      .send({ customer, items: [{ variantId: v.id, quantity: 2, expectedUnitPrice: oldPrice }] }).expect(409);
    assert.equal(res.body.code, 'PRICE_CHANGED');
    assert.deepEqual(res.body.priceChanges.map((c) => [c.variantId, c.oldPrice, c.newPrice]), [[v.id, oldPrice, newPrice]]);
    const [{ n: after }] = await db.query('SELECT COUNT(*) AS n FROM orders');
    assert.equal(Number(after), Number(before), 'không tạo đơn');
    assert.equal(await stockOf(v.id), 10);
    const ok = await request(app).post('/api/orders')
      .send({ customer, items: [{ variantId: v.id, quantity: 2, expectedUnitPrice: newPrice }] }).expect(201);
    assert.equal(ok.body.subtotal, newPrice * 2);
    // Không gửi đơn giá (gọi API trực tiếp): máy chủ tự tính như trước
    await request(app).post('/api/orders').send({ customer, items: [{ variantId: v.id, quantity: 1 }] }).expect(201);
  } finally {
    await db.query('UPDATE product_variants SET price = ? WHERE id = ?', [oldPrice, v.id]);
  }
});

test('TC-106 cùng khóa nhưng nội dung đã đổi: không báo thành công, chỉ trả mã đơn trước, không tạo thêm đơn', async () => {
  const v = await freshVariant(37, 10);
  const v2 = await freshVariant(38, 10);
  const requestKey = require('crypto').randomUUID();
  const body = { customer, items: [{ variantId: v.id, quantity: 1 }], paymentMethod: 'cod', requestKey };
  const first = await request(app).post('/api/orders').send(body).expect(201);
  // Phản hồi bị mất, khách sửa địa chỉ và thêm món rồi bấm lại với khóa cũ
  const changed = {
    ...body,
    customer: { ...customer, address: '45 Nguyễn Huệ, Phường Bến Nghé' },
    items: [{ variantId: v.id, quantity: 1 }, { variantId: v2.id, quantity: 2 }]
  };
  const res = await request(app).post('/api/orders').send(changed).expect(409);
  assert.equal(res.body.code, 'ORDER_ALREADY_PLACED');
  assert.equal(res.body.orderCode, first.body.orderId);
  assert.deepEqual(Object.keys(res.body).sort(), ['code', 'error', 'orderCode'], 'không trả thông tin đơn');
  // Từng trường trong nội dung đều tính: đổi một trường cũng không bị coi là gửi trùng
  const variants = [
    { ...body, customer: { ...customer, name: 'Người Nhận Khác' } },
    { ...body, customer: { ...customer, phone: '0912345678' } },
    { ...body, customer: { ...customer, email: 'khac@example.com' } },
    { ...body, deliveryNote: 'Giao giờ hành chính' },
    { ...body, shippingMethod: 'express' },
    { ...body, paymentMethod: 'bank' },
    { ...body, voucherCode: 'DOCA10' },
    { ...body, items: [{ variantId: v.id, quantity: 2 }] },
    { ...body, items: [{ variantId: v.id, quantity: 1, subscription: true }] }
  ];
  for (const b of variants) {
    const r = await request(app).post('/api/orders').send(b);
    assert.equal(r.status, 409, JSON.stringify(b).slice(0, 120));
    assert.equal(r.body.code, 'ORDER_ALREADY_PLACED');
  }
  const [{ n }] = await db.query('SELECT COUNT(*) AS n FROM orders WHERE request_key = ?', [requestKey]);
  assert.equal(Number(n), 1);
  const [order] = await db.query('SELECT id, address FROM orders WHERE order_code = ?', [first.body.orderId]);
  assert.match(order.address, /^12 Lê Lợi/);
  const [{ n: itemCount }] = await db.query('SELECT COUNT(*) AS n FROM order_items WHERE order_id = ?', [order.id]);
  assert.equal(Number(itemCount), 1);
  assert.equal(await stockOf(v.id), 9);
  assert.equal(await stockOf(v2.id), 10);
  // Cùng nội dung (kể cả gộp dòng, đổi thứ tự trường) vẫn là gửi trùng: trả lại đơn cũ
  const same = await request(app).post('/api/orders')
    .send({ ...body, items: [{ variantId: v.id, quantity: 1, expectedUnitPrice: v.price }] }).expect(200);
  assert.equal(same.body.orderId, first.body.orderId);
  // Khóa mới (khách chủ động đặt lại) thì tạo đơn mới với thông tin mới
  const fresh = await request(app).post('/api/orders').send({ ...changed, requestKey: require('crypto').randomUUID() }).expect(201);
  assert.notEqual(fresh.body.orderId, first.body.orderId);
});

test('TC-107 hai lần gửi giống hệt cùng khóa, cùng lúc, kho chỉ còn 1: một 201, một 200, cùng một đơn', async () => {
  for (let i = 0; i < 15; i += 1) {
    const v = await freshVariant(39, 1);
    const body = { customer, items: [{ variantId: v.id, quantity: 1 }], paymentMethod: 'cod', requestKey: require('crypto').randomUUID() };
    const [a, b] = await Promise.all([request(app).post('/api/orders').send(body), request(app).post('/api/orders').send(body)]);
    assert.deepEqual([a.status, b.status].sort(), [200, 201], `lần ${i + 1}: ${a.status} ${a.body.error || ''} / ${b.status} ${b.body.error || ''}`);
    assert.equal(a.body.orderId, b.body.orderId);
    assert.equal(await stockOf(v.id), 0);
  }
});

test('TC-108 hai lần gửi giống hệt cùng khóa, cùng lúc, mã giảm giá còn đúng 1 lượt: cùng một đơn, dùng 1 lượt', async () => {
  const v = await freshVariant(40, 100);
  await db.query(
    "INSERT INTO vouchers (code, description, discount_type, discount_value, usage_limit, used_count) VALUES ('MOTLUOT', 'Kiểm thử TC-108', 'fixed', 10000, 1, 0)"
  );
  try {
    for (let i = 0; i < 10; i += 1) {
      await db.query("UPDATE vouchers SET used_count = 0 WHERE code = 'MOTLUOT'");
      const body = {
        customer, items: [{ variantId: v.id, quantity: 1 }], paymentMethod: 'cod', voucherCode: 'MOTLUOT',
        requestKey: require('crypto').randomUUID()
      };
      const [a, b] = await Promise.all([request(app).post('/api/orders').send(body), request(app).post('/api/orders').send(body)]);
      assert.deepEqual([a.status, b.status].sort(), [200, 201], `lần ${i + 1}: ${a.status} ${a.body.error || ''} / ${b.status} ${b.body.error || ''}`);
      assert.equal(a.body.orderId, b.body.orderId);
      assert.equal(a.body.discount, 10000);
      const [voucher] = await db.query("SELECT used_count FROM vouchers WHERE code = 'MOTLUOT'");
      assert.equal(Number(voucher.used_count), 1);
    }
  } finally {
    await db.query("DELETE FROM vouchers WHERE code = 'MOTLUOT'");
  }
});

test('TC-109 đơn chưa thu tiền thì không ghi hoàn tiền được, đối soát và lãi gộp không đổi; đã thu rồi mới ghi được', async () => {
  const admin = await loginAdmin();
  const v = await freshVariant(41, 10);
  const code = await placeOrder(v.id, 1);
  const today = stockLib.todayVN();
  const pay = (body) => admin.patch(`/api/admin/orders/${code}/payment`).send(body);
  const refund = { paymentStatus: 'refunded', refundAmount: 10000, refundReason: 'Hộp bị móp' };
  const totals = async () => [
    (await admin.get(`/api/admin/reconcile?from=${today}&to=${today}`).expect(200)).body.refundTotal,
    (await admin.get(`/api/admin/reports/profit?from=${today}&to=${today}`).expect(200)).body.summary.refunds
  ];
  const before = await totals();
  const res = await pay(refund).expect(409);
  assert.match(res.body.error, /chưa thanh toán/);
  let detail = (await admin.get(`/api/admin/orders/${code}`).expect(200)).body;
  assert.equal(detail.paymentStatus, 'unpaid');
  assert.equal(detail.money.refundAmount, null);
  assert.deepEqual(await totals(), before, 'đối soát và lãi gộp không đổi');

  await pay({ paymentStatus: 'paid' }).expect(200);
  await pay(refund).expect(200);
  await pay({ ...refund, refundAmount: 12000 }).expect(200); // sửa lại số tiền của lần hoàn đã ghi
  assert.deepEqual(await totals(), before.map((n) => n + 12000));
  // Giao xong đơn COD đã ghi hoàn tiền: không chuyển ngược về "Đã thanh toán" làm mất lần hoàn
  await completeOrder(admin, code);
  detail = (await admin.get(`/api/admin/orders/${code}`).expect(200)).body;
  assert.equal(detail.paymentStatus, 'refunded');
  assert.equal(detail.money.refundAmount, 12000);
  assert.deepEqual(await totals(), before.map((n) => n + 12000));
});

test('TC-110 mã giảm giá bị sửa sau khi khách áp dụng: báo tổng mới, không tạo đơn; khách xác nhận thì đặt được', async () => {
  const v = await freshVariant(42, 10);
  await db.query(
    "INSERT INTO vouchers (code, description, discount_type, discount_value, usage_limit, used_count) VALUES ('DOIMUC', 'Kiểm thử TC-110', 'fixed', 10000, 5, 0)"
  );
  const count = async () => Number((await db.query('SELECT COUNT(*) AS n FROM orders'))[0].n);
  const body = {
    customer, items: [{ variantId: v.id, quantity: 1, expectedUnitPrice: v.price }], paymentMethod: 'cod', voucherCode: 'DOIMUC',
    requestKey: require('crypto').randomUUID()
  };
  const send = (extra) => request(app).post('/api/orders').send({ ...body, ...extra });
  try {
    const seen = pricingLib.computeTotals([{ unitPrice: v.price, quantity: 1 }], { discount_type: 'fixed', discount_value: 10000 }, 'standard').total;
    await db.query("UPDATE vouchers SET discount_value = 4000 WHERE code = 'DOIMUC'");
    const now = pricingLib.computeTotals([{ unitPrice: v.price, quantity: 1 }], { discount_type: 'fixed', discount_value: 4000 }, 'standard').total;
    assert.notEqual(seen, now);
    const before = await count();
    const res = await send({ expectedTotal: seen }).expect(409);
    assert.equal(res.body.code, 'TOTAL_CHANGED');
    assert.deepEqual([res.body.oldTotal, res.body.newTotal, res.body.discount], [seen, now, 4000]);
    assert.deepEqual([res.body.voucher.code, res.body.voucher.discountValue], ['DOIMUC', 4000]);
    assert.equal(await count(), before, 'không tạo đơn');
    assert.equal(await stockOf(v.id), 10);
    assert.equal(Number((await db.query("SELECT used_count FROM vouchers WHERE code = 'DOIMUC'"))[0].used_count), 0);
    // Khách bấm lại với tổng mới, cùng requestKey
    const ok = await send({ expectedTotal: now }).expect(201);
    assert.equal(ok.body.finalTotal, now);
    // Gửi trùng (phản hồi bị mất) vẫn trả lại đơn đã tạo, kể cả khi mã đổi tiếp
    await db.query("UPDATE vouchers SET discount_value = 1000 WHERE code = 'DOIMUC'");
    assert.equal((await send({ expectedTotal: now }).expect(200)).body.orderId, ok.body.orderId);
    // Không gửi tổng (gọi API trực tiếp): máy chủ tự tính như trước; tổng sai dạng: 400
    await send({ requestKey: undefined }).expect(201);
    await send({ requestKey: undefined, expectedTotal: 'abc' }).expect(400);
  } finally {
    await db.query("DELETE FROM vouchers WHERE code = 'DOIMUC'");
  }
});

test('TC-111 hàng hủy: nhân viên thấy giá trị theo giá bán, không suy ra được giá vốn; quản trị viên thấy theo giá vốn', async () => {
  const admin = await loginAdmin();
  const v = await freshVariant(43, 10);
  await admin.patch(`/api/admin/variants/${v.id}/cost`).send({ costPrice: 12347 }).expect(200);
  await admin.post(`/api/admin/variants/${v.id}/stock`).send({ change: -3, reason: 'dispose', disposeReason: 'quality', note: 'TC-111' }).expect(200);
  const today = stockLib.todayVN();
  const read = async (who) => (await who.get(`/api/admin/disposals?from=${today}&to=${today}`).expect(200)).body;
  const forAdmin = await read(admin);
  const forStaff = await read(await staffLogin());
  const line = (r) => r.items.find((it) => it.note === 'TC-111');
  assert.deepEqual([line(forAdmin).value, line(forAdmin).atPrice], [3 * 12347, false]);
  assert.deepEqual([line(forStaff).value, line(forStaff).atPrice], [3 * v.price, true]);
  // Mọi dòng và mọi tổng của nhân viên đều theo giá bán
  assert.ok(forStaff.items.every((it) => it.atPrice));
  assert.equal(forStaff.atPriceQty, forStaff.totalQty);
  assert.equal(forStaff.totalValue, forStaff.items.reduce((s, it) => s + it.value, 0));
  assert.equal(forStaff.byReason.reduce((s, r) => s + r.value, 0), forStaff.totalValue);
  assert.ok(!JSON.stringify(forStaff).includes('12347') && !JSON.stringify(forStaff).includes(String(3 * 12347)));
});

test('TC-112 hủy lô cùng lúc với đơn mua cùng món: cả hai đều xong, kho và lô khớp nhau', async () => {
  const admin = await loginAdmin();
  const rounds = 40;
  const v = await freshVariant(45, 0);
  const today = stockLib.todayVN();
  await admin.post(`/api/admin/variants/${v.id}/stock`).send({ change: 4 * rounds, reason: 'import', expiresOn: stockLib.addDays(today, 30), batchCode: 'TC-112' }).expect(200);
  const batch = (await batchesOf(admin, v.id))[0];
  for (let i = 0; i < rounds; i += 1) {
    const [order, disposed] = await Promise.all([
      request(app).post('/api/orders').send({ customer, items: [{ variantId: v.id, quantity: 1 }], paymentMethod: 'cod' }),
      admin.post(`/api/admin/batches/${batch.id}/dispose`).send({ qty: 1, reason: 'damaged' })
    ]);
    assert.deepEqual([order.status, disposed.status], [201, 200], `lần ${i + 1}: ${order.body.error || ''} / ${disposed.body.error || ''}`);
  }
  assert.equal(await stockOf(v.id), 2 * rounds);
  assert.equal((await batchesOf(admin, v.id))[0].qtyLeft, 2 * rounds);
  await admin.post('/api/admin/batches/99999999/dispose').send({ qty: 1, reason: 'damaged' }).expect(404);
});

test('TC-113 món thuộc danh mục đã ẩn không đặt được, kho không đổi; hiện lại danh mục thì đặt được', async () => {
  const v = await freshVariant(46, 5);
  const [{ category_id: categoryId }] = await db.query('SELECT p.category_id FROM products p JOIN product_variants v ON v.product_id = p.id WHERE v.id = ?', [v.id]);
  const body = { customer, items: [{ variantId: v.id, quantity: 1 }], paymentMethod: 'cod' };
  await db.query('UPDATE categories SET is_active = 0 WHERE id = ?', [categoryId]);
  try {
    const res = await request(app).post('/api/orders').send(body).expect(409);
    assert.match(res.body.error, /ngừng bán/);
    assert.equal(await stockOf(v.id), 5);
  } finally {
    await db.query('UPDATE categories SET is_active = 1 WHERE id = ?', [categoryId]);
  }
  await request(app).post('/api/orders').send(body).expect(201);
  // Quy cách không tồn tại vẫn báo ngừng bán, không lỗi 500
  await request(app).post('/api/orders').send({ ...body, items: [{ variantId: 99999999, quantity: 1 }] }).expect(409);
});

test('TC-114 quản trị viên tạo link đặt lại mật khẩu cho khách: dùng một lần, link mới làm link cũ hết hiệu lực; nhân viên và khách không tạo được', async () => {
  const admin = await loginAdmin();
  const email = 'quen.goi.dien@example.com';
  const own = browser();
  await own.post('/api/auth/register').send({ fullName: 'Khách Gọi Điện', email, password: 'matkhau123' }).expect(201);
  const [{ id }] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
  const url = `/api/admin/customers/${id}/reset-link`;

  await request(app).post(url).expect(401);
  await own.post(url).expect(403);
  await (await staffLogin()).post(url).expect(403);
  const [{ n }] = await db.query('SELECT COUNT(*) AS n FROM password_resets WHERE user_id = ?', [id]);
  assert.equal(Number(n), 0);

  const mails = mailer.outbox.length;
  const make = async () => {
    const res = await admin.post(url).expect(201);
    assert.equal(res.body.minutes, 30);
    return res.body.path.match(/^\/reset-password\.html#token=([A-Za-z0-9_-]{43})$/)[1];
  };
  // Không bị giới hạn 3 thư/giờ của đường tự yêu cầu, và không gửi thư nào
  let old;
  for (let i = 0; i < 4; i += 1) old = await make();
  const token = await make();
  await wait(50);
  assert.equal(mailer.outbox.length, mails);
  // CSDL chỉ giữ SHA-256 của mã
  const rows = await db.query('SELECT token_hash FROM password_resets WHERE user_id = ? AND used_at IS NULL', [id]);
  assert.deepEqual(rows.map((r) => r.token_hash), [crypto.createHash('sha256').update(token).digest('hex')]);

  await request(app).post('/api/auth/reset-password').send({ token: old, password: 'matkhaucu999' }).expect(400);
  await request(app).post('/api/auth/reset-password').send({ token, password: 'matkhaumoi456' }).expect(200);
  await request(app).post('/api/auth/reset-password').send({ token, password: 'matkhaukhac789' }).expect(400);
  await request(app).post('/api/auth/login').send({ email, password: 'matkhau123' }).expect(401);
  await request(app).post('/api/auth/login').send({ email, password: 'matkhaumoi456' }).expect(200);

  // Tài khoản bị khóa, tài khoản nhân viên / quản trị, mã không có: không tạo link
  await db.query('UPDATE users SET is_active = 0 WHERE id = ?', [id]);
  await admin.post(url).expect(409);
  for (const role of ['staff', 'admin']) {
    const [u] = await db.query('SELECT id FROM users WHERE role = ? LIMIT 1', [role]);
    await admin.post(`/api/admin/customers/${u.id}/reset-link`).expect(404);
  }
  await admin.post('/api/admin/customers/99999999/reset-link').expect(404);
});

test('TC-115 đơn đã hủy: COD chưa thu tiền không đánh dấu "Đã thanh toán" được; chuyển khoản vẫn được để ghi hoàn tiền', async () => {
  const admin = await loginAdmin();
  const v = await freshVariant(47, 10);
  const pay = (code, body) => admin.patch(`/api/admin/orders/${code}/payment`).send(body);
  const cancel = (code) => admin.patch(`/api/admin/orders/${code}/status`).send({ status: 'cancelled' }).expect(200);
  const refund = { paymentStatus: 'refunded', refundAmount: 5000, refundReason: 'Khách hủy đơn' };

  const cod = await placeOrder(v.id, 1);
  await cancel(cod);
  const res = await pay(cod, { paymentStatus: 'paid' }).expect(409);
  assert.match(res.body.error, /COD đã hủy/);
  assert.equal((await admin.get(`/api/admin/orders/${cod}`).expect(200)).body.paymentStatus, 'unpaid');

  const bank = await placeOrder(v.id, 1, 'bank');
  await cancel(bank);
  await pay(bank, { paymentStatus: 'paid' }).expect(200);
  await pay(bank, refund).expect(200);

  // COD đã thu trước rồi mới hủy: ghi hoàn được, bỏ ghi hoàn cũng được
  const early = await placeOrder(v.id, 1);
  await pay(early, { paymentStatus: 'paid' }).expect(200);
  await cancel(early);
  await pay(early, refund).expect(200);
  await pay(early, { paymentStatus: 'paid' }).expect(200);
});

test('TC-116 CSDL lỗi khi mở trang sản phẩm: trình duyệt nhận trang báo lỗi 500, API vẫn nhận JSON', async () => {
  const catalog = require('../../src/services/catalog');
  const real = catalog.getProductByCode;
  catalog.getProductByCode = async () => { throw new Error('connect ECONNREFUSED 127.0.0.1:3307'); };
  try {
    const page = await request(app).get('/product.html?id=dp-144').set('Accept', 'text/html,application/xhtml+xml,*/*;q=0.8').expect(500);
    assert.match(page.headers['content-type'], /text\/html/);
    assert.match(page.text, /Trang đang gặp sự cố/);
    assert.doesNotMatch(page.text, /ECONNREFUSED/);
    assert.match(page.headers['cache-control'], /no-store/);
    const api = await request(app).get('/api/products/dp-144').set('Accept', 'text/html').expect(500);
    assert.equal(api.body.error, 'Máy chủ gặp sự cố, vui lòng thử lại sau.');
  } finally {
    catalog.getProductByCode = real;
  }
  await request(app).get('/product.html?id=dp-144').expect(200);
});

test('TC-117 chưa cấu hình tài khoản ngân hàng: đơn VietQR bị từ chối, kho không đổi; cấu hình rồi thì đặt được', async () => {
  const config = require('../../src/config');
  const v = await freshVariant(48, 5);
  const send = (paymentMethod) => request(app).post('/api/orders').send({ customer, items: [{ variantId: v.id, quantity: 1 }], paymentMethod });
  const count = async () => Number((await db.query('SELECT COUNT(*) AS n FROM orders'))[0].n);
  const { accountNo } = config.bank;
  const before = await count();
  config.bank.accountNo = '';
  try {
    assert.equal((await request(app).get('/api/config').expect(200)).body.bank, null);
    const res = await send('vietqr').expect(400);
    assert.match(res.body.error, /chưa nhận chuyển khoản VietQR/);
    assert.equal(await count(), before);
    assert.equal(await stockOf(v.id), 5);
    await send('cod').expect(201);
  } finally {
    config.bank.accountNo = accountNo;
  }
  await send('vietqr').expect(201);
});

test('TC-118 request hỏng nhận mã 4xx, không phải 500; dữ liệu không đổi', async () => {
  const admin = await loginAdmin();
  const raw = (type, encoding) => {
    const r = request(app).post('/api/auth/login').set('Content-Type', type);
    if (encoding) r.set('Content-Encoding', encoding);
    return r.send('{"email":"a@b.vn"}');
  };
  await raw('application/json; charset=khong-co').expect(415);
  await raw('application/json', 'khong-co').expect(415);
  const broken = await request(app).get('/api/products/%E0%A4%A').expect(400);
  assert.equal(broken.body.error, 'Yêu cầu gửi lên không hợp lệ.');
  await request(app).post('/api/orders/%E0%A4%A/cancel').send({ phone: '0908123456' }).expect(400);

  for (const item of [null, 'x', 5, []]) {
    await request(app).post('/api/orders').send({ customer, items: [item], paymentMethod: 'cod' }).expect(400);
  }

  const [p] = await db.query('SELECT id, sku, name, category_id FROM products WHERE code = ?', ['dp-144']);
  const body = { sku: 'TC-118', name: 'Món thử TC-118', categoryId: p.category_id, species: 'cho' };
  for (const variants of [[null], ['x'], [[]], 'x', { label: '1kg' }]) {
    await admin.post('/api/admin/products').send({ ...body, variants }).expect(400);
  }
  await admin.post(`/api/admin/products/${p.id}/variants`).send([]).expect(400);
  for (const categoryId of [99999999, 9999999999999]) {
    const res = await admin.put(`/api/admin/products/${p.id}`).send({ ...body, categoryId }).expect(400);
    assert.equal(res.body.error, 'Danh mục không tồn tại.');
  }
  assert.equal((await db.query("SELECT id FROM products WHERE sku = 'TC-118'")).length, 0);
  assert.deepEqual((await db.query('SELECT id, sku, name, category_id FROM products WHERE id = ?', [p.id]))[0], p);
});

test('TC-119 đổi vai trò không gửi isActive thì giữ trạng thái khóa; tin nhắn không tồn tại trả 404', async () => {
  const admin = await loginAdmin();
  const email = 'doi.vai.tro@example.com';
  await request(app).post('/api/auth/register').send({ fullName: 'Khách Đổi Vai Trò', email, password: 'matkhau123' }).expect(201);
  const read = async () => (await db.query('SELECT id, role, is_active FROM users WHERE email = ?', [email]))[0];
  const { id } = await read();
  const patch = (body) => admin.patch(`/api/admin/users/${id}`).send(body).expect(200);
  const state = async () => { const u = await read(); return [u.role, u.is_active]; };

  await patch({ role: 'staff' });
  assert.deepEqual(await state(), ['staff', 1]);
  await patch({ role: 'staff', isActive: false });
  assert.deepEqual(await state(), ['staff', 0]);
  await patch({ role: 'customer' });
  assert.deepEqual(await state(), ['customer', 0]);
  await patch({ role: 'customer', isActive: true });
  assert.deepEqual(await state(), ['customer', 1]);

  await admin.patch('/api/admin/contacts/99999999').send({ isHandled: true }).expect(404);
  await request(app).post('/api/contact').send({ fullName: 'Khách TC-119', phone: '0912345678', message: 'Hỏi giờ mở cửa' }).expect(201);
  const [msg] = await db.query("SELECT id FROM contact_messages WHERE full_name = 'Khách TC-119'");
  // Bấm hai lần vẫn là 200
  for (let i = 0; i < 2; i += 1) await admin.patch(`/api/admin/contacts/${msg.id}`).send({ isHandled: true }).expect(200);
});

test('TC-120 tìm đơn có ký tự %, _ hoặc \\ thì tìm đúng chữ đó, không ra tất cả đơn', async () => {
  const admin = await loginAdmin();
  const v = await freshVariant(49, 5);
  const find = async (q) => (await admin.get('/api/admin/orders').query({ q }).expect(200)).body;
  for (const q of ['%', '_', '\\', '%%']) assert.equal((await find(q)).total, 0, q);
  const order = async (name) => (await request(app).post('/api/orders')
    .send({ customer: { ...customer, name }, items: [{ variantId: v.id, quantity: 1 }], paymentMethod: 'cod' }).expect(201)).body.orderId;
  const codes = { '100%': await order('Shop 100% Cún'), 'a_b': await order('Shop a_b'), 'c\\d': await order('Shop c\\d') };
  await order('Shop axb');
  for (const [q, code] of Object.entries(codes)) {
    assert.deepEqual((await find(q)).items.map((o) => o.orderId), [code], q);
  }
  assert.ok((await find('Shop')).total >= 4);
});

test('TC-121 gửi object hoặc mảng vào ô chữ bị từ chối, không lưu "[object Object]"', async () => {
  const admin = await loginAdmin();
  const v = await freshVariant(50, 5);
  for (const bad of [{}, { a: 1 }, ['x']]) {
    for (const field of ['name', 'address', 'district', 'city']) {
      await request(app).post('/api/orders')
        .send({ customer: { ...customer, [field]: bad }, items: [{ variantId: v.id, quantity: 1 }], paymentMethod: 'cod' }).expect(400);
    }
    await request(app).post('/api/orders')
      .send({ customer, deliveryNote: bad, items: [{ variantId: v.id, quantity: 1 }], paymentMethod: 'cod' }).expect(400);
    await request(app).post('/api/contact').send({ fullName: 'Khách', phone: '0912345678', message: bad }).expect(400);
    await admin.post(`/api/admin/variants/${v.id}/stock`)
      .send({ change: 1, reason: 'import', expiresOn: '2099-01-01', batchCode: bad }).expect(400);
  }
  assert.equal(await stockOf(v.id), 5);
  const [{ n }] = await db.query("SELECT (SELECT COUNT(*) FROM orders WHERE CONCAT_WS('|', customer_name, address, delivery_note) LIKE '%[object%') + (SELECT COUNT(*) FROM contact_messages WHERE CONCAT_WS('|', full_name, message) LIKE '%[object%') + (SELECT COUNT(*) FROM stock_batches WHERE batch_code LIKE '%[object%') AS n");
  assert.equal(Number(n), 0);
});
