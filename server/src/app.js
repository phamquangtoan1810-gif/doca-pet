/**
 * Tạo ứng dụng Express: gắn middleware, các nhóm API và phục vụ thư mục public/.
 * Tách riêng khỏi server.js để file kiểm thử có thể dùng app mà không cần mở cổng mạng.
 *
 * Luồng một request API:
 *   trình duyệt → securityHeaders → compression (nén gzip phản hồi) → express.json (đọc body) → cookieParser → loadUser (đọc phiên)
 *   → router tương ứng (/api/...) → service (nghiệp vụ) → db (MySQL) → trả JSON
 *   → nếu có lỗi ở bất kỳ bước nào: errorHandler trả { error: "..." } kèm mã HTTP
 */
'use strict';

const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const config = require('./config');
const { securityHeaders } = require('./middleware/security');
const { compression } = require('./middleware/compression');
const { loadUser } = require('./middleware/auth');
const { HttpError } = require('./utils/http-error');

const PUBLIC_DIR = path.join(__dirname, '..', '..', 'public');

/**
 * Bộ nhớ đệm cho file tĩnh. Tên file CSS/JS không đổi theo phiên bản, nên trình duyệt phải hỏi lại
 * máy chủ mỗi lần (no-cache + ETag: file không đổi thì máy chủ trả 304 rất nhẹ) để không dùng bản cũ
 * sau khi cập nhật. Ảnh, video trong assets/ ít thay đổi nên giữ 7 ngày.
 */
const ASSET_MAX_AGE = 7 * 24 * 60 * 60;
function staticCacheHeaders(res, filePath) {
  const rel = path.relative(PUBLIC_DIR, filePath).split(path.sep).join('/');
  if (rel.startsWith('assets/')) {
    res.setHeader('Cache-Control', `public, max-age=${ASSET_MAX_AGE}`);
  } else {
    res.setHeader('Cache-Control', 'no-cache');
  }
}

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  // Chỉ tin X-Forwarded-For khi thật sự chạy sau proxy, nếu không khách tự đặt header giả để né giới hạn tần suất
  app.set('trust proxy', config.trustProxy);

  app.use(securityHeaders);
  app.use(compression());
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  // ----- API -----
  const api = express.Router();
  api.use(loadUser);
  api.use('/', require('./routes/shop'));
  api.use('/auth', require('./routes/auth'));
  api.use('/account/addresses', require('./routes/addresses'));
  api.use('/orders', require('./routes/orders'));
  api.use('/admin', require('./routes/admin'));
  api.get('/health', (req, res) => res.json({ ok: true }));
  // API không tồn tại → 404 dạng JSON (không trả về trang HTML)
  api.use((req, res, next) => next(new HttpError(404, 'Không tìm thấy API này.')));
  app.use('/api', api);

  // ----- Trang do máy chủ tạo (SEO) rồi tới trang web tĩnh -----
  app.use(require('./routes/pages'));
  app.use(express.static(PUBLIC_DIR, { extensions: ['html'], setHeaders: staticCacheHeaders }));
  app.use((req, res) => res.status(404).sendFile(path.join(PUBLIC_DIR, '404.html')));

  // ----- Xử lý lỗi tập trung -----
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Dữ liệu gửi lên không đúng định dạng JSON.' });
    }
    if (err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Dữ liệu gửi lên quá lớn.' });
    }
    if (err.type === 'charset.unsupported' || err.type === 'encoding.unsupported') {
      return res.status(415).json({ error: 'Máy chủ không đọc được kiểu mã hóa của dữ liệu gửi lên.' });
    }
    if (err instanceof HttpError) {
      return res.status(err.status).json({ ...(err.extra || {}), error: err.message });
    }
    // Express và body-parser tự gắn mã 4xx cho lỗi do request, vd địa chỉ có %E0%A4%A không giải mã được
    if (err.status >= 400 && err.status < 500) {
      return res.status(err.status).json({ error: 'Yêu cầu gửi lên không hợp lệ.' });
    }
    // Lỗi không lường trước: ghi log đầy đủ ở server, chỉ báo chung chung cho người dùng
    if (!config.isTest) console.error(err);
    // Khách đang mở một trang (không phải gọi API): trả trang báo lỗi thay vì một dòng JSON
    if (!req.originalUrl.startsWith('/api') && req.accepts(['json', 'html']) === 'html') {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(500).sendFile(path.join(PUBLIC_DIR, '500.html'));
    }
    res.status(500).json({ error: 'Máy chủ gặp sự cố, vui lòng thử lại sau.' });
  });

  return app;
}

module.exports = { createApp };
