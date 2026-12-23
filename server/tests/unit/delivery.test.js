/**
 * Kiểm thử đơn vị cho ngày nhận dự kiến (public/js/delivery.js).  Chạy: npm run test:unit
 * Giờ trong các ca dưới đây là giờ Việt Nam (+07:00).
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../../../public/js/delivery');
const { SHOP_RULES } = require('../../src/services/pricing');

const hours = { open: 8, cutoff: 17 };
const standard = { delivery: { minDays: 2, maxDays: 4 } };
const express = { delivery: { hours: 2 } };
const at = (s) => new Date(s + '+07:00');

test('giao tiêu chuẩn: đặt trong giờ thì tính từ hôm nay', () => {
  const now = at('2026-12-23T10:00:00'); // Thứ Tư
  const est = D.estimate(standard, hours, now);
  assert.equal(D.format(est, now), 'Thứ Sáu 25/12 – Chủ nhật 27/12');
});

test('giao tiêu chuẩn: đặt từ giờ chốt trở đi thì tính từ hôm sau', () => {
  const now = at('2026-12-23T17:00:00');
  assert.equal(D.format(D.estimate(standard, hours, now), now), 'Thứ Bảy 26/12 – Thứ Hai 28/12');
});

test('hỏa tốc: trong giờ giao sau 2 giờ, làm tròn lên mốc 30 phút', () => {
  const now = at('2026-12-23T13:10:00');
  assert.equal(D.format(D.estimate(express, hours, now), now), 'hôm nay, khoảng 15:30');
  const sharp = at('2026-12-23T13:00:00');
  assert.equal(D.format(D.estimate(express, hours, sharp), sharp), 'hôm nay, khoảng 15:00');
});

test('hỏa tốc: trước giờ mở cửa giao từ 10:00, sau giờ chốt giao sáng hôm sau', () => {
  const early = at('2026-12-23T06:30:00');
  assert.equal(D.format(D.estimate(express, hours, early), early), 'hôm nay, khoảng 10:00');
  const late = at('2026-12-23T20:00:00');
  assert.equal(D.format(D.estimate(express, hours, late), late), 'ngày mai (Thứ Năm 24/12), khoảng 10:00');
});

test('qua nửa đêm giờ Việt Nam vẫn đúng ngày, dù giờ UTC còn là hôm trước', () => {
  const now = new Date('2026-12-23T17:30:00Z'); // 00:30 ngày 24/12 giờ Việt Nam
  assert.equal(D.format(D.estimate(express, hours, now), now), 'hôm nay, khoảng 10:00');
  assert.equal(D.today(now), D.estimate(express, hours, now).day);
});

test('trang tra cứu: ngày đặt cũ ghi thứ và ngày, không ghi "hôm nay"', () => {
  const ordered = at('2026-12-21T09:00:00');
  const est = D.estimate(express, hours, ordered);
  assert.equal(D.format(est, at('2026-12-23T09:00:00')), 'Thứ Hai 21/12, khoảng 11:00');
  assert.ok(D.lastDay(est) < D.today(at('2026-12-23T09:00:00')));
});

test('khu vực giao: nhận nhiều cách viết TP.HCM, từ chối tỉnh khác', () => {
  const area = SHOP_RULES.shippingMethods.express.area;
  for (const city of ['TP. Hồ Chí Minh', 'TP.HCM', 'tp hcm', 'Thành phố Hồ Chí Minh', 'Ho Chi Minh City', 'Sài Gòn', 'HỒ CHÍ MINH']) {
    assert.equal(D.inArea(city, area), true, city);
  }
  for (const city of ['Hà Nội', 'Đà Nẵng', 'Bình Dương', '', null]) {
    assert.equal(D.inArea(city, area), false, String(city));
  }
  assert.equal(D.inArea('Hà Nội', undefined), true, 'cách giao không giới hạn khu vực');
});

test('không có quy tắc giao thì không tính', () => {
  assert.equal(D.estimate({ fee: 0 }, hours, new Date()), null);
  assert.equal(D.estimate(standard, null, new Date()), null);
  assert.equal(D.format(null), '');
});

test('mọi cách giao trong cấu hình cửa hàng đều tính được ngày dự kiến', () => {
  for (const [key, method] of Object.entries(SHOP_RULES.shippingMethods)) {
    assert.ok(D.estimate(method, SHOP_RULES.deliveryHours, new Date()), key);
  }
});
