/**
 * Rà soát toàn site (Phase 4): mỗi trang ở 3 khổ màn hình 1440 / 1024 / 390 px.
 * Chạy: npm run test:audit   (cần MySQL, file .env, Chrome; giống npm run test:e2e)
 *
 * Mỗi trang:
 *  - chụp toàn trang vào server/tests/e2e/shots/audit/<khổ>/<tên>.png để xem bằng mắt;
 *  - tràn ngang, ảnh lỗi / thiếu alt / thiếu width-height, ô nhập và nút không có tên,
 *    id trùng, thứ tự tiêu đề, độ tương phản chữ (WCAG AA), vùng bấm < 24px trên điện thoại,
 *    thẻ SEO (title, description, lang, canonical / noindex);
 *  - hiệu năng ở khổ điện thoại với mạng 4G chậm + CPU chậm 4 lần (giống cấu hình Lighthouse mobile):
 *    LCP, CLS, tổng thời gian bị chặn (TBT), số request, dung lượng tải.
 * Kết quả chi tiết: shots/audit/report.json. Mã thoát 1 nếu có lỗi ở mức "lỗi".
 */
'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

process.env.NODE_ENV = 'test';
process.env.ADMIN_EMAIL = 'admin.audit@docapet.local';
process.env.ADMIN_PASSWORD = crypto.randomBytes(12).toString('base64url');

const { initDatabase } = require('../../database/init');
const { seed } = require('../../database/seed/seed');
const db = require('../../src/db');
const { createApp } = require('../../src/app');
const { Browser, sleep } = require('./cdp');

const OUT = path.join(__dirname, 'shots', 'audit');
const VIEWPORTS = [
  { name: '1440', width: 1440, height: 900, mobile: false },
  { name: '1024', width: 1024, height: 768, mobile: false },
  { name: '390', width: 390, height: 844, mobile: true }
];

// [tên, đường dẫn, chờ phần tử, loại trang]  public = cần SEO; private = cần noindex
const PAGES = [
  ['trang-chu', '/index.html', '#homePicks .p-card', 'public'],
  ['thuc-don', '/collections.html', '#collectionsGrid .p-card', 'public'],
  ['thuc-don-pate', '/collections.html?category=pate', '#collectionsGrid .p-card', 'public'],
  ['chi-tiet', '/product.html?id=dp-144', '#weightOptions .variant-pill', 'public'],
  ['chi-tiet-phu-kien', '/product.html?id=dp-161', '#weightOptions .variant-pill', 'public'],
  ['khau-phan', '/khau-phan.html', '#portionRecs .p-card', 'public'],
  ['huong-dan', '/huong-dan.html', 'main', 'public'],
  ['gioi-thieu', '/about.html', 'main', 'public'],
  ['goc-dinh-duong', '/blog.html', 'main', 'public'],
  ['lien-he', '/contact.html', 'form', 'public'],
  ['dai-ly', '/dai-ly.html', '#dealerGoods li', 'public'],
  ['dang-nhap', '/login.html', '#loginForm', 'noindex'],
  ['dang-ky', '/register.html', 'form', 'noindex'],
  ['quen-mat-khau', '/forgot-password.html', '#forgotForm', 'noindex'],
  ['dat-mat-khau-moi', '/reset-password.html', '#resetBad:not([hidden])', 'noindex'],
  ['404', '/trang-khong-co', 'main', 'noindex'],
  ['thanh-toan', '/checkout.html', '#checkoutForm', 'noindex', 'cart'],
  ['theo-doi-don', '/tracking.html?code={code}&phone={phone}', '#orderResultCard:not([hidden])', 'noindex', 'order'],
  ['tai-khoan', '/account.html#don-hang', '.order-row', 'noindex', 'customer'],
  ['tai-khoan-dia-chi', '/account.html#so-dia-chi', '#addressForm, #addressList', 'noindex', 'customer'],
  ['admin-tong-quan', '/admin/#dashboard', '.adm-card', 'noindex', 'admin'],
  ['admin-bao-cao', '/admin/#reports', '#reportCards .adm-card', 'noindex', 'admin'],
  ['admin-don-hang', '/admin/#orders', '#orderList [data-order]', 'noindex', 'admin'],
  ['admin-san-pham', '/admin/#products', '#prodTable [data-edit]', 'noindex', 'admin'],
  ['admin-kho', '/admin/#inventory', '#invTable [data-stock]', 'noindex', 'admin'],
  ['admin-khach-hang', '/admin/#customers', '#custTable tr', 'noindex', 'admin']
];

// Chạy trong trang: trả về danh sách vấn đề { level: 'lỗi' | 'lưu ý', rule, detail }
const PAGE_CHECKS = String.raw`(() => {
  const issues = [];
  const add = (level, rule, detail) => issues.push({ level, rule, detail });
  const mobile = innerWidth < 600;

  const visible = (el) => {
    if (!el.getClientRects().length) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false; // chữ ẩn cho trình đọc màn hình (sr-only)
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) return false;
      if (n.hasAttribute('hidden') || n.getAttribute('aria-hidden') === 'true') return false;
      if (n.tagName === 'DIALOG' && !n.open) return false;
    }
    // Ngăn kéo/hộp đóng nằm ngoài màn hình
    if (r.right <= 0 || r.left >= innerWidth) return false;
    return true;
  };
  const describe = (el) => {
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    else if (el.classList.length) s += '.' + [...el.classList].slice(0, 2).join('.');
    const t = (el.textContent || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return t ? s + ' "' + t + '"' : s;
  };

  // ---- Tràn ngang ----
  const sw = document.documentElement.scrollWidth;
  if (sw > innerWidth + 1) {
    const culprits = [...document.body.querySelectorAll('*')]
      .filter((el) => visible(el) && el.getBoundingClientRect().right > innerWidth + 1)
      .slice(0, 5).map(describe);
    add('lỗi', 'tràn ngang', 'scrollWidth ' + sw + ' > ' + innerWidth + ': ' + culprits.join(' | '));
  }

  // ---- Vùng cuộn ngang ẩn thanh cuộn trên máy tính: chuột không cuộn ngang được, phần bị khuất không tới được ----
  if (!mobile) {
    document.querySelectorAll('body *').forEach((el) => {
      const st = getComputedStyle(el);
      if (!/(auto|scroll)/.test(st.overflowX) || el.scrollWidth <= el.clientWidth + 1 || !visible(el)) return;
      if (st.scrollbarWidth === 'none') add('lỗi', 'nội dung bị khuất trong vùng cuộn ngang không có thanh cuộn', describe(el) + ' ' + el.scrollWidth + ' > ' + el.clientWidth);
    });
  }

  // ---- Ảnh ----
  document.querySelectorAll('img').forEach((img) => {
    if (!img.hasAttribute('alt')) add('lỗi', 'ảnh thiếu alt', img.src.slice(-60));
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src') && visible(img)) add('lỗi', 'ảnh không tải được', img.src.slice(-60));
    if (visible(img) && !(img.getAttribute('width') && img.getAttribute('height')) && getComputedStyle(img).aspectRatio === 'auto') {
      add('lưu ý', 'ảnh thiếu width/height (trang có thể giật khi ảnh tải xong)', describe(img) + ' ' + img.src.slice(-50));
    }
  });

  // ---- Tên đọc được của ô nhập, nút, liên kết ----
  const nameOf = (el) => {
    const aria = el.getAttribute('aria-label');
    if (aria && aria.trim()) return aria.trim();
    const by = el.getAttribute('aria-labelledby');
    if (by) { const t = by.split(/\s+/).map((id) => (document.getElementById(id) || {}).textContent || '').join(' ').trim(); if (t) return t; }
    if (el.labels && el.labels.length) { const t = [...el.labels].map((l) => l.textContent).join(' ').trim(); if (t) return t; }
    if (['BUTTON', 'A', 'SUMMARY'].includes(el.tagName) || el.getAttribute('role') === 'button') {
      const t = (el.innerText || el.textContent || '').trim();
      if (t) return t;
      const img = el.querySelector('img[alt]:not([alt=""]), svg[aria-label], [role=img][aria-label]');
      if (img) return img.getAttribute('alt') || img.getAttribute('aria-label');
    }
    if (el.tagName === 'INPUT' && ['submit', 'button', 'reset'].includes(el.type) && el.value) return el.value;
    if (el.title && el.title.trim()) return el.title.trim();
    return '';
  };
  document.querySelectorAll('input:not([type=hidden]), select, textarea, button, a[href], [role=button], summary').forEach((el) => {
    if (!visible(el)) return;
    if (!nameOf(el)) add('lỗi', 'phần tử không có tên đọc được', describe(el) + (el.placeholder ? ' (chỉ có placeholder)' : ''));
  });

  // ---- id trùng ----
  const seen = {};
  document.querySelectorAll('[id]').forEach((el) => { seen[el.id] = (seen[el.id] || 0) + 1; });
  Object.keys(seen).filter((k) => seen[k] > 1).forEach((k) => add('lỗi', 'id trùng', '#' + k + ' × ' + seen[k]));

  // ---- Tiêu đề ----
  // Tiêu đề chỉ dành cho trình đọc màn hình (sr-only) vẫn tính
  const inTree = (el) => {
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const st = getComputedStyle(n);
      if (st.display === 'none' || st.visibility === 'hidden' || n.hasAttribute('hidden') || n.getAttribute('aria-hidden') === 'true') return false;
      if (n.tagName === 'DIALOG' && !n.open) return false;
    }
    return true;
  };
  const heads = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter(inTree);
  const h1 = heads.filter((h) => h.tagName === 'H1').length;
  if (h1 !== 1) add(h1 === 0 ? 'lỗi' : 'lưu ý', 'số thẻ h1', h1 + ' thẻ h1 đang hiển thị');
  let prev = 0;
  heads.forEach((h) => {
    const lv = Number(h.tagName[1]);
    if (prev && lv > prev + 1) add('lưu ý', 'nhảy cấp tiêu đề', 'h' + prev + ' → ' + describe(h));
    prev = lv;
  });

  // ---- Độ tương phản (WCAG AA) ----
  const parse = (c) => {
    let m = /^rgba?\(([^)]+)\)$/.exec(c);
    if (m) { const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
    m = /^color\(srgb ([^)]+)\)$/.exec(c);
    if (m) { const p = m[1].split(/[\s\/]+/).filter(Boolean).map(Number); return [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 ? p[3] : 1]; }
    return null;
  };
  const over = (top, bottom) => {
    const a = top[3];
    return [0, 1, 2].map((i) => top[i] * a + bottom[i] * (1 - a)).concat(1);
  };
  const lum = (c) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const bgOf = (el) => {
    const layers = [];
    for (let n = el; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage && s.backgroundImage !== 'none') return null; // ảnh / gradient: không đo được
      const c = parse(s.backgroundColor);
      if (c === null) return null;
      if (c[3] > 0) layers.push(c);
      if (c[3] >= 1) break;
    }
    let bg = [255, 255, 255, 1];
    for (let i = layers.length - 1; i >= 0; i -= 1) bg = over(layers[i], bg);
    return bg;
  };
  const contrastSeen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    if (!t.nodeValue.trim()) continue;
    const el = t.parentElement;
    if (!el || contrastSeen.has(el) || !visible(el)) continue;
    contrastSeen.add(el);
    if (el.closest('button:disabled, [aria-disabled=true], option, script, style, noscript')) continue;
    const s = getComputedStyle(el);
    const fg0 = parse(s.color);
    const bg = bgOf(el);
    if (!fg0 || !bg) continue;
    let opacity = 1;
    for (let n = el; n; n = n.parentElement) opacity *= Number(getComputedStyle(n).opacity);
    const fg = over([fg0[0], fg0[1], fg0[2], fg0[3] * opacity], bg);
    const L1 = lum(fg), L2 = lum(bg);
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const size = parseFloat(s.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700);
    const need = large ? 3 : 4.5;
    if (ratio < need) {
      add('lỗi', 'tương phản chữ thấp', describe(el) + ' ' + ratio.toFixed(2) + ':1 (cần ' + need + ') ' + s.color + ' trên rgb(' + bg.slice(0, 3).map(Math.round).join(',') + ')');
    }
  }

  // ---- Vùng bấm trên điện thoại (WCAG 2.2: tối thiểu 24×24 px) ----
  // Ngoại lệ "đủ khoảng cách": vòng tròn đường kính 24px đặt giữa vùng bấm nhỏ không chạm vùng bấm khác
  // và không chạm vòng tròn của vùng bấm nhỏ khác.
  if (mobile) {
    const targets = [...document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, [role=button], summary')]
      .filter(visible)
      .map((el) => {
        let r = el.getBoundingClientRect();
        if ((el.type === 'checkbox' || el.type === 'radio') && el.labels && el.labels[0]) r = el.labels[0].getBoundingClientRect();
        return { el, r, small: r.width < 24 || r.height < 24, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
      });
    const distToRect = (x, y, r) => Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
    targets.filter((t) => t.small).forEach((t) => {
      const el = t.el;
      // Liên kết nằm giữa câu văn được miễn
      if (el.tagName === 'A' && el.parentElement && /^(P|LI|SPAN|SMALL|TD|LABEL)$/.test(el.parentElement.tagName)
          && el.parentElement.textContent.trim().length > el.textContent.trim().length + 10) return;
      const crowded = targets.some((o) => o !== t && !o.el.contains(el) && !el.contains(o.el) && (
        o.small ? Math.hypot(o.cx - t.cx, o.cy - t.cy) < 24 : distToRect(t.cx, t.cy, o.r) < 12));
      if (crowded) add('lỗi', 'vùng bấm nhỏ hơn 24px và sát vùng bấm khác', describe(el) + ' ' + Math.round(t.r.width) + '×' + Math.round(t.r.height));
    });
  }

  // ---- SEO / thẻ đầu trang ----
  const meta = (sel) => { const m = document.querySelector(sel); return m ? (m.getAttribute('content') || m.getAttribute('href') || '') : null; };
  const seo = {
    lang: document.documentElement.lang,
    title: document.title,
    description: meta('meta[name=description]'),
    robots: meta('meta[name=robots]'),
    canonical: meta('link[rel=canonical]'),
    viewport: meta('meta[name=viewport]')
  };
  if (seo.lang !== 'vi') add('lỗi', 'thiếu lang="vi"', String(seo.lang));
  if (!seo.viewport) add('lỗi', 'thiếu meta viewport', '');
  if (!seo.title) add('lỗi', 'thiếu title', '');
  return { issues, seo, scrollWidth: sw };
})()`;

// Đo hiệu năng: đăng ký trước khi trang tải
const PERF_INIT = `
  window.__perf = { lcp: 0, cls: 0, tbt: 0, lcpEl: '', shifts: [] };
  const __desc = (n) => !n || n.nodeType !== 1 ? '#text' : n.tagName.toLowerCase() + (n.id ? '#' + n.id : n.classList.length ? '.' + [...n.classList].slice(0, 2).join('.') : '');
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__perf.lcp = e.startTime; window.__perf.lcpEl = e.element ? (e.element.tagName + (e.element.className ? '.' + String(e.element.className).split(' ')[0] : '')) : (e.url || ''); } }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__perf.cls += e.value; window.__perf.shifts.push({ v: Number(e.value.toFixed(3)), t: Math.round(e.startTime), src: (e.sources || []).map((s) => __desc(s.node) + ' ' + Math.round(s.previousRect.y) + '→' + Math.round(s.currentRect.y)).slice(0, 3).join(', ') }); } }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__perf.tbt += Math.max(0, e.duration - 50); }).observe({ type: 'longtask', buffered: true });
  } catch (e) {}
`;

(async () => {
  await initDatabase({ reset: true });
  await seed();
  const server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  const b = new Browser();
  b.baseUrl = `http://127.0.0.1:${server.address().port}`;
  b.expectedFailures.push(/trang-khong-co/);
  await b.launch();
  await b.send('Network.enable');

  // ---- Chuẩn bị dữ liệu: một đơn hàng, một khách có địa chỉ ----
  await b.go('/index.html', 'chuẩn bị');
  await b.waitFor('window.DocaCatalog && DocaCatalog.getById && DocaCatalog.getById("dp-144")', 15000).catch(() => {});
  const prep = await b.evaluate(`(async () => {
    const prods = await DocaApi.get("/api/products");
    const v = prods.products.find((p) => p.id === "dp-144").variants[0];
    await DocaApi.post("/api/auth/register", { fullName: "Khách Rà Soát", email: "khach.rasoat@example.com", phone: "0907111222", password: "KhachRaSoat123" });
    const o = await DocaApi.post("/api/orders", { customer: { name: "Khách Rà Soát", phone: "0907111222", address: "12 Lê Lợi", district: "Quận 1", city: "TP. Hồ Chí Minh" }, items: [{ variantId: v.id, quantity: 2 }], paymentMethod: "cod", shippingMethod: "standard" });
    await DocaApi.post("/api/account/addresses", { recipientName: "Khách Rà Soát", phone: "0907111222", street: "12 Lê Lợi", district: "Quận 1", city: "TP. Hồ Chí Minh" });
    await DocaApi.post("/api/auth/logout");
    return { code: o.orderId, phone: "0907111222" };
  })()`);

  async function loginAs(kind) {
    // Đăng xuất phiên cũ TRƯỚC khi mở trang đăng nhập: còn phiên thì trang đăng nhập tự chuyển sang trang tài khoản,
    // và các yêu cầu của trang đó nhận 401 khi bị đăng xuất giữa chừng (lỗi giả, tùy thời điểm)
    await b.evaluate('fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }).then(() => true, () => false)');
    await b.go('/login.html', 'đăng nhập ' + kind);
    const cred = kind === 'admin'
      ? { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }
      : { email: 'khach.rasoat@example.com', password: 'KhachRaSoat123' };
    await b.evaluate(`DocaApi.post("/api/auth/logout").catch(() => {}).then(() => DocaApi.post("/api/auth/login", ${JSON.stringify(cred)}))`);
  }
  async function fillCart() {
    await b.go('/product.html?id=dp-145', 'thêm giỏ');
    await b.waitFor('!!document.getElementById("addToCartDetailBtn")');
    await b.evaluate('document.getElementById("addToCartDetailBtn").click()');
    await sleep(500);
  }

  const report = { pages: {}, perf: {} };
  let session = 'guest';
  let cartFilled = false;
  const ensure = async (need) => {
    // Trang đăng nhập / đăng ký tự chuyển đi khi đã đăng nhập: các trang còn lại xem như khách vãng lai
    if (!need && session !== 'guest') { await b.evaluate('DocaApi.post("/api/auth/logout").catch(() => {})'); session = 'guest'; }
    if ((need === 'customer' || need === 'admin') && session !== need) { await loginAs(need); session = need; }
    if (need === 'cart' && !cartFilled) { await fillCart(); cartFilled = true; }
  };

  // ---- Lượt 1: giao diện ở 3 khổ ----
  for (const vp of VIEWPORTS) {
    await b.viewport(vp.width, vp.height, vp.mobile);
    for (const [name, url0, ready, kind, need] of PAGES) {
      await ensure(need);
      const url = url0.replace('{code}', encodeURIComponent(prep.code)).replace('{phone}', prep.phone);
      await b.go(url, `${vp.name} ${name}`);
      let readyOk = true;
      try { await b.waitFor(`!!document.querySelector(${JSON.stringify(ready)})`, 10000); } catch { readyOk = false; }
      await sleep(400);
      const r = await b.evaluate(PAGE_CHECKS);
      if (!readyOk) r.issues.unshift({ level: 'lỗi', rule: 'trang không hiện nội dung chính', detail: ready });
      // SEO theo loại trang (chỉ cần xét một lần)
      if (vp.name === '1440') {
        const s = r.seo;
        if (kind === 'public') {
          if (!s.description) r.issues.push({ level: 'lỗi', rule: 'thiếu meta description', detail: '' });
          if (s.robots && /noindex/.test(s.robots)) r.issues.push({ level: 'lỗi', rule: 'trang công khai bị noindex', detail: s.robots });
          if (s.title.length > 70) r.issues.push({ level: 'lưu ý', rule: 'title dài hơn 70 ký tự', detail: s.title });
        } else if (!s.robots || !/noindex/.test(s.robots)) {
          r.issues.push({ level: 'lỗi', rule: 'trang riêng tư thiếu noindex', detail: String(s.robots) });
        }
      }
      fs.mkdirSync(path.join(OUT, vp.name), { recursive: true });
      await b.shot(path.join(OUT, vp.name, name + '.png'), { fullPage: true });
      report.pages[name] = report.pages[name] || {};
      report.pages[name][vp.name] = r;
    }
  }

  // ---- Lượt 2: hiệu năng (điện thoại, 4G chậm, CPU chậm 4 lần, không dùng cache) ----
  await b.evaluate('DocaApi.post("/api/auth/logout").catch(() => {})');
  session = 'guest';
  await b.viewport(390, 844, true);
  await b.send('Network.setCacheDisabled', { cacheDisabled: true });
  await b.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1638.4 * 1024 / 8, uploadThroughput: 675 * 1024 / 8 });
  await b.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const { identifier } = await b.send('Page.addScriptToEvaluateOnNewDocument', { source: PERF_INIT });
  for (const [name, url0, ready, kind] of PAGES) {
    if (kind !== 'public') continue;
    await b.go(url0, 'hiệu năng ' + name);
    try { await b.waitFor(`!!document.querySelector(${JSON.stringify(ready)})`, 30000); } catch { /* ghi nhận qua LCP */ }
    await sleep(2500);
    report.perf[name] = await b.evaluate(`(() => {
      const nav = performance.getEntriesByType("navigation")[0];
      const res = performance.getEntriesByType("resource");
      const bytes = res.reduce((s, r) => s + (r.transferSize || 0), 0) + (nav ? nav.transferSize : 0);
      const byType = {};
      res.forEach((r) => { const t = r.initiatorType; byType[t] = (byType[t] || 0) + (r.transferSize || 0); });
      const external = res.filter((r) => !r.name.startsWith(location.origin)).length;
      return { shifts: __perf.shifts.sort((a, b) => b.v - a.v).slice(0, 4), lcp: Math.round(__perf.lcp), lcpEl: __perf.lcpEl, cls: Number(__perf.cls.toFixed(3)), tbt: Math.round(__perf.tbt),
               load: nav ? Math.round(nav.loadEventEnd) : 0, requests: res.length + 1, externalRequests: external,
               kb: Math.round(bytes / 1024), kbByType: Object.fromEntries(Object.entries(byType).map(([k, v]) => [k, Math.round(v / 1024)])) };
    })()`);
  }
  await b.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  await b.send('Emulation.setCPUThrottlingRate', { rate: 1 });

  await b.close();
  server.close();
  await db.pool.end();

  // ---- Báo cáo ----
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  let errors = 0;
  console.log('\n===== GIAO DIỆN / TRUY CẬP / SEO =====');
  for (const [name, byVp] of Object.entries(report.pages)) {
    const lines = [];
    for (const [vp, r] of Object.entries(byVp)) {
      for (const i of r.issues) {
        if (i.level === 'lỗi') errors += 1;
        lines.push(`  [${vp}] ${i.level.toUpperCase()} ${i.rule}${i.detail ? ': ' + i.detail : ''}`);
      }
    }
    const uniq = [...new Set(lines)];
    console.log(`${uniq.length ? '✗' : '✓'} ${name}`);
    uniq.slice(0, 25).forEach((l) => console.log(l));
    if (uniq.length > 25) console.log(`  ... và ${uniq.length - 25} dòng khác (xem report.json)`);
  }
  console.log('\n===== HIỆU NĂNG (390px, 4G chậm, CPU ×4) — tốt: LCP ≤ 2500ms, CLS ≤ 0.1, TBT ≤ 200ms =====');
  console.log('trang'.padEnd(18) + 'LCP'.padStart(7) + 'CLS'.padStart(7) + 'TBT'.padStart(7) + 'req'.padStart(5) + 'KB'.padStart(7) + '  phần tử LCP');
  for (const [name, p] of Object.entries(report.perf)) {
    const flag = p.lcp > 2500 || p.cls > 0.1 || p.tbt > 200 ? ' ⚠' : '';
    console.log(name.padEnd(18) + String(p.lcp).padStart(7) + String(p.cls).padStart(7) + String(p.tbt).padStart(7) + String(p.requests).padStart(5) + String(p.kb).padStart(7) + '  ' + p.lcpEl + flag);
    if (p.cls > 0.1) p.shifts.forEach((x) => console.log('    xê dịch ' + x.v + ' lúc ' + x.t + 'ms: ' + x.src));
  }
  const problems = [...new Set(b.problems)];
  console.log('\n===== LỖI CONSOLE / MẠNG =====');
  console.log(problems.length ? problems.join('\n') : '(không có)');
  console.log(`\nTổng lỗi: ${errors}. Ảnh chụp và report.json: ${OUT}`);
  process.exit(errors || problems.length ? 1 : 0);
})().catch((e) => {
  console.error('Không chạy được rà soát:', e);
  process.exit(1);
});
