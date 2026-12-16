/**
 * Nén gzip cho phản hồi dạng chữ (HTML, CSS, JS, JSON, SVG, CSV...), dùng zlib có sẵn trong Node,
 * không cần thêm thư viện. Danh sách /api/products khoảng 173 KB, nén còn khoảng 20 KB.
 *
 * Chạy sau Nginx có bật gzip cũng không bị nén hai lần: Nginx thấy phản hồi đã có Content-Encoding
 * thì để nguyên.
 *
 * Không nén khi:
 *  - trình duyệt không gửi Accept-Encoding: gzip (hoặc gửi gzip;q=0);
 *  - phản hồi nhỏ hơn 1 KB (nén không lợi), hoặc không phải dạng chữ (ảnh, video đã được nén sẵn);
 *  - request HEAD, mã 204 / 206 (tải một phần, ví dụ video) / 304, hoặc đã có Content-Encoding;
 *  - Cache-Control có no-transform.
 *
 * Cách làm: Node gọi res.writeHead() ngay trước khi gửi header (kể cả khi gọi res.write/res.end
 * mà chưa gọi writeHead). Middleware chặn writeHead để quyết định có nén hay không lúc header
 * còn sửa được, rồi chuyển phần thân đi qua luồng gzip.
 */
'use strict';

const zlib = require('zlib');

const THRESHOLD = 1024;
const COMPRESSIBLE = /^(text\/(?!event-stream)|application\/(json|javascript|xml|manifest\+json|ld\+json)|image\/svg\+xml)/i;

/** Trình duyệt có nhận gzip không (xét cả q=0 nghĩa là "không nhận") */
function acceptsGzip(header) {
  if (!header) return false;
  for (const part of String(header).split(',')) {
    const [name, ...params] = part.trim().toLowerCase().split(';');
    if (name !== 'gzip' && name !== '*') continue;
    const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
    if (!q || Number(q.slice(2)) > 0) return true;
  }
  return false;
}

function addVary(res, field) {
  const cur = res.getHeader('Vary');
  if (!cur) return res.setHeader('Vary', field);
  const list = String(cur).split(',').map((s) => s.trim().toLowerCase());
  if (!list.includes('*') && !list.includes(field.toLowerCase())) res.setHeader('Vary', `${cur}, ${field}`);
}

function byteLength(chunk, encoding) {
  if (chunk == null) return 0;
  return Buffer.isBuffer(chunk) ? chunk.length : Buffer.byteLength(chunk, encoding);
}

function compression({ threshold = THRESHOLD } = {}) {
  return function compress(req, res, next) {
    const wantsGzip = acceptsGzip(req.headers['accept-encoding']);
    const origWriteHead = res.writeHead;
    const origWrite = res.write;
    const origEnd = res.end;
    let gzip = null;
    let endLength = null; // biết trước độ dài khi toàn bộ thân được gửi trong một lần res.end(chunk)

    function shouldCompress() {
      const type = String(res.getHeader('Content-Type') || '');
      if (!COMPRESSIBLE.test(type)) return false;
      // Cùng một địa chỉ có thể trả bản nén hoặc không, bộ nhớ đệm trung gian phải phân biệt
      addVary(res, 'Accept-Encoding');
      if (!wantsGzip || req.method === 'HEAD') return false;
      const status = res.statusCode;
      if (status < 200 || status === 204 || status === 206 || status === 304) return false;
      if (res.getHeader('Content-Encoding')) return false;
      if (/\bno-transform\b/i.test(String(res.getHeader('Cache-Control') || ''))) return false;
      const declared = Number(res.getHeader('Content-Length'));
      const length = Number.isFinite(declared) && res.hasHeader('Content-Length') ? declared : endLength;
      if (length !== null && length < threshold) return false;
      return true;
    }

    function startGzip() {
      res.setHeader('Content-Encoding', 'gzip');
      res.removeHeader('Content-Length');
      // ETag mạnh gắn với bản chưa nén; bản nén phải dùng ETag yếu. Kiểm tra 304 vẫn khớp.
      const etag = res.getHeader('ETag');
      if (etag && !String(etag).startsWith('W/')) res.setHeader('ETag', `W/${etag}`);
      gzip = zlib.createGzip();
      gzip.on('data', (data) => {
        if (origWrite.call(res, data) === false) gzip.pause();
      });
      res.on('drain', () => gzip.resume());
      // Báo cho nơi đang ghi (stream.pipe(res)) rằng có thể ghi tiếp
      gzip.on('drain', () => res.emit('drain'));
      gzip.on('end', () => origEnd.call(res));
      gzip.on('error', (err) => res.destroy(err));
    }

    res.writeHead = function writeHead(status, reason, headers) {
      if (typeof reason !== 'string') { headers = reason; reason = undefined; }
      res.statusCode = status;
      // Đưa header truyền thẳng vào writeHead về setHeader để còn sửa được
      if (headers && !Array.isArray(headers)) {
        for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
      }
      if (!res.headersSent && shouldCompress()) startGzip();
      return reason === undefined ? origWriteHead.call(res, status) : origWriteHead.call(res, status, reason);
    };

    res.write = function write(chunk, encoding, cb) {
      if (!res.headersSent) res.writeHead(res.statusCode);
      if (!gzip) return origWrite.call(res, chunk, encoding, cb);
      if (typeof encoding === 'function') { cb = encoding; encoding = undefined; }
      return gzip.write(typeof chunk === 'string' ? Buffer.from(chunk, encoding) : chunk, cb);
    };

    res.end = function end(chunk, encoding, cb) {
      if (typeof chunk === 'function') { cb = chunk; chunk = undefined; }
      if (typeof encoding === 'function') { cb = encoding; encoding = undefined; }
      if (!res.headersSent) {
        endLength = byteLength(chunk, encoding);
        res.writeHead(res.statusCode);
      }
      if (!gzip) return origEnd.call(res, chunk, encoding, cb);
      if (cb) res.once('finish', cb);
      if (chunk != null) gzip.end(typeof chunk === 'string' ? Buffer.from(chunk, encoding) : chunk);
      else gzip.end();
      return res;
    };

    next();
  };
}

module.exports = { compression, acceptsGzip };
