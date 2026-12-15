/**
 * DOCA PET — Điều hướng SPA, lọc/tìm kiếm 100 món, render giao diện, modal chi tiết & giỏ hàng
 */
(function (global) {
  'use strict';

  var Catalog = global.DocaCatalog;
  var Portions = global.DocaPortions;
  var Store = global.DocaStore;

  var PAGE_STEP = 18;

  // Trạng thái giao diện SPA
  var state = {
    view: 'cua-hang', // 'cua-hang' | 'khau-phan' | 'doi-bua' | 'don-hang'
    filters: {
      search: '',
      species: 'all',
      category: 'all',
      need: 'all',
      sort: 'default'
    },
    visibleLimit: PAGE_STEP,
    selectedVariants: {}, // { productId: variantLabel }
    modalProductId: null,
    modalQty: 1,
    promoMessage: null, // { ok, text }
    lastPlacedOrder: null,
    portionSpecies: 'cho',
    confirmClearOrders: false
  };

  // ==================== HELPERS AN TOÀN & FALLBACK ẢNH ====================
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateTime(isoString) {
    try {
      var d = new Date(isoString);
      return d.toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch (e) {
      return isoString;
    }
  }

  // Xử lý dự phòng nhiều lớp nếu ảnh Unsplash bị chặn hoặc mất mạng
  function attachImageFallback(rootEl) {
    var imgs = (rootEl || document).querySelectorAll('img[data-fallback]');
    for (var i = 0; i < imgs.length; i += 1) {
      var img = imgs[i];
      if (img.dataset.boundFallback) continue;
      img.dataset.boundFallback = '1';

      img.addEventListener('error', function onImgError() {
        var el = this;
        var step = el.dataset.fallbackStep || '0';
        if (step === '0' && el.dataset.fallback) {
          el.dataset.fallbackStep = '1';
          el.src = el.dataset.fallback;
        } else if (step !== '2') {
          el.dataset.fallbackStep = '2';
          el.src = Catalog.getInlineSvgFallback(el.dataset.fallbackLabel || 'DOCA PET');
        }
      });
    }
  }

  function getSelectedVariant(product) {
    var chosenLabel = state.selectedVariants[product.id];
    if (chosenLabel) {
      for (var i = 0; i < product.variants.length; i += 1) {
        if (product.variants[i].label === chosenLabel) {
          return product.variants[i];
        }
      }
    }
    return product.variants[0];
  }

  function pricePer100gLabel(variant) {
    if (!variant || !variant.grams) return '';
    var per100 = Math.round((variant.price / variant.grams) * 100);
    return '~' + Store.formatVND(per100) + ' / 100g';
  }

  function showToast(message) {
    var region = document.getElementById('toast-region');
    if (!region) return;

    var toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML =
      '<span>' + escapeHtml(message) + '</span>' +
      '<button type="button">Xem giỏ</button>';

    toast.querySelector('button').addEventListener('click', function () {
      openCartDrawer();
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    });

    region.appendChild(toast);
    setTimeout(function () {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 3400);
  }

  // ==================== ĐIỀU HƯỚNG SPA ====================
  var VALID_VIEWS = ['cua-hang', 'khau-phan', 'doi-bua', 'don-hang'];

  function switchView(viewName, skipHashUpdate) {
    if (VALID_VIEWS.indexOf(viewName) === -1) viewName = 'cua-hang';
    state.view = viewName;

    var sections = document.querySelectorAll('.spa-view');
    for (var i = 0; i < sections.length; i += 1) {
      var isTarget = sections[i].id === 'view-' + viewName;
      sections[i].hidden = !isTarget;
      sections[i].classList.toggle('is-active', isTarget);
    }

    var navBtns = document.querySelectorAll('.nav-link[data-view]');
    for (var j = 0; j < navBtns.length; j += 1) {
      navBtns[j].classList.toggle('is-active', navBtns[j].dataset.view === viewName);
    }

    if (!skipHashUpdate && global.location.hash !== '#' + viewName) {
      try {
        global.history.replaceState(null, '', '#' + viewName);
      } catch (e) {
        global.location.hash = viewName;
      }
    }

    if (viewName === 'don-hang') {
      refreshOrdersView();
    } else if (viewName === 'khau-phan') {
      renderPortionResult();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ==================== RENDER THẺ SẢN PHẨM ====================
  function renderProductCardHtml(product, cardClass) {
    var selected = getSelectedVariant(product);
    var speciesTagClass = product.species === 'meo' ? 'tag-sage' : (product.species === 'cho' ? 'tag-clay' : '');

    var variantsHtml = product.variants
      .map(function (v) {
        var activeClass = v.label === selected.label ? ' is-selected' : '';
        return (
          '<button type="button" class="weight-pill' + activeClass + '"' +
          ' data-action="select-variant" data-id="' + product.id + '"' +
          ' data-variant="' + escapeHtml(v.label) + '">' +
          escapeHtml(v.label) +
          '</button>'
        );
      })
      .join('');

    var lineParts = product.needLabels.concat(product.storageBadge ? [product.storageBadge] : []);
    var soldOut = selected.stock <= 0;

    return (
      '<article class="' + (cardClass || 'product-card') + '" data-product-id="' + product.id + '">' +
        '<div class="card-media">' +
          '<img src="' + escapeHtml(product.image) + '"' +
          ' data-fallback="' + escapeHtml(product.fallbackImage) + '"' +
          ' data-fallback-label="' + escapeHtml(product.categoryLabel) + '"' +
          ' alt="' + escapeHtml(product.name) + '" loading="lazy">' +
          '<div class="card-media-badges">' +
            '<span class="tag ' + speciesTagClass + '">' + escapeHtml(product.speciesLabel) + '</span>' +
            '<span class="tag">' + escapeHtml(product.categoryLabel) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="card-body">' +
          '<h3 class="card-title">' +
            '<button type="button" data-action="open-detail" data-id="' + product.id + '">' +
              escapeHtml(product.name) +
            '</button>' +
          '</h3>' +
          '<p class="card-ingredients"><strong>Nguyên liệu:</strong> ' + escapeHtml(product.mainIngredients) + '</p>' +
          (lineParts.length ? '<p class="card-storage-line">' + escapeHtml(lineParts.join(' · ')) + '</p>' : '') +
          (product.isSample ? '<p class="card-sample-note">Sản phẩm mẫu để thử chức năng</p>' : '') +
          '<div class="variant-selector">' + variantsHtml + '</div>' +
          '<div class="card-price-row">' +
            '<strong class="price-main" data-role="price">' + Store.formatVND(selected.price) + '</strong>' +
            '<span class="price-sub" data-role="per100">' + escapeHtml(pricePer100gLabel(selected)) + '</span>' +
          '</div>' +
          '<div class="card-actions">' +
            '<button type="button" class="btn btn-primary btn-sm" data-action="add-cart" data-role="add" data-id="' + product.id + '"' + (soldOut ? ' disabled' : '') + '>' + (soldOut ? 'Tạm hết hàng' : 'Thêm vào giỏ') + '</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-action="open-detail" data-id="' + product.id + '">Chi tiết</button>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function renderSpotlightAndStrip() {
    var spotlightEl = document.getElementById('spotlight-container');
    var stripEl = document.getElementById('hydration-strip');

    var featuredItems = Catalog.products.filter(function (p) { return p.featured; });
    if (spotlightEl) {
      spotlightEl.innerHTML = featuredItems
        .map(function (p) {
          var selected = getSelectedVariant(p);
          var variantsHtml = p.variants
            .map(function (v) {
              var activeClass = v.label === selected.label ? ' is-selected' : '';
              return (
                '<button type="button" class="weight-pill' + activeClass + '"' +
                ' data-action="select-variant" data-id="' + p.id + '"' +
                ' data-variant="' + escapeHtml(v.label) + '">' +
                escapeHtml(v.label) +
                '</button>'
              );
            })
            .join('');

          return (
            '<article class="spotlight-card" data-product-id="' + p.id + '">' +
              '<div class="spotlight-media">' +
                '<img src="' + escapeHtml(p.image) + '"' +
                ' data-fallback="' + escapeHtml(p.fallbackImage) + '"' +
                ' data-fallback-label="' + escapeHtml(p.categoryLabel) + '"' +
                ' alt="' + escapeHtml(p.name) + '" loading="lazy">' +
              '</div>' +
              '<div class="spotlight-body">' +
                '<div class="spotlight-top-tags">' +
                  '<span class="tag tag-clay">Món chủ lực</span>' +
                  '<span class="tag tag-sage">' + escapeHtml(p.speciesLabel) + '</span>' +
                '</div>' +
                '<h3><button type="button" data-action="open-detail" data-id="' + p.id + '">' + escapeHtml(p.name) + '</button></h3>' +
                '<p class="card-ingredients">' + escapeHtml(p.shortDesc) + '</p>' +
                '<p class="card-ingredients"><strong>Thành phần:</strong> ' + escapeHtml(p.mainIngredients) + '</p>' +
                '<div class="variant-selector">' + variantsHtml + '</div>' +
                '<div class="card-price-row">' +
                  '<strong class="price-main" data-role="price">' + Store.formatVND(selected.price) + '</strong>' +
                  '<span class="price-sub" data-role="per100">' + escapeHtml(pricePer100gLabel(selected)) + '</span>' +
                '</div>' +
                '<div class="card-actions">' +
                  '<button type="button" class="btn btn-primary btn-sm" data-action="add-cart" data-role="add" data-id="' + p.id + '"' + (selected.stock <= 0 ? ' disabled' : '') + '>' + (selected.stock <= 0 ? 'Tạm hết hàng' : 'Thêm vào giỏ') + '</button>' +
                  '<button type="button" class="btn btn-outline btn-sm" data-action="open-detail" data-id="' + p.id + '">Thành phần &amp; bảo quản</button>' +
                '</div>' +
              '</div>' +
            '</article>'
          );
        })
        .join('');
      attachImageFallback(spotlightEl);
    }

    var stripItems = Catalog.products.filter(function (p) { return p.inStrip; });
    if (stripEl) {
      stripEl.innerHTML = stripItems
        .map(function (p) { return renderProductCardHtml(p, 'product-card strip-card'); })
        .join('');
      attachImageFallback(stripEl);
    }
  }

  // ==================== LỌC & SẮP XẾP DANH MỤC 100 MÓN ====================
  function normalizeText(text) {
    return String(text || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  }

  function getFilteredProducts() {
    var f = state.filters;
    var query = normalizeText(f.search.trim());

    var list = Catalog.products.filter(function (p) {
      if (f.species !== 'all') {
        if (f.species === 'cho' && p.species !== 'cho' && p.species !== 'chung') return false;
        if (f.species === 'meo' && p.species !== 'meo' && p.species !== 'chung') return false;
        if (f.species === 'chung' && p.species !== 'chung') return false;
      }
      if (f.category !== 'all' && p.category !== f.category) return false;
      if (f.need !== 'all' && p.needs.indexOf(f.need) === -1) return false;

      if (query) {
        var haystack = normalizeText(
          p.name + ' ' + p.mainIngredients + ' ' + p.shortDesc + ' ' + p.categoryLabel + ' ' + p.needLabels.join(' ')
        );
        if (haystack.indexOf(query) === -1) return false;
      }
      return true;
    });

    if (f.sort === 'price-asc') {
      list = list.slice().sort(function (a, b) {
        return getSelectedVariant(a).price - getSelectedVariant(b).price;
      });
    } else if (f.sort === 'price-desc') {
      list = list.slice().sort(function (a, b) {
        return getSelectedVariant(b).price - getSelectedVariant(a).price;
      });
    }

    return list;
  }

  function renderCatalogGrid() {
    var gridEl = document.getElementById('product-grid');
    var countLabel = document.getElementById('catalog-count-label');
    var emptyEl = document.getElementById('catalog-empty');
    var pagEl = document.getElementById('catalog-pagination');
    var loadMoreBtn = document.getElementById('load-more-btn');
    var activeBar = document.getElementById('filter-active-bar');
    var activeSummary = document.getElementById('filter-active-summary');

    if (!gridEl) return;

    var matched = getFilteredProducts();
    var showing = matched.slice(0, state.visibleLimit);

    if (countLabel) {
      countLabel.textContent = 'Đang hiện ' + showing.length + ' / ' + matched.length + ' món phù hợp';
    }

    // Thanh tóm tắt bộ lọc đang bật
    var activeParts = [];
    if (state.filters.search.trim()) activeParts.push('Từ khóa: "' + state.filters.search.trim() + '"');
    if (state.filters.species !== 'all') activeParts.push(Catalog.labels.species[state.filters.species]);
    if (state.filters.category !== 'all') activeParts.push(Catalog.labels.category[state.filters.category]);
    if (state.filters.need !== 'all') activeParts.push(Catalog.labels.needs[state.filters.need]);

    if (activeBar && activeSummary) {
      activeBar.hidden = activeParts.length === 0;
      activeSummary.textContent = 'Đang lọc theo: ' + activeParts.join(' · ');
    }

    if (matched.length === 0) {
      gridEl.innerHTML = '';
      if (emptyEl) emptyEl.hidden = false;
      if (pagEl) pagEl.hidden = true;
      return;
    }

    if (emptyEl) emptyEl.hidden = true;
    gridEl.innerHTML = showing.map(function (p) { return renderProductCardHtml(p, 'product-card'); }).join('');
    attachImageFallback(gridEl);

    if (pagEl && loadMoreBtn) {
      var remaining = matched.length - showing.length;
      pagEl.hidden = remaining <= 0;
      if (remaining > 0) {
        loadMoreBtn.textContent = 'Xem thêm ' + Math.min(PAGE_STEP, remaining) + ' món (còn ' + remaining + ' món)';
      }
    }
  }

  // Cập nhật đồng bộ tất cả các thẻ của cùng 1 sản phẩm khi đổi khối lượng
  function syncProductCardsPrice(productId) {
    var product = Catalog.getById(productId);
    if (!product) return;
    var selected = getSelectedVariant(product);
    var cards = document.querySelectorAll('[data-product-id="' + productId + '"]');

    for (var i = 0; i < cards.length; i += 1) {
      var card = cards[i];
      var priceEl = card.querySelector('[data-role="price"]');
      var per100El = card.querySelector('[data-role="per100"]');
      if (priceEl) priceEl.textContent = Store.formatVND(selected.price);
      if (per100El) per100El.textContent = pricePer100gLabel(selected);
      var addEl = card.querySelector('[data-role="add"]');
      if (addEl) {
        addEl.disabled = selected.stock <= 0;
        addEl.textContent = selected.stock <= 0 ? 'Tạm hết hàng' : 'Thêm vào giỏ';
      }

      var pills = card.querySelectorAll('.weight-pill');
      for (var j = 0; j < pills.length; j += 1) {
        pills[j].classList.toggle('is-selected', pills[j].dataset.variant === selected.label);
      }
    }
  }

  function syncFilterButtonsUI() {
    var groups = ['species', 'category', 'need'];
    for (var i = 0; i < groups.length; i += 1) {
      var group = groups[i];
      var btns = document.querySelectorAll('.filter-chips[data-filter-group="' + group + '"] .chip');
      for (var j = 0; j < btns.length; j += 1) {
        btns[j].classList.toggle('is-active', btns[j].dataset.value === state.filters[group]);
      }
    }
  }

  function resetFilters() {
    state.filters.search = '';
    state.filters.species = 'all';
    state.filters.category = 'all';
    state.filters.need = 'all';
    state.filters.sort = 'default';
    state.visibleLimit = PAGE_STEP;

    var searchInput = document.getElementById('global-search');
    var clearBtn = document.getElementById('clear-search-btn');
    var sortSelect = document.getElementById('sort-select');
    if (searchInput) searchInput.value = '';
    if (clearBtn) clearBtn.hidden = true;
    if (sortSelect) sortSelect.value = 'default';

    syncFilterButtonsUI();
    renderCatalogGrid();
  }

  // ==================== MODAL CHI TIẾT MÓN ====================
  function openProductModal(productId) {
    var product = Catalog.getById(productId);
    if (!product) return;

    state.modalProductId = productId;
    state.modalQty = 1;

    var modal = document.getElementById('product-modal');
    renderModalContent(product);

    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeProductModal() {
    var modal = document.getElementById('product-modal');
    if (!modal) return;
    modal.hidden = true;
    modal.setAttribute('aria-hidden', 'true');
    state.modalProductId = null;
    if (document.getElementById('cart-drawer').hidden) {
      document.body.style.overflow = '';
    }
  }

  function renderModalContent(product) {
    var container = document.getElementById('modal-product-content');
    if (!container) return;
    var selected = getSelectedVariant(product);
    var totalLinePrice = selected.price * state.modalQty;

    var variantsHtml = product.variants
      .map(function (v) {
        var active = v.label === selected.label ? ' is-selected' : '';
        return (
          '<button type="button" class="weight-pill' + active + '"' +
          ' data-modal-variant="' + escapeHtml(v.label) + '">' +
          escapeHtml(v.label) + ' — ' + Store.formatVND(v.price) +
          '</button>'
        );
      })
      .join('');

    container.innerHTML =
      '<div class="modal-layout">' +
        '<div class="modal-media">' +
          '<img src="' + escapeHtml(product.image) + '"' +
          ' data-fallback="' + escapeHtml(product.fallbackImage) + '"' +
          ' data-fallback-label="' + escapeHtml(product.categoryLabel) + '"' +
          ' alt="' + escapeHtml(product.name) + '">' +
          (product.nutrition ? '<div class="modal-nutrition-wrap">' +
            '<h3>Thông tin dinh dưỡng ước tính (mỗi 100g)</h3>' +
            '<div class="nutrition-grid">' +
              '<div class="nutri-cell"><span>Đạm thô</span><strong>' + escapeHtml(product.nutrition.protein) + '</strong></div>' +
              '<div class="nutri-cell"><span>Chất béo</span><strong>' + escapeHtml(product.nutrition.fat) + '</strong></div>' +
              '<div class="nutri-cell"><span>Chất xơ</span><strong>' + escapeHtml(product.nutrition.fiber) + '</strong></div>' +
              '<div class="nutri-cell"><span>Độ ẩm</span><strong>' + escapeHtml(product.nutrition.moisture) + '</strong></div>' +
            '</div>' +
            '<p class="price-sub" style="margin-top:8px;">Mức năng lượng khoảng ' + product.nutrition.kcalPer100g + ' kcal / 100g · Mã món ' + escapeHtml(product.sku) + '</p>' +
          '</div>' : '<p class="price-sub" style="margin-top:8px;">Mã sản phẩm ' + escapeHtml(product.sku) + (product.isSample ? ' · Sản phẩm mẫu để thử chức năng' : '') + '</p>') +
        '</div>' +

        '<div class="modal-info">' +
          '<div class="spotlight-top-tags">' +
            '<span class="tag tag-sage">' + escapeHtml(product.speciesLabel) + '</span>' +
            '<span class="tag">' + escapeHtml(product.categoryLabel) + '</span>' +
            product.needLabels.map(function (n) { return '<span class="tag tag-clay">' + escapeHtml(n) + '</span>'; }).join('') +
          '</div>' +

          '<h2 id="modal-product-title">' + escapeHtml(product.name) + '</h2>' +
          '<p style="color:var(--ink-muted);">' + escapeHtml(product.shortDesc) + '</p>' +

          '<div class="modal-box">' +
            '<strong>Thành phần chính</strong>' +
            '<p>' + escapeHtml(product.mainIngredients) + '</p>' +
          '</div>' +

          '<div>' +
            '<strong style="display:block;font-size:0.88rem;margin-bottom:6px;">Chọn khối lượng gói:</strong>' +
            '<div class="variant-selector" style="padding-top:0;">' + variantsHtml + '</div>' +
          '</div>' +

          '<div class="qty-row">' +
            '<div class="stepper">' +
              '<button type="button" data-modal-qty="-1" aria-label="Giảm số lượng">−</button>' +
              '<span>' + state.modalQty + '</span>' +
              '<button type="button" data-modal-qty="1" aria-label="Tăng số lượng">+</button>' +
            '</div>' +
            '<div>' +
              '<strong class="price-main" style="font-size:1.25rem;">' + Store.formatVND(totalLinePrice) + '</strong>' +
              '<div class="price-sub">' + escapeHtml(pricePer100gLabel(selected)) + '</div>' +
            '</div>' +
            '<button type="button" class="btn btn-primary" id="modal-add-btn" style="margin-left:auto;"' + (selected.stock <= 0 ? ' disabled' : '') + '>' + (selected.stock <= 0 ? 'Tạm hết hàng' : 'Thêm vào giỏ hàng') + '</button>' +
          '</div>' +
          '<p class="price-sub">' + (selected.stock <= 0 ? 'Quy cách này đang hết hàng.' : (selected.stock <= 10 ? 'Chỉ còn ' + selected.stock + ' sản phẩm.' : 'Còn hàng.')) + '</p>' +

          (product.storageDetail ? '<div class="modal-box">' +
            '<strong>' + (product.isFood ? 'Bảo quản ngăn mát / ngăn đông sau khi mở' : 'Bảo quản') + '</strong>' +
            '<p>' + escapeHtml(product.storageDetail) + '</p>' +
          '</div>' : '') +

          (product.firstFeeding ? '<div class="modal-box">' +
            '<strong>' + (product.isFood ? 'Cách cho ăn lần đầu (lộ trình 5–7 ngày)' : 'Cách dùng') + '</strong>' +
            '<p>' + escapeHtml(product.firstFeeding) + '</p>' +
          '</div>' : '') +
        '</div>' +
      '</div>';

    attachImageFallback(container);
  }

  // ==================== CÔNG CỤ TÍNH KHẨU PHẦN ====================
  function renderPortionResult() {
    var panel = document.getElementById('portion-result-panel');
    if (!panel) return;

    var weightInput = document.getElementById('portion-weight');
    var conditionSelect = document.getElementById('portion-condition');
    var activitySelect = document.getElementById('portion-activity');
    var dietSelect = document.getElementById('portion-diet');
    var concernSelect = document.getElementById('portion-concern');

    var res = Portions.calculate({
      species: state.portionSpecies,
      weightKg: weightInput ? weightInput.value : 6.5,
      condition: conditionSelect ? conditionSelect.value : 'can-doi',
      activity: activitySelect ? activitySelect.value : 'vua',
      dietStyle: dietSelect ? dietSelect.value : 'pate',
      concern: concernSelect ? concernSelect.value : ''
    });

    var mainGramDisplay = res.totalGrams + 'g / ngày';
    var gramBreakdown = '';
    if (res.dietStyle === 'mix') {
      gramBreakdown = res.pateGrams + 'g Pate + ' + res.hatGrams + 'g Hạt sấy lạnh';
    } else if (res.dietStyle === 'pate') {
      gramBreakdown = 'Khoảng ' + res.patePerMeal + 'g mỗi bữa Pate';
    } else {
      gramBreakdown = 'Khoảng ' + res.hatPerMeal + 'g mỗi bữa Hạt sấy lạnh';
    }

    var recHtml = res.recommendations
      .map(function (p) { return renderProductCardHtml(p, 'product-card'); })
      .join('');

    panel.innerHTML =
      '<div class="portion-summary-box">' +
        '<p class="section-kicker">Ước lượng cho ' + escapeHtml(res.speciesLabel) + ' · ' + res.weightKg + ' kg</p>' +
        '<h2>Khẩu phần gợi ý mỗi ngày</h2>' +
        '<div class="portion-stats-row">' +
          '<div class="stat-box">' +
            '<span>Tổng lượng ăn / ngày</span>' +
            '<strong>' + escapeHtml(mainGramDisplay) + '</strong>' +
            '<small>' + escapeHtml(gramBreakdown) + '</small>' +
          '</div>' +
          '<div class="stat-box">' +
            '<span>Số bữa gợi ý</span>' +
            '<strong>' + res.mealsPerDay + ' bữa / ngày</strong>' +
            '<small>Năng lượng ~' + res.dailyKcal + ' kcal/ngày</small>' +
          '</div>' +
          '<div class="stat-box">' +
            '<span>Nước cần thêm</span>' +
            '<strong>~' + res.extraWaterMl + ' ml</strong>' +
            '<small>Đồ ăn cấp sẵn ~' + res.moistureFromFoodMl + 'ml / ' + res.waterTargetMl + 'ml</small>' +
          '</div>' +
        '</div>' +
        '<p style="font-size:0.92rem;color:var(--ink);"><strong>Chia bữa:</strong> ' + escapeHtml(res.mealNote) + '</p>' +
        '<ul class="portion-tips-list">' +
          res.tips.map(function (t) { return '<li>' + escapeHtml(t) + '</li>'; }).join('') +
        '</ul>' +
      '</div>' +
      '<div>' +
        '<div class="section-head" style="margin-bottom:10px;">' +
          '<div>' +
            '<p class="section-kicker">Đề xuất khớp thể trạng</p>' +
            '<h2>4 món DOCA PET phù hợp nhất</h2>' +
          '</div>' +
        '</div>' +
        '<div class="portion-rec-grid">' + recHtml + '</div>' +
      '</div>';

    attachImageFallback(panel);
  }

  // ==================== GIỎ HÀNG & ĐẶT HÀNG ====================
  function updateCartBadges() {
    var totals = Store.getTotals();
    var badge = document.getElementById('cart-count-badge');
    if (badge) badge.textContent = String(totals.totalCount);

    var orders = Store.getOrders();
    var orderPill = document.getElementById('nav-orders-count');
    if (orderPill) {
      orderPill.hidden = orders.length === 0;
      orderPill.textContent = String(orders.length);
    }
  }

  function openCartDrawer() {
    var drawer = document.getElementById('cart-drawer');
    if (!drawer) return;
    renderCartDrawer();
    drawer.hidden = false;
    drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeCartDrawer() {
    var drawer = document.getElementById('cart-drawer');
    if (!drawer) return;
    drawer.hidden = true;
    drawer.setAttribute('aria-hidden', 'true');
    state.lastPlacedOrder = null;
    if (document.getElementById('product-modal').hidden) {
      document.body.style.overflow = '';
    }
  }

  function renderCartDrawer() {
    var bodyEl = document.getElementById('cart-drawer-body');
    var shipHintEl = document.getElementById('cart-freeship-hint');
    if (!bodyEl) return;

    var cart = Store.getCart();
    var meta = Store.getMeta();
    var totals = Store.getTotals();
    var user = global.DocaAuth ? global.DocaAuth.user : null;

    if (shipHintEl) {
      if (totals.subtotal === 0) {
        shipHintEl.textContent = 'Đơn từ ' + Store.formatVND(Store.FREE_SHIP_THRESHOLD) + ' được miễn phí giao hàng';
      } else if (totals.remainingForFreeShip === 0) {
        shipHintEl.textContent = 'Đơn của bạn đã được miễn phí giao hàng';
      } else {
        shipHintEl.textContent = 'Mua thêm ' + Store.formatVND(totals.remainingForFreeShip) + ' để được miễn phí giao hàng';
      }
    }

    if (state.lastPlacedOrder) {
      var ord = state.lastPlacedOrder;
      bodyEl.innerHTML =
        '<div class="order-success-box">' +
          '<p class="section-kicker">Đặt hàng thành công</p>' +
          '<h3>Cảm ơn bạn, bếp đã nhận đơn ' + escapeHtml(ord.orderId) + '</h3>' +
          '<p>Tổng thanh toán: <strong>' + Store.formatVND(ord.finalTotal) + '</strong> (' + escapeHtml(ord.customer.paymentMethod) + ').</p>' +
          '<p>Hãy ghi lại mã đơn <strong>' + escapeHtml(ord.orderId) + '</strong>. Bạn tra cứu đơn bằng mã này cùng số điện thoại đã nhập.</p>' +
          (ord.deliveryNote ? '<p>Ghi chú giao: <em>' + escapeHtml(ord.deliveryNote) + '</em></p>' : '') +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">' +
            '<button type="button" class="btn btn-sage btn-sm" id="goto-orders-after-checkout">Xem lịch sử đơn hàng</button>' +
            '<button type="button" class="btn btn-outline btn-sm" id="continue-shopping-btn">Tiếp tục xem món</button>' +
          '</div>' +
        '</div>';
      return;
    }

    if (!cart.length) {
      bodyEl.innerHTML =
        '<div class="empty-state" style="margin-top:16px;">' +
          '<p>Giỏ hàng của bé chưa có món nào.</p>' +
          '<button type="button" class="btn btn-primary btn-sm" id="empty-cart-browse">Chọn món ở Cửa hàng</button>' +
        '</div>';
      return;
    }

    var itemsHtml = cart
      .map(function (item) {
        var lineTotal = item.unitPrice * item.quantity;
        var subAttr = ' data-sub="' + (item.subscription ? '1' : '') + '"';
        return (
          '<div class="cart-item">' +
            '<img src="' + escapeHtml(item.image) + '"' +
            ' data-fallback="' + escapeHtml(item.fallbackImage) + '"' +
            ' data-fallback-label="' + escapeHtml(item.categoryLabel) + '"' +
            ' alt="' + escapeHtml(item.name) + '">' +
            '<div>' +
              '<div class="cart-item-top">' +
                '<div>' +
                  '<div class="cart-item-name">' + escapeHtml(item.name) + '</div>' +
                  '<div class="cart-item-variant">Gói ' + escapeHtml(item.variantLabel) + (item.subscription ? ' · Giao định kỳ' : '') + ' · ' + Store.formatVND(item.unitPrice) + '</div>' +
                '</div>' +
                '<button type="button" class="remove-btn" data-cart-remove="' + item.productId + '" data-variant="' + escapeHtml(item.variantLabel) + '"' + subAttr + '>Xóa</button>' +
              '</div>' +
              '<div class="cart-item-bottom">' +
                '<div class="stepper" style="height:30px;">' +
                  '<button type="button" style="height:28px;width:28px;" data-cart-delta="-1" data-id="' + item.productId + '" data-variant="' + escapeHtml(item.variantLabel) + '"' + subAttr + ' aria-label="Giảm">−</button>' +
                  '<span style="font-size:0.86rem;">' + item.quantity + '</span>' +
                  '<button type="button" style="height:28px;width:28px;" data-cart-delta="1" data-id="' + item.productId + '" data-variant="' + escapeHtml(item.variantLabel) + '"' + subAttr + ' aria-label="Tăng">+</button>' +
                '</div>' +
                '<strong>' + Store.formatVND(lineTotal) + '</strong>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      })
      .join('');

    var promoMsgHtml = '';
    if (state.promoMessage) {
      promoMsgHtml = '<p class="promo-feedback ' + (state.promoMessage.ok ? 'is-ok' : 'is-err') + '">' + escapeHtml(state.promoMessage.text) + '</p>';
    } else if (totals.promoNotMet) {
      promoMsgHtml = '<p class="promo-feedback is-err">Giỏ hàng chưa đủ điều kiện dùng mã ' + escapeHtml(totals.promoCode) + '.</p>';
    } else if (totals.promoCode) {
      promoMsgHtml = '<p class="promo-feedback is-ok">Đang áp dụng mã ' + escapeHtml(totals.promoCode) + '.</p>';
    }

    bodyEl.innerHTML =
      '<div style="display:flex;flex-direction:column;gap:10px;">' + itemsHtml + '</div>' +

      '<div class="drawer-card">' +
        '<label for="promo-input" style="font-size:0.86rem;font-weight:600;">Mã giảm giá</label>' +
        '<div class="promo-row">' +
          '<input type="text" id="promo-input" placeholder="Nhập mã (vd: DOCA10)" value="' + escapeHtml(meta.promoCode) + '">' +
          '<button type="button" class="btn btn-outline btn-sm" id="apply-promo-btn">Áp dụng</button>' +
        '</div>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
          '<button type="button" class="text-link" id="quick-doca10-btn" style="font-size:0.8rem;">Dùng nhanh mã DOCA10 (-10%)</button>' +
          (totals.promoCode ? '<button type="button" class="remove-btn" id="remove-promo-btn">Gỡ mã</button>' : '') +
        '</div>' +
        promoMsgHtml +
      '</div>' +

      '<div class="drawer-card">' +
        '<div class="summary-lines">' +
          '<div class="summary-line"><span>Tạm tính (' + totals.totalCount + ' gói)</span><span>' + Store.formatVND(totals.subtotal) + '</span></div>' +
          (totals.discount > 0
            ? '<div class="summary-line" style="color:var(--accent-sage);font-weight:600;"><span>Giảm giá (' + escapeHtml(totals.promoCode) + ')</span><span>-' + Store.formatVND(totals.discount) + '</span></div>'
            : '') +
          '<div class="summary-line"><span>Phí giao hàng</span><span>' + (totals.shippingFee === 0 ? 'Miễn phí' : Store.formatVND(totals.shippingFee)) + '</span></div>' +
          '<div class="summary-line summary-total"><span>Tổng cộng</span><strong>' + Store.formatVND(totals.finalTotal) + '</strong></div>' +
        '</div>' +
      '</div>' +

      '<form class="drawer-card" id="checkout-form">' +
        '<h3 style="font-size:1.08rem;">Thông tin nhận hàng</h3>' +
        '<div class="form-group">' +
          '<label for="cust-name">Họ tên người nhận *</label>' +
          '<input type="text" id="cust-name" required maxlength="120" placeholder="Ví dụ: Nguyễn Minh Anh" value="' + escapeHtml(user ? user.fullName : '') + '">' +
        '</div>' +
        '<div class="form-group">' +
          '<label for="cust-phone">Số điện thoại *</label>' +
          '<input type="tel" id="cust-phone" required placeholder="Ví dụ: 0908 123 456" value="' + escapeHtml(user && user.phone ? user.phone : '') + '">' +
        '</div>' +
        '<div class="form-group">' +
          '<label for="cust-address">Địa chỉ giao hàng *</label>' +
          '<input type="text" id="cust-address" required maxlength="300" placeholder="Số nhà, đường, phường/xã, quận/huyện" value="' + escapeHtml(user && user.address ? user.address : '') + '">' +
        '</div>' +
        '<div class="form-group">' +
          '<label for="delivery-note">Ghi chú giao hàng (lưu tự động)</label>' +
          '<textarea id="delivery-note" rows="2" placeholder="Ví dụ: Giao sau 18h, gọi trước 15 phút, nhà có chó sủa nhẹ...">' + escapeHtml(meta.deliveryNote) + '</textarea>' +
        '</div>' +
        '<div class="form-group">' +
          '<label for="payment-method">Hình thức thanh toán</label>' +
          '<select id="payment-method">' +
            '<option value="cod">Thanh toán tiền mặt khi nhận hàng (COD)</option>' +
            '<option value="bank">Chuyển khoản QR khi bếp xác nhận đơn</option>' +
          '</select>' +
        '</div>' +
        '<p class="promo-feedback is-err" id="checkout-error" role="alert" hidden></p>' +
        '<p class="price-sub">Số tiền cuối cùng do hệ thống tính lại theo giá hiện hành khi nhận đơn.</p>' +
        '<button type="submit" class="btn btn-primary btn-full">Đặt hàng (' + Store.formatVND(totals.finalTotal) + ')</button>' +
      '</form>';

    attachImageFallback(bodyEl);
  }

  // ==================== VIEW LỊCH SỬ ĐƠN HÀNG ====================
  // Lấy trạng thái mới nhất từ máy chủ rồi vẽ lại (mỗi lần mở tab Đơn hàng)
  function refreshOrdersView() {
    renderOrdersView();
    Store.syncOrders(Boolean(global.DocaAuth && global.DocaAuth.user)).then(function () {
      updateCartBadges();
      if (state.view === 'don-hang') renderOrdersView();
    });
  }

  function renderOrdersView() {
    var container = document.getElementById('orders-container');
    var actionsEl = document.getElementById('orders-header-actions');
    if (!container) return;

    var orders = Store.getOrders();
    if (actionsEl) {
      if (orders.length > 0) {
        actionsEl.innerHTML = state.confirmClearOrders
          ? '<div style="display:flex;gap:8px;align-items:center;"><span style="font-size:0.86rem;color:var(--accent-clay);">Chỉ xóa danh sách trên trình duyệt này, đơn trên hệ thống vẫn còn. Tiếp tục?</span><button type="button" class="btn btn-primary btn-sm" id="confirm-clear-orders-btn">Xác nhận xóa</button><button type="button" class="btn btn-outline btn-sm" id="cancel-clear-orders-btn">Giữ lại</button></div>'
          : '<button type="button" class="btn btn-outline btn-sm" id="ask-clear-orders-btn">Xóa danh sách đơn trên máy này</button>';
      } else {
        actionsEl.innerHTML = '';
      }
    }

    if (!orders.length) {
      container.innerHTML =
        '<div class="empty-state" style="margin-bottom:48px;">' +
          '<p>Chưa có đơn hàng nào trên trình duyệt này. Đơn đặt từ máy khác có thể tra cứu ở trang <a href="tracking.html">Theo dõi đơn</a>' + (global.DocaAuth && global.DocaAuth.user ? '' : ', hoặc <a href="login.html">đăng nhập</a> để xem đơn của tài khoản') + '.</p>' +
          '<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">' +
            '<button type="button" class="btn btn-primary" data-view="cua-hang">Vào Cửa hàng chọn món</button>' +
            '<button type="button" class="btn btn-outline" data-view="khau-phan">Tính khẩu phần trước</button>' +
          '</div>' +
        '</div>';
      return;
    }

    container.innerHTML =
      '<div class="orders-list">' +
      orders
        .map(function (ord) {
          var rowsHtml = ord.items
            .map(function (it) {
              return (
                '<tr>' +
                  '<td><strong>' + escapeHtml(it.name) + '</strong> (' + escapeHtml(it.variantLabel) + ') &times; ' + it.quantity + '</td>' +
                  '<td>' + Store.formatVND(it.unitPrice * it.quantity) + '</td>' +
                '</tr>'
              );
            })
            .join('');

          return (
            '<article class="order-card">' +
              '<div class="order-head">' +
                '<div>' +
                  '<strong style="font-family:var(--font-serif);font-size:1.15rem;">Đơn #' + escapeHtml(ord.orderId) + '</strong>' +
                  '<span style="margin-left:10px;font-size:0.84rem;color:var(--ink-muted);">' + escapeHtml(formatDateTime(ord.createdAt)) + '</span>' +
                '</div>' +
                '<span class="tag ' + (ord.statusCode === 'cancelled' ? 'tag-clay' : 'tag-sage') + '">' + escapeHtml(ord.status) + '</span>' +
              '</div>' +
              '<p style="font-size:0.9rem;color:var(--ink-muted);margin-bottom:10px;">' +
                '<strong>Người nhận:</strong> ' + escapeHtml(ord.customer.name) + ' · ' + escapeHtml(ord.customer.phone) +
                ' · <strong>Địa chỉ:</strong> ' + escapeHtml(ord.customer.address) +
              '</p>' +
              (ord.deliveryNote
                ? '<p style="font-size:0.88rem;color:var(--accent-sage);margin-bottom:10px;"><strong>Ghi chú giao:</strong> ' + escapeHtml(ord.deliveryNote) + '</p>'
                : '') +
              '<table class="order-items-table"><tbody>' + rowsHtml + '</tbody></table>' +
              '<div class="order-foot">' +
                '<div style="color:var(--ink-muted);">' +
                  '<span>Tạm tính: ' + Store.formatVND(ord.subtotal) + '</span>' +
                  (ord.discount > 0 ? ' · <span>Giảm (' + escapeHtml(ord.promoCode) + '): -' + Store.formatVND(ord.discount) + '</span>' : '') +
                  ' · <span>Ship: ' + (ord.shippingFee === 0 ? 'Miễn phí' : Store.formatVND(ord.shippingFee)) + '</span>' +
                  ' · <strong style="color:var(--accent-clay);">Tổng: ' + Store.formatVND(ord.finalTotal) + '</strong>' +
                '</div>' +
                '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
                  (ord.canCancel ? '<button type="button" class="btn btn-outline btn-sm" data-cancel-order="' + escapeHtml(ord.orderId) + '" data-phone="' + escapeHtml(ord.customer.phone) + '">Hủy đơn</button>' : '') +
                  '<a class="btn btn-outline btn-sm" href="tracking.html?code=' + encodeURIComponent(ord.orderId) + '">Theo dõi</a>' +
                  '<button type="button" class="btn btn-outline btn-sm" data-reorder-id="' + escapeHtml(ord.orderId) + '">Đặt lại các món này</button>' +
                '</div>' +
              '</div>' +
            '</article>'
          );
        })
        .join('') +
      '</div>';
  }

  // ==================== GẮN SỰ KIỆN TỔNG ====================
  function bindEvents() {
    // Điều hướng SPA cho tất cả nút có [data-view] hoặc [data-nav]
    document.addEventListener('click', function (e) {
      var navTarget = e.target.closest('[data-view]');
      if (navTarget) {
        e.preventDefault();
        switchView(navTarget.dataset.view);
        return;
      }

      var brandTarget = e.target.closest('[data-nav]');
      if (brandTarget) {
        e.preventDefault();
        switchView(brandTarget.dataset.nav);
        return;
      }

      // Nút lọc nhanh từ spotlight ("Xem toàn bộ 36 món Pate")
      var quickFilterBtn = e.target.closest('[data-quick-filter]');
      if (quickFilterBtn) {
        state.filters.category = quickFilterBtn.dataset.quickFilter;
        state.visibleLimit = PAGE_STEP;
        syncFilterButtonsUI();
        renderCatalogGrid();
        document.getElementById('catalog-filters').scrollIntoView({ behavior: 'smooth' });
        return;
      }

      // Chọn khối lượng trên thẻ món
      var weightBtn = e.target.closest('[data-action="select-variant"]');
      if (weightBtn) {
        var pid = weightBtn.dataset.id;
        state.selectedVariants[pid] = weightBtn.dataset.variant;
        syncProductCardsPrice(pid);
        return;
      }

      // Mở chi tiết món
      var detailBtn = e.target.closest('[data-action="open-detail"]');
      if (detailBtn) {
        openProductModal(detailBtn.dataset.id);
        return;
      }

      // Thêm nhanh vào giỏ từ thẻ món
      var addBtn = e.target.closest('[data-action="add-cart"]');
      if (addBtn) {
        var prod = Catalog.getById(addBtn.dataset.id);
        if (!prod) return;
        var chosen = getSelectedVariant(prod);
        var addRes = Store.addItem(prod, chosen.label, 1);
        updateCartBadges();
        showToast(addRes.ok ? 'Đã thêm ' + prod.name + ' (' + chosen.label + ') vào giỏ' : addRes.message);
        return;
      }

      // Chọn khối lượng trong Modal
      var modalVarBtn = e.target.closest('[data-modal-variant]');
      if (modalVarBtn && state.modalProductId) {
        state.selectedVariants[state.modalProductId] = modalVarBtn.dataset.modalVariant;
        syncProductCardsPrice(state.modalProductId);
        renderModalContent(Catalog.getById(state.modalProductId));
        return;
      }

      // Tăng giảm số lượng trong Modal
      var modalQtyBtn = e.target.closest('[data-modal-qty]');
      if (modalQtyBtn && state.modalProductId) {
        var delta = parseInt(modalQtyBtn.dataset.modalQty, 10);
        state.modalQty = Math.max(1, state.modalQty + delta);
        renderModalContent(Catalog.getById(state.modalProductId));
        return;
      }

      // Nút thêm vào giỏ trong Modal
      if (e.target.closest('#modal-add-btn') && state.modalProductId) {
        var modalProd = Catalog.getById(state.modalProductId);
        if (modalProd) {
          var v = getSelectedVariant(modalProd);
          var modalRes = Store.addItem(modalProd, v.label, state.modalQty);
          updateCartBadges();
          if (!modalRes.ok) { showToast(modalRes.message); return; }
          closeProductModal();
          showToast('Đã thêm ' + state.modalQty + ' × ' + modalProd.name + ' (' + v.label + ')');
        }
        return;
      }

      // Các thao tác trong Ngăn giỏ hàng
      var deltaCartBtn = e.target.closest('[data-cart-delta]');
      if (deltaCartBtn) {
        if (deltaCartBtn.dataset.cartDelta === '1') {
          var deltaProd = Catalog.getById(deltaCartBtn.dataset.id);
          var deltaRes = deltaProd
            ? Store.addItem(deltaProd, deltaCartBtn.dataset.variant, 1, { subscription: deltaCartBtn.dataset.sub === '1' })
            : { ok: false, message: 'Món này đã ngừng bán.' };
          if (!deltaRes.ok) state.promoMessage = { ok: false, text: deltaRes.message };
          updateCartBadges();
          renderCartDrawer();
          return;
        }
        Store.updateQuantity(
          deltaCartBtn.dataset.id,
          deltaCartBtn.dataset.variant,
          parseInt(deltaCartBtn.dataset.cartDelta, 10),
          deltaCartBtn.dataset.sub === '1'
        );
        updateCartBadges();
        renderCartDrawer();
        return;
      }

      var removeCartBtn = e.target.closest('[data-cart-remove]');
      if (removeCartBtn) {
        Store.removeItem(removeCartBtn.dataset.cartRemove, removeCartBtn.dataset.variant, removeCartBtn.dataset.sub === '1');
        updateCartBadges();
        renderCartDrawer();
        return;
      }

      if (e.target.closest('#apply-promo-btn')) {
        var promoInput = document.getElementById('promo-input');
        runPromo(promoInput ? promoInput.value : '');
        return;
      }

      if (e.target.closest('#quick-doca10-btn')) {
        runPromo('DOCA10');
        return;
      }

      if (e.target.closest('#remove-promo-btn')) {
        runPromo('');
        return;
      }

      if (e.target.closest('#empty-cart-browse') || e.target.closest('#continue-shopping-btn')) {
        closeCartDrawer();
        switchView('cua-hang');
        return;
      }

      if (e.target.closest('#goto-orders-after-checkout')) {
        closeCartDrawer();
        switchView('don-hang');
        return;
      }

      // Đặt lại đơn từ lịch sử
      var reorderBtn = e.target.closest('[data-reorder-id]');
      if (reorderBtn) {
        var reRes = Store.reorderToCart(reorderBtn.dataset.reorderId);
        state.promoMessage = reRes.message ? { ok: false, text: reRes.message } : null;
        updateCartBadges();
        if (reRes.ok) openCartDrawer();
        return;
      }

      // Hủy đơn đang chờ xác nhận
      var cancelBtn = e.target.closest('[data-cancel-order]');
      if (cancelBtn) {
        if (!global.confirm('Hủy đơn ' + cancelBtn.dataset.cancelOrder + '?')) return;
        cancelBtn.disabled = true;
        Store.cancelOrder(cancelBtn.dataset.cancelOrder, cancelBtn.dataset.phone).then(
          function () { showToast('Đã hủy đơn ' + cancelBtn.dataset.cancelOrder); renderOrdersView(); },
          function (err) { cancelBtn.disabled = false; showToast(err.message); }
        );
        return;
      }

      // Xác nhận xóa lịch sử đơn hàng
      if (e.target.closest('#ask-clear-orders-btn')) {
        state.confirmClearOrders = true;
        renderOrdersView();
        return;
      }
      if (e.target.closest('#cancel-clear-orders-btn')) {
        state.confirmClearOrders = false;
        renderOrdersView();
        return;
      }
      if (e.target.closest('#confirm-clear-orders-btn')) {
        Store.clearOrders();
        state.confirmClearOrders = false;
        updateCartBadges();
        renderOrdersView();
      }
    });

    // Tìm kiếm nhanh theo tên món hoặc nguyên liệu
    var searchInput = document.getElementById('global-search');
    var clearSearchBtn = document.getElementById('clear-search-btn');
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        state.filters.search = searchInput.value;
        state.visibleLimit = PAGE_STEP;
        if (clearSearchBtn) clearSearchBtn.hidden = !searchInput.value;
        if (state.view !== 'cua-hang') {
          switchView('cua-hang');
        }
        renderCatalogGrid();
      });
    }
    if (clearSearchBtn && searchInput) {
      clearSearchBtn.addEventListener('click', function () {
        searchInput.value = '';
        state.filters.search = '';
        state.visibleLimit = PAGE_STEP;
        clearSearchBtn.hidden = true;
        renderCatalogGrid();
        searchInput.focus();
      });
    }

    // Nhóm nút lọc (Loài / Dòng món / Nhu cầu)
    var filterGroups = document.querySelectorAll('.filter-chips[data-filter-group]');
    for (var i = 0; i < filterGroups.length; i += 1) {
      filterGroups[i].addEventListener('click', function (e) {
        var btn = e.target.closest('.chip');
        if (!btn) return;
        var group = this.dataset.filterGroup;
        state.filters[group] = btn.dataset.value;
        state.visibleLimit = PAGE_STEP;
        syncFilterButtonsUI();
        renderCatalogGrid();
      });
    }

    var sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
      sortSelect.addEventListener('change', function () {
        state.filters.sort = sortSelect.value;
        renderCatalogGrid();
      });
    }

    var resetBtn = document.getElementById('reset-filters-btn');
    var emptyResetBtn = document.getElementById('empty-reset-btn');
    if (resetBtn) resetBtn.addEventListener('click', resetFilters);
    if (emptyResetBtn) emptyResetBtn.addEventListener('click', resetFilters);

    // Cuộn tới bộ lọc từ Hero
    var heroScrollBtn = document.getElementById('hero-scroll-catalog');
    if (heroScrollBtn) {
      heroScrollBtn.addEventListener('click', function () {
        document.getElementById('catalog-filters').scrollIntoView({ behavior: 'smooth' });
      });
    }

    // Điều khiển dải cuộn ngang
    var stripEl = document.getElementById('hydration-strip');
    var prevBtn = document.getElementById('strip-prev');
    var nextBtn = document.getElementById('strip-next');
    if (stripEl && prevBtn && nextBtn) {
      prevBtn.addEventListener('click', function () {
        stripEl.scrollBy({ left: -310, behavior: 'smooth' });
      });
      nextBtn.addEventListener('click', function () {
        stripEl.scrollBy({ left: 310, behavior: 'smooth' });
      });
    }

    // Phân trang Xem thêm / Hiện tất cả
    var loadMoreBtn = document.getElementById('load-more-btn');
    var showAllBtn = document.getElementById('show-all-btn');
    if (loadMoreBtn) {
      loadMoreBtn.addEventListener('click', function () {
        state.visibleLimit += PAGE_STEP;
        renderCatalogGrid();
      });
    }
    if (showAllBtn) {
      showAllBtn.addEventListener('click', function () {
        state.visibleLimit = Catalog.products.length;
        renderCatalogGrid();
      });
    }

    // Đóng/mở Modal & Ngăn giỏ hàng
    document.getElementById('modal-close-btn').addEventListener('click', closeProductModal);
    document.getElementById('product-modal').addEventListener('click', function (e) {
      if (e.target === this) closeProductModal();
    });

    document.getElementById('open-cart-btn').addEventListener('click', openCartDrawer);
    document.getElementById('close-cart-btn').addEventListener('click', closeCartDrawer);
    document.getElementById('cart-drawer').addEventListener('click', function (e) {
      if (e.target === this) closeCartDrawer();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeProductModal();
        closeCartDrawer();
      }
    });

    // Lưu ghi chú giao hàng tự động & gửi đơn hàng trong drawer
    document.getElementById('cart-drawer-body').addEventListener('input', function (e) {
      if (e.target && e.target.id === 'delivery-note') {
        Store.saveMeta({ deliveryNote: e.target.value });
      }
    });

    document.getElementById('cart-drawer-body').addEventListener('submit', function (e) {
      if (!e.target || e.target.id !== 'checkout-form') return;
      e.preventDefault();

      var form = e.target;
      var submitBtn = form.querySelector('button[type="submit"]');
      var errEl = document.getElementById('checkout-error');
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Đang gửi đơn...'; }
      if (errEl) errEl.hidden = true;

      Store.placeOrder({
        name: document.getElementById('cust-name').value,
        phone: document.getElementById('cust-phone').value,
        address: document.getElementById('cust-address').value,
        deliveryNote: document.getElementById('delivery-note').value,
        paymentMethod: document.getElementById('payment-method').value
      }).then(function (res) {
        if (res.ok) {
          state.lastPlacedOrder = res.order;
          state.promoMessage = null;
          updateCartBadges();
          renderCartDrawer();
          return;
        }
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Thử đặt lại'; }
        if (errEl) { errEl.textContent = res.message; errEl.hidden = false; }
      });
    });

    // Sự kiện form tính khẩu phần
    var speciesGroup = document.getElementById('portion-species-group');
    if (speciesGroup) {
      speciesGroup.addEventListener('click', function (e) {
        var btn = e.target.closest('.seg-btn');
        if (!btn) return;
        state.portionSpecies = btn.dataset.species;
        var all = speciesGroup.querySelectorAll('.seg-btn');
        for (var j = 0; j < all.length; j += 1) {
          all[j].classList.toggle('is-active', all[j] === btn);
        }
        // Gợi ý cân nặng mặc định hợp lý khi chuyển giữa Chó / Mèo
        var wInput = document.getElementById('portion-weight');
        if (wInput) {
          if (state.portionSpecies === 'meo' && parseFloat(wInput.value) > 10) wInput.value = '4.2';
          if (state.portionSpecies === 'cho' && parseFloat(wInput.value) < 3) wInput.value = '8.0';
        }
        renderPortionResult();
      });
    }

    var weightPresets = document.getElementById('weight-presets');
    if (weightPresets) {
      weightPresets.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-weight]');
        if (!btn) return;
        document.getElementById('portion-weight').value = btn.dataset.weight;
        renderPortionResult();
      });
    }

    var portionForm = document.getElementById('portion-form');
    if (portionForm) {
      portionForm.addEventListener('input', renderPortionResult);
      portionForm.addEventListener('change', renderPortionResult);
      portionForm.addEventListener('submit', function (e) {
        e.preventDefault();
        renderPortionResult();
        document.getElementById('portion-result-panel').scrollIntoView({ behavior: 'smooth' });
      });
    }

    // Hỗ trợ nút Back / Forward trình duyệt theo hash
    global.addEventListener('hashchange', function () {
      var hashView = global.location.hash.replace('#', '');
      if (VALID_VIEWS.indexOf(hashView) !== -1 && hashView !== state.view) {
        switchView(hashView, true);
      }
    });
  }

  // ==================== KHỞI TẠO ỨNG DỤNG ====================
  // Dựng các nút lọc "Dòng món" theo danh mục trong CSDL (admin thêm danh mục thì tự hiện)
  function renderCategoryChips() {
    var group = document.querySelector('.filter-chips[data-filter-group="category"]');
    if (!group || !Catalog.categories.length) return;
    group.innerHTML = '<button type="button" class="chip is-active" data-value="all">Tất cả dòng</button>' +
      Catalog.categories.map(function (c) {
        return '<button type="button" class="chip" data-value="' + escapeHtml(c.slug) + '">' + escapeHtml(c.name) + '</button>';
      }).join('');
  }

  function renderLoadError(err) {
    var gridEl = document.getElementById('product-grid');
    var countLabel = document.getElementById('catalog-count-label');
    if (countLabel) countLabel.textContent = 'Chưa tải được danh sách món';
    var msg = err && err.status === 0
      ? 'Không kết nối được máy chủ. Hãy chạy "npm start" rồi mở http://localhost:3000.'
      : 'Máy chủ đang gặp lỗi (' + escapeHtml(err && err.message) + '). Vui lòng thử lại sau.';
    if (gridEl) {
      gridEl.innerHTML = '<div class="empty-state" style="grid-column:1/-1;"><p>' + msg + '</p>' +
        '<button type="button" class="btn btn-primary btn-sm" onclick="location.reload()">Tải lại trang</button></div>';
    }
  }

  function runPromo(code) {
    var applyBtn = document.getElementById('apply-promo-btn');
    if (applyBtn) { applyBtn.disabled = true; applyBtn.textContent = 'Đang kiểm tra...'; }
    Store.applyPromoCode(code).then(function (res) {
      state.promoMessage = { ok: res.ok, text: res.message };
      renderCartDrawer();
    });
  }

  function init() {
    bindEvents();
    updateCartBadges();

    Catalog.ready.then(function () {
      var removed = Store.syncCartWithCatalog(Catalog);
      if (removed.length) state.promoMessage = { ok: false, text: 'Đã bỏ khỏi giỏ các món ngừng bán: ' + removed.join(', ') };
      renderCategoryChips();
      renderAll();
    }, renderLoadError);
  }

  function renderAll() {
    attachImageFallback(document);
    renderSpotlightAndStrip();
    renderCatalogGrid();
    renderPortionResult();
    updateCartBadges();

    var initialHash = global.location.hash.replace('#', '');
    if (VALID_VIEWS.indexOf(initialHash) !== -1) {
      switchView(initialHash, true);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
