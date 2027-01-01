/**
 * js/collections.js — Trang danh sách sản phẩm.
 * Lọc theo loài, danh mục, nhu cầu, khoảng giá, còn hàng; tìm theo từ khóa (?q=); sắp xếp; "Xem thêm" 24 món.
 * Toàn bộ trạng thái nằm trên URL (replaceState), nên chia sẻ link hoặc quay lại từ trang chi tiết vẫn giữ nguyên.
 *   ?q=ca+hoi&pet=cat&category=pate,sup-thuong&need=tieu-hoa&min=50000&max=200000&instock=1&sort=price-asc&page=2
 */
(function () {
  'use strict';

  const C = DocaComponents;
  C.renderHeader('collections');
  C.renderFooter();
  C.bindProductCards();
  C.initBackLink();

  const PAGE_SIZE = 24;
  const PET_TO_SPECIES = { dog: 'cho', cat: 'meo' };
  const PET_LABEL = { dog: 'chó', cat: 'mèo' };
  const SORTS = ['featured', 'price-asc', 'price-desc', 'newest'];
  const hasPhoto = (p) => Boolean(p.image) && p.image !== p.fallbackImage;
  const fmt = DocaStore.formatVND;
  const $ = (id) => document.getElementById(id);

  const grid = $('collectionsGrid');
  const form = $('filterForm');
  const sheet = $('filterSheet');
  let products = [];
  let categories = [];
  let needLabels = {};

  const esc = (text) => String(text == null ? '' : text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  // Bỏ dấu để gõ "ca hoi" vẫn ra "cá hồi"
  const normalize = (text) => String(text || '').toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  const minPrice = (p) => Math.min(...p.variants.map((v) => v.price));
  const inStock = (p) => p.variants.some((v) => v.stock > 0);
  const catalogOrder = (p) => parseInt(String(p.id).replace(/\D/g, ''), 10) || 0;
  const toInt = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) && n >= 0 ? n : null; };
  const list = (v) => (v ? String(v).split(',').map((s) => s.trim()).filter(Boolean) : []);

  // ===== Trạng thái <-> URL =====
  function readState() {
    const p = new URLSearchParams(location.search);
    return {
      q: (p.get('q') || '').trim().slice(0, 80),
      pet: PET_TO_SPECIES[p.get('pet')] ? p.get('pet') : 'all',
      categories: p.getAll('category').flatMap(list),
      needs: p.getAll('need').flatMap(list),
      min: toInt(p.get('min')),
      max: toInt(p.get('max')),
      instock: p.get('instock') === '1',
      sort: SORTS.includes(p.get('sort')) ? p.get('sort') : 'featured',
      page: Math.max(1, toInt(p.get('page')) || 1)
    };
  }
  let state = readState();

  function writeState() {
    const p = new URLSearchParams();
    if (state.q) p.set('q', state.q);
    if (state.pet !== 'all') p.set('pet', state.pet);
    if (state.categories.length) p.set('category', state.categories.join(','));
    if (state.needs.length) p.set('need', state.needs.join(','));
    if (state.min !== null) p.set('min', state.min);
    if (state.max !== null) p.set('max', state.max);
    if (state.instock) p.set('instock', '1');
    if (state.sort !== 'featured') p.set('sort', state.sort);
    if (state.page > 1) p.set('page', state.page);
    const qs = p.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
  }

  // ===== Lọc và sắp xếp =====
  function filtered() {
    const query = normalize(state.q);
    const species = PET_TO_SPECIES[state.pet];
    const out = products.filter((p) => {
      if (species && p.species !== species && p.species !== 'chung') return false;
      if (state.categories.length && !state.categories.includes(p.category)) return false;
      if (state.needs.length && !state.needs.some((n) => (p.needs || []).includes(n))) return false;
      if (state.instock && !inStock(p)) return false;
      const price = minPrice(p);
      if (state.min !== null && price < state.min) return false;
      if (state.max !== null && price > state.max) return false;
      if (query && !normalize([p.name, p.mainIngredients, p.shortDesc, p.categoryLabel, (p.needLabels || []).join(' '),
        p.variants.map((v) => v.label).join(' ')].join(' ')).includes(query)) return false; // cả tên vị, quy cách
      return true;
    });
    if (state.sort === 'price-asc') out.sort((a, b) => minPrice(a) - minPrice(b));
    else if (state.sort === 'price-desc') out.sort((a, b) => minPrice(b) - minPrice(a));
    else if (state.sort === 'newest') out.sort((a, b) => catalogOrder(b) - catalogOrder(a));
    // Gợi ý của cửa hàng: món gắn cờ nổi bật trước, món hết hàng xuống cuối,
    // món chỉ có ảnh vẽ minh họa đứng sau món có ảnh thật, còn lại giữ thứ tự kho
    else out.sort((a, b) => Number(b.featured) - Number(a.featured) || Number(inStock(b)) - Number(inStock(a))
      || Number(hasPhoto(b)) - Number(hasPhoto(a)));
    return out;
  }

  // Tiêu đề theo bộ lọc: "Pate & thức ăn ướt cho chó", "Sản phẩm cho mèo", "Kết quả cho “cá hồi”"
  function title() {
    const petPart = state.pet !== 'all' ? ' cho ' + PET_LABEL[state.pet] : '';
    if (state.q) return `Kết quả cho “${state.q}”`;
    if (state.categories.length === 1) {
      const cat = categories.find((c) => c.slug === state.categories[0]);
      if (cat) return cat.name + petPart;
    }
    // Đúng trọn một nhóm (vd bấm "Vệ sinh" ở trang chủ): lấy tên nhóm làm tiêu đề
    if (state.categories.length > 1) {
      const groups = new Set(state.categories.map((slug) => (categories.find((c) => c.slug === slug) || {}).group));
      const [group] = groups;
      if (groups.size === 1 && group) {
        const all = categories.filter((c) => c.group === group).map((c) => c.slug);
        if (all.length === state.categories.length) return group + petPart;
      }
    }
    return petPart ? 'Sản phẩm' + petPart : 'Tất cả sản phẩm';
  }

  // ===== Vẽ =====
  function activeChips() {
    const chips = [];
    if (state.q) chips.push(['q', '', `Từ khóa: ${state.q}`]);
    if (state.pet !== 'all') chips.push(['pet', '', 'Cho ' + PET_LABEL[state.pet]]);
    state.categories.forEach((slug) => {
      const cat = categories.find((c) => c.slug === slug);
      chips.push(['category', slug, cat ? cat.name : slug]);
    });
    state.needs.forEach((n) => chips.push(['need', n, needLabels[n] || n]));
    if (state.min !== null || state.max !== null) {
      const label = state.min !== null && state.max !== null ? `${fmt(state.min)} – ${fmt(state.max)}`
        : state.min !== null ? `Từ ${fmt(state.min)}` : `Đến ${fmt(state.max)}`;
      chips.push(['price', '', label]);
    }
    if (state.instock) chips.push(['instock', '', 'Còn hàng']);
    return chips;
  }

  function render({ focusIndex } = {}) {
    const results = filtered();
    const shown = Math.min(results.length, state.page * PAGE_SIZE);
    const heading = title();

    $('listingTitle').textContent = heading;
    $('crumbCurrent').textContent = heading;
    document.title = heading + ' — DOCA PET';
    $('productCount').textContent = results.length;

    const chips = activeChips();
    const box = $('activeFilters');
    box.hidden = !chips.length;
    box.innerHTML = chips.map(([key, value, label]) =>
      `<button type="button" class="chip is-active" data-remove="${key}" data-value="${esc(value)}" aria-label="Bỏ lọc ${esc(label)}">${esc(label)} <span aria-hidden="true">×</span></button>`
    ).join('') + (chips.length > 1 ? '<button type="button" class="text-link" data-remove="all">Xóa tất cả</button>' : '');
    const filterCount = chips.filter(([k]) => k !== 'q').length;
    $('filterOpenLabel').textContent = filterCount ? `Lọc (${filterCount})` : 'Lọc';
    $('filterApplyBtn').textContent = `Xem ${results.length} kết quả`;

    grid.removeAttribute('aria-busy');
    grid.innerHTML = results.slice(0, shown).map((p, i) => C.productCard(p, { eager: i < 6, priority: i < 2 })).join('');
    $('emptyState').hidden = results.length > 0;

    const remaining = results.length - shown;
    $('loadMore').hidden = remaining <= 0;
    if (remaining > 0) {
      $('loadMoreBtn').textContent = `Xem thêm ${Math.min(PAGE_SIZE, remaining)} sản phẩm`;
      $('loadMoreNote').textContent = `Đang xem ${shown} / ${results.length} sản phẩm`;
    }
    if (focusIndex !== undefined) {
      const link = grid.querySelectorAll('.p-card-title a')[focusIndex];
      if (link) link.focus();
    }
  }

  // Ô lọc trong form phản ánh state (sau khi đọc URL hoặc bỏ chip)
  function syncForm() {
    form.querySelector(`input[name="pet"][value="${state.pet}"]`).checked = true;
    form.querySelectorAll('input[name="category"]').forEach((el) => { el.checked = state.categories.includes(el.value); });
    form.querySelectorAll('input[name="need"]').forEach((el) => { el.checked = state.needs.includes(el.value); });
    $('priceMin').value = state.min === null ? '' : state.min;
    $('priceMax').value = state.max === null ? '' : state.max;
    form.querySelector('input[name="instock"]').checked = state.instock;
    $('sortSelect').value = state.sort;
  }

  // Đổi bộ lọc thì quay về trang 1
  function update(changes) {
    Object.assign(state, changes, { page: 1 });
    writeState();
    render();
  }

  function buildOptions() {
    const count = (fn) => products.filter(fn).length;
    // Chỉ hiện danh mục, nhu cầu đang có sản phẩm
    // Danh mục ngoài thức ăn xếp dưới tiêu đề nhóm (Phụ kiện & đồ dùng, Vệ sinh…)
    let lastGroup;
    $('categoryOptions').innerHTML = categories
      .map((c) => [c, count((p) => p.category === c.slug)])
      .filter(([, n]) => n > 0)
      .map(([c, n]) => {
        const group = c.isFood === false ? (c.group || 'Khác') : 'Thức ăn';
        const head = group !== lastGroup ? `<p class="filter-subhead">${esc(group)}</p>` : '';
        lastGroup = group;
        return head + `<label class="filter-option"><input type="checkbox" name="category" value="${esc(c.slug)}"><span>${esc(c.name)}</span><small>${n}</small></label>`;
      })
      .join('');
    const needs = Object.keys(needLabels).map((k) => [k, count((p) => (p.needs || []).includes(k))]).filter(([, n]) => n > 0);
    $('needOptions').innerHTML = needs
      .map(([k, n]) => `<label class="filter-option"><input type="checkbox" name="need" value="${esc(k)}"><span>${esc(needLabels[k])}</span><small>${n}</small></label>`)
      .join('');
    $('needGroup').hidden = !needs.length;
  }

  function applyPrice() {
    const min = $('priceMin').value === '' ? null : toInt($('priceMin').value);
    const max = $('priceMax').value === '' ? null : toInt($('priceMax').value);
    const bad = min !== null && max !== null && min > max;
    const err = $('priceError');
    err.hidden = !bad;
    err.textContent = bad ? 'Giá "từ" cần nhỏ hơn hoặc bằng giá "đến".' : '';
    $('priceMin').setAttribute('aria-invalid', bad ? 'true' : 'false');
    if (!bad) update({ min, max });
  }

  // ===== Sự kiện =====
  form.addEventListener('change', (e) => {
    const el = e.target;
    if (el.name === 'pet') update({ pet: el.value });
    else if (el.name === 'category') update({ categories: [...form.querySelectorAll('input[name="category"]:checked')].map((x) => x.value) });
    else if (el.name === 'need') update({ needs: [...form.querySelectorAll('input[name="need"]:checked')].map((x) => x.value) });
    else if (el.name === 'instock') update({ instock: el.checked });
    else if (el.name === 'min' || el.name === 'max') applyPrice();
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); applyPrice(); });

  $('pricePresets').addEventListener('click', (e) => {
    const b = e.target.closest('[data-min]');
    if (!b) return;
    $('priceMin').value = b.dataset.min;
    $('priceMax').value = b.dataset.max;
    applyPrice();
  });

  $('sortSelect').addEventListener('change', (e) => update({ sort: e.target.value }));

  const clearSearchInput = () => { const input = $('headerSearchInput'); if (input) input.value = ''; };
  const resetAll = () => {
    state = { q: '', pet: 'all', categories: [], needs: [], min: null, max: null, instock: false, sort: state.sort, page: 1 };
    clearSearchInput();
    $('priceError').hidden = true;
    syncForm();
    writeState();
    render();
  };
  $('filterResetBtn').addEventListener('click', resetAll);
  $('emptyResetBtn').addEventListener('click', resetAll);

  $('activeFilters').addEventListener('click', (e) => {
    const b = e.target.closest('[data-remove]');
    if (!b) return;
    const key = b.dataset.remove;
    const value = b.dataset.value;
    if (key === 'all') resetAll();
    else if (key === 'q') { clearSearchInput(); update({ q: '' }); }
    else if (key === 'pet') update({ pet: 'all' });
    else if (key === 'category') update({ categories: state.categories.filter((c) => c !== value) });
    else if (key === 'need') update({ needs: state.needs.filter((n) => n !== value) });
    else if (key === 'price') update({ min: null, max: null });
    else if (key === 'instock') update({ instock: false });
    syncForm();
    // Nút vừa bấm đã mất: chuyển focus sang chip còn lại hoặc tiêu đề
    const next = $('activeFilters').querySelector('[data-remove]');
    if (next) next.focus();
    else { $('listingTitle').setAttribute('tabindex', '-1'); $('listingTitle').focus(); }
  });

  $('loadMoreBtn').addEventListener('click', () => {
    const before = grid.children.length;
    state.page += 1;
    writeState();
    render({ focusIndex: before }); // focus tới món đầu tiên vừa hiện thêm
  });

  // Điện thoại: bộ lọc là bảng trượt từ dưới; máy tính: cột cố định (CSS bỏ qua thuộc tính hidden)
  sheet.hidden = true;
  $('filterOpenBtn').addEventListener('click', (e) => C._openLayer(sheet, e.currentTarget));
  sheet.addEventListener('click', (e) => {
    if (e.target.closest('[data-close-filter]') && sheet.classList.contains('is-open')) C._closeLayer();
  });
  window.matchMedia('(min-width: 961px)').addEventListener('change', (m) => {
    if (m.matches && sheet.classList.contains('is-open')) C._closeLayer();
  });

  // ===== Khởi chạy =====
  grid.innerHTML = Array.from({ length: 6 }, () => '<div class="skeleton p-card-skeleton"></div>').join('');
  // URL có bộ lọc: giữ chỗ cho hàng "đang lọc" ngay từ đầu để lưới không bị đẩy xuống khi dữ liệu về
  if (state.q || state.pet !== 'all' || state.categories.length || state.needs.length
      || state.min !== null || state.max !== null || state.instock) {
    $('activeFilters').hidden = false;
  }
  DocaCatalog.ready.then(() => {
    products = DocaCatalog.products || [];
    categories = DocaCatalog.categories || [];
    needLabels = (DocaCatalog.labels && DocaCatalog.labels.needs) || {};
    // Bỏ giá trị lạ trên URL (danh mục đã xóa, gõ tay sai)
    state.categories = state.categories.filter((s) => categories.some((c) => c.slug === s));
    state.needs = state.needs.filter((n) => needLabels[n]);
    buildOptions();
    syncForm();
    writeState();
    render();
  }, (err) => {
    grid.removeAttribute('aria-busy');
    $('productCount').textContent = '0';
    grid.innerHTML = `<div class="state-box"><p>Chưa tải được danh sách sản phẩm. ${esc(err && err.message)}</p><button type="button" class="btn btn-secondary" onclick="location.reload()">Tải lại trang</button></div>`;
  });
})();
