// js/account.js — Trang tài khoản: đơn hàng của tôi, sửa thông tin, đổi mật khẩu, đăng xuất
(function () {
  'use strict';

  const Store = window.DocaStore;
  const formatVND = Store.formatVND;

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function setMessage(el, ok, text) {
    el.className = ok ? 'form-ok' : 'form-error';
    el.textContent = text;
    el.hidden = false;
  }

  // Chuyển giữa các mục bên trái
  document.querySelectorAll('.account-nav [data-panel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.account-nav [data-panel]').forEach((b) => b.classList.toggle('is-active', b === btn));
      document.querySelectorAll('.account-panel').forEach((p) => { p.hidden = p.id !== 'panel-' + btn.dataset.panel; });
    });
  });

  DocaAuth.ready.then((user) => {
    if (!user) {
      DocaAuth.redirectToLogin();
      return;
    }
    document.getElementById('accountHello').textContent = 'Xin chào, ' + user.fullName;
    document.getElementById('accountEmail').textContent = user.email +
      (user.role !== 'customer' ? ' · Tài khoản nhân viên — vào trang quản trị tại /admin/' : '');

    document.getElementById('pfName').value = user.fullName;
    document.getElementById('pfPhone').value = user.phone;
    document.getElementById('pfAddress').value = user.address;

    loadOrders();
  });

  function loadOrders() {
    const box = document.getElementById('ordersBox');
    DocaApi.get('/api/orders/me').then((orders) => {
      if (!orders.length) {
        box.innerHTML = '<p>Bạn chưa có đơn nào. <a href="collections.html">Xem thực đơn</a></p>';
        return;
      }
      box.innerHTML = `
        <table class="order-table">
          <thead><tr><th>Mã đơn</th><th class="hide-sm">Ngày đặt</th><th>Số món</th><th>Tổng tiền</th><th>Trạng thái</th><th></th></tr></thead>
          <tbody>
            ${orders.map((o) => `
              <tr>
                <td><strong>${escapeHtml(o.orderId)}</strong></td>
                <td class="hide-sm">${new Date(o.createdAt).toLocaleDateString('vi-VN')}</td>
                <td>${o.items.reduce((n, it) => n + it.quantity, 0)}</td>
                <td>${formatVND(o.finalTotal)}</td>
                <td><span class="status-chip${o.statusCode === 'cancelled' ? ' is-cancelled' : ''}">${escapeHtml(o.status)}</span></td>
                <td><a href="tracking.html?code=${encodeURIComponent(o.orderId)}&phone=${encodeURIComponent(o.customer.phone)}">Chi tiết</a></td>
              </tr>`).join('')}
          </tbody>
        </table>`;
    }, (err) => {
      box.innerHTML = `<p class="form-error">${escapeHtml(err.message)}</p>`;
    });
  }

  document.getElementById('profileForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const msg = document.getElementById('profileMsg');
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    DocaAuth.updateProfile({
      fullName: document.getElementById('pfName').value.trim(),
      phone: document.getElementById('pfPhone').value.trim(),
      address: document.getElementById('pfAddress').value.trim()
    }).then((user) => {
      btn.disabled = false;
      document.getElementById('accountHello').textContent = 'Xin chào, ' + user.fullName;
      setMessage(msg, true, 'Đã lưu thông tin.');
    }, (err) => {
      btn.disabled = false;
      setMessage(msg, false, err.message);
    });
  });

  document.getElementById('passwordForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const msg = document.getElementById('passwordMsg');
    const current = document.getElementById('pwCurrent').value;
    const next = document.getElementById('pwNew').value;
    if (next !== document.getElementById('pwNew2').value) {
      setMessage(msg, false, 'Hai lần nhập mật khẩu mới không khớp.');
      return;
    }
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    DocaAuth.changePassword(current, next).then((res) => {
      btn.disabled = false;
      e.target.reset();
      setMessage(msg, true, res.message);
    }, (err) => {
      btn.disabled = false;
      setMessage(msg, false, err.message);
    });
  });

  document.getElementById('logoutBtn').addEventListener('click', () => {
    DocaAuth.logout().then(() => { window.location.href = 'index.html'; });
  });
})();
