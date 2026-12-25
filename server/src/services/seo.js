/**
 * SEO phía máy chủ:
 *  - Chèn <title>, meta description, canonical, Open Graph và JSON-LD Product vào product.html
 *    trước khi trả về, để công cụ tìm kiếm và mạng xã hội đọc được mà không cần chạy JavaScript.
 *  - Tạo sitemap.xml và robots.txt từ dữ liệu thật trong CSDL.
 * Không bịa số liệu: JSON-LD chỉ gồm tên, mô tả, ảnh, mã SKU, danh mục, giá và tình trạng còn hàng;
 * không có điểm đánh giá vì website chưa có chức năng đánh giá.
 */
'use strict';

const config = require('../config');
const db = require('../db');

/** Trang công khai đưa vào sitemap (trang tài khoản, giỏ, thanh toán, tra cứu đơn thì không) */
const PUBLIC_PAGES = [
  { path: '/', priority: '1.0' },
  { path: '/collections.html', priority: '0.9' },
  { path: '/khau-phan.html', priority: '0.6' },
  { path: '/huong-dan.html', priority: '0.6' },
  { path: '/blog.html', priority: '0.5' },
  { path: '/about.html', priority: '0.5' },
  { path: '/dai-ly.html', priority: '0.5' },
  { path: '/contact.html', priority: '0.3' }
];

/** Trang không cho lập chỉ mục (cùng danh sách với thẻ noindex trong từng trang) */
const DISALLOW = ['/admin/', '/api/', '/account.html', '/checkout.html', '/login.html', '/register.html', '/forgot-password.html', '/reset-password.html', '/tracking.html'];

/**
 * Địa chỉ gốc của website. Nên khai báo SITE_URL trong .env khi chạy thật;
 * nếu bỏ trống thì lấy theo yêu cầu hiện tại (đủ dùng khi chạy trên máy cá nhân).
 */
function baseUrl(req) {
  if (config.siteUrl) return config.siteUrl;
  return `${req.protocol}://${req.get('host')}`;
}

function escapeHtml(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const escapeXml = escapeHtml;

/** Ảnh trong CSDL có thể là link ngoài hoặc đường dẫn trong website */
function absoluteUrl(base, url) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  return base + '/' + String(url).replace(/^\/+/, '');
}

function shorten(text, max) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  return t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
}

function productDescription(p) {
  const parts = [p.shortDesc];
  if (p.mainIngredients) parts.push('Thành phần chính: ' + p.mainIngredients + '.');
  const desc = shorten(parts.filter(Boolean).join(' '), 160);
  return desc || `${p.name} — ${p.categoryLabel} tại DOCA PET.`;
}

function productUrl(base, code) {
  return `${base}/product.html?id=${encodeURIComponent(code)}`;
}

/** Dữ liệu cấu trúc schema.org/Product, chỉ dùng trường có trong CSDL */
function productJsonLd(p, base) {
  const prices = p.variants.map((v) => v.price);
  const inStock = p.variants.some((v) => v.stock > 0);
  const availability = inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock';
  const url = productUrl(base, p.id);
  const offers = prices.length > 1
    ? {
      '@type': 'AggregateOffer',
      priceCurrency: 'VND',
      lowPrice: Math.min(...prices),
      highPrice: Math.max(...prices),
      offerCount: prices.length,
      availability,
      url
    }
    : {
      '@type': 'Offer',
      priceCurrency: 'VND',
      price: prices[0],
      availability,
      url
    };
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    description: productDescription(p),
    sku: p.sku,
    category: p.categoryLabel,
    brand: { '@type': 'Brand', name: config.shop.name },
    url
  };
  const image = absoluteUrl(base, p.image);
  if (image) data.image = [image];
  if (prices.length) data.offers = offers;
  // Chặn "</script>" trong dữ liệu làm vỡ thẻ script
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/** Thay phần đầu trang product.html bằng thông tin của sản phẩm (hoặc noindex nếu không có) */
function renderProductHead(html, product, base) {
  if (!product) {
    return html.replace('</head>', '  <meta name="robots" content="noindex">\n</head>');
  }
  const title = `${product.name} — ${config.shop.name}`;
  const desc = productDescription(product);
  const url = productUrl(base, product.id);
  const image = absoluteUrl(base, product.image);
  const tags = [
    `<link rel="canonical" href="${escapeHtml(url)}">`,
    // Hàng mẫu (chưa phải hàng thật) không đưa lên công cụ tìm kiếm
    product.isSample ? '<meta name="robots" content="noindex">' : '',
    '<meta property="og:type" content="product">',
    `<meta property="og:site_name" content="${escapeHtml(config.shop.name)}">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(desc)}">`,
    `<meta property="og:url" content="${escapeHtml(url)}">`,
    image ? `<meta property="og:image" content="${escapeHtml(image)}">` : '',
    '<meta property="og:locale" content="vi_VN">',
    `<script type="application/ld+json">${productJsonLd(product, base)}</script>`
  ].filter(Boolean).map((t) => '  ' + t).join('\n');

  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${escapeHtml(desc)}">`)
    .replace('</head>', tags + '\n</head>');
}

const SPECIES_TEXT = { cho: 'Cho chó', meo: 'Cho mèo', chung: 'Cho chó và mèo' };

// Ảnh sản phẩm của cửa hàng có bản gốc 800px và bản 400px trong thư mục con 400/
// (cùng quy tắc với docaSrcset ở public/js/components.js). Điện thoại tải bản 400px.
const PRODUCT_IMAGE_SIZES = '(max-width: 760px) 100vw, 560px';
function productSrcset(url) {
  const m = /^(\/?assets\/products\/)([\w-]+\.jpg)$/.exec(url || '');
  return m ? `${m[1]}400/${m[2]} 400w, ${url} 800w` : '';
}

/**
 * Điền sẵn phần đầu trang chi tiết (ảnh, tên, danh mục, SKU, mô tả) vào HTML.
 * Ảnh sản phẩm bắt đầu tải ngay, không phải chờ JS tải cả danh mục, và nội dung không bị đẩy khi JS điền.
 * product.js vẫn điền lại đúng những ô này nên kết quả giống hệt.
 */
function prefillProductBody(html, product) {
  if (!product) return html;
  const fill = (re, value) => { html = html.replace(re, (m, open, close) => open + escapeHtml(value) + close); };
  fill(/(<span id="crumbName">)[^<]*(<\/span>)/, product.name);
  fill(/(<a href="\/collections\.html" id="crumbCategory">)[^<]*(<\/a>)/, product.categoryLabel);
  html = html.replace('<a href="/collections.html" id="crumbCategory">',
    `<a href="/collections.html?category=${escapeHtml(encodeURIComponent(product.category))}" id="crumbCategory">`);
  fill(/(<p class="pd-cat" id="detailCategory">)(<\/p>)/, `${product.categoryLabel} · ${SPECIES_TEXT[product.species] || ''}`);
  fill(/(<h1 class="pd-title" id="detailTitle">)[^<]*(<\/h1>)/, product.name);
  if (product.sku) fill(/(<p class="pd-sku" id="detailSku">)(<\/p>)/, 'Mã sản phẩm: ' + product.sku);
  if (product.shortDesc) fill(/(<p class="pd-desc" id="detailSubtitle">)(<\/p>)/, product.shortDesc);
  if (product.image) {
    const srcset = productSrcset(product.image);
    const responsive = srcset ? ` srcset="${escapeHtml(srcset)}" sizes="${PRODUCT_IMAGE_SIZES}"` : '';
    html = html.replace(/<img id="mainProductImg" alt="" ([^>]*?) hidden>/,
      (m, attrs) => `<img id="mainProductImg" src="${escapeHtml(product.image)}"${responsive} alt="${escapeHtml(product.isSample ? 'Ảnh minh họa cho ' + product.name : product.name)}" ${attrs}>`);
  }
  return html;
}

function isoDate(value) {
  return new Date(value).toISOString().slice(0, 10);
}

async function sitemapXml(base) {
  const products = await db.query(
    `SELECT p.code, p.updated_at FROM products p JOIN categories c ON c.id = p.category_id
     WHERE p.is_active = 1 AND c.is_active = 1 AND p.is_sample = 0
       AND EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.is_active = 1)
     ORDER BY p.id`
  );
  const categories = await db.query('SELECT slug FROM categories WHERE is_active = 1 ORDER BY sort_order, id');

  const urls = [
    ...PUBLIC_PAGES.map((pg) => ({ loc: base + pg.path, priority: pg.priority })),
    ...categories.map((c) => ({ loc: `${base}/collections.html?category=${encodeURIComponent(c.slug)}`, priority: '0.7' })),
    ...products.map((p) => ({ loc: productUrl(base, p.code), lastmod: isoDate(p.updated_at), priority: '0.8' }))
  ];

  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => '  <url>' +
      `<loc>${escapeXml(u.loc)}</loc>` +
      (u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : '') +
      `<priority>${u.priority}</priority>` +
      '</url>').join('\n') +
    '\n</urlset>\n';
}

function robotsTxt(base) {
  // Bản demo (SITE_NOINDEX=true): chặn toàn bộ, không giới thiệu sitemap
  if (config.noindex) return 'User-agent: *\nDisallow: /\n';
  return [
    'User-agent: *',
    ...DISALLOW.map((p) => 'Disallow: ' + p),
    '',
    `Sitemap: ${base}/sitemap.xml`,
    ''
  ].join('\n');
}

module.exports = { baseUrl, renderProductHead, prefillProductBody, productJsonLd, sitemapXml, robotsTxt, DISALLOW };
