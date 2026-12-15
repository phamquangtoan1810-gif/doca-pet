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
