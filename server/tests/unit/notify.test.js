/**
 * Kiểm thử đơn vị: nội dung email báo đơn mới (services/notify.js).
 * Phần gửi thật khi đặt hàng qua API ở TC-81 trong api.test.js.
 */
'use strict';

process.env.NODE_ENV = 'test';
process.env.ORDER_NOTIFY_EMAILS = 'bep@docapet.local, chu@docapet.local';
process.env.SITE_URL = 'https://docapet.example';
const test = require('node:test');
const assert = require('node:assert/strict');
const notify = require('../../src/services/notify');

function sampleOrder(over = {}) {
  return {
    orderId: 'DC123456-ABCD',
    createdAt: '2026-12-20T03:05:00.000Z',
    customer: { name: 'Lan', phone: '0908123456', address: '12 Lê Lợi, Quận 1', paymentMethod: 'Thanh toán khi nhận hàng (COD)' },
    shippingLabel: 'Giao hàng tiêu chuẩn (2 - 4 ngày)',
    deliveryNote: '',
    promoCode: 'DOCA10',
    items: [
      { name: 'Cơm gà bí đỏ', variantLabel: '300g', unitPrice: 58000, quantity: 2, subscription: false },
      { name: 'Pate cá hồi', variantLabel: '150g', unitPrice: 45000, quantity: 1, subscription: true }
    ],
    subtotal: 161000, discount: 16100, shippingFee: 0, finalTotal: 144900,
    ...over
  };
}

test('thư gửi tới mọi địa chỉ trong ORDER_NOTIFY_EMAILS, tiêu đề có mã đơn, tổng tiền, tên khách', () => {
  const m = notify.buildNewOrderEmail(sampleOrder());
  assert.equal(m.to, 'bep@docapet.local, chu@docapet.local');
  assert.match(m.subject, /^Đơn mới DC123456-ABCD · 144\.900\s?đ · Lan$/);
});

test('nội dung có giờ Việt Nam, từng món, giảm giá kèm mã, phí giao miễn phí, link mở đúng đơn', () => {
  const m = notify.buildNewOrderEmail(sampleOrder());
  assert.match(m.text, /10:05/); // 03:05 UTC = 10:05 giờ Việt Nam
  assert.match(m.text, /20\/12\/2026/);
  assert.match(m.text, /Cơm gà bí đỏ \(300g\) × 2 = 116\.000/);
  assert.match(m.text, /Pate cá hồi \(150g\) · giao định kỳ × 1/);
  assert.match(m.text, /Giảm giá \(DOCA10\): -16\.100/);
  assert.match(m.text, /Giao hàng tiêu chuẩn \(2 - 4 ngày\): Miễn phí/);
  assert.match(m.text, /Tổng cộng: 144\.900/);
  assert.match(m.text, /Xử lý đơn: https:\/\/docapet\.example\/admin\/#orders\?q=DC123456-ABCD$/);
  assert.ok(m.html.includes('href="https://docapet.example/admin/#orders?q=DC123456-ABCD"'));
  assert.doesNotMatch(m.text, /Ghi chú của khách/);
});

test('không có giảm giá thì không có dòng giảm giá; có phí giao thì ghi số tiền', () => {
  const m = notify.buildNewOrderEmail(sampleOrder({ discount: 0, promoCode: '', shippingFee: 30000, finalTotal: 191000 }));
  assert.doesNotMatch(m.text, /Giảm giá/);
  assert.match(m.text, /Giao hàng tiêu chuẩn \(2 - 4 ngày\): 30\.000/);
});

test('dữ liệu khách nhập không chèn được HTML và không chèn được dòng mới vào tiêu đề thư', () => {
  const evil = sampleOrder({
    customer: { name: 'A\r\nBcc: x@evil.test <b>', phone: '0908123456', address: '<img src=x onerror=alert(1)>', paymentMethod: 'COD' },
    deliveryNote: '"><script>alert(1)</script>'
  });
  const m = notify.buildNewOrderEmail(evil);
  assert.doesNotMatch(m.subject, /[\r\n]/);
  assert.ok(!m.html.includes('<script>'));
  assert.ok(!m.html.includes('<img src=x'));
  assert.ok(!m.html.includes('<b>'));
  assert.ok(m.html.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.match(m.text, /Ghi chú của khách: "><script>/); // bản chữ thường giữ nguyên, không phải HTML
});

test('tên khách rất dài bị cắt để tiêu đề không quá dài', () => {
  const m = notify.buildNewOrderEmail(sampleOrder({ customer: { ...sampleOrder().customer, name: 'X'.repeat(300) } }));
  assert.ok(m.subject.length <= 120, String(m.subject.length));
  assert.ok(m.subject.startsWith('Đơn mới DC123456-ABCD'));
});

test('mã đơn trong link được mã hóa URL', () => {
  assert.equal(notify.adminLink('A B&C'), 'https://docapet.example/admin/#orders?q=A%20B%26C');
});
