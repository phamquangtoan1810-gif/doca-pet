/**
 * Trang do máy chủ tạo hoặc chỉnh trước khi trả về:
 *  - /product.html?id=… : chèn tiêu đề, mô tả, Open Graph, JSON-LD của sản phẩm vào product.html
 *  - /sitemap.xml, /robots.txt : tạo từ CSDL
 */
'use strict';

const fs = require('fs');
const path = require('path');
const express = require('express');
const config = require('../config');
const catalog = require('../services/catalog');
const seo = require('../services/seo');
const { asyncHandler } = require('../utils/http-error');

const PRODUCT_TEMPLATE = path.join(__dirname, '..', '..', '..', 'public', 'product.html');
const router = express.Router();

// Khi chạy thật thì đọc file mẫu một lần; khi phát triển đọc lại mỗi lần để sửa HTML thấy ngay
let cachedTemplate = null;
function productTemplate() {
  if (config.isProduction && cachedTemplate) return cachedTemplate;
  const html = fs.readFileSync(PRODUCT_TEMPLATE, 'utf8');
  if (config.isProduction) cachedTemplate = html;
  return html;
}

router.get(['/product.html', '/product'], asyncHandler(async (req, res) => {
  const code = String(req.query.id || '').trim();
  const product = code ? await catalog.getProductByCode(code) : null;
  const html = seo.prefillProductBody(seo.renderProductHead(productTemplate(), product, seo.baseUrl(req)), product);
  // Không có sản phẩm: vẫn trả trang (JavaScript hiện thông báo "không tìm thấy") nhưng mã 404
  res.status(product ? 200 : 404);
  res.setHeader('Cache-Control', 'no-cache');
  res.type('html').send(html);
}));

router.get('/sitemap.xml', asyncHandler(async (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.type('application/xml').send(await seo.sitemapXml(seo.baseUrl(req)));
}));

router.get('/robots.txt', (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.type('text/plain').send(seo.robotsTxt(seo.baseUrl(req)));
});

module.exports = router;
