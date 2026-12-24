/**
 * js/home.js — Trang chủ: danh mục, gợi ý của cửa hàng, đồ dùng (băng trượt), món đang giảm giá, chính sách tóm tắt.
 * Mọi dữ liệu lấy từ API (DocaCatalog, /api/config); khu vực nào không có dữ liệu thì ẩn.
 */
(function () {
  'use strict';

  // Đường dẫn cũ của trang chủ dạng SPA (#khau-phan...) → trang riêng mới
  var OLD_VIEWS = { 'khau-phan': '/khau-phan.html', 'doi-bua': '/huong-dan.html', 'don-hang': '/tracking.html#don-tren-may' };
  var oldView = OLD_VIEWS[location.hash.slice(1)];
  if (oldView) { location.replace(oldView); return; }

  var C = DocaComponents;
  C.renderHeader('home');
  C.renderFooter();
  C.bindProductCards();

  var PICKS = 8;

  function esc(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function renderCategories(products, categories) {
    var box = document.getElementById('homeCategories');
    box.removeAttribute('aria-busy');
    var counts = {};
    products.forEach(function (p) { counts[p.category] = (counts[p.category] || 0) + 1; });
    var withProducts = categories.filter(function (c) { return counts[c.slug]; });
    // Thức ăn: mỗi loại một ô. Ngoài thức ăn: mỗi nhóm một ô (Phụ kiện, Vệ sinh, Sức khỏe, Đồ chơi)
    var tiles = withProducts.filter(function (c) { return c.isFood !== false; }).map(function (c) {
      return { href: '/collections.html?category=' + encodeURIComponent(c.slug), icon: C.categoryIcon(c.slug), name: c.name, count: counts[c.slug] };
    }).concat(C.groupCategories(withProducts.filter(function (c) { return c.isFood === false; })).map(function (g) {
      return {
        href: C.categoriesHref(g.items), icon: C.groupIcon(g.name), name: g.name,
        count: g.items.reduce(function (n, c) { return n + counts[c.slug]; }, 0)
      };
    }));
    box.innerHTML = tiles.map(function (t) {
      return '<li><a class="cat-tile" href="' + esc(t.href) + '" data-spotlight>' +
        '<span class="cat-tile-icon">' + t.icon + '</span>' +
        '<span class="cat-tile-text"><span class="cat-tile-name">' + esc(t.name) + '</span>' +
        '<span class="cat-tile-count"><span data-count-up="' + t.count + '">' + t.count + '</span> sản phẩm</span></span>' +
        '<svg class="icon cat-tile-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a></li>';
    }).join('');
    box.hidden = !tiles.length;

    ['cho', 'meo'].forEach(function (species) {
      var n = products.filter(function (p) { return p.species === species || p.species === 'chung'; }).length;
      var el = document.querySelector('[data-pet-count="' + species + '"]');
      if (el) el.innerHTML = '<span data-count-up="' + n + '">' + n + '</span> sản phẩm';
    });
  }

  // Món cửa hàng gắn cờ "nổi bật" trước, sau đó món được chọn vào dải gợi ý
  function renderPicks(products) {
    var grid = document.getElementById('homePicks');
    grid.removeAttribute('aria-busy');
    var available = products.filter(function (p) { return p.variants.some(function (v) { return v.stock > 0; }); });
    var picks = available.filter(function (p) { return p.featured; })
      .concat(available.filter(function (p) { return !p.featured && p.inStrip; }))
      .slice(0, PICKS);
    grid.innerHTML = picks.map(function (p, i) { return C.productCard(p, { eager: i < 4 }); }).join('');
    grid.closest('section').hidden = !picks.length;
  }

  // Đồ dùng: món thuộc danh mục không phải thức ăn, lọc theo nhóm bằng các nút phía trên băng trượt
  function renderGear(products, categories) {
    var section = document.getElementById('homeGearSection');
    var gearCats = categories.filter(function (c) { return c.isFood === false; });
    var slugs = gearCats.map(function (c) { return c.slug; });
    var gear = products.filter(function (p) { return slugs.indexOf(p.category) !== -1; });
    if (!gear.length) { section.hidden = true; return; }
    section.hidden = false;

    var tabs = document.getElementById('gearTabs');
    var rail = document.getElementById('gearRail');
    var prev = document.getElementById('gearPrev');
    var next = document.getElementById('gearNext');
    var allLink = document.getElementById('gearAllLink');
    var withItems = gearCats.filter(function (c) { return gear.some(function (p) { return p.category === c.slug; }); });

    // Mỗi tab là một nhóm; data-gear giữ danh sách slug của nhóm, cách nhau dấu phẩy
    tabs.innerHTML = '<button type="button" class="gear-tab" data-gear="" aria-pressed="true">Tất cả</button>' +
      C.groupCategories(withItems).map(function (g) {
        return '<button type="button" class="gear-tab" data-gear="' + esc(g.items.map(function (c) { return c.slug; }).join(',')) + '" aria-pressed="false">' +
          C.groupIcon(g.name, 'icon-sm') + esc(g.name) + '</button>';
      }).join('');

    function paint(slug) {
      var pick = slug ? slug.split(',') : null;
      var list = pick ? gear.filter(function (p) { return pick.indexOf(p.category) !== -1; }) : gear;
      rail.innerHTML = list.map(function (p) { return '<li>' + C.productCard(p) + '</li>'; }).join('');
      rail.scrollLeft = 0;
      allLink.href = '/collections.html?category=' + encodeURIComponent(slug || slugs.join(','));
      tabs.querySelectorAll('.gear-tab').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.gear === slug)); });
      var note = document.getElementById('gearNote');
      var samples = list.some(function (p) { return p.isSample; });
      note.hidden = !samples;
      note.textContent = samples ? 'Món gắn nhãn "Hàng mẫu" là dữ liệu thử nghiệm, giá và tồn kho chưa phải của cửa hàng.' : '';
      updateNav();
    }
    function updateNav() {
      prev.disabled = rail.scrollLeft <= 4;
      next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4;
    }
    function step(dir) {
      rail.scrollBy({ left: dir * Math.max(rail.clientWidth * 0.8, 240), behavior: window.DocaMotion && DocaMotion.enabled ? 'smooth' : 'auto' });
    }
    tabs.addEventListener('click', function (e) {
      var b = e.target.closest('.gear-tab');
      if (b) paint(b.dataset.gear);
    });
    prev.addEventListener('click', function () { step(-1); });
    next.addEventListener('click', function () { step(1); });
    rail.addEventListener('scroll', updateNav, { passive: true });
    window.addEventListener('resize', updateNav);
    paint('');
  }

  function renderSale(products) {
    var sale = products.filter(function (p) {
      return p.variants.some(function (v) { return v.compareAtPrice && v.compareAtPrice > v.price && v.stock > 0; });
    }).slice(0, PICKS);
    var section = document.getElementById('homeSaleSection');
    if (!sale.length) { section.hidden = true; return; }
    document.getElementById('homeSale').innerHTML = sale.map(function (p) { return C.productCard(p); }).join('');
    section.hidden = false;
  }

  function renderPolicy() {
    var Store = window.DocaStore;
    var ship = document.querySelector('[data-policy="shipping"]');
    var methods = Store.SHIPPING_METHODS || {};
    var fees = Object.keys(methods).map(function (k) { return methods[k].fee; });
    var minFee = fees.length ? Math.min.apply(null, fees) : 0;
    ship.textContent = 'Miễn phí giao cho đơn từ ' + Store.formatVND(Store.FREE_SHIP_THRESHOLD) +
      (minFee ? '; đơn nhỏ hơn phí từ ' + Store.formatVND(minFee) + '.' : '.');
    var pay = document.querySelector('[data-policy="payment"]');
    pay.textContent = Store.bankInfo
      ? 'Trả tiền khi nhận hàng (COD) hoặc chuyển khoản qua mã QR.'
      : 'Trả tiền khi nhận hàng (COD).';
  }

  function renderError() {
    ['homeCategories', 'homePicks'].forEach(function (id) {
      var el = document.getElementById(id);
      el.removeAttribute('aria-busy');
      el.innerHTML = '';
    });
    var grid = document.getElementById('homePicks');
    grid.outerHTML = '<div class="state-box"><p>Chưa tải được danh sách món. Bạn tải lại trang hoặc thử lại sau ít phút.</p>' +
      '<a href="/collections.html" class="btn btn-secondary">Mở trang sản phẩm</a></div>';
  }

  // Năng lực cung ứng: đếm từ dữ liệu đang bán (không tính hàng mẫu vào số món ăn)
  function renderStats(products, categories) {
    var food = products.filter(function (p) { return p.isFood && !p.isSample; });
    var lines = {};
    food.forEach(function (p) { lines[p.category] = 1; });
    var used = {};
    products.forEach(function (p) { used[p.category] = 1; });
    var gear = categories.filter(function (c) { return c.isFood === false && used[c.slug]; });
    var put = function (key, n) {
      var el = document.querySelector('[data-stat="' + key + '"]');
      if (el) el.innerHTML = '<span data-count-up="' + n + '">' + n + '</span>';
    };
    put('food', food.length);
    put('lines', Object.keys(lines).length);
    put('gear', gear.length);
    put('gearItems', products.filter(function (p) { return !p.isFood && !p.isSample; }).length);
  }

  window.DocaCatalog.ready.then(function () {
    var products = window.DocaCatalog.products || [];
    renderStats(products, window.DocaCatalog.categories || []);
    renderCategories(products, window.DocaCatalog.categories || []);
    renderPicks(products);
    renderGear(products, window.DocaCatalog.categories || []);
    renderSale(products);
  }, renderError);

  window.DocaStore.configReady.then(renderPolicy, renderPolicy);
})();
