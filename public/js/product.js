/**
 * js/product.js — Trang chi tiết sản phẩm. Dữ liệu từ API (DocaCatalog), giỏ hàng qua DocaStore.
 * Giá gốc (compareAtPrice) chỉ hiện khi cửa hàng nhập ở trang quản trị; phí giao lấy từ /api/config.
 */
(function () {
  'use strict';

  const C = DocaComponents;
  const Store = DocaStore;
  const fmt = Store.formatVND;
  const $ = (id) => document.getElementById(id);
  C.renderHeader('collections');
  C.renderFooter();
  C.bindProductCards();
  C.initBackLink();

  const esc = (text) => String(text == null ? '' : text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const SPECIES_TEXT = { cho: 'Cho chó', meo: 'Cho mèo', chung: 'Cho chó và mèo' };

  function showMessage(html) {
    const box = $('productDetailContainer');
    box.removeAttribute('aria-busy');
    box.innerHTML = `<div class="state-box detail-message">${html}</div>`;
    $('crumbName').textContent = 'Không tìm thấy';
  }

  DocaCatalog.ready.then(() => {
    const product = DocaCatalog.getById(new URLSearchParams(location.search).get('id'));
    if (!product) {
      document.title = 'Không tìm thấy sản phẩm — DOCA PET';
      showMessage('<h1>Không tìm thấy sản phẩm</h1><p>Sản phẩm có thể đã ngừng bán hoặc đường dẫn bị sai.</p>' +
        '<a class="btn btn-primary" href="/collections.html">Xem tất cả sản phẩm</a>');
      return;
    }
    renderProduct(product);
  }, (err) => {
    showMessage(`<h1>Chưa tải được sản phẩm</h1><p>${esc(err.message)}</p>` +
      '<button type="button" class="btn btn-primary" onclick="location.reload()">Tải lại trang</button>');
  });

  function renderProduct(product) {
    const variants = product.variants;
    const sel = {
      variant: variants.find((v) => v.stock > 0) || variants[0],
      subscription: false,
      qty: 1
    };

    // ----- Thông tin cố định -----
    document.title = `${product.name} — DOCA PET`;
    const meta = document.querySelector('meta[name="description"]');
    if (meta && product.shortDesc) meta.content = product.shortDesc;
    $('crumbName').textContent = product.name;
    $('crumbCategory').textContent = product.categoryLabel;
    const categoryUrl = '/collections.html?category=' + encodeURIComponent(product.category);
    $('crumbCategory').href = categoryUrl;
    C.setBackFallback(categoryUrl);
    $('detailCategory').textContent = `${product.categoryLabel} · ${SPECIES_TEXT[product.species] || ''}`;
    $('detailTitle').textContent = product.name;
    $('detailSku').textContent = product.sku ? 'Mã sản phẩm: ' + product.sku : '';
    $('detailSubtitle').textContent = product.shortDesc;
    if (product.isSample) {
      $('detailSubtitle').insertAdjacentHTML('afterend',
        '<p class="alert alert-info">Sản phẩm mẫu để thử giao diện và chức năng: giá, tồn kho là giả định, ảnh chỉ để minh họa.</p>');
      if (!document.querySelector('.pd-image-note')) {
        $('mainProductImg').parentElement.insertAdjacentHTML('beforeend', '<span class="pd-image-note">Ảnh minh họa</span>');
      }
    }

    const img = $('mainProductImg');
    img.onload = () => img.parentElement.classList.remove('skeleton');
    img.onerror = () => { img.onerror = null; img.removeAttribute('srcset'); img.src = product.fallbackImage; };
    // Máy chủ có thể đã điền sẵn ảnh: chỉ đặt lại khi khác, và bỏ khung chờ nếu ảnh đã tải xong
    if (img.getAttribute('src') !== product.image) {
      const srcset = docaSrcset(product.image, [480, 720, 960]);
      if (srcset) { img.srcset = srcset; img.sizes = '(max-width: 760px) 100vw, 560px'; } else img.removeAttribute('srcset');
      img.src = product.image;
    }
    if (img.complete && img.naturalWidth) img.parentElement.classList.remove('skeleton');
    else if (img.complete && img.getAttribute('src')) img.onerror();
    img.alt = product.isSample ? 'Ảnh minh họa cho ' + product.name : product.name;
    img.hidden = false;
    $('productDetailContainer').removeAttribute('aria-busy');

    renderInfo(product);
    renderRelated(product);

    // Giao định kỳ chỉ áp dụng cho đồ ăn
    if (product.isFood) {
      $('purchaseTypeBlock').hidden = false;
      Store.configReady.then(() => {
        $('subDiscountTag').textContent = '-' + Math.round(Store.SUBSCRIPTION_DISCOUNT * 100) + '%';
      });
    }

    // ----- Chọn quy cách (nhóm radio) -----
    const pills = $('weightOptions');
    pills.innerHTML = variants.map((v, i) => `
      <button type="button" role="radio" class="variant-pill" data-index="${i}"${v.stock <= 0 ? ' aria-disabled="true"' : ''}>
        <span>${esc(v.label)}</span>
        <small>${v.stock <= 0 ? 'Hết hàng' : fmt(v.price)}</small>
      </button>`).join('');

    function selectIndex(i, focus) {
      const v = variants[i];
      if (!v) return;
      sel.variant = v;
      sel.qty = Math.max(1, Math.min(sel.qty, v.stock || 1));
      pills.querySelectorAll('.variant-pill').forEach((b, j) => {
        b.setAttribute('aria-checked', String(j === i));
        b.tabIndex = j === i ? 0 : -1;
        b.classList.toggle('active', j === i);
      });
      if (focus) pills.children[i].focus();
      update();
    }
    pills.addEventListener('click', (e) => {
      const b = e.target.closest('.variant-pill');
      if (b) selectIndex(Number(b.dataset.index));
    });
    // Phím mũi tên chuyển quy cách như nhóm radio
    pills.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const cur = variants.indexOf(sel.variant);
      selectIndex((cur + step + variants.length) % variants.length, true);
    });

    document.querySelectorAll('input[name="purchaseType"]').forEach((r) => r.addEventListener('change', () => {
      sel.subscription = document.querySelector('input[name="purchaseType"]:checked').value === 'subscribe';
      update();
    }));

    const qtyInput = $('qtyInput');
    $('qtyMinus').addEventListener('click', () => { if (sel.qty > 1) { sel.qty -= 1; update(); } });
    $('qtyPlus').addEventListener('click', () => {
      if (sel.qty < sel.variant.stock) { sel.qty += 1; update(); }
      else C.toast(`Quy cách ${sel.variant.label} chỉ còn ${sel.variant.stock} sản phẩm.`);
    });

    // ----- Giá, tồn kho, nút -----
    function update() {
      const v = sel.variant;
      const unit = sel.subscription ? Store.getSubscriptionPrice(v.price) : v.price;
      // Giá gạch ngang: giá gốc cửa hàng nhập, hoặc giá lẻ khi chọn giao định kỳ
      const was = v.compareAtPrice && v.compareAtPrice > unit ? v.compareAtPrice : (unit < v.price ? v.price : null);
      const soldOut = v.stock <= 0;

      $('priceBox').classList.toggle('is-sale', Boolean(was));
      $('detailPrice').textContent = fmt(unit);
      $('detailComparePrice').textContent = was ? fmt(was) : '';
      const badge = $('detailSaleBadge');
      badge.hidden = !was;
      badge.textContent = was ? '-' + Math.round((1 - unit / was) * 100) + '%' : '';

      const note = $('stockNote');
      note.textContent = soldOut ? `Quy cách ${v.label} đang hết hàng.`
        : (v.stock <= 5 ? `Còn ít hàng: ${v.stock} sản phẩm.` : 'Còn hàng.');
      note.className = 'stock-note' + (soldOut ? ' is-out' : (v.stock <= 5 ? ' is-low' : ''));

      qtyInput.value = sel.qty;
      qtyInput.max = Math.max(1, v.stock);
      $('qtyMinus').disabled = sel.qty <= 1;
      $('qtyPlus').disabled = soldOut;
      $('addToCartDetailBtn').disabled = soldOut;
      $('addToCartDetailBtn').innerHTML = soldOut ? 'Hết hàng' : `Thêm vào giỏ · <span id="btnTotalPrice">${fmt(unit * sel.qty)}</span>`;
      $('buyBarBtn').disabled = soldOut;
      $('buyBarBtn').textContent = soldOut ? 'Hết hàng' : 'Thêm vào giỏ';
      $('buyBarPrice').textContent = fmt(unit * sel.qty);
      $('buyBarVariant').textContent = `${v.label} × ${sel.qty}`;
    }

    function addToCart() {
      const res = Store.addItem(product, sel.variant.label, sel.qty, { subscription: sel.subscription });
      if (!res.ok) { C.toast(res.message, { type: 'error' }); return; }
      // Ảnh món bay vào giỏ rồi mở ngăn kéo: khách thấy món vừa thêm, chọn tiếp tục mua hoặc thanh toán
      C.afterAdd($('mainProductImg'));
    }
    $('addToCartDetailBtn').addEventListener('click', addToCart);
    $('buyBarBtn').addEventListener('click', addToCart);

    bindQuickPortion(product);
    bindBuyBar();
    Store.configReady.then(renderShipping, renderShipping);
    selectIndex(variants.indexOf(sel.variant));
  }

  function renderInfo(product) {
    $('productInfo').hidden = false;
    // Nhóm Sức khỏe: chỉ bán hàng không kê đơn, không ghi liều dùng trên web
    const cat = (DocaCatalog.categories || []).find((c) => c.slug === product.category);
    const isHealth = product.category === 'suc-khoe' || (cat && cat.group === 'Sức khỏe');
    if (isHealth && !$('healthNote')) {
      const note = document.createElement('p');
      note.id = 'healthNote';
      note.className = 'alert alert-warning pd-health';
      note.textContent = 'Sản phẩm hỗ trợ sức khỏe, không thay thế khám và điều trị. Đọc kỹ hướng dẫn trên bao bì và hỏi bác sĩ thú y trước khi dùng, nhất là với thú đang mang thai, còn nhỏ hoặc đang điều trị bệnh.';
      $('priceBox').before(note);
    }
    $('ingredientsHeading').textContent = product.isFood ? 'Nguyên liệu chính' : 'Mô tả sản phẩm';
    $('detailFullIngredients').textContent = product.mainIngredients || product.shortDesc || '';

    const n = product.nutrition;
    if (n) {
      $('nutritionBox').hidden = false;
      $('nutritionList').innerHTML = [
        ['Đạm thô tối thiểu', n.protein], ['Chất béo thô tối thiểu', n.fat], ['Chất xơ thô tối đa', n.fiber],
        ['Độ ẩm tối đa', n.moisture], ['Năng lượng', n.kcalPer100g ? n.kcalPer100g + ' kcal / 100 g' : '']
      ].filter(([, value]) => value).map(([k, value]) => `<div><dt>${k}</dt><dd>${esc(value)}</dd></div>`).join('');
    }

    // Hướng dẫn riêng của sản phẩm; hướng dẫn chung nằm ở huong-dan.html
    const items = [];
    if (product.firstFeeding) items.push([product.isFood ? 'Cho ăn lần đầu' : 'Cách dùng', product.firstFeeding]);
    if (product.storageDetail) items.push(['Bảo quản', product.storageDetail]);
    $('guideHeading').textContent = product.isFood ? 'Cho ăn và bảo quản' : 'Cách dùng và bảo quản';
    $('guideList').innerHTML = items.map(([k, value]) => `<li><strong>${k}:</strong> ${esc(value)}</li>`).join('');
    $('guideList').hidden = !items.length;
    document.querySelector('.pd-guide-link').hidden = !product.isFood;
    // Đồ dùng chưa có hướng dẫn riêng: ẩn cả khối, không để tiêu đề đứng một mình
    $('guideCol').hidden = !items.length && !product.isFood;
  }

  function renderRelated(product) {
    const related = DocaCatalog.products
      .filter((p) => p.id !== product.id && p.category === product.category && p.variants.some((v) => v.stock > 0))
      .sort((a, b) => Number(b.species === product.species) - Number(a.species === product.species))
      .slice(0, 4);
    if (!related.length) return;
    $('relatedSection').hidden = false;
    $('relatedMore').href = '/collections.html?category=' + encodeURIComponent(product.category);
    $('relatedGrid').innerHTML = related.map((p) => C.productCard(p)).join('');
  }

  function renderShipping() {
    const methods = Store.SHIPPING_METHODS || {};
    const fees = Object.keys(methods).map((k) => methods[k].fee).filter((f) => f > 0);
    const parts = [];
    if (fees.length) parts.push('Phí giao từ ' + fmt(Math.min(...fees)));
    parts.push('miễn phí cho đơn từ ' + fmt(Store.FREE_SHIP_THRESHOLD));
    const text = parts.join(', ');
    $('shippingNote').textContent = text.charAt(0).toUpperCase() + text.slice(1) + '. Chọn cách giao ở bước thanh toán.';
    renderDeliveryEta(methods);
  }

  // Ngày nhận dự kiến nếu đặt ngay bây giờ, theo từng cách giao
  function renderDeliveryEta(methods) {
    const D = window.DocaDelivery;
    if (!D) return;
    const now = new Date();
    const rows = Object.keys(methods).map((key) => {
      const est = D.estimate(methods[key], Store.DELIVERY_HOURS, now);
      if (!est) return '';
      return `<li>${C.icon(est.type === 'time' ? 'clock' : 'truck', 'icon-sm')}<span>${esc(methods[key].shortLabel || methods[key].label)}: <strong>${esc(D.format(est, now))}</strong></span></li>`;
    }).join('');
    $('deliveryEta').hidden = !rows;
    $('deliveryEta').innerHTML = rows && `<p class="pd-eta-title">Đặt bây giờ, dự kiến nhận hàng:</p><ul>${rows}</ul><p class="pd-eta-note">Cửa hàng gọi xác nhận đơn trước khi giao.</p>`;
  }

  // Khẩu phần nhanh: dùng cùng công thức với trang Tính khẩu phần (portions.js)
  function bindQuickPortion(product) {
    const style = product.category === 'hat-say' ? 'hat-say' : (product.category === 'pate' ? 'pate' : null);
    if (!style || !window.DocaPortions) return;
    $('quickPortionBox').hidden = false;
    const input = $('quickWeightInput');
    const out = $('quickPortionResult');
    const species = product.species === 'chung' ? ['cho', 'meo'] : [product.species];
    if (product.species === 'meo') input.value = '4';
    else if (product.species === 'cho') input.value = '8';
    const calc = () => {
      const kg = parseFloat(String(input.value).replace(',', '.'));
      if (!(kg >= 0.4 && kg <= 80)) {
        input.setAttribute('aria-invalid', 'true');
        out.textContent = 'Nhập cân nặng từ 0,4 đến 80 kg.';
        return;
      }
      input.setAttribute('aria-invalid', 'false');
      const grams = species.map((s) => [s, DocaPortions.calculate({ species: s, weightKg: kg, dietStyle: style }).totalGrams]);
      out.innerHTML = grams.length === 1
        ? `Khoảng <strong>${grams[0][1]} g / ngày</strong> nếu ăn món này làm bữa chính.`
        : `Làm bữa chính: chó khoảng <strong>${grams[0][1]} g</strong>, mèo khoảng <strong>${grams[1][1]} g</strong> mỗi ngày.`;
    };
    input.addEventListener('input', calc);
    calc();
  }

  // Thanh mua cố định trên điện thoại: chỉ hiện khi hàng nút "Thêm vào giỏ" đã cuộn lên khỏi màn hình.
  // Đo vị trí mỗi lần cuộn (gộp theo khung hình). Không dùng IntersectionObserver: khi cuộn nhảy
  // một lần từ dưới nút lên quá nút (kéo nhanh, bấm link neo), nút không lần nào "giao" với màn hình
  // nên observer không báo, thanh mua không hiện.
  function bindBuyBar() {
    const bar = $('buyBar');
    const row = $('addRow');
    let ticking = false;
    const update = () => {
      ticking = false;
      const show = row.getBoundingClientRect().bottom < 0;
      if (bar.hidden === !show) return;
      bar.hidden = !show;
      document.body.classList.toggle('has-buy-bar', show);
    };
    const schedule = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    update();
  }
})();
