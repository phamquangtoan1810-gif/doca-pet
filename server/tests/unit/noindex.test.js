/**
 * Kiểm thử đơn vị: bản demo trên mạng đặt SITE_NOINDEX=true thì công cụ tìm kiếm không đưa trang vào kết quả.
 * Không cần MySQL (hai đường dẫn dưới đây không đọc CSDL).
 */
'use strict';

process.env.NODE_ENV = 'test';
process.env.SITE_NOINDEX = 'true';
const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createApp } = require('../../src/app');
const db = require('../../src/db');

const app = createApp();
test.after(() => db.pool.end());

test('SITE_NOINDEX=true: mọi phản hồi có X-Robots-Tag noindex', async () => {
  const res = await request(app).get('/index.html').expect(200);
  assert.equal(res.headers['x-robots-tag'], 'noindex, nofollow');
});

test('SITE_NOINDEX=true: robots.txt chặn toàn bộ, không giới thiệu sitemap', async () => {
  const res = await request(app).get('/robots.txt').expect(200);
  assert.match(res.text, /^User-agent: \*\nDisallow: \/\n$/);
  assert.doesNotMatch(res.text, /Sitemap/);
});
