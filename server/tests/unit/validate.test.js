/**
 * Kiểm thử đơn vị: kiểm tra dữ liệu đầu vào, băm mật khẩu, đọc dữ liệu đặt hàng.
 */
'use strict';

process.env.NODE_ENV = 'test';
// Tài khoản nhận tiền giả để thử VietQR; không có chuyển khoản thật
process.env.BANK_ID = 'VCB';
process.env.BANK_ACCOUNT_NO = '0000000000';
const test = require('node:test');
const assert = require('node:assert/strict');
const v = require('../../src/utils/validate');
const { hashPassword, verifyPassword } = require('../../src/utils/password');
const { parseOrderInput, generateOrderCode } = require('../../src/services/orders');

test('số điện thoại Việt Nam', () => {
  assert.equal(v.isValidPhone('0908 123 456'), true);
  assert.equal(v.isValidPhone('+84908123456'), true);
  assert.equal(v.isValidPhone('0908.123.456'), true);
  assert.equal(v.isValidPhone('12345'), false);
  assert.equal(v.isValidPhone('09081234ab'), false);
  assert.equal(v.isValidPhone(''), false);
  // +84 và 0 là một số: lưu về dạng 0 để tra cứu bằng cách nào cũng khớp
  assert.equal(v.normalizePhone('+84 908 123 456'), '0908123456');
  assert.equal(v.normalizePhone('0908.123.456'), '0908123456');
  assert.equal(v.normalizePhone('+84908123456'), v.normalizePhone('0908123456'));
});

test('email', () => {
  assert.equal(v.isValidEmail('ban@docapet.vn'), true);
  assert.equal(v.isValidEmail('ban@docapet'), false);
  assert.equal(v.isValidEmail('khong co email'), false);
});

test('requireText cắt khoảng trắng và chặn chuỗi rỗng / quá dài', () => {
  assert.equal(v.requireText('  Minh Anh  ', 'Họ tên'), 'Minh Anh');
  assert.throws(() => v.requireText('   ', 'Họ tên'), { status: 400 });
  assert.throws(() => v.requireText('a'.repeat(300), 'Họ tên', { max: 255 }), { status: 400 });
});

test('requireText, optionalText chỉ nhận chuỗi hoặc số, không lưu "[object Object]"', () => {
  for (const bad of [{}, { a: 1 }, [], ['x'], true]) {
    assert.throws(() => v.requireText(bad, 'Họ tên'), { status: 400, message: 'Họ tên không hợp lệ.' });
    assert.throws(() => v.optionalText(bad, 'Ghi chú'), { status: 400, message: 'Ghi chú không hợp lệ.' });
  }
  assert.equal(v.requireText(123, 'Địa chỉ'), '123');
  assert.equal(v.optionalText(null, 'Ghi chú'), null);
  assert.equal(v.optionalText('  ', 'Ghi chú'), null);
});

test('requireInt chặn số âm, số thập phân, chữ', () => {
  assert.equal(v.requireInt('5', 'Số lượng', { min: 1 }), 5);
  assert.throws(() => v.requireInt(-1, 'Số lượng', { min: 1 }), { status: 400 });
  assert.throws(() => v.requireInt(1.5, 'Số lượng'), { status: 400 });
  assert.throws(() => v.requireInt('abc', 'Số lượng'), { status: 400 });
});

test('mật khẩu được băm, kiểm tra đúng/sai, hai lần băm khác nhau', async () => {
  const h1 = await hashPassword('matkhau123');
  const h2 = await hashPassword('matkhau123');
  assert.notEqual(h1, h2);
  assert.equal(h1.includes('matkhau123'), false);
  assert.equal(await verifyPassword('matkhau123', h1), true);
  assert.equal(await verifyPassword('saimatkhau1', h1), false);
  assert.equal(await verifyPassword('matkhau123', 'chuoi-hong'), false);
});

const validOrder = {
  customer: { name: 'Nguyễn Minh Anh', phone: '0908 123 456', address: '12 Lê Lợi, Phường Bến Nghé', district: 'Quận 1', city: 'TP.HCM' },
  items: [{ variantId: 1, quantity: 2 }, { variantId: 1, quantity: 1 }, { variantId: 1, quantity: 1, subscription: true }],
  paymentMethod: 'vietqr',
  shippingMethod: 'express',
  voucherCode: ' doca10 '
};

test('đọc dữ liệu đặt hàng: gộp dòng trùng, chuẩn hóa SĐT, ghép địa chỉ, viết hoa mã voucher', () => {
  const input = parseOrderInput(validOrder);
  assert.equal(input.phone, '0908123456');
  assert.equal(input.address, '12 Lê Lợi, Phường Bến Nghé, Quận 1, TP.HCM');
  assert.equal(input.voucherCode, 'DOCA10');
  assert.equal(input.lines.length, 2); // mua lẻ (2+1) và định kỳ (1) là 2 dòng
  assert.equal(input.lines.find((l) => !l.subscription).quantity, 3);
});

test('đặt hàng bị từ chối khi dữ liệu sai', () => {
  const bad = (patch) => () => parseOrderInput({ ...validOrder, ...patch });
  assert.throws(bad({ items: [] }), { status: 400 });
  assert.throws(bad({ items: [{ variantId: 1, quantity: 0 }] }), { status: 400 });
  assert.throws(bad({ items: [{ variantId: 1, quantity: 500 }] }), { status: 400 });
  assert.throws(bad({ items: [{ variantId: 'x', quantity: 1 }] }), { status: 400 });
  assert.throws(bad({ customer: { ...validOrder.customer, phone: '123' } }), { status: 400 });
  assert.throws(bad({ customer: { ...validOrder.customer, name: '' } }), { status: 400 });
  // Hỏa tốc chỉ giao trong TP.HCM
  assert.throws(bad({ customer: { ...validOrder.customer, city: 'Hà Nội' } }), { status: 400, message: /ngoài TP\.HCM không dùng được/ });
  assert.throws(bad({ customer: { ...validOrder.customer, city: '' } }), { status: 400 });
  assert.equal(parseOrderInput({ ...validOrder, shippingMethod: 'standard', customer: { ...validOrder.customer, city: 'Hà Nội' } }).shippingMethod, 'standard');
  assert.throws(bad({ paymentMethod: 'the-tin-dung' }), { status: 400 });
});

test('mã đơn có dạng DCyymmdd-xxxx', () => {
  assert.match(generateOrderCode(new Date(2026, 11, 15)), /^DC261215-\d{4}$/);
});
