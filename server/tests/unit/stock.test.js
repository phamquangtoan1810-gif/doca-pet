/**
 * Kiểm thử đơn vị cho lô hàng, hạn dùng và giá vốn (server/src/services/stock.js).  Chạy: npm run test:unit
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const stock = require('../../src/services/stock');

test('Giá vốn bình quân gia quyền khi nhập thêm hàng', () => {
  // Kho 10 hộp giá vốn 30.000đ, nhập thêm 30 hộp giá 34.000đ → (300.000 + 1.020.000) / 40 = 33.000đ
  assert.equal(stock.averageCost(30000, 10, 34000, 30), 33000);
  assert.equal(stock.averageCost(null, 10, 34000, 30), 34000, 'chưa có giá vốn thì lấy giá nhập');
  assert.equal(stock.averageCost(30000, 0, 34000, 5), 34000, 'kho trống thì lấy giá nhập');
  assert.equal(stock.averageCost(30000, -2, 34000, 5), 34000, 'tồn âm (dữ liệu lỗi) cũng lấy giá nhập');
  assert.equal(stock.averageCost(30000, 10, null, 5), 30000, 'không ghi giá nhập thì giữ giá vốn');
  assert.equal(stock.averageCost(null, 10, null, 5), null);
  assert.equal(stock.averageCost(10000, 1, 10001, 2), 10001, 'làm tròn tới đồng');
});

test('Giá nhập gửi lên: để trống là không ghi, số sai bị từ chối', () => {
  assert.equal(stock.parseUnitCost(''), null);
  assert.equal(stock.parseUnitCost(undefined), null);
  assert.equal(stock.parseUnitCost('32000'), 32000);
  assert.equal(stock.parseUnitCost(0), 0);
  for (const bad of ['-1', '12.5', 'abc', 100000001]) {
    assert.throws(() => stock.parseUnitCost(bad), /Giá nhập/);
  }
});

test('Tình trạng hạn dùng và dữ liệu lô nhập vào', () => {
  const today = '2026-12-23';
  assert.equal(stock.expiryState('2026-12-22', today), 'expired');
  assert.equal(stock.expiryState('2026-12-23', today), 'soon');
  assert.equal(stock.expiryState(stock.addDays(today, stock.EXPIRY_WARN_DAYS), today), 'soon');
  assert.equal(stock.expiryState(stock.addDays(today, stock.EXPIRY_WARN_DAYS + 1), today), 'ok');
  assert.equal(stock.parseBatchInput({}), null, 'không có hạn dùng thì không tạo lô');
  assert.throws(() => stock.parseBatchInput({ batchCode: 'L1' }), /hạn dùng/i);
});
