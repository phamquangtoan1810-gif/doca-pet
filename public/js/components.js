/**
 * js/components.js — Phần khung dùng chung cho mọi trang:
 * header (tìm kiếm, tài khoản, giỏ hàng), menu điện thoại, footer, ngăn kéo giỏ hàng, thông báo nổi.
 *
 * Cách dùng trong trang:
 *   <div id="app-header"></div> ... <div id="app-footer"></div>
 *   DocaComponents.renderHeader('collections'); DocaComponents.renderFooter();
 * Trang thanh toán dùng header rút gọn: DocaComponents.renderHeader('checkout').
 *
 * Cần nạp trước: api.js, store.js, auth.js (products.js nếu có thì ngăn kéo kiểm tra được tồn kho).
 */

// Icon cho từng danh mục (cùng kiểu nét với DOCA_ICONS). Danh mục mới thêm ở trang quản trị
// chưa có icon riêng thì dùng hình bàn chân.
const DOCA_CATEGORY_ICONS = {
  pate: '<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M9 7.5c0-1.2.8-2 1.8-2.5M13 7.5c0-1.2.8-2 1.8-2.5"/>',
  'hat-say': '<circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><circle cx="12" cy="16" r="3"/>',
  'hat-kho': '<path d="M7 4h10l1 16H6z"/><path d="M7 4l1-2h8l1 2"/><circle cx="10" cy="12" r="1.5"/><circle cx="14" cy="14" r="1.5"/>',
  'sup-thuong': '<path d="M9 3h6l-1 4v11a2 2 0 0 1-4 0V7z"/><path d="M10 11h4"/>',
  'banh-thuong': '<path d="M8.5 6.5a2 2 0 1 0-2 2l9 9a2 2 0 1 0 2-2 2 2 0 1 0-2-2l-5-5a2 2 0 1 0-2-2z"/>',
  'do-dung': '<circle cx="9" cy="13" r="5"/><path d="M14 13h3a3 3 0 0 0 3-3V4"/><circle cx="9" cy="18" r="1"/>',
  'cat-ve-sinh': '<path d="M3 12h18l-2 7H5z"/><path d="M6.5 12c2-3 9-3 11 0"/><path d="M17 4l-3 6"/>',
  'suc-khoe': '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>',
  'cham-soc': '<path d="M9 8h6v12H9z"/><path d="M10.5 4h3v4h-3z"/><path d="M19 9c-1 1.5-1 2.5 0 3.5"/>',
  'do-choi': '<circle cx="12" cy="12" r="8"/><path d="M4.8 9c4.2 2 10.2 2 14.4 0M4.8 15c4.2-2 10.2-2 14.4 0"/>',
  'vong-co-day-dat': '<circle cx="9" cy="13" r="5"/><path d="M14 13h3a3 3 0 0 0 3-3V4"/><circle cx="9" cy="18" r="1"/>',
  'bat-binh': '<path d="M3 13h18l-2 6H5z"/><path d="M15 13V5h4v8"/><path d="M15 8h4"/>',
  'nem-nha': '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M9 20v-5h6v5"/>',
  'van-chuyen': '<rect x="4" y="7" width="16" height="13" rx="3"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/><path d="M8 12h8M8 15h8"/>',
  'khay-ta': '<rect x="3" y="9" width="18" height="10" rx="2"/><path d="M7 9V6h10v3"/>',
  'phong-ve-ran': '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="m9 12 2 2 4-4"/>',
  'bo-sung': '<rect x="3.5" y="8.5" width="17" height="7" rx="3.5" transform="rotate(-35 12 12)"/><path d="m10 9 4 6"/>',
  'cao-mong': '<path d="M12 3v18M8 21h8"/><path d="M9 7h6M9 11h6M9 15h6"/>',
  'quan-ao': '<path d="M9 4 4 7l2 4 2-1v10h8V10l2 1 2-4-5-3a3 3 0 0 1-6 0z"/>',
  _default: '<circle cx="7" cy="9" r="2"/><circle cx="12" cy="6.5" r="2"/><circle cx="17" cy="9" r="2"/><path d="M8 17c0-3 2-5 4-5s4 2 4 5c0 1.5-1.5 2-4 2s-4-.5-4-2z"/>'
};

// Bộ icon SVG nét đều (24x24, stroke 1.75). Dùng: DocaComponents.icon('cart')
// Icon luôn đi kèm chữ hoặc nút có aria-label, nên đặt aria-hidden.
const DOCA_ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  cart: '<path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L20 8H6.2"/><circle cx="9.5" cy="20" r="1.25"/><circle cx="17" cy="20" r="1.25"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  'chevron-right': '<path d="m9 6 6 6-6 6"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  'arrow-left': '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  truck: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.75"/><circle cx="17" cy="18" r="1.75"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>'
};

// Logo DOCA PET (hình chó mèo trên nền vàng), cắt từ logo công ty gửi: assets/brand/logo-doca-pet.png
const DOCA_LOGO = `
  <img class="brand-mark" src="/assets/brand/logo-icon.png" alt="" width="32" height="32" decoding="async">`;

// Ảnh Unsplash nhận tham số w= (độ rộng), ảnh của cửa hàng có thêm bản 400px:
// tạo srcset để trình duyệt tải bản vừa khung. Ảnh khác (SVG dự phòng) trả chuỗi rỗng, giữ nguyên src.
function docaSrcset(url, widths) {
  // Ảnh sản phẩm của cửa hàng: bản gốc 800px, bản nhỏ 400px nằm trong thư mục con 400/
  const local = /^(\/?assets\/products\/)([\w-]+\.jpg)$/.exec(url || '');
  if (local) return `${local[1]}400/${local[2]} 400w, ${url} 800w`;
  if (!/^https:\/\/images\.unsplash\.com\/[^?]+\?(?:.*&)?w=\d+/.test(url || '')) return '';
  return widths.map((w) => url.replace(/([?&])w=\d+/, '$1w=' + w) + ' ' + w + 'w').join(', ');
}

function docaEscape(text) {
  return String(text == null ? '' : text).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

const DocaComponents = {
  icon(name, extraClass = '') {
    const body = DOCA_ICONS[name];
    if (!body) return '';
    return `<svg class="icon ${extraClass}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
  },

  categoryIcon(slug, extraClass = '') {
    const body = DOCA_CATEGORY_ICONS[slug] || DOCA_CATEGORY_ICONS._default;
    return `<svg class="icon ${extraClass}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
  },

  brandHTML(tagline = 'Thức ăn & phụ kiện chó mèo') {
    return `
      <a href="/" class="brand" aria-label="DOCA PET, về trang chủ">
        ${DOCA_LOGO}
        <span class="brand-text"><strong>DOCA PET</strong><span>${docaEscape(tagline)}</span></span>
      </a>`;
  },

  // ==================== NÚT QUAY LẠI ====================
  // Đặt ở đầu dòng đường dẫn của trang có <nav class="crumbs" data-back-fallback="...">.
  // Khách đi từ một trang khác của website tới thì quay lại đúng trang đó (giữ bộ lọc, vị trí cuộn).
  // Mở thẳng từ link bên ngoài hoặc tab mới thì không có trang trước, nên đi tới trang dự phòng.
  initBackLink() {
    document.querySelectorAll('.crumbs[data-back-fallback]').forEach((nav) => {
      if (nav.querySelector('.crumbs-back')) return;
      const link = document.createElement('a');
      link.className = 'crumbs-back';
      link.href = nav.dataset.backFallback;
      link.innerHTML = `${this.icon('arrow-left', 'icon-sm')}<span>Quay lại</span>`;
      link.addEventListener('click', (e) => {
        // Ctrl/Cmd + bấm, chuột giữa: để trình duyệt mở trang dự phòng ở tab mới như link thường
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (!this.cameFromThisSite()) return;
        e.preventDefault();
        history.back();
      });
      nav.prepend(link);
    });
  },

  cameFromThisSite() {
    if (history.length < 2 || !document.referrer) return false;
    try { return new URL(document.referrer).origin === location.origin; } catch { return false; }
  },

  // Trang sản phẩm đổi trang dự phòng thành danh mục của món sau khi tải xong
  setBackFallback(url) {
    document.querySelectorAll('.crumbs[data-back-fallback]').forEach((nav) => {
      nav.dataset.backFallback = url;
      const link = nav.querySelector('.crumbs-back');
      if (link) link.href = url;
    });
  },

  // ==================== HEADER ====================
  /** Ghi chiều cao thanh đầu trang vào --header-h: CSS dùng để các phần dính và đích của link # không bị thanh che */
  _trackHeaderHeight() {
    const header = document.querySelector('.doca-header');
    const update = () => document.documentElement.style.setProperty('--header-h', Math.round(header.getBoundingClientRect().height) + 'px');
    update();
    if (window.ResizeObserver) new ResizeObserver(update).observe(header);
  },

  renderHeader(activePage = '') {
    const target = document.getElementById('app-header');
    if (!target) return;

    if (activePage === 'checkout') {
      target.innerHTML = `
        <a class="skip-link" href="#main">Bỏ qua tới nội dung</a>
        <header class="doca-header is-minimal">
          <div class="container header-main">
            ${this.brandHTML()}
            <a href="/collections.html" class="header-back">${this.icon('arrow-left', 'icon-sm')}<span>Tiếp tục mua</span></a>
          </div>
        </header>`;
      this._trackHeaderHeight();
      return;
    }

    const params = new URLSearchParams(location.search);
    const q = params.get('q') || '';
    if (activePage === 'collections' && location.pathname.endsWith('collections.html')) {
      if (params.get('category')) activePage = ''; // link danh mục tự đánh dấu
      else if (['dog', 'cat'].includes(params.get('pet'))) activePage = 'pet-' + params.get('pet');
    }
    const nav = (href, label, key) =>
      `<li><a href="${href}"${activePage === key ? ' aria-current="page"' : ''}>${label}</a></li>`;

    target.innerHTML = `
      <a class="skip-link" href="#main">Bỏ qua tới nội dung</a>
      <div class="announce-bar">
        <div class="container announce-inner">
          <p data-freeship-note>Miễn phí giao hàng cho đơn từ ${DocaStore.formatVND(DocaStore.FREE_SHIP_THRESHOLD)}</p>
          <ul class="announce-links">
            ${nav('/blog.html', 'Góc dinh dưỡng', 'blog')}
            ${nav('/about.html', 'Giới thiệu', 'about')}
            ${nav('/dai-ly.html', 'Đăng ký đại lý', 'dealer')}
            ${nav('/tracking.html', 'Tra cứu đơn hàng', 'tracking')}
            ${nav('/contact.html', 'Liên hệ', 'contact')}
          </ul>
        </div>
      </div>
      <header class="doca-header">
        <div class="container header-main">
          <button type="button" class="icon-btn header-menu-btn" id="mobileMenuBtn" aria-label="Mở menu" aria-expanded="false" aria-controls="mobileMenu">${this.icon('menu')}</button>
          ${this.brandHTML()}
          <form class="header-search" id="headerSearch" role="search" action="/collections.html" method="get">
            <label for="headerSearchInput" class="sr-only">Tìm sản phẩm</label>
            <input type="search" id="headerSearchInput" name="q" value="${docaEscape(q)}" placeholder="Tìm sản phẩm, nguyên liệu…" autocomplete="off" enterkeyhint="search">
            <button type="submit" class="header-search-submit" aria-label="Tìm">${this.icon('search')}</button>
          </form>
          <div class="header-actions">
            <button type="button" class="icon-btn header-search-toggle" id="searchToggleBtn" aria-label="Tìm kiếm" aria-expanded="false" aria-controls="headerSearch">${this.icon('search')}</button>
            <a href="/login.html" class="header-action" data-account-link>${this.icon('user')}<span data-account-label>Đăng nhập</span></a>
            <button type="button" class="header-action cart-btn" id="openCartBtn" aria-haspopup="dialog" aria-controls="cartDrawer">
              ${this.icon('cart')}<span class="cart-btn-label">Giỏ hàng</span>
              <span class="cart-count" id="headerCartCount" aria-hidden="true">0</span>
              <span class="sr-only" id="headerCartCountSr"></span>
            </button>
          </div>
        </div>
        <nav class="header-nav" aria-label="Danh mục sản phẩm">
          <div class="container">
            <ul id="headerNavList">
              ${nav('/collections.html', 'Tất cả sản phẩm', 'collections')}
              ${nav('/collections.html?pet=dog', 'Cho chó', 'pet-dog')}
              ${nav('/collections.html?pet=cat', 'Cho mèo', 'pet-cat')}
              <li class="nav-categories" data-nav-categories></li>
            </ul>
          </div>
        </nav>
      </header>
      <div class="mobile-menu" id="mobileMenu" hidden>
        <div class="drawer-backdrop" data-close-menu></div>
        <nav class="mobile-menu-panel" aria-label="Menu">
          <div class="drawer-head">
            <strong>Menu</strong>
            <button type="button" class="icon-btn" data-close-menu aria-label="Đóng menu">${this.icon('close')}</button>
          </div>
          <ul class="mobile-menu-list">
            <li><a href="/collections.html">Tất cả sản phẩm</a></li>
            <li><a href="/collections.html?pet=dog">Cho chó</a></li>
            <li><a href="/collections.html?pet=cat">Cho mèo</a></li>
            <li class="nav-categories" data-nav-categories></li>
            <li><a href="/blog.html">Góc dinh dưỡng</a></li>
            <li><a href="/about.html">Giới thiệu DOCA PET</a></li>
            <li><a href="/dai-ly.html">Đăng ký đại lý</a></li>
            <li><a href="/khau-phan.html">Tính khẩu phần</a></li>
            <li><a href="/huong-dan.html">Đổi bữa và bảo quản</a></li>
          </ul>
          <ul class="mobile-menu-list is-secondary">
            <li><a href="/login.html" data-account-link><span data-account-label>Đăng nhập</span></a></li>
            <li><a href="/tracking.html">Tra cứu đơn hàng</a></li>
            <li><a href="/contact.html">Liên hệ</a></li>
          </ul>
          <div class="mobile-menu-contact" data-shop-contact></div>
        </nav>
      </div>`;

    this._trackHeaderHeight();
    this._bindHeader();
    this._loadNavCategories();
    this.ensureCartDrawer();
    this.updateCartCount();
    this.bindAccountLinks();
    DocaStore.configReady.then(() => {
      const note = document.querySelector('[data-freeship-note]');
      if (note) note.textContent = `Miễn phí giao hàng cho đơn từ ${DocaStore.formatVND(DocaStore.FREE_SHIP_THRESHOLD)}`;
      // Chỉ nhắc tới chuyển khoản khi cửa hàng đã cấu hình tài khoản nhận tiền
      document.querySelectorAll('[data-if-bank]').forEach((el) => { el.hidden = !DocaStore.bankInfo; });
    });
  },

  _bindHeader() {
    const menu = document.getElementById('mobileMenu');
    const menuBtn = document.getElementById('mobileMenuBtn');
    const openMenu = () => this._openLayer(menu, menuBtn);
    menuBtn.addEventListener('click', openMenu);
    menu.addEventListener('click', (e) => { if (e.target.closest('[data-close-menu]')) this._closeLayer(); });

    const search = document.getElementById('headerSearch');
    const toggle = document.getElementById('searchToggleBtn');
    toggle.addEventListener('click', () => {
      const open = search.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      if (open) search.querySelector('input').focus();
    });
    search.addEventListener('submit', (e) => {
      const value = search.querySelector('input').value.trim();
      if (!value) { e.preventDefault(); search.querySelector('input').focus(); }
    });

    document.getElementById('openCartBtn').addEventListener('click', () => this.openCart());
  },

  // Danh mục trong menu lấy từ CSDL: thêm danh mục ở trang quản trị thì menu tự có
  // Thanh danh mục trên máy tính: nhóm thức ăn hiện thẳng, nhóm ngoài thức ăn gom vào một menu thả xuống
  // (không đủ chỗ trên một hàng). Menu điện thoại liệt kê đủ, footer gom theo nhóm.
  _loadNavCategories() {
    const paint = (all) => {
      // Danh mục chưa có món nào đang bán thì không đưa lên menu
      const categories = all.filter((c) => c.productCount !== 0);
      const current = new URLSearchParams(location.search).get('category');
      const onList = location.pathname.endsWith('collections.html');
      const link = (c) =>
        `<a href="/collections.html?category=${encodeURIComponent(c.slug)}"${current === c.slug && onList ? ' aria-current="page"' : ''}>${docaEscape(c.name)}</a>`;
      const html = categories.map(link).join('');
      const food = categories.filter((c) => c.isFood !== false);
      const gear = categories.filter((c) => c.isFood === false);
      document.querySelectorAll('[data-nav-categories]').forEach((el) => {
        const inHeaderBar = !!el.closest('.header-nav');
        const inFooter = !!el.closest('footer');
        if (inHeaderBar && gear.length > 1) el.innerHTML = food.map(link).join('') + this._megaMenuHTML(gear, current, onList);
        else if (inFooter && gear.length > 1) {
          // Chân trang: thức ăn liệt kê từng loại, ngoài thức ăn chỉ hiện tên nhóm cho gọn
          el.innerHTML = food.map(link).join('') + this.groupCategories(gear)
            .map((g) => `<a href="${this.categoriesHref(g.items)}">${docaEscape(g.name)}</a>`).join('');
        } else el.innerHTML = html;
        el.hidden = !categories.length;
      });
      const mega = document.querySelector('.nav-mega');
      if (mega) this._bindMegaMenu(mega);
    };
    if (window.DocaCatalog && DocaCatalog.ready) {
      DocaCatalog.ready.then(() => paint(DocaCatalog.categories || []), () => paint([]));
    } else {
      DocaApi.get('/api/categories').then(paint, () => paint([]));
    }
  },

  // Biểu tượng cho cả nhóm: mượn hình của danh mục cũ cùng chủ đề
  groupIcon(name, extraClass) {
    const slug = { 'Phụ kiện & đồ dùng': 'do-dung', 'Vệ sinh': 'cat-ve-sinh', 'Sức khỏe': 'suc-khoe', 'Đồ chơi': 'do-choi' }[name];
    return this.categoryIcon(slug || '_default', extraClass);
  },

  // Link tới trang danh sách lọc theo nhiều danh mục
  categoriesHref(cats) {
    return '/collections.html?category=' + encodeURIComponent(cats.map((c) => c.slug).join(','));
  },

  // Gom danh mục ngoài thức ăn theo nhóm (categories.group_name), giữ thứ tự sort_order
  groupCategories(categories) {
    const groups = [];
    categories.forEach((c) => {
      const name = c.group || 'Khác';
      let g = groups.find((x) => x.name === name);
      if (!g) { g = { name, items: [] }; groups.push(g); }
      g.items.push(c);
    });
    return groups;
  },

  _megaMenuHTML(gear, current, onList) {
    const active = onList && gear.some((c) => c.slug === current);
    const all = gear.map((c) => c.slug).join(',');
    const link = (c) => `
      <li><a class="nav-mega-item" href="/collections.html?category=${encodeURIComponent(c.slug)}"${current === c.slug && onList ? ' aria-current="page"' : ''}>
        <span class="nav-mega-icon">${this.categoryIcon(c.slug, 'icon-sm')}</span>
        <span class="nav-mega-text">${docaEscape(c.name)}${c.productCount ? `<small>${c.productCount}</small>` : ''}</span>
      </a></li>`;
    const cols = this.groupCategories(gear).map((g) => `
      <span class="nav-mega-col">
        <a class="nav-mega-head" href="/collections.html?category=${encodeURIComponent(g.items.map((c) => c.slug).join(','))}">${docaEscape(g.name)}</a>
        <ul class="nav-mega-list">${g.items.map(link).join('')}</ul>
      </span>`).join('');
    return `
      <span class="nav-mega">
        <button type="button" class="nav-mega-btn${active ? ' is-current' : ''}" aria-expanded="false" aria-controls="navMegaPanel">
          Đồ dùng &amp; chăm sóc ${this.icon('chevron-down', 'icon-sm')}
        </button>
        <span class="nav-mega-panel" id="navMegaPanel" hidden>
          <span class="container nav-mega-inner">
            <span class="nav-mega-cols">${cols}</span>
            <a class="nav-mega-all" href="/collections.html?category=${encodeURIComponent(all)}">Xem tất cả đồ dùng ${this.icon('chevron-right', 'icon-sm')}</a>
          </span>
        </span>
      </span>`;
  },

  // Mở bằng bấm hoặc bàn phím; trên máy có chuột thì rê vào cũng mở. Esc hoặc bấm ra ngoài để đóng.
  _bindMegaMenu(mega) {
    const btn = mega.querySelector('.nav-mega-btn');
    const panel = mega.querySelector('.nav-mega-panel');
    let timer;
    const set = (open) => {
      clearTimeout(timer);
      btn.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
      mega.classList.toggle('is-open', open);
    };
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      mega.addEventListener('pointerenter', () => set(true));
      mega.addEventListener('pointerleave', () => { timer = setTimeout(() => set(false), 160); });
    }
    mega.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { set(false); btn.focus(); } });
    mega.addEventListener('focusout', (e) => { if (!mega.contains(e.relatedTarget)) set(false); });
    document.addEventListener('click', (e) => { if (!mega.contains(e.target) && !panel.hidden) set(false); });
  },

  // Đổi "Đăng nhập" thành "Tài khoản" / "Quản trị" khi đã đăng nhập
  bindAccountLinks() {
    if (!window.DocaAuth) return;
    const paint = (user) => {
      document.querySelectorAll('[data-account-link]').forEach((a) => {
        const label = a.querySelector('[data-account-label]') || a;
        if (user) {
          const isStaff = user.role === 'staff' || user.role === 'admin';
          a.href = isStaff ? '/admin/' : '/account.html';
          label.textContent = isStaff ? 'Quản trị' : 'Tài khoản';
          a.title = user.fullName;
        } else {
          a.href = '/login.html';
          label.textContent = 'Đăng nhập';
          a.removeAttribute('title');
        }
      });
    };
    DocaAuth.onChange(paint);
    DocaAuth.ready.then(paint);
  },

  updateCartCount() {
    const count = window.DocaStore ? DocaStore.getTotals().totalCount : 0;
    const badge = document.getElementById('headerCartCount');
    if (badge) {
      badge.textContent = count > 99 ? '99+' : String(count);
      badge.hidden = count === 0;
    }
    const sr = document.getElementById('headerCartCountSr');
    if (sr) sr.textContent = count ? `, ${count} sản phẩm` : ', đang trống';
  },

  // ==================== LỚP NỔI (menu, ngăn kéo giỏ hàng) ====================
  _openLayer(layer, opener) {
    this._closeLayer();
    this._layer = layer;
    this._opener = opener || document.activeElement;
    layer.hidden = false;
    document.body.classList.add('has-layer');
    if (opener && opener.hasAttribute('aria-expanded')) opener.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => layer.classList.add('is-open'));
    const focusable = layer.querySelector('button, a, input');
    if (focusable) focusable.focus();
    this._onKey = (e) => {
      if (e.key === 'Escape') this._closeLayer();
      if (e.key === 'Tab') this._trapFocus(e, layer);
    };
    document.addEventListener('keydown', this._onKey);
  },

  _closeLayer() {
    const layer = this._layer;
    if (!layer) return;
    layer.classList.remove('is-open');
    layer.hidden = true;
    document.body.classList.remove('has-layer');
    document.removeEventListener('keydown', this._onKey);
    if (this._opener) {
      if (this._opener.hasAttribute('aria-expanded')) this._opener.setAttribute('aria-expanded', 'false');
      this._opener.focus();
    }
    this._layer = null;
  },

  _trapFocus(e, layer) {
    const items = [...layer.querySelectorAll('a[href], button:not([disabled]), input:not([disabled])')]
      .filter((el) => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  },

  // ==================== THẺ SẢN PHẨM ====================
  // Dùng chung ở trang chủ, khẩu phần, danh sách. opts.eager: ảnh hàng đầu tải ngay; opts.priority: ảnh được ưu tiên tải trước (1–2 thẻ đầu).
  productCard(p, opts = {}) {
    const fmt = DocaStore.formatVND;
    const url = `/product.html?id=${encodeURIComponent(p.id)}`;
    const variants = p.variants || [];
    const inStock = variants.filter((v) => v.stock > 0);
    const soldOut = inStock.length === 0;
    const first = inStock[0] || variants[0] || { price: 0, label: '' };
    const minPrice = Math.min(...variants.map((v) => v.price));
    const totalStock = inStock.reduce((n, v) => n + v.stock, 0);
    // Giá gốc chỉ có khi cửa hàng nhập giá so sánh cho quy cách (compareAtPrice)
    const sale = variants.find((v) => v.compareAtPrice && v.compareAtPrice > v.price);
    const pct = sale ? Math.round((1 - sale.price / sale.compareAtPrice) * 100) : 0;
    const priceHTML = sale
      ? `<p class="price is-sale"><span class="price-now">${fmt(sale.price)}</span> <s class="price-was">${fmt(sale.compareAtPrice)}</s></p>`
      : `<p class="price"><span class="price-now">${variants.length > 1 ? 'Từ ' : ''}${fmt(minPrice)}</span></p>`;
    // Quy cách hiện thành thẻ nhỏ, tối đa 2 thẻ, còn lại gộp "+n"
    const labels = variants.map((v) => v.label).filter(Boolean);
    const shown = labels.slice(0, 2).map((l) => `<li>${docaEscape(l)}</li>`).join('');
    const more = labels.length > 2 ? `<li class="is-more">+${labels.length - 2}</li>` : '';
    const meta = labels.length
      ? `<ul class="p-card-chips" aria-label="${labels.length > 1 ? labels.length + ' quy cách' : 'Quy cách'}">${shown}${more}</ul>`
      : '';

    let action;
    if (soldOut) action = '<button type="button" class="btn btn-secondary btn-sm btn-full" disabled>Hết hàng</button>';
    else if (variants.length > 1) action = `<a href="${url}" class="btn btn-secondary btn-sm btn-full">Chọn quy cách</a>`;
    else action = `<button type="button" class="btn btn-secondary btn-sm btn-full" data-card-add="${docaEscape(p.id)}">Thêm vào giỏ</button>`;

    const flags = [];
    if (sale) flags.push(`<span class="badge badge-sale">-${pct}%</span>`);
    if (soldOut) flags.push('<span class="badge badge-muted">Hết hàng</span>');
    if (p.isSample) flags.push('<span class="badge badge-muted">Hàng mẫu</span>');

    return `
      <article class="p-card${soldOut ? ' is-soldout' : ''}" data-product-id="${docaEscape(p.id)}">
        <a href="${url}" class="p-card-media" tabindex="-1" aria-hidden="true">
          <img src="${docaEscape(p.image)}" alt="" width="400" height="400" loading="${opts.eager ? 'eager' : 'lazy'}"${opts.priority ? ' fetchpriority="high"' : ''}
               ${docaSrcset(p.image, [240, 360, 480, 720]) ? `srcset="${docaEscape(docaSrcset(p.image, [240, 360, 480, 720]))}" sizes="(max-width: 760px) 50vw, (max-width: 1024px) 33vw, 25vw"` : ''}
               onerror="this.onerror=null;this.removeAttribute('srcset');this.src='${docaEscape(p.fallbackImage || '/assets/fallback/pate.svg')}'">
          ${flags.length ? `<span class="p-card-flags">${flags.join('')}</span>` : ''}
        </a>
        <div class="p-card-body">
          <p class="p-card-cat">${docaEscape(p.categoryLabel)} · ${docaEscape(p.speciesLabel)}</p>
          <h3 class="p-card-title"><a href="${url}">${docaEscape(p.name)}</a></h3>
          ${priceHTML}
          ${meta}
          ${!soldOut && totalStock <= 5 ? '<p class="p-card-low">Còn ít hàng</p>' : ''}
          <div class="p-card-action">${action}</div>
        </div>
      </article>`;
  },

  // Một lần cho cả trang: nút "Thêm vào giỏ" trên thẻ (món chỉ có một quy cách)
  bindProductCards() {
    if (this._cardsBound) return;
    this._cardsBound = true;
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-card-add]');
      if (!btn || !window.DocaCatalog) return;
      const product = (DocaCatalog.products || []).find((p) => p.id === btn.dataset.cardAdd);
      if (!product) return;
      const variant = product.variants.find((v) => v.stock > 0) || product.variants[0];
      const res = DocaStore.addItem(product, variant.label, 1);
      if (!res.ok) { this.toast(res.message, { type: 'error' }); return; }
      const img = btn.closest('.p-card') && btn.closest('.p-card').querySelector('.p-card-media img');
      this.afterAdd(img);
    });
  },

  // Sau khi thêm vào giỏ: ảnh món bay vào biểu tượng giỏ (js/motion.js), rồi mở ngăn kéo giỏ hàng.
  // Máy bật "giảm chuyển động" hoặc chưa nạp motion.js thì mở ngăn kéo ngay.
  afterAdd(imgEl) {
    const open = () => this.openCart();
    if (window.DocaMotion && DocaMotion.enabled) DocaMotion.flyToCart(imgEl).then(open, open);
    else open();
  },

  // ==================== NGĂN KÉO GIỎ HÀNG ====================
  ensureCartDrawer() {
    if (document.getElementById('cartDrawer')) return;
    const el = document.createElement('div');
    el.className = 'cart-drawer';
    el.id = 'cartDrawer';
    el.hidden = true;
    el.innerHTML = `
      <div class="drawer-backdrop" data-close-cart></div>
      <aside class="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="cartDrawerTitle">
        <div class="drawer-head">
          <h2 id="cartDrawerTitle">Giỏ hàng</h2>
          <button type="button" class="icon-btn" data-close-cart aria-label="Đóng giỏ hàng">${this.icon('close')}</button>
        </div>
        <div class="drawer-body" id="cartDrawerBody"></div>
        <div class="drawer-foot" id="cartDrawerFoot"></div>
      </aside>`;
    document.body.appendChild(el);

    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-close-cart]')) { this._closeLayer(); return; }
      const line = e.target.closest('[data-line]');
      if (!line) return;
      const idx = Number(line.dataset.line);
      const item = DocaStore.getCart()[idx];
      if (!item) return;
      if (e.target.closest('[data-qty="-1"]')) {
        if (item.quantity > 1) DocaStore.updateQuantity(item.productId, item.variantLabel, -1, item.subscription);
        else this._removeLine(item, idx);
      } else if (e.target.closest('[data-qty="1"]')) {
        this._increaseLine(item);
      } else if (e.target.closest('[data-remove]')) {
        this._removeLine(item, idx);
      }
    });

    window.addEventListener('doca:cart-change', () => {
      this.updateCartCount();
      if (!el.hidden) this.renderCartDrawer();
    });
  },

  // Tăng số lượng: kiểm tra tồn kho nếu trang đã tải danh mục
  _increaseLine(item) {
    const found = window.DocaCatalog && DocaCatalog.products && DocaCatalog.findVariant(item.variantId);
    if (found) {
      const result = DocaStore.addItem(found.product, item.variantLabel, 1, { subscription: item.subscription });
      if (!result.ok) this.toast(result.message, { type: 'error' });
      return;
    }
    DocaStore.updateQuantity(item.productId, item.variantLabel, 1, item.subscription);
  },

  _removeLine(item, idx) {
    DocaStore.removeItem(item.productId, item.variantLabel, item.subscription);
    this.toast(`Đã bỏ ${item.name} (${item.variantLabel}) khỏi giỏ.`, {
      action: { label: 'Hoàn tác', onClick: () => DocaStore.restoreLine(item, idx) }
    });
  },

  openCart() {
    this.ensureCartDrawer();
    this.renderCartDrawer();
    this._openLayer(document.getElementById('cartDrawer'), document.getElementById('openCartBtn'));
  },

  renderCartDrawer() {
    const body = document.getElementById('cartDrawerBody');
    const foot = document.getElementById('cartDrawerFoot');
    if (!body) return;
    const cart = DocaStore.getCart();
    const totals = DocaStore.getTotals();
    const fmt = DocaStore.formatVND;
    document.getElementById('cartDrawerTitle').textContent = totals.totalCount
      ? `Giỏ hàng (${totals.totalCount})` : 'Giỏ hàng';

    if (!cart.length) {
      body.innerHTML = `
        <div class="state-box">
          <h3>Giỏ hàng đang trống</h3>
          <p>Chọn món cho bé rồi quay lại đây để thanh toán.</p>
          <a href="/collections.html" class="btn btn-primary">Xem sản phẩm</a>
        </div>`;
      foot.innerHTML = '';
      return;
    }

    body.innerHTML = `<ul class="cart-lines">${cart.map((it, i) => `
      <li class="cart-line" data-line="${i}">
        <img src="${docaEscape(it.image)}" alt="" width="64" height="64" loading="lazy"
             onerror="this.onerror=null;this.src='${docaEscape(it.fallbackImage || '/assets/fallback/pate.svg')}'">
        <div class="cart-line-info">
          <a href="/product.html?id=${encodeURIComponent(it.productId)}" class="cart-line-name">${docaEscape(it.name)}</a>
          <p class="cart-line-meta">${docaEscape(it.variantLabel)}${it.subscription ? ' · Giao định kỳ' : ''} · ${fmt(it.unitPrice)}</p>
          <div class="cart-line-row">
            <div class="qty-stepper" role="group" aria-label="Số lượng ${docaEscape(it.name)}">
              <button type="button" data-qty="-1" aria-label="Bớt 1">${this.icon('minus', 'icon-sm')}</button>
              <span aria-live="polite">${it.quantity}</span>
              <button type="button" data-qty="1" aria-label="Thêm 1">${this.icon('plus', 'icon-sm')}</button>
            </div>
            <strong class="cart-line-total">${fmt(it.unitPrice * it.quantity)}</strong>
          </div>
        </div>
        <button type="button" class="icon-btn cart-line-remove" data-remove aria-label="Bỏ ${docaEscape(it.name)} khỏi giỏ">${this.icon('trash', 'icon-sm')}</button>
      </li>`).join('')}</ul>`;

    const remaining = totals.remainingForFreeShip;
    const progress = Math.min(100, Math.round((1 - remaining / totals.freeShipThreshold) * 100));
    foot.innerHTML = `
      <div class="freeship">
        <p>${remaining > 0
          ? `Mua thêm <strong>${fmt(remaining)}</strong> để được miễn phí giao hàng.`
          : 'Đơn hàng được miễn phí giao hàng.'}</p>
        <div class="freeship-bar" role="progressbar" aria-label="Tiến độ miễn phí giao hàng" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"><span style="width:${progress}%"></span></div>
      </div>
      <div class="drawer-total">
        <span>Tạm tính</span><strong>${fmt(totals.subtotal)}</strong>
      </div>
      <p class="field-hint">Phí giao hàng và mã giảm giá tính ở bước thanh toán.</p>
      <a href="/checkout.html" class="btn btn-primary btn-full">Thanh toán</a>
      <button type="button" class="btn btn-secondary btn-full" data-close-cart>Tiếp tục mua</button>`;
  },

  // ==================== THÔNG BÁO NỔI ====================
  /**
   * DocaComponents.toast('Đã lưu', { type: 'error', action: { label: 'Hoàn tác', onClick } })
   */
  toast(message, { type = 'info', action = null, duration = 5000 } = {}) {
    let region = document.getElementById('docaToastRegion');
    if (!region) {
      region = document.createElement('div');
      region.id = 'docaToastRegion';
      region.className = 'toast-region';
      region.setAttribute('role', 'status');
      region.setAttribute('aria-live', 'polite');
      document.body.appendChild(region);
    }
    const t = document.createElement('div');
    t.className = 'toast' + (type === 'error' ? ' is-error' : '');
    t.innerHTML = `<span>${docaEscape(message)}</span>`;
    if (action) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = action.label;
      btn.addEventListener('click', () => { action.onClick(); t.remove(); });
      t.appendChild(btn);
    }
    region.appendChild(t);
    setTimeout(() => t.remove(), duration);
  },

  // ==================== FOOTER ====================
  renderFooter() {
    const target = document.getElementById('app-footer');
    if (!target) return;
    target.innerHTML = `
      <footer class="doca-footer">
        <div class="container footer-cols">
          <div class="footer-col footer-about">
            ${this.brandHTML()}
            <p>Cửa hàng thức ăn, đồ dùng và phụ kiện cho chó mèo tại Quận 12, TP. Hồ Chí Minh.</p>
            <div data-shop-contact></div>
          </div>
          <div class="footer-col">
            <h2>Mua sắm</h2>
            <ul>
              <li><a href="/collections.html">Tất cả sản phẩm</a></li>
              <li><a href="/collections.html?pet=dog">Cho chó</a></li>
              <li><a href="/collections.html?pet=cat">Cho mèo</a></li>
              <li class="nav-categories" data-nav-categories></li>
            </ul>
          </div>
          <div class="footer-col">
            <h2>Hỗ trợ</h2>
            <ul>
              <li><a href="/tracking.html">Tra cứu đơn hàng</a></li>
              <li><a href="/khau-phan.html">Tính khẩu phần</a></li>
              <li><a href="/huong-dan.html">Đổi bữa và bảo quản</a></li>
              <li><a href="/about.html#policy">Chính sách đổi trả và giao hàng</a></li>
              <li><a href="/about.html">Giới thiệu DOCA PET</a></li>
              <li><a href="/dai-ly.html">Đăng ký đại lý</a></li>
              <li><a href="/contact.html">Liên hệ</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h2>Tài khoản</h2>
            <ul>
              <li><a href="/login.html" data-account-link><span data-account-label>Đăng nhập</span></a></li>
              <li><a href="/register.html">Đăng ký</a></li>
              <li><a href="/account.html">Đơn hàng của tôi</a></li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <div class="container">
            <p data-shop-legal>© ${new Date().getFullYear()} DOCA PET</p>
          </div>
        </div>
      </footer>`;
    this.renderShopContact();
    this.bindAccountLinks();
    if (!document.querySelector('#app-header [data-nav-categories]')) this._loadNavCategories();
  },

  // Thông tin liên hệ lấy từ /api/config (biến SHOP_* trong .env). Thiếu mục nào thì ghi "Đang cập nhật".
  renderShopContact() {
    if (!window.DocaStore) return;
    DocaStore.configReady.then(() => {
      const shop = DocaStore.shopInfo || {};
      const pending = '<span class="field-hint">Đang cập nhật</span>';
      const tel = shop.hotline
        ? `<a href="tel:${docaEscape(shop.hotline.replace(/[^\d+]/g, ''))}">${docaEscape(shop.hotline)}</a>` : pending;
      const mail = shop.email ? `<a href="mailto:${docaEscape(shop.email)}">${docaEscape(shop.email)}</a>` : pending;
      const html = `
        <ul class="shop-contact">
          <li>${this.icon('pin', 'icon-sm')}<span><span class="sr-only">Địa chỉ: </span>${shop.address ? docaEscape(shop.address) : pending}</span></li>
          <li>${this.icon('phone', 'icon-sm')}<span><span class="sr-only">Hotline: </span>${tel}</span></li>
          <li>${this.icon('mail', 'icon-sm')}<span><span class="sr-only">Email: </span>${mail}</span></li>
          <li>${this.icon('clock', 'icon-sm')}<span><span class="sr-only">Giờ mở cửa: </span>${shop.hours ? docaEscape(shop.hours) : pending}</span></li>
        </ul>`;
      document.querySelectorAll('[data-shop-contact]').forEach((el) => { el.innerHTML = html; });

      const legal = document.querySelector('[data-shop-legal]');
      if (legal) {
        const parts = [`© ${new Date().getFullYear()} ${docaEscape(shop.legalName || shop.name || 'DOCA PET')}`];
        if (shop.taxCode) parts.push(`MST: ${docaEscape(shop.taxCode)}`);
        if (shop.legalAddress) parts.push(`Trụ sở: ${docaEscape(shop.legalAddress)}`);
        legal.innerHTML = parts.join(' · ');
      }
    });
  }
};
