/**
 * Kiểm thử đơn vị: khoảng ngày của báo cáo doanh thu và định dạng CSV (không cần CSDL).
 */
'use strict';

process.env.NODE_ENV = 'test';
const test = require('node:test');
const assert = require('node:assert/strict');
const reports = require('../../src/services/reports');

test('khoảng ngày đổi sang mốc UTC theo giờ Việt Nam', () => {
  const r = reports.parseRange({ from: '2026-12-01', to: '2026-12-01' });
  assert.equal(r.days, 1);
  assert.equal(r.start, '2026-11-30 17:00:00');
  assert.equal(r.end, '2026-12-01 17:00:00');
  assert.equal(reports.parseRange({ from: '2026-12-30', to: '2027-01-02' }).days, 4);
});

test('ngày sai hoặc khoảng quá dài bị từ chối với lỗi 400', () => {
  for (const q of [{ from: '2026-02-30', to: '2026-03-01' }, { from: 'abc', to: '2026-03-01' }, { from: '2026-03-02', to: '2026-03-01' }, { from: '2025-01-01', to: '2026-01-02' }]) {
    assert.throws(() => reports.parseRange(q), (e) => e.status === 400);
  }
  assert.equal(reports.parseDay('2024-02-29') !== null, true);
  assert.equal(reports.parseDay('2023-02-29'), null);
});

test('ô CSV: bọc dấu phẩy, nháy kép, xuống dòng; chặn công thức; số giữ nguyên', () => {
  assert.equal(reports.csvCell('Lê, Na'), '"Lê, Na"');
  assert.equal(reports.csvCell('a "b"'), '"a ""b"""');
  assert.equal(reports.csvCell('dòng 1\ndòng 2'), '"dòng 1\ndòng 2"');
  assert.equal(reports.csvCell('=1+1'), "'=1+1");
  assert.equal(reports.csvCell('+84 abc'), "'+84 abc");
  assert.equal(reports.csvCell('@cmd'), "'@cmd");
  assert.equal(reports.csvCell(-5000), '-5000');
  assert.equal(reports.csvCell(null), '');
  assert.equal(reports.csvCell(new reports.ExcelText('0908123456')), '"=""0908123456"""');
});

test('file CSV có BOM và xuống dòng CRLF', () => {
  const csv = reports.toCsv(['A', 'B'], [[1, 'x']]);
  assert.equal(csv, '﻿A,B\r\n1,x\r\n');
});
