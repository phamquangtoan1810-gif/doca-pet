/**
 * Kiểm thử đơn vị: thư báo trạng thái đơn cho khách (services/customer-mail.js).
 * Phần gửi thật khi đặt hàng, đổi trạng thái, hủy đơn ở TC-96 trong api.test.js.
 */
'use strict';

process.env.NODE_ENV = 'test';
process.env.SITE_URL = 'https://docapet.example';
const test = require('node:test');
const assert = require('node:assert/strict');
const mail = require('../../src/services/customer-mail');

function sample(statusCode, rowOver = {}, dtoOver = {}) {
  return {
    row: { customer_email: 'lan@example.com', payment_method: 'cod', payment_status: 'unpaid', ...rowOver },
    dto: {
      orderId: 'DC261224-1234',
      createdAt: '2026-12-24T03:05:00.000Z', // 10:05 giờ Việt Nam, thứ Năm
      statusCode,
      status: 'Trạng thái',
      paymentStatusLabel: 'Chưa thanh toán',
      customer: { name: 'Lan <b>', phone: '0908123456', address: '12 Lê Lợi, Quận 1', paymentMethod: 'Thanh toán khi nhận hàng (COD)' },
      shippingMethod: 'standard',
      shippingLabel: 'Giao hàng tiêu chuẩn (2 – 4 ngày)',
      items: [{ name: 'Pate gà', variantLabel: '300g', unitPrice: 58000, quantity: 2, subscription: false }],
      finalTotal: 146000,
      ...dtoOver
    }
  };
}

test('gửi thư cho đã nhận, đã xác nhận, đang giao, đã giao, đã hủy; không gửi khi bếp chuẩn bị', () => {
  for (const s of ['pending', 'confirmed', 'shipping', 'completed', 'cancelled']) {
    const m = mail.buildStatusEmail(sample(s));
    assert.ok(m, s);
    assert.equal(m.to, 'lan@example.com');
    assert.ok(m.subject.startsWith(mail.KINDS[s].title) && m.subject.endsWith('DC261224-1234'), m.subject);
  }
  assert.equal(mail.buildStatusEmail(sample('preparing')), null);
});

test('đơn không có email thì không có thư', () => {
  assert.equal(mail.buildStatusEmail(sample('confirmed', { customer_email: null })), null);
});

test('thư không ghi địa chỉ, số điện thoại; tên khách được mã hóa HTML; link tra cứu chỉ có mã đơn', () => {
  const m = mail.buildStatusEmail(sample('confirmed'));
  for (const body of [m.text, m.html]) {
    assert.ok(!body.includes('Lê Lợi'));
    assert.ok(!body.includes('0908123456'));
  }
  assert.ok(m.html.includes('Lan &lt;b&gt;'));
  assert.ok(!m.html.includes('Lan <b>'));
  assert.ok(m.text.includes('https://docapet.example/tracking.html?code=DC261224-1234'));
  assert.ok(m.html.includes('Pate gà (300g)'));
});

test('chưa khai báo SITE_URL thì không gắn link, chỉ hướng dẫn tra cứu', () => {
  const m = mail.buildStatusEmail(sample('shipping'), { baseUrl: '' });
  assert.ok(!/https?:\/\//.test(m.text), m.text);
  assert.match(m.text, /Tra cứu đơn/);
  assert.equal(mail.trackingLink('DC1', ''), null);
});

test('đã nhận đơn có ngày nhận dự kiến; đang giao COD chưa trả nhắc chuẩn bị tiền', () => {
  const created = mail.buildStatusEmail(sample('pending'), { now: new Date('2026-12-24T03:06:00Z') });
  assert.match(created.text, /Dự kiến nhận hàng: .*26\/12/); // đặt 10:05 thứ Năm 24/12, giao tiêu chuẩn từ 2 ngày
  const ship = mail.buildStatusEmail(sample('shipping'));
  assert.match(ship.text, /chuẩn bị 146\.000\s?đ/);
  const paid = mail.buildStatusEmail(sample('shipping', { payment_status: 'paid' }));
  assert.ok(!/chuẩn bị/.test(paid.text));
  const transfer = mail.buildStatusEmail(sample('shipping', { payment_method: 'vietqr' }));
  assert.ok(!/chuẩn bị/.test(transfer.text));
});

test('hủy đơn đã thanh toán có câu nhắc liên hệ về khoản tiền', () => {
  assert.match(mail.buildStatusEmail(sample('cancelled', { payment_status: 'paid' })).text, /khoản tiền đã trả/);
  assert.ok(!/khoản tiền/.test(mail.buildStatusEmail(sample('cancelled')).text));
});
