// js/components.js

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

const DocaComponents = {
    icon(name, extraClass = '') {
      const body = DOCA_ICONS[name];
      if (!body) return '';
      return `<svg class="icon ${extraClass}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
    },

    renderHeader(activePage = '') {
      const freeShipText = window.DocaStore
        ? DocaStore.formatVND(DocaStore.FREE_SHIP_THRESHOLD)
        : '500.000đ';
      const headerHTML = `
        <div class="top-announcement">
          Miễn phí giao hàng cho đơn từ ${freeShipText}
        </div>
        <header class="site-header">
          <div class="container header-inner">
            <a href="index.html" class="brand-logo">
              <span class="logo-mark">🐾</span>
              <div class="logo-text">
                <strong>DOCA PET</strong>
                <span>Bếp ăn tự nhiên</span>
              </div>
            </a>
  
            <nav class="main-nav">
              <a href="index.html" class="${activePage === 'home' ? 'active' : ''}">Trang chủ</a>
              <a href="collections.html" class="${activePage === 'collections' ? 'active' : ''}">Thực đơn & Sản phẩm</a>
              <a href="index.html#khau-phan" class="${activePage === 'portions' ? 'active' : ''}">Tính khẩu phần</a>
              <a href="about.html" class="${activePage === 'about' ? 'active' : ''}">Bếp Doca</a>
              <a href="tracking.html" class="${activePage === 'tracking' ? 'active' : ''}">Tra cứu đơn</a>
              <a href="contact.html" class="${activePage === 'contact' ? 'active' : ''}">Liên hệ</a>
            </nav>
  
            <div class="header-actions">
              <a href="collections.html?pet=dog" class="quick-pet-pill">🐶 Cho Cún</a>
              <a href="collections.html?pet=cat" class="quick-pet-pill">🐱 Cho Mèo</a>
              <a href="login.html" class="account-link" data-account-link>Đăng nhập</a>
              <button class="cart-trigger" id="openCartBtn" aria-label="Mở giỏ hàng">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
                  <line x1="3" y1="6" x2="21" y2="6"></line>
                  <path d="M16 10a4 4 0 0 1-8 0"></path>
                </svg>
                <span class="cart-badge" id="headerCartCount">0</span>
              </button>
            </div>
          </div>
        </header>
      `;
      const headerTarget = document.getElementById('app-header');
      if (headerTarget) headerTarget.innerHTML = headerHTML;

      // Nút giỏ hàng: chuyển sang trang thanh toán (trang này tự quay về thực đơn nếu giỏ trống)
      const cartBtn = document.getElementById('openCartBtn');
      if (cartBtn) {
        cartBtn.addEventListener('click', () => {
          window.location.href = 'checkout.html';
        });
      }
      this.updateCartCount();
      this.bindAccountLinks();
    },

    // Đổi chữ "Đăng nhập" thành tên tài khoản (và lối vào trang quản trị cho nhân viên)
    bindAccountLinks() {
      if (!window.DocaAuth) return;
      const paint = (user) => {
        document.querySelectorAll('[data-account-link]').forEach((a) => {
          if (user) {
            const isStaff = user.role === 'staff' || user.role === 'admin';
            a.href = isStaff ? '/admin/' : 'account.html';
            a.textContent = isStaff ? 'Quản trị' : 'Tài khoản';
            a.title = user.fullName;
          } else {
            a.href = 'login.html';
            a.textContent = 'Đăng nhập';
            a.removeAttribute('title');
          }
        });
      };
      DocaAuth.onChange(paint);
      DocaAuth.ready.then(paint);
    },
  
    renderFooter() {
      const footerHTML = `
        <footer class="site-footer">
          <div class="container footer-grid">
            <div class="footer-brand">
              <h3>DOCA PET — Bếp Ăn Tự Nhiên</h3>
              <p>Bếp nấu thức ăn tươi cho chó mèo theo từng mẻ nhỏ.</p>
            </div>
            <div class="footer-links">
              <h4>Thực đơn</h4>
              <ul>
                <li><a href="collections.html?category=pate">Pate tươi hấp chậm</a></li>
                <li><a href="collections.html?category=hat-say">Hạt sấy lạnh bảo toàn dinh dưỡng</a></li>
                <li><a href="collections.html?category=sup-thuong">Súp thưởng cấp nước</a></li>
                <li><a href="collections.html?category=banh-thuong">Bánh thưởng sấy giòn</a></li>
              </ul>
            </div>
            <div class="footer-links">
              <h4>Hỗ trợ khách hàng</h4>
              <ul>
                <li><a href="tracking.html">Tra cứu vận đơn</a></li>
                <li><a href="contact.html">Gửi câu hỏi cho bếp</a></li>
                <li><a href="about.html#storage">Hướng dẫn bảo quản đồ tươi</a></li>
                <li><a href="about.html#policy">Chính sách đổi vị cho bé kén ăn</a></li>
                              </ul>
            </div>
            <div class="footer-contact">
              <h4>Bếp trung tâm</h4>
              <div data-shop-contact></div>
            </div>
          </div>
          <div class="footer-bottom">
            <div class="container">
              <p>© 2026 DOCA PET</p>
            </div>
          </div>
        </footer>
      `;
      const footerTarget = document.getElementById('app-footer');
      if (footerTarget) footerTarget.innerHTML = footerHTML;
      this.renderShopContact();
    },
  
    // Thông tin liên hệ lấy từ /api/config (biến SHOP_* trong .env). Thiếu mục nào thì ghi "Đang cập nhật".
    renderShopContact() {
      const targets = document.querySelectorAll('[data-shop-contact]');
      if (!targets.length || !window.DocaStore) return;
      const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      DocaStore.configReady.then(() => {
        const shop = DocaStore.shopInfo || {};
        const pending = '<span class="field-hint">Đang cập nhật</span>';
        const tel = shop.hotline ? `<a href="tel:${esc(shop.hotline.replace(/[^\d+]/g, ''))}">${esc(shop.hotline)}</a>` : pending;
        const mail = shop.email ? `<a href="mailto:${esc(shop.email)}">${esc(shop.email)}</a>` : pending;
        const html = `
          <ul class="shop-contact">
            <li>${this.icon('pin', 'icon-sm')}<span><span class="sr-only">Địa chỉ: </span>${shop.address ? esc(shop.address) : pending}</span></li>
            <li>${this.icon('phone', 'icon-sm')}<span><span class="sr-only">Hotline: </span>${tel}</span></li>
            <li>${this.icon('mail', 'icon-sm')}<span><span class="sr-only">Email: </span>${mail}</span></li>
            <li>${this.icon('clock', 'icon-sm')}<span><span class="sr-only">Giờ mở cửa: </span>${shop.hours ? esc(shop.hours) : pending}</span></li>
          </ul>`;
        targets.forEach((el) => { el.innerHTML = html; });
      });
    },

    updateCartCount() {
      // Đọc số món từ giỏ hàng chung (store.js) để khớp với SPA và trang thanh toán
      const badge = document.getElementById('headerCartCount');
      if (!badge) return;
      badge.textContent = window.DocaStore ? DocaStore.getTotals().totalCount : 0;
    }
  };