/**
 * js/motion.js — Hiệu ứng trải nghiệm dùng chung (CSS ở css/motion.css).
 *   - Hiện dần khi cuộn tới (cả nội dung tải sau bằng API), ảnh sản phẩm mờ dần khi tải xong
 *   - Thanh tiến độ đọc, header đổ bóng khi cuộn, nút "Lên đầu trang"
 *   - Thị sai (parallax) cho hero: [data-parallax="0.3"], chữ mờ dần: [data-parallax-fade]
 *   - Nghiêng 3D [data-tilt], ánh đèn theo chuột [data-spotlight], nút hút theo chuột [data-magnetic]
 *   - Đếm số khi hiện ra [data-count-up="59"], gợn sóng khi bấm nút .btn
 *   - DocaMotion.flyToCart(img): ảnh bay vào biểu tượng giỏ, giỏ nảy lên
 *   - Dải chữ chạy có nút tạm dừng: [data-marquee-toggle]
 *
 * Máy bật "giảm chuyển động" hoặc trình duyệt thiếu IntersectionObserver / Web Animations:
 * không làm gì, DocaMotion.enabled = false, nội dung hiện bình thường.
 * Nạp bằng <script src="/js/motion.js" defer> sau các script của trang.
 */
(function () {
  'use strict';

  var api = { enabled: false, flyToCart: function () { return Promise.resolve(); } };
  window.DocaMotion = api;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches || !('IntersectionObserver' in window) || !Element.prototype.animate) return;

  api.enabled = true;
  var root = document.documentElement;
  root.classList.add('mo-on');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // ==================== HIỆN DẦN KHI CUỘN ====================
  var REVEAL = [
    '.home-head', '.pet-shortcut', '.cat-tile', '.p-card', '.how-list > li', '.guide-links > li',
    '.policy-strip > li', '.gear-tabs', '.gear-rail-wrap', '.process-card', '.guide-block', '.timeline-day',
    '.policy-box', '.page-hero', '.pd-info-block', '.related-section h2', '.state-box',
    '.home-audience > li', '.home-stats > li', '.dealer-cards > li', '.dealer-steps > li', '.about-facts > li'
  ].join(',');

  var batch = 0;
  var batchTimer = 0;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      io.unobserve(el);
      el.classList.add('is-in');
      // Xong hiệu ứng thì gỡ lớp, để hiệu ứng rê chuột (transform) của thẻ hoạt động lại
      var done = function () { el.classList.remove('mo-reveal', 'is-in'); el.style.removeProperty('--mo-delay'); };
      el.addEventListener('transitionend', function (e) { if (e.target === el) done(); }, { once: false });
      setTimeout(done, 1500);
    });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });

  // Phần tử đã nằm trong màn hình lúc mở trang thì không ẩn đi (tránh nháy); phần tử thêm sau
  // (danh sách món tải bằng API) thì hiện dần, lệch nhau một chút theo thứ tự.
  function tagReveal(el, initial) {
    if (el.__moReveal || el.closest('[data-no-motion]')) return;
    el.__moReveal = true;
    if (initial) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) return;
    }
    el.style.setProperty('--mo-delay', Math.min(batch, 7) * 70 + 'ms');
    batch += 1;
    clearTimeout(batchTimer);
    batchTimer = setTimeout(function () { batch = 0; }, 120);
    el.classList.add('mo-reveal');
    io.observe(el);
  }

  function tagImage(img) {
    if (img.__moImg) return;
    img.__moImg = true;
    if (img.complete && img.naturalWidth) return; // đã có sẵn trong bộ nhớ đệm: hiện luôn
    img.classList.add('mo-img');
    var shown = function () { img.classList.add('is-loaded'); };
    img.addEventListener('load', shown);
    img.addEventListener('error', shown);
    setTimeout(shown, 4000); // không bao giờ để ảnh ẩn mãi
  }

  function scan(node, initial) {
    if (!node.querySelectorAll) return;
    if (node.matches && node.matches(REVEAL)) tagReveal(node, initial);
    node.querySelectorAll(REVEAL).forEach(function (el) { tagReveal(el, initial); });
    node.querySelectorAll('.p-card-media img').forEach(tagImage);
    node.querySelectorAll('[data-count-up]').forEach(observeCount);
    bindPointerEffects(node);
  }

  new MutationObserver(function (records) {
    records.forEach(function (r) { r.addedNodes.forEach(function (n) { if (n.nodeType === 1) scan(n, false); }); });
  }).observe(document.body, { childList: true, subtree: true });

  // ==================== ĐẾM SỐ ====================
  var countIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      countIO.unobserve(entry.target);
      var el = entry.target;
      var to = Number(el.getAttribute('data-count-up')) || 0;
      var start = performance.now();
      var dur = 900;
      (function step(now) {
        var t = Math.min(1, (now - start) / dur);
        var eased = 1 - Math.pow(1 - t, 3);
        el.textContent = Math.round(to * eased).toLocaleString('vi-VN');
        if (t < 1) requestAnimationFrame(step);
      })(start);
    });
  }, { threshold: 0.5 });
  function observeCount(el) {
    if (el.__moCount) return;
    el.__moCount = true;
    countIO.observe(el);
  }

  // ==================== CUỘN: tiến độ, header, parallax, lên đầu trang ====================
  var bar = document.createElement('div');
  bar.className = 'mo-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);

  var topBtn = document.createElement('button');
  topBtn.type = 'button';
  topBtn.className = 'mo-top';
  topBtn.setAttribute('aria-label', 'Lên đầu trang');
  topBtn.tabIndex = -1;
  topBtn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
  topBtn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  document.body.appendChild(topBtn);

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var y = window.scrollY;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
      var header = document.querySelector('.doca-header');
      if (header) header.classList.toggle('is-scrolled', y > 8);
      var showTop = y > window.innerHeight * 1.5;
      if (showTop !== topBtn.classList.contains('is-shown')) {
        topBtn.classList.toggle('is-shown', showTop);
        topBtn.tabIndex = showTop ? 0 : -1;
      }
      document.querySelectorAll('[data-parallax]').forEach(function (el) {
        var host = el.closest('section') || el.parentElement;
        var h = host.offsetHeight;
        if (y > h + 200) return;
        var speed = Number(el.getAttribute('data-parallax')) || 0.3;
        el.style.transform = 'translate3d(0,' + (y * speed).toFixed(1) + 'px,0)';
        if (el.hasAttribute('data-parallax-fade')) el.style.opacity = String(Math.max(0, 1 - y / (h * 0.9)));
      });
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  // ==================== GỢN SÓNG KHI BẤM NÚT ====================
  document.addEventListener('pointerdown', function (e) {
    var btn = e.target.closest('.btn');
    if (!btn || btn.disabled) return;
    var r = btn.getBoundingClientRect();
    var size = Math.max(r.width, r.height) * 2.2;
    var dot = document.createElement('span');
    dot.className = 'mo-ripple';
    dot.setAttribute('aria-hidden', 'true');
    dot.style.width = dot.style.height = size + 'px';
    dot.style.left = (e.clientX - r.left - size / 2) + 'px';
    dot.style.top = (e.clientY - r.top - size / 2) + 'px';
    btn.appendChild(dot);
    setTimeout(function () { dot.remove(); }, 700);
  });

  // ==================== NGHIÊNG / ÁNH ĐÈN / NÚT HÚT THEO CHUỘT ====================
  function bindPointerEffects(scope) {
    if (!finePointer) return;
    scope.querySelectorAll('[data-tilt], [data-spotlight], [data-magnetic]').forEach(function (el) {
      if (el.__moPointer) return;
      el.__moPointer = true;
      var tilt = el.hasAttribute('data-tilt');
      var light = el.hasAttribute('data-spotlight');
      var magnet = el.hasAttribute('data-magnetic');
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        if (light) { el.style.setProperty('--mo-mx', (px * 100).toFixed(1) + '%'); el.style.setProperty('--mo-my', (py * 100).toFixed(1) + '%'); }
        if (tilt) {
          el.classList.add('is-tilting');
          el.style.setProperty('--mo-rx', ((0.5 - py) * 8).toFixed(2) + 'deg');
          el.style.setProperty('--mo-ry', ((px - 0.5) * 10).toFixed(2) + 'deg');
        }
        if (magnet) el.style.transform = 'translate(' + ((px - 0.5) * 12).toFixed(1) + 'px,' + ((py - 0.5) * 10).toFixed(1) + 'px)';
      });
      el.addEventListener('pointerleave', function () {
        el.classList.remove('is-tilting');
        el.style.removeProperty('--mo-rx');
        el.style.removeProperty('--mo-ry');
        if (magnet) el.style.transform = '';
      });
    });
  }

  // ==================== ẢNH BAY VÀO GIỎ ====================
  function bumpCart(cart) {
    if (!cart) return;
    cart.classList.remove('mo-bump');
    void cart.offsetWidth; // chạy lại hiệu ứng nếu bấm liên tiếp
    cart.classList.add('mo-bump');
    setTimeout(function () { cart.classList.remove('mo-bump'); }, 700);
  }

  api.flyToCart = function (fromEl) {
    var cart = document.getElementById('openCartBtn');
    var target = cart && (cart.querySelector('.icon') || cart);
    if (!fromEl || !target || !fromEl.getBoundingClientRect) { bumpCart(cart); return Promise.resolve(); }
    var a = fromEl.getBoundingClientRect();
    var b = target.getBoundingClientRect();
    if (!a.width || !b.width || a.bottom < 0 || a.top > window.innerHeight) { bumpCart(cart); return Promise.resolve(); }

    var size = Math.min(a.width, a.height, 220);
    var startX = a.left + a.width / 2 - size / 2;
    var startY = a.top + a.height / 2 - size / 2;
    var dx = b.left + b.width / 2 - (startX + size / 2);
    var dy = b.top + b.height / 2 - (startY + size / 2);
    var end = 22 / size;

    var ghost = document.createElement('div');
    ghost.className = 'mo-fly';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.cssText = 'left:' + startX + 'px;top:' + startY + 'px;width:' + size + 'px;height:' + size + 'px';
    var src = fromEl.currentSrc || fromEl.src;
    if (src) {
      var img = document.createElement('img');
      img.alt = '';
      img.src = src;
      ghost.appendChild(img);
    } else {
      ghost.style.background = 'var(--c-ink)';
    }
    document.body.appendChild(ghost);

    var anim = ghost.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1, borderRadius: '6px' },
      { transform: 'translate(' + dx * 0.35 + 'px,' + (dy * 0.35 - 90) + 'px) scale(0.6) rotate(-8deg)', opacity: 1, borderRadius: '40%', offset: 0.45 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + end + ') rotate(0)', opacity: 0.3, borderRadius: '50%' }
    ], { duration: 720, easing: 'cubic-bezier(0.55, 0, 0.35, 1)', fill: 'forwards' });

    return anim.finished.then(function () {
      ghost.remove();
      bumpCart(cart);
    }, function () { ghost.remove(); });
  };

  // ==================== DẢI CHỮ CHẠY ====================
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-marquee-toggle]');
    if (!btn) return;
    var box = btn.closest('.marquee');
    var paused = box.classList.toggle('is-paused');
    btn.setAttribute('aria-pressed', String(paused));
    btn.setAttribute('aria-label', paused ? 'Chạy tiếp dải chữ' : 'Tạm dừng dải chữ');
    btn.innerHTML = paused
      ? '<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5v14l11-7z"/></svg>'
      : '<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5v14M16 5v14"/></svg>';
  });

  // Máy đổi sang "giảm chuyển động" khi trang đang mở: tắt luôn các lớp hiệu ứng
  if (reduce.addEventListener) {
    reduce.addEventListener('change', function (e) {
      if (!e.matches) return;
      root.classList.remove('mo-on');
      api.enabled = false;
    });
  }

  scan(document.body, true);
  onScroll();
})();
