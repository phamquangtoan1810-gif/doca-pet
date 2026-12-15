// js/components.js
const DocaComponents = {
    renderHeader(activePage = '') {
      const freeShipText = window.DocaStore
        ? DocaStore.formatVND(DocaStore.FREE_SHIP_THRESHOLD)
        : '500.000đ';
      const headerHTML = `
        <div class="top-announcement">
          🌿 Bếp thủ công 100% nguyên liệu tươi sạch • Miễn phí giao hỏa tốc nội thành cho đơn từ ${freeShipText}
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
              <p>Chế biến thủ công từng mẻ nhỏ mỗi ngày từ thịt tươi chuẩn VietGAP, rau củ hữu cơ. Không chất bảo quản, không hương liệu nhân tạo.</p>
              <div class="footer-badges">
                <span>✓ Tươi mới mỗi ngày</span>
                <span>✓ Công thức chuẩn bác sĩ thú y</span>
              </div>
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
                <li><a href="https://zalo.me" target="_blank">Tư vấn dinh dưỡng qua Zalo</a></li>
              </ul>
            </div>
            <div class="footer-contact">
              <h4>Bếp trung tâm</h4>
              <p>📍 Quận Tân Phú, TP. Hồ Chí Minh</p>
              <p>⏰ Giờ mở bếp: 08:00 – 20:00 (Hằng ngày)</p>
              <p>📞 Hotline / Zalo: <strong>0909 123 456</strong></p>
            </div>
          </div>
          <div class="footer-bottom">
            <div class="container">
              <p>© 2026 DOCA PET Vietnam. Thiết kế dành cho sức khỏe bền vững của thú cưng.</p>
            </div>
          </div>
        </footer>
      `;
      const footerTarget = document.getElementById('app-footer');
      if (footerTarget) footerTarget.innerHTML = footerHTML;
    },
  
    updateCartCount() {
      // Đọc số món từ giỏ hàng chung (store.js) để khớp với SPA và trang thanh toán
      const badge = document.getElementById('headerCartCount');
      if (!badge) return;
      badge.textContent = window.DocaStore ? DocaStore.getTotals().totalCount : 0;
    }
  };