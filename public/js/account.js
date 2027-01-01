// js/account.js — Trang tài khoản: đơn hàng (mua lại), sổ địa chỉ, thông tin cá nhân, đổi mật khẩu, đăng xuất
(function () {
  'use strict';

  const Store = window.DocaStore;
  const fmt = Store.formatVND;
  const $ = (id) => document.getElementById(id);
  const PHONE_RE = /^(\+84|0)\d{9,10}$/;
  const cleanPhone = (v) => String(v || '').replace(/[\s.\-()]/g, '');

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function showAlert(el, ok, text) {
    el.className = 'alert ' + (ok ? 'alert-success' : 'alert-error');
    el.textContent = text;
    el.hidden = false;
  }

  function setFieldError(id, message) {
    const input = $(id);
    const err = $(id + 'Error');
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    err.textContent = message || '';
    err.hidden = !message;
  }

  /** Chạy các quy tắc [id, hàm trả lỗi]; trả true nếu hợp lệ, đưa con trỏ về ô sai đầu tiên */
  function validate(rules) {
    let firstBad = null;
    rules.forEach(([id, rule]) => {
      const message = rule($(id).value.trim());
      setFieldError(id, message);
      if (message && !firstBad) firstBad = $(id);
    });
    if (firstBad) firstBad.focus();
    return !firstBad;
  }

  // ==================== CHUYỂN MỤC (theo #hash để gửi link được) ====================
  const PANELS = { 'don-hang': 'orders', 'so-dia-chi': 'addresses', 'thong-tin': 'profile', 'mat-khau': 'password' };

  function showPanel() {
    const key = PANELS[location.hash.slice(1)] || 'orders';
    document.querySelectorAll('.account-nav [data-panel]').forEach((a) => {
      if (a.dataset.panel === key) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    document.querySelectorAll('.account-panel').forEach((p) => { p.hidden = p.id !== 'panel-' + key; });
  }
  window.addEventListener('hashchange', showPanel);

  // ==================== ĐƠN HÀNG ====================
  let myOrders = [];

  function statusTone(code) {
    if (code === 'cancelled') return 'badge-danger';
    if (code === 'completed') return 'badge-brand';
    return 'badge-warning';
  }

  function loadOrders() {
    const box = $('ordersBox');
    DocaApi.get('/api/orders/me').then((orders) => {
      myOrders = orders;
      if (!orders.length) {
        box.innerHTML = `
          <div class="state-box">
            <h3>Bạn chưa có đơn nào</h3>
            <p>Đơn đặt khi đã đăng nhập sẽ hiện ở đây.</p>
            <a href="/collections.html" class="btn btn-primary">Xem sản phẩm</a>
          </div>`;
        return;
      }
      box.innerHTML = `<ul class="order-list">${orders.map((o) => {
        const count = o.items.reduce((n, it) => n + it.quantity, 0);
        const names = o.items.map((it) => it.name).join(', ');
        const link = `/tracking.html?code=${encodeURIComponent(o.orderId)}&phone=${encodeURIComponent(o.customer.phone)}`;
        return `
          <li class="order-row">
            <div class="order-row-main">
              <p class="order-row-head">
                <a href="${link}" class="order-code">${escapeHtml(o.orderId)}</a>
                <span class="badge ${statusTone(o.statusCode)}">${escapeHtml(o.status)}</span>
              </p>
              <p class="order-row-meta">${new Date(o.createdAt).toLocaleDateString('vi-VN')} · ${count} sản phẩm · <strong>${fmt(o.finalTotal)}</strong></p>
              <p class="order-row-items">${escapeHtml(names)}</p>
            </div>
            <div class="order-row-actions">
              <a href="${link}" class="btn btn-outline btn-sm">Xem chi tiết</a>
              <button type="button" class="btn btn-primary btn-sm" data-reorder="${escapeHtml(o.orderId)}">Mua lại</button>
            </div>
          </li>`;
      }).join('')}</ul>`;
    }, (err) => {
      box.innerHTML = `<div class="alert alert-error" role="alert">${escapeHtml(err.message)}</div>`;
    });
  }

  // Mua lại: cần danh mục mới nhất để kiểm tra còn bán, còn hàng
  $('ordersBox').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-reorder]');
    if (!btn) return;
    const order = myOrders.find((o) => o.orderId === btn.dataset.reorder);
    if (!order) return;
    btn.disabled = true;
    DocaCatalog.ready.then(() => {
      btn.disabled = false;
      const result = Store.reorderToCart(order);
      if (result.message) DocaComponents.toast(result.message, { type: result.ok ? 'info' : 'error' });
      DocaComponents.openCart();
    }, () => {
      btn.disabled = false;
      DocaComponents.toast('Chưa tải được danh sách sản phẩm. Vui lòng thử lại.', { type: 'error' });
    });
  });

  // ==================== SỔ ĐỊA CHỈ ====================
  let addresses = [];
  let editingId = null; // null = đang thêm mới
  let currentUser = null;
  const form = $('addressForm');
  // Ô chọn tỉnh/thành → phường/xã theo danh mục hành chính mới (public/js/address-picker.js)
  const picker = DocaAddress.attach($('adCity'), $('adDistrict'));
  const AD_FIELDS = ['adName', 'adPhone', 'adCity', 'adDistrict', 'adStreet'];
  const AD_RULES = [
    ['adName', (v) => v.length >= 2 ? '' : 'Nhập họ tên người nhận.'],
    ['adPhone', (v) => {
      if (!v) return 'Nhập số điện thoại.';
      return PHONE_RE.test(cleanPhone(v)) ? '' : 'Số điện thoại chưa đúng (ví dụ: 0908123456).';
    }],
    ['adCity', (v) => v ? '' : 'Chọn tỉnh hoặc thành phố.'],
    ['adDistrict', (v) => v ? '' : 'Chọn phường hoặc xã.'],
    ['adStreet', (v) => v.length >= 5 ? '' : 'Nhập số nhà và tên đường.']
  ];

  function renderAddresses() {
    const list = $('addressList');
    if (!addresses.length) {
      list.innerHTML = '<li class="address-empty">Chưa có địa chỉ nào. Bấm "Thêm địa chỉ" để lưu địa chỉ giao hàng.</li>';
    } else {
      list.innerHTML = addresses.map((a) => `
        <li class="address-card${a.isDefault ? ' is-default' : ''}" data-id="${a.id}">
          <div class="address-text">
            <p class="address-name"><strong>${escapeHtml(a.recipientName)}</strong> · ${escapeHtml(a.phone)}
              ${a.isDefault ? '<span class="badge badge-brand">Mặc định</span>' : ''}</p>
            <p>${escapeHtml(a.street)}, ${escapeHtml(a.district)}, ${escapeHtml(a.city)}</p>
          </div>
          <div class="address-actions">
            <button type="button" class="text-link" data-act="edit">Sửa</button>
            ${a.isDefault ? '' : '<button type="button" class="text-link" data-act="default">Đặt mặc định</button>'}
            <button type="button" class="text-link is-danger" data-act="delete">Xóa</button>
          </div>
        </li>`).join('');
    }
    // Địa chỉ cũ trong hồ sơ (trước khi có sổ địa chỉ): gợi ý chuyển vào sổ
    const legacy = currentUser && currentUser.address;
    $('legacyAddress').hidden = !(legacy && !addresses.length && form.hidden);
    $('legacyAddressText').textContent = legacy || '';
  }

  function loadAddresses() {
    return DocaApi.get('/api/account/addresses').then((list) => {
      addresses = list;
      renderAddresses();
    }, (err) => {
      $('addressList').innerHTML = `<li class="alert alert-error" role="alert">${escapeHtml(err.message)}</li>`;
    });
  }

  function openForm(address, prefill) {
    editingId = address ? address.id : null;
    $('addressFormTitle').textContent = address ? 'Sửa địa chỉ' : 'Thêm địa chỉ';
    const a = address || prefill || {};
    $('adName').value = a.recipientName || (currentUser ? currentUser.fullName : '');
    $('adPhone').value = a.phone || (currentUser ? currentUser.phone : '');
    // Địa chỉ mới: mặc định TP.HCM như trang thanh toán
    picker.set(address ? a.city : (a.city || 'TP. Hồ Chí Minh'), a.district || '');
    $('adStreet').value = a.street || '';
    $('adDefault').checked = address ? address.isDefault : !addresses.length;
    $('adDefault').disabled = Boolean(address && address.isDefault) || !addresses.length;
    AD_FIELDS.forEach((id) => setFieldError(id, ''));
    $('addressFormError').hidden = true;
    form.hidden = false;
    $('addAddressBtn').hidden = true;
    $('legacyAddress').hidden = true;
    $('adName').focus();
  }

  function closeForm() {
    form.hidden = true;
    $('addAddressBtn').hidden = false;
    editingId = null;
    renderAddresses();
  }

  $('addAddressBtn').addEventListener('click', () => openForm(null));
  $('addressCancelBtn').addEventListener('click', closeForm);
  $('legacyAddressBtn').addEventListener('click', () => openForm(null, { street: currentUser.address }));

  // Nghe trên form vì ô tỉnh/thành, phường/xã có thể được thay bằng ô nhập tay
  form.addEventListener('input', (e) => {
    const id = e.target.id;
    if (AD_FIELDS.includes(id) && e.target.getAttribute('aria-invalid')) validate(AD_RULES.filter((r) => r[0] === id));
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    $('addressFormError').hidden = true;
    if (!validate(AD_RULES)) return;
    const body = {
      recipientName: $('adName').value.trim(),
      phone: $('adPhone').value.trim(),
      city: $('adCity').value.trim(),
      district: $('adDistrict').value.trim(),
      street: $('adStreet').value.trim(),
      isDefault: $('adDefault').checked
    };
    const btn = $('addressSaveBtn');
    btn.disabled = true;
    const req = editingId
      ? DocaApi.put('/api/account/addresses/' + editingId, body)
      : DocaApi.post('/api/account/addresses', body);
    req.then((list) => {
      btn.disabled = false;
      addresses = list;
      const wasEditing = Boolean(editingId);
      closeForm();
      DocaComponents.toast(wasEditing ? 'Đã lưu địa chỉ.' : 'Đã thêm địa chỉ.');
    }, (err) => {
      btn.disabled = false;
      showAlert($('addressFormError'), false, err.message);
    });
  });

  $('addressList').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const card = btn.closest('[data-id]');
    const address = addresses.find((a) => String(a.id) === card.dataset.id);
    if (!address) return;

    if (btn.dataset.act === 'edit') { openForm(address); return; }

    btn.disabled = true;
    if (btn.dataset.act === 'default') {
      DocaApi.post(`/api/account/addresses/${address.id}/default`).then((list) => {
        addresses = list;
        renderAddresses();
        DocaComponents.toast('Đã đặt làm địa chỉ mặc định.');
      }, (err) => { btn.disabled = false; DocaComponents.toast(err.message, { type: 'error' }); });
      return;
    }

    // Xóa ngay, cho hoàn tác trong vài giây (không bật hộp thoại xác nhận)
    DocaApi.del(`/api/account/addresses/${address.id}`).then((list) => {
      addresses = list;
      renderAddresses();
      DocaComponents.toast('Đã xóa địa chỉ.', {
        action: {
          label: 'Hoàn tác',
          onClick: () => {
            DocaApi.post('/api/account/addresses', { ...address, isDefault: address.isDefault }).then((restored) => {
              addresses = restored;
              renderAddresses();
            }, (err) => DocaComponents.toast(err.message, { type: 'error' }));
          }
        }
      });
    }, (err) => { btn.disabled = false; DocaComponents.toast(err.message, { type: 'error' }); });
  });

  // ==================== THÔNG TIN CÁ NHÂN ====================
  $('profileForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const msg = $('profileMsg');
    msg.hidden = true;
    const ok = validate([
      ['pfName', (v) => v.length >= 2 ? '' : 'Nhập họ tên.'],
      ['pfPhone', (v) => !v || PHONE_RE.test(cleanPhone(v)) ? '' : 'Số điện thoại chưa đúng (ví dụ: 0908123456).']
    ]);
    if (!ok) return;
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    DocaAuth.updateProfile({ fullName: $('pfName').value.trim(), phone: $('pfPhone').value.trim() }).then((user) => {
      btn.disabled = false;
      currentUser = user;
      $('accountHello').textContent = 'Xin chào, ' + user.fullName;
      showAlert(msg, true, 'Đã lưu thông tin.');
    }, (err) => {
      btn.disabled = false;
      showAlert(msg, false, err.message);
    });
  });

  // ==================== ĐỔI MẬT KHẨU ====================
  $('passwordForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const msg = $('passwordMsg');
    msg.hidden = true;
    const ok = validate([
      ['pwCurrent', (v) => v ? '' : 'Nhập mật khẩu hiện tại.'],
      ['pwNew', (v) => (v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v)) ? '' : 'Mật khẩu mới cần ít nhất 8 ký tự, có cả chữ và số.'],
      ['pwNew2', (v) => v && v === $('pwNew').value.trim() ? '' : 'Hai lần nhập mật khẩu mới không khớp.']
    ]);
    if (!ok) return;
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    DocaAuth.changePassword($('pwCurrent').value, $('pwNew').value).then((res) => {
      btn.disabled = false;
      e.target.reset();
      showAlert(msg, true, res.message);
    }, (err) => {
      btn.disabled = false;
      showAlert(msg, false, err.message);
    });
  });

  $('logoutBtn').addEventListener('click', () => {
    DocaAuth.logout().then(() => { window.location.href = '/index.html'; });
  });

  // ==================== KHỞI TẠO ====================
  DocaAuth.ready.then((user) => {
    if (!user && DocaAuth.loadError) {
      $('accountNotice').className = 'alert alert-warning';
      DocaAuth.showLoadError($('accountNotice'));
      return;
    }
    if (!user) {
      DocaAuth.redirectToLogin();
      return;
    }
    currentUser = user;
    $('accountHello').textContent = 'Xin chào, ' + user.fullName;
    $('accountEmail').innerHTML = escapeHtml(user.email) +
      (user.role !== 'customer' ? ' · Tài khoản nhân viên, <a href="/admin/">vào trang quản trị</a>' : '');
    $('pfEmail').value = user.email;
    $('pfName').value = user.fullName;
    $('pfPhone').value = user.phone;
    $('accountLayout').hidden = false;
    // Vừa đặt mật khẩu mới từ link "quên mật khẩu"
    const params = new URLSearchParams(location.search);
    if (params.get('matkhau') === 'moi') {
      $('accountNotice').textContent = 'Đã lưu mật khẩu mới. Các thiết bị khác đang đăng nhập tài khoản này đã bị đăng xuất.';
      $('accountNotice').hidden = false;
      history.replaceState(null, '', location.pathname + location.hash);
    }
    showPanel();
    loadOrders();
    loadAddresses();
  });
})();
