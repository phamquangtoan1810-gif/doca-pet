// js/checkout.js — Trang thanh toán: tóm tắt giỏ, cách giao và thanh toán lấy theo cấu hình máy chủ, gửi đơn
document.addEventListener('DOMContentLoaded', () => {
  const Store = window.DocaStore;
  const fmt = Store.formatVND;
  const $ = (id) => document.getElementById(id);

  const form = $('checkoutForm');
  const grid = $('checkoutGrid');
  const emptyBox = $('checkoutEmpty');
  const errorBox = $('checkoutError');
  const submitBtn = $('placeOrderBtn');
  const promoInput = $('promoCodeInput');
  const promoMsg = $('promoMessage');
  const shippingList = $('shippingOptions');
  const paymentList = $('paymentOptions');

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ==================== GIỎ TRỐNG ====================
  function showEmptyIfNeeded() {
    const empty = Store.getCart().length === 0;
    emptyBox.hidden = !empty;
    grid.hidden = empty;
    return empty;
  }

  // ==================== CÁCH GIAO (theo /api/config) ====================
  function selectedShipping() {
    const checked = shippingList.querySelector('input[name="shipping"]:checked');
    return checked ? checked.value : Store.DEFAULT_SHIPPING;
  }

  function renderShippingOptions() {
    const current = shippingList.querySelector('input[name="shipping"]:checked');
    const keep = current ? current.value : Store.DEFAULT_SHIPPING;
    const methods = Store.SHIPPING_METHODS;
    const chosen = methods[keep] ? keep : Store.DEFAULT_SHIPPING;
    const now = new Date();
    const eta = (method) => {
      const D = window.DocaDelivery;
      const est = D && D.estimate(method, Store.DELIVERY_HOURS, now);
      return est ? `<small class="option-eta">Dự kiến nhận: ${escapeHtml(D.format(est, now))}</small>` : '';
    };
    shippingList.innerHTML = Object.keys(methods).map((key) => `
      <label class="option-card">
        <input type="radio" name="shipping" value="${escapeHtml(key)}"${key === chosen ? ' checked' : ''}>
        <span class="option-text"><strong>${escapeHtml(methods[key].label)}</strong>${eta(methods[key])}${methods[key].area ? `<small class="option-area" hidden>Chỉ giao trong ${escapeHtml(methods[key].area.name)}. Địa chỉ đang nhập ở tỉnh/thành khác.</small>` : ''}</span>
        <span class="option-price" data-fee="${Number(methods[key].fee) || 0}"></span>
      </label>`).join('');
  }

  // Cách giao giới hạn khu vực (hỏa tốc chỉ trong TP.HCM): khóa khi tỉnh/thành không khớp.
  // Đang chọn mà bị khóa thì chuyển về cách giao mặc định và tính lại phí.
  function applyShippingArea() {
    const D = window.DocaDelivery;
    const methods = Store.SHIPPING_METHODS || {};
    const city = $('custCity').value;
    let lost = false;
    shippingList.querySelectorAll('.option-card').forEach((card) => {
      const input = card.querySelector('input[name="shipping"]');
      const method = methods[input.value];
      const ok = !method || !D || D.inArea(city, method.area);
      input.disabled = !ok;
      card.classList.toggle('is-disabled', !ok);
      const note = card.querySelector('.option-area');
      if (note) note.hidden = ok;
      if (!ok && input.checked) { input.checked = false; lost = true; }
    });
    if (!shippingList.querySelector('input[name="shipping"]:checked')) {
      const fallback = shippingList.querySelector(`input[name="shipping"][value="${Store.DEFAULT_SHIPPING}"]:not(:disabled)`) ||
        shippingList.querySelector('input[name="shipping"]:not(:disabled)');
      if (fallback) fallback.checked = true;
    }
    if (lost) renderSummary();
  }

  // VietQR chỉ hiện khi cửa hàng đã cấu hình tài khoản nhận tiền
  function renderPaymentOptions() {
    const hasQr = Boolean(paymentList.querySelector('input[value="vietqr"]'));
    if (!Store.bankInfo || hasQr) return;
    paymentList.insertAdjacentHTML('beforeend', `
      <label class="option-card">
        <input type="radio" name="payment" value="vietqr">
        <span class="option-text">
          <strong>Chuyển khoản VietQR</strong>
          <small>Sau khi đặt, trang đơn hàng hiện mã QR kèm số tiền và nội dung chuyển khoản. Cửa hàng xác nhận khi nhận được tiền.</small>
        </span>
      </label>`);
  }

  // ==================== TÓM TẮT ĐƠN ====================
  let shownTotal; // tổng tiền đang hiện trên màn hình, gửi kèm khi đặt để máy chủ đối chiếu
  function renderSummary() {
    if (showEmptyIfNeeded()) return;
    const cart = Store.getCart();
    const totals = Store.getTotals(selectedShipping());

    $('summaryItemCount').textContent = totals.totalCount;
    $('summaryToggleCount').textContent = totals.totalCount;
    $('summaryItemsList').innerHTML = cart.map((item) => `
      <li class="summary-item">
        <span class="summary-thumb">
          <img src="${escapeHtml(item.image)}" alt="" width="56" height="56" loading="lazy"
               data-fallback="${escapeHtml(item.fallbackImage)}"
               onerror="this.onerror=null;this.src=this.dataset.fallback">
        </span>
        <span class="summary-item-info">
          <strong>${escapeHtml(item.name)}</strong>
          <span>${escapeHtml(item.variantLabel)} · SL ${item.quantity}${item.subscription ? ' · Giao định kỳ' : ''}</span>
        </span>
        <span class="summary-item-price">${fmt(item.unitPrice * item.quantity)}</span>
      </li>`).join('');
    $('subscriptionNote').hidden = !cart.some((it) => it.subscription);

    // Phí từng cách giao: miễn phí khi đơn đạt ngưỡng
    const free = totals.remainingForFreeShip === 0;
    shippingList.querySelectorAll('.option-price').forEach((el) => {
      const fee = fmt(el.dataset.fee);
      el.innerHTML = free ? `<s>${fee}</s> Miễn phí` : fee;
    });
    $('freeShipTip').innerHTML = free
      ? 'Đơn hàng được <strong>miễn phí giao hàng</strong>.'
      : `Mua thêm <strong>${fmt(totals.remainingForFreeShip)}</strong> để được miễn phí giao hàng (đơn từ ${fmt(totals.freeShipThreshold)}).`;

    $('subtotalDisplay').textContent = fmt(totals.subtotal);
    $('shippingDisplay').textContent = totals.shippingFee === 0 ? 'Miễn phí' : fmt(totals.shippingFee);
    $('discountRow').hidden = !(totals.discount > 0);
    $('discountDisplay').textContent = '-' + fmt(totals.discount);
    if (totals.promoNotMet) setPromoMessage(false, `Giỏ hàng chưa đủ điều kiện dùng mã ${totals.promoCode}.`);

    shownTotal = totals.finalTotal;
    const total = fmt(totals.finalTotal);
    $('grandTotalDisplay').textContent = total;
    $('submitOrderTotal').textContent = total;
    $('summaryToggleTotal').textContent = total;
  }

  // Thu gọn / mở tóm tắt trên điện thoại
  $('summaryToggle').addEventListener('click', (e) => {
    const open = e.currentTarget.getAttribute('aria-expanded') !== 'true';
    e.currentTarget.setAttribute('aria-expanded', String(open));
  });

  // ==================== MÃ GIẢM GIÁ ====================
  function setPromoMessage(ok, text) {
    promoMsg.className = 'promo-message ' + (ok ? 'is-ok' : 'is-error');
    promoMsg.textContent = text;
  }

  promoInput.value = Store.getMeta().promoCode || '';
  const applyBtn = $('applyPromoBtn');
  function applyPromo() {
    applyBtn.disabled = true;
    Store.applyPromoCode(promoInput.value).then((result) => {
      applyBtn.disabled = false;
      setPromoMessage(result.ok, result.message);
      renderSummary();
    });
  }
  applyBtn.addEventListener('click', applyPromo);
  // Enter trong ô mã: áp mã, không gửi đơn
  promoInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); applyPromo(); }
  });

  shippingList.addEventListener('change', renderSummary);
  // Ô tỉnh/thành có thể là ô chọn hoặc ô nhập tay (khi không tải được danh mục), nên nghe trên form
  form.addEventListener('input', (e) => { if (e.target.id === 'custCity') applyShippingArea(); });

  // ==================== KIỂM TRA Ô NHẬP ====================
  // Cùng quy tắc với máy chủ (server/src/utils/validate.js, services/orders.js)
  const PHONE_RE = /^(\+84|0)\d{9,10}$/;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const RULES = [
    ['custName', (v) => v.length >= 2 ? '' : 'Nhập họ tên người nhận.'],
    ['custPhone', (v) => {
      if (!v) return 'Nhập số điện thoại.';
      return PHONE_RE.test(v.replace(/[\s.\-()]/g, '')) ? '' : 'Số điện thoại chưa đúng (ví dụ: 0908123456).';
    }],
    ['custEmail', (v) => !v || EMAIL_RE.test(v) ? '' : 'Email chưa đúng (ví dụ: ten@gmail.com).'],
    ['custCity', (v) => v ? '' : 'Chọn tỉnh hoặc thành phố.'],
    ['custDistrict', (v) => v ? '' : 'Chọn phường hoặc xã.'],
    ['custAddress', (v) => v.length >= 5 ? '' : 'Nhập số nhà và tên đường.']
  ];

  function setFieldError(id, message) {
    const input = $(id);
    const err = $(id + 'Error');
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    err.textContent = message;
    err.hidden = !message;
  }

  function validateField(id) {
    const rule = RULES.find((r) => r[0] === id);
    const message = rule[1]($(id).value.trim());
    setFieldError(id, message);
    return message;
  }

  // Báo lỗi khi rời ô; khi đang sửa ô đã báo lỗi thì xóa lỗi ngay khi hợp lệ.
  // Nghe trên form vì ô tỉnh/thành, phường/xã có thể được thay bằng ô nhập tay.
  const RULE_IDS = new Set(RULES.map((r) => r[0]));
  form.addEventListener('focusout', (e) => {
    if (RULE_IDS.has(e.target.id) && e.target.value.trim()) validateField(e.target.id);
  });
  form.addEventListener('input', (e) => {
    if (RULE_IDS.has(e.target.id) && e.target.getAttribute('aria-invalid')) validateField(e.target.id);
  });

  function validateAll() {
    let firstBad = null;
    RULES.forEach(([id]) => { if (validateField(id) && !firstBad) firstBad = $(id); });
    if (firstBad) firstBad.focus();
    return !firstBad;
  }

  // ==================== ĐẶT HÀNG ====================
  function showError(message) {
    errorBox.textContent = message;
    errorBox.hidden = false;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    errorBox.hidden = true;
    if (!validateAll()) return;

    submitBtn.disabled = true;
    submitBtn.classList.add('is-loading');
    submitBtn.textContent = 'Đang gửi đơn…';

    Store.placeOrder({
      name: $('custName').value.trim(),
      phone: $('custPhone').value.trim(),
      email: $('custEmail').value.trim(),
      address: $('custAddress').value.trim(),
      district: $('custDistrict').value.trim(),
      city: $('custCity').value.trim(),
      deliveryNote: $('petNote').value.trim(),
      paymentMethod: form.querySelector('input[name="payment"]:checked').value,
      shippingMethod: selectedShipping(),
      expectedTotal: shownTotal
    }).then((result) => {
      if (!result.ok) {
        submitBtn.disabled = false;
        submitBtn.classList.remove('is-loading');
        submitBtn.textContent = 'Đặt hàng';
        if (result.priceChanges && result.priceChanges.length) {
          // Giỏ đã được cập nhật theo giá mới (tổng tiền vẽ lại qua sự kiện doca:cart-change); khách xem rồi bấm đặt lần nữa
          const lines = result.priceChanges.map((c) => `${c.name} (${c.label}): ${fmt(c.oldPrice)} → ${fmt(c.newPrice)}`);
          showError(`Giá đã thay đổi từ lúc bạn thêm vào giỏ: ${lines.join('; ')}. Tổng tiền bên cạnh đã được cập nhật, vui lòng xem lại rồi bấm "Đặt hàng" để xác nhận.`);
        } else if (result.totalChange) {
          const t = result.totalChange;
          renderShippingOptions();
          applyShippingArea();
          renderSummary();
          if (t.voucher) setPromoMessage(true, `Mã ${t.voucher.code} hiện giảm ${fmt(t.discount)} cho đơn này.`);
          showError(`Tổng tiền đã thay đổi: ${fmt(t.oldTotal)} → ${fmt(t.newTotal)}. Đơn chưa được tạo. Vui lòng xem lại tóm tắt đơn rồi bấm "Đặt hàng" để xác nhận.`);
        } else if (result.placedOrderCode) {
          // Đơn trước đã tạo với thông tin cũ; giỏ hiện tại giữ nguyên, khách tự quyết có đặt thêm đơn mới hay không
          const code = result.placedOrderCode;
          showError(`Lần bấm "Đặt hàng" trước đã tạo đơn ${code} với thông tin trước khi bạn sửa. Đơn với thông tin mới chưa được tạo, giỏ hàng vẫn giữ nguyên. Bạn có thể xem hoặc hủy đơn ${code} ở trang theo dõi đơn (nhập mã đơn và số điện thoại đã dùng); nếu vẫn muốn đặt thêm đơn này, bấm "Đặt hàng" lần nữa. `);
          const link = document.createElement('a');
          link.href = `tracking.html?code=${encodeURIComponent(code)}`;
          link.textContent = `Xem đơn ${code}`;
          errorBox.appendChild(link);
        } else {
          showError(result.message || 'Chưa gửi được đơn. Vui lòng thử lại.');
        }
        errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      // Trang theo dõi cần mã đơn + SĐT để tải đơn từ máy chủ
      const ord = result.order;
      const go = () => {
        window.location.href = `tracking.html?code=${encodeURIComponent(ord.orderId)}&phone=${encodeURIComponent(ord.customer.phone)}&new=1`;
      };
      // Đơn đã tạo xong; lưu địa chỉ lỗi (vd sổ đầy) thì bỏ qua, không chặn khách
      if (!$('saveAddressRow').hidden && $('saveAddress').checked) {
        DocaApi.post('/api/account/addresses', {
          recipientName: $('custName').value.trim(),
          phone: $('custPhone').value.trim(),
          city: $('custCity').value.trim(),
          district: $('custDistrict').value.trim(),
          street: $('custAddress').value.trim()
        }).then(go, go);
      } else {
        go();
      }
    });
  });

  // ==================== KHỞI TẠO ====================
  // ==================== SỔ ĐỊA CHỈ (khách đã đăng nhập) ====================
  const MAX_ADDRESSES = 10;
  let savedAddresses = [];
  const savedSelect = $('savedAddress');
  // Ô chọn tỉnh/thành → phường/xã theo danh mục hành chính mới (public/js/address-picker.js)
  const picker = DocaAddress.attach($('custCity'), $('custDistrict'));
  // Địa chỉ đã lưu được điền trước khi danh mục tải xong: tính lại cách giao theo tỉnh/thành sau cùng
  picker.ready.then(applyShippingArea);

  function fillFromAddress(a) {
    $('custName').value = a.recipientName;
    $('custPhone').value = a.phone;
    picker.set(a.city, a.district);
    $('custAddress').value = a.street;
    RULES.forEach(([id]) => setFieldError(id, ''));
    applyShippingArea();
  }

  function onSavedAddressChange() {
    const chosen = savedAddresses.find((a) => String(a.id) === savedSelect.value);
    if (chosen) {
      fillFromAddress(chosen);
    } else {
      ['custDistrict', 'custAddress'].forEach((id) => { $(id).value = ''; });
      $('custDistrict').focus();
    }
    // Địa chỉ mới nhập tay: cho lưu vào sổ nếu sổ chưa đầy
    $('saveAddressRow').hidden = Boolean(chosen) || savedAddresses.length >= MAX_ADDRESSES;
  }
  savedSelect.addEventListener('change', onSavedAddressChange);

  DocaAuth.ready.then((user) => {
    if (!user) return;
    // Chỉ điền ô còn trống
    const fill = (id, value) => {
      const el = $(id);
      if (el && !el.value && value) el.value = value;
    };
    fill('custEmail', user.email);
    DocaApi.get('/api/account/addresses').then((list) => {
      savedAddresses = list;
      if (!list.length) {
        fill('custName', user.fullName);
        fill('custPhone', user.phone);
        fill('custAddress', user.address);
        $('saveAddressRow').hidden = false;
        return;
      }
      savedSelect.innerHTML = list.map((a) =>
        `<option value="${a.id}"${a.isDefault ? ' selected' : ''}>${escapeHtml(`${a.recipientName} · ${a.street}, ${a.district}, ${a.city}`)}${a.isDefault ? ' (mặc định)' : ''}</option>`
      ).join('') + '<option value="">Nhập địa chỉ khác</option>';
      $('savedAddressField').hidden = false;
      onSavedAddressChange();
    }, () => {
      fill('custName', user.fullName);
      fill('custPhone', user.phone);
    });
  });

  // Giỏ đổi ở tab khác: vẽ lại
  window.addEventListener('doca:cart-change', renderSummary);

  renderShippingOptions();
  applyShippingArea();
  renderSummary();

  Store.configReady.then(() => {
    renderShippingOptions();
    applyShippingArea();
    renderPaymentOptions();
    renderSummary();
  });

  // Cập nhật giá trong giỏ theo danh mục mới nhất, rồi vẽ lại
  DocaCatalog.ready.then(() => {
    const removed = Store.syncCartWithCatalog(DocaCatalog);
    if (removed.length) showError('Đã bỏ khỏi giỏ các món ngừng bán: ' + removed.join(', '));
    renderSummary();
  }, () => { /* lỗi mạng: vẫn hiển thị giỏ đã lưu, lỗi sẽ báo khi bấm đặt hàng */ });
});
