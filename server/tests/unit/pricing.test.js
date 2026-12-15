/**
 * Kiểm thử đơn vị cho quy tắc tính tiền (không cần CSDL).  Chạy: npm run test:unit
 */
'use strict';

process.env.NODE_ENV = 'test';
const test = require('node:test');
const assert = require('node:assert/strict');
const pricing = require('../../src/services/pricing');

const percent10 = { code: 'DOCA10', is_active: 1, discount_type: 'percent', discount_value: 10, min_subtotal: 0, max_discount: null, usage_limit: null, used_count: 0 };
const fixed25k = { code: 'BEPMOI', is_active: 1, discount_type: 'fixed', discount_value: 25000, min_subtotal: 250000, max_discount: null, usage_limit: null, used_count: 0 };

test('giá giao định kỳ giảm 10% và làm tròn nghìn', () => {
  assert.equal(pricing.unitPriceFor(58000, false), 58000);
  assert.equal(pricing.unitPriceFor(58000, true), 52000); // 52.200 → 52.000
  assert.equal(pricing.unitPriceFor(179000, true), 161000); // 161.100 → 161.000
});

test('phí ship tiêu chuẩn 30.000đ, hỏa tốc 25.000đ khi chưa đủ ngưỡng', () => {
  const lines = [{ unitPrice: 100000, quantity: 1 }];
  assert.equal(pricing.computeTotals(lines, null, 'standard').shippingFee, 30000);
  assert.equal(pricing.computeTotals(lines, null, 'express').shippingFee, 25000);
  assert.equal(pricing.computeTotals(lines, null, 'phuong-thuc-la').shippingMethod, 'standard');
});

test('miễn ship khi tiền sau giảm giá đạt 500.000đ', () => {
  const lines = [{ unitPrice: 250000, quantity: 2 }];
  const t = pricing.computeTotals(lines, null, 'standard');
  assert.equal(t.shippingFee, 0);
  assert.equal(t.total, 500000);
});

test('voucher làm tiền xuống dưới ngưỡng thì phải tính lại phí ship', () => {
  const lines = [{ unitPrice: 520000, quantity: 1 }];
  const t = pricing.computeTotals(lines, percent10, 'standard');
  assert.equal(t.discount, 52000);
  assert.equal(t.shippingFee, 30000); // 468.000 < 500.000
  assert.equal(t.total, 520000 - 52000 + 30000);
});

test('voucher giảm cố định cần đủ đơn tối thiểu', () => {
  assert.equal(pricing.checkVoucher(fixed25k, 200000).ok, false);
  assert.equal(pricing.checkVoucher(fixed25k, 250000).ok, true);
  assert.equal(pricing.voucherDiscount(fixed25k, 250000), 25000);
});

test('voucher % có trần giảm tối đa', () => {
  const capped = { ...percent10, max_discount: 30000 };
  assert.equal(pricing.voucherDiscount(capped, 1000000), 30000);
});

test('voucher hết hạn, chưa tới ngày, hết lượt, bị tắt đều bị từ chối', () => {
  const now = new Date('2026-06-01T00:00:00Z');
  assert.equal(pricing.checkVoucher({ ...percent10, ends_at: '2026-05-31T23:59:59Z' }, 100000, now).ok, false);
  assert.equal(pricing.checkVoucher({ ...percent10, starts_at: '2026-06-02T00:00:00Z' }, 100000, now).ok, false);
  assert.equal(pricing.checkVoucher({ ...percent10, usage_limit: 5, used_count: 5 }, 100000, now).ok, false);
  assert.equal(pricing.checkVoucher({ ...percent10, is_active: 0 }, 100000, now).ok, false);
  assert.equal(pricing.checkVoucher(undefined, 100000, now).ok, false);
});

test('số tiền giảm không vượt quá tạm tính', () => {
  const big = { ...fixed25k, discount_value: 999000, min_subtotal: 0 };
  assert.equal(pricing.voucherDiscount(big, 50000), 50000);
});

test('giỏ trống: không tính phí ship', () => {
  const t = pricing.computeTotals([], null, 'standard');
  assert.deepEqual([t.subtotal, t.shippingFee, t.total], [0, 0, 0]);
});
