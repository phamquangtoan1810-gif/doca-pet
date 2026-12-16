/**
 * Kiểm thử đơn vị: nén gzip (đọc header Accept-Encoding, nén luồng ghi nhiều lần).
 * Phần chạy thật với Express (file tĩnh, ETag, video tải một phần) ở TC-79, TC-80 trong api.test.js.
 */
'use strict';

process.env.NODE_ENV = 'test';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const zlib = require('zlib');
const { compression, acceptsGzip } = require('../../src/middleware/compression');

test('acceptsGzip đọc đúng Accept-Encoding, kể cả q=0', () => {
  assert.equal(acceptsGzip('gzip, deflate, br'), true);
  assert.equal(acceptsGzip('br;q=1.0, gzip;q=0.8'), true);
  assert.equal(acceptsGzip('*'), true);
  assert.equal(acceptsGzip('gzip;q=0'), false);
  assert.equal(acceptsGzip('identity'), false);
  assert.equal(acceptsGzip('deflate, br'), false);
  assert.equal(acceptsGzip(undefined), false);
});

/** Máy chủ http trần (không Express) để thử res.write nhiều lần, không có Content-Length */
function serve(handler) {
  const mw = compression();
  const server = http.createServer((req, res) => mw(req, res, () => handler(req, res)));
  return new Promise((resolve) => server.listen(0, () => resolve(server)));
}

function get(server, headers) {
  return new Promise((resolve, reject) => {
    http.get({ port: server.address().port, headers }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ res, body: Buffer.concat(chunks) }));
    }).on('error', reject);
  });
}

test('nén phản hồi ghi nhiều lần (res.write rồi res.end), giải nén ra đúng nội dung', async () => {
  const parts = Array.from({ length: 50 }, (_, i) => `dòng ${i}: pate gà tây bí đỏ nấu chậm\n`);
  const server = await serve((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    parts.forEach((p) => res.write(p));
    res.end('hết');
  });
  try {
    const { res, body } = await get(server, { 'Accept-Encoding': 'gzip' });
    assert.equal(res.headers['content-encoding'], 'gzip');
    assert.match(res.headers.vary, /Accept-Encoding/);
    const text = zlib.gunzipSync(body).toString('utf8');
    assert.equal(text, parts.join('') + 'hết');
    assert.ok(body.length < Buffer.byteLength(text), 'bản nén nhỏ hơn bản gốc');

    const plain = await get(server, {});
    assert.equal(plain.res.headers['content-encoding'], undefined);
    assert.equal(plain.body.toString('utf8'), parts.join('') + 'hết');
  } finally {
    server.close();
  }
});

test('không nén phản hồi nhỏ hơn 1 KB và dữ liệu không phải dạng chữ', async () => {
  const server = await serve((req, res) => {
    if (req.url === '/nho') {
      res.setHeader('Content-Type', 'application/json');
      return res.end('{"ok":true}');
    }
    res.setHeader('Content-Type', 'image/png');
    res.end(Buffer.alloc(5000));
  });
  try {
    const port = server.address().port;
    const fetchPath = (p) => new Promise((resolve, reject) => {
      http.get({ port, path: p, headers: { 'Accept-Encoding': 'gzip' } }, (res) => {
        res.resume(); res.on('end', () => resolve(res));
      }).on('error', reject);
    });
    assert.equal((await fetchPath('/nho')).headers['content-encoding'], undefined);
    const png = await fetchPath('/anh.png');
    assert.equal(png.headers['content-encoding'], undefined);
    assert.equal(png.headers.vary, undefined, 'ảnh không cần Vary');
  } finally {
    server.close();
  }
});
