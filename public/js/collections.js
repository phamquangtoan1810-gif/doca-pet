// js/collections.js — Trang thực đơn: lọc, sắp xếp và hiển thị 100 món từ DocaCatalog
document.addEventListener('DOMContentLoaded', () => {
  DocaComponents.renderHeader('collections');
  DocaComponents.renderFooter();

  // Danh mục tải từ API; chờ DocaCatalog.ready rồi mới vẽ
  let allProducts = [];
  const formatVND = DocaStore.formatVND;

  // Giá trị bộ lọc trong collections.html → mã trong kho món
  const PET_TO_SPECIES = { dog: 'cho', cat: 'meo' };
  const BENEFIT_TO_NEED = {
    digestion: 'tieu-hoa',
    coat: 'long-da',
    hydration: 'luoi-uong-nuoc',
    picky: 'ken-an'
  };

  // Giá khởi điểm = biến thể nhỏ nhất của món
  const startPrice = (p) => (p.variants && p.variants[0] ? p.variants[0].price : 0);
  // Số thứ tự trong kho (dp-001 → 1), dùng cho "Mẻ bếp mới nhất"
  const catalogOrder = (p) => parseInt(String(p.id).replace(/\D/g, ''), 10) || 0;

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Bỏ dấu để gõ "ca hoi" vẫn ra "cá hồi"
  const normalize = (text) => String(text || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

  const state = {
    q: '',
    pet: 'all',
    categories: [],
    benefits: [],
    sort: 'featured'
  };

  // Đọc tham số từ URL (ví dụ: collections.html?pet=cat&category=pate)
  const params = new URLSearchParams(window.location.search);
  if (params.get('pet')) {
    state.pet = params.get('pet');
    const petRadio = document.querySelector(`input[name="pet"][value="${CSS.escape(state.pet)}"]`);
    if (petRadio) petRadio.checked = true;
  }
  if (params.get('category')) {
    state.categories = [params.get('category')];
  }
  state.q = (params.get('q') || '').trim().slice(0, 80);

  // Dựng ô chọn "Dòng sản phẩm" theo danh mục trong CSDL
  function renderCategoryOptions() {
    const box = document.getElementById('categoryFilterOptions');
    if (!box || !DocaCatalog.categories.length) return;
    box.innerHTML = DocaCatalog.categories.map(c => `
      <label class="filter-option">
        <input type="checkbox" name="category" value="${escapeHtml(c.slug)}"${state.categories.includes(c.slug) ? ' checked' : ''}>
        <span>${escapeHtml(c.name)}</span>
      </label>`).join('');
  }

  function applyFiltersAndRender() {
    let filtered = [...allProducts];

    // 0. Từ khóa từ ô tìm kiếm ở header: tên, nguyên liệu, mô tả, danh mục, nhu cầu
    const query = normalize(state.q);
    if (query) {
      filtered = filtered.filter(p => normalize([
        p.name, p.mainIngredients, p.shortDesc, p.categoryLabel, (p.needLabels || []).join(' ')
      ].join(' ')).includes(query));
    }

    // 1. Lọc theo loài. Món "chung" hiện ở cả bộ lọc Chó lẫn Mèo
    const species = PET_TO_SPECIES[state.pet];
    if (species) {
      filtered = filtered.filter(p => p.species === species || p.species === 'chung');
    }

    // 2. Lọc theo dòng sản phẩm
    if (state.categories.length > 0) {
      filtered = filtered.filter(p => state.categories.includes(p.category));
    }

    // 3. Lọc theo nhu cầu: món khớp ít nhất một nhu cầu đã chọn
    if (state.benefits.length > 0) {
      const needs = state.benefits.map(b => BENEFIT_TO_NEED[b]).filter(Boolean);
      filtered = filtered.filter(p => needs.some(n => (p.needs || []).includes(n)));
    }

    // 4. Sắp xếp
    if (state.sort === 'price-asc') {
      filtered.sort((a, b) => startPrice(a) - startPrice(b));
    } else if (state.sort === 'price-desc') {
      filtered.sort((a, b) => startPrice(b) - startPrice(a));
    } else if (state.sort === 'newest') {
      filtered.sort((a, b) => catalogOrder(b) - catalogOrder(a));
    } else {
      // Gợi ý của bếp: món được gắn cờ nổi bật lên trước, còn lại giữ thứ tự kho
      filtered.sort((a, b) => Number(b.featured) - Number(a.featured));
    }

    renderProducts(filtered);
  }

  function renderProducts(list) {
    const grid = document.getElementById('collectionsGrid');
    const countEl = document.getElementById('productCount');
    const emptyEl = document.getElementById('emptyState');

    countEl.textContent = list.length;
    renderSearchNote();

    if (list.length === 0) {
      grid.innerHTML = '';
      emptyEl.style.display = 'block';
      return;
    }

    emptyEl.style.display = 'none';
    grid.innerHTML = list.map(product => {
      const petLabel = product.species === 'meo'
        ? '🐱 Dành cho Mèo'
        : (product.species === 'cho' ? '🐶 Dành cho Cún' : '🐾 Cún & Mèo');
      const firstVariant = product.variants[0];
      const soldOut = !product.variants.some(v => v.stock > 0);

      return `
        <article class="doca-card">
          <a href="product.html?id=${product.id}" class="doca-card-media">
            <span class="pet-tag">${petLabel}</span>
            ${soldOut ? '<span class="stock-tag">Tạm hết hàng</span>' : ''}
            ${product.isSample ? '<span class="stock-tag sample-tag">Hàng mẫu</span>' : ''}
            <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy"
                 data-fallback="${escapeHtml(product.fallbackImage)}"
                 onerror="this.onerror=null;this.src=this.dataset.fallback">
          </a>
          <div class="doca-card-body">
            <div class="card-category">${escapeHtml(product.categoryLabel)}</div>
            <h3 class="card-title">
              <a href="product.html?id=${product.id}">${escapeHtml(product.name)}</a>
            </h3>
            <p class="card-ingredients">${escapeHtml(product.shortDesc)}</p>
            <div class="card-footer">
              <div class="card-price">
                ${formatVND(firstVariant.price)}
                <small>/ ${escapeHtml(firstVariant.label)}</small>
              </div>
              <a href="product.html?id=${product.id}" class="btn-view-detail">${soldOut ? 'Xem chi tiết' : (product.isFood ? 'Chọn vị & Mua' : 'Xem & Mua')}</a>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  // Dòng "Kết quả cho …" kèm nút bỏ tìm kiếm (giữ nguyên các bộ lọc khác)
  function renderSearchNote() {
    let note = document.getElementById('searchNote');
    if (!state.q) { if (note) note.remove(); return; }
    if (!note) {
      note = document.createElement('p');
      note.id = 'searchNote';
      note.className = 'search-note';
      document.querySelector('.collection-toolbar').before(note);
    }
    note.innerHTML = `Kết quả tìm cho <strong>“${escapeHtml(state.q)}”</strong> <button type="button" class="text-link" id="clearSearchBtn">Bỏ tìm kiếm</button>`;
    document.getElementById('clearSearchBtn').onclick = () => {
      state.q = '';
      const url = new URL(location.href);
      url.searchParams.delete('q');
      history.replaceState(null, '', url);
      const input = document.getElementById('headerSearchInput');
      if (input) input.value = '';
      applyFiltersAndRender();
    };
  }

  // Lắng nghe sự kiện thay đổi bộ lọc
  document.querySelectorAll('input[name="pet"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      state.pet = e.target.value;
      applyFiltersAndRender();
    });
  });

  // Ô danh mục được dựng lại sau khi tải, nên bắt sự kiện ở khung chứa
  document.getElementById('categoryFilterOptions').addEventListener('change', () => {
    state.categories = Array.from(document.querySelectorAll('input[name="category"]:checked')).map(el => el.value);
    applyFiltersAndRender();
  });

  document.querySelectorAll('input[name="benefit"]').forEach(cb => {
    cb.addEventListener('change', () => {
      state.benefits = Array.from(document.querySelectorAll('input[name="benefit"]:checked')).map(el => el.value);
      applyFiltersAndRender();
    });
  });

  document.getElementById('sortSelect').addEventListener('change', (e) => {
    state.sort = e.target.value;
    applyFiltersAndRender();
  });

  // Nút reset bộ lọc
  const resetAll = () => {
    state.pet = 'all';
    state.categories = [];
    state.benefits = [];
    document.querySelector('input[name="pet"][value="all"]').checked = true;
    document.querySelectorAll('input[type="checkbox"]').forEach(cb => { cb.checked = false; });
    applyFiltersAndRender();
  };

  document.getElementById('resetFilterBtn').addEventListener('click', resetAll);
  document.getElementById('emptyResetBtn').addEventListener('click', resetAll);

  // Mở/đóng sidebar trên mobile
  const sidebar = document.getElementById('filterSidebar');
  document.getElementById('toggleFilterBtn').addEventListener('click', () => sidebar.classList.add('open'));
  document.getElementById('closeFilterBtn').addEventListener('click', () => sidebar.classList.remove('open'));

  // Khởi chạy sau khi tải xong danh mục
  document.getElementById('productCount').textContent = '…';
  DocaCatalog.ready.then(() => {
    allProducts = DocaCatalog.products;
    renderCategoryOptions();
    applyFiltersAndRender();
  }, (err) => {
    document.getElementById('productCount').textContent = '0';
    document.getElementById('collectionsGrid').innerHTML =
      `<p class="load-error">${escapeHtml(err.message)} <button type="button" onclick="location.reload()">Tải lại</button></p>`;
  });
});
