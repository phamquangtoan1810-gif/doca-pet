/**
 * Kiểm thử đơn vị: giới hạn số lần thử (rate limit) và header bảo mật.
 */
'use strict';

process.env.NODE_ENV = 'test';
const test = require('node:test');
const assert = require('node:assert/strict');
const { rateLimit, securityHeaders } = require('../../src/middleware/security');

function fakeRes() {
  return {
    statusCode: 200, headers: {}, body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    setHeader(k, v) { this.headers[k] = v; },
    removeHeader(k) { delete this.headers[k]; }
  };
}

test('rate limit: cho qua đúng số lần cho phép rồi trả 429', () => {
  const limiter = rateLimit({ windowMs: 60000, max: 3, message: 'Chậm lại', enableInTest: true });
  const req = { ip: '1.2.3.4' };
  let passed = 0;
  for (let i = 0; i < 5; i += 1) {
    const res = fakeRes();
    limiter(req, res, () => { passed += 1; });
    if (i === 4) {
      assert.equal(res.statusCode, 429);
      assert.equal(res.body.error, 'Chậm lại');
    }
  }
  assert.equal(passed, 3);
  // IP khác không bị ảnh hưởng
  let otherPassed = false;
  limiter({ ip: '5.6.7.8' }, fakeRes(), () => { otherPassed = true; });
  assert.equal(otherPassed, true);
});

test('header bảo mật được gắn vào mọi phản hồi', () => {
  const res = fakeRes();
  securityHeaders({}, res, () => {});
  assert.equal(res.headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(res.headers['X-Frame-Options'], 'SAMEORIGIN');
});

// ---- IP dùng để giới hạn tần suất: khách không tự đổi được bằng header X-Forwarded-For giả ----
const express = require('express');
const request = require('supertest');
const { parseTrustProxy } = require('../../src/utils/trust-proxy');
const { createApp } = require('../../src/app');

function ipApp(trustProxy) {
  const app = express();
  app.set('trust proxy', trustProxy);
  app.get('/ip', (req, res) => res.send(req.ip));
  return app;
}

test('TRUST_PROXY: trống thì không tin header (trên máy), trên Render thì tin; giá trị lạ bị từ chối', () => {
  assert.equal(parseTrustProxy(undefined, false), false);
  assert.equal(parseTrustProxy('', false), false);
  assert.equal(parseTrustProxy('', true), true);
  assert.equal(parseTrustProxy('false', true), false);
  assert.equal(parseTrustProxy('1', false), 1);
  assert.equal(parseTrustProxy('true', false), true);
  assert.throws(() => parseTrustProxy('co', false), /TRUST_PROXY không hợp lệ/);
  // Kiểm thử chạy không có biến RENDER nên ứng dụng không tin header
  assert.equal(createApp().get('trust proxy'), false);
});

test('rate limit: không né được bằng X-Forwarded-For giả', async () => {
  // Chạy trên máy (không tin header): mọi header giả đều ra cùng một IP kết nối thật
  const local = ipApp(false);
  const a = await request(local).get('/ip').set('X-Forwarded-For', '203.0.113.1');
  const b = await request(local).get('/ip').set('X-Forwarded-For', '203.0.113.2');
  assert.equal(a.text, b.text);
  assert.doesNotMatch(a.text, /203\.0\.113/);

  // Kiểu Render: IP thật ở đầu, phần khách tự gửi nằm sau → lấy IP đầu
  const render = ipApp(true);
  const r = await request(render).get('/ip').set('X-Forwarded-For', '198.51.100.7, 203.0.113.9');
  assert.equal(r.text, '198.51.100.7');

  // Kiểu Nginx (TRUST_PROXY=1): IP thật ở cuối, phần khách tự gửi nằm trước → lấy IP cuối
  const nginx = ipApp(1);
  const n = await request(nginx).get('/ip').set('X-Forwarded-For', '203.0.113.9, 198.51.100.7');
  assert.equal(n.text, '198.51.100.7');
});
