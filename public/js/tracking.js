// js/tracking.js — Tra cứu đơn trên máy chủ bằng mã đơn + số điện thoại; khách có thể tự hủy đơn chờ xác nhận
document.addEventListener('DOMContentLoaded', () => {
  DocaComponents.renderHeader('tracking');
  DocaComponents.renderFooter();

  const Store = window.DocaStore;
  const formatVND = Store.formatVND;
  const params = new URLSearchParams(window.location.search);
  const isNewOrder = params.get('new') === '1';

  const codeInput = document.getElementById('trackingCodeInput');
  const phoneInput = document.getElementById('trackingPhoneInput');
  const resultCard = document.getElementById('orderResultCard');
  const notFound = document.getElementById('trackingNotFound');
  const errorText = document.getElementById('trackingErrorText');
  const defaultErrorHtml = errorText.innerHTML;
  let currentOrder = null;

  // Thứ tự bước trên thanh tiến trình (4 bước)
  const STEP_INDEX = { pending: 0, confirmed: 0, preparing: 1, shipping: 2, completed: 3 };

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function formatDateTime(iso) {
    return new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  function showError(message) {
    resultCard.style.display = 'none';
    notFound.style.display = 'block';
    if (message) errorText.textContent = message;
    else errorText.innerHTML = defaultErrorHtml;
  }

  // Ngày nhận dự kiến tính từ lúc đặt; ẩn khi đơn đã giao, đã hủy hoặc đã quá ngày dự kiến
  function renderEta(order) {
    const box = document.getElementById('resEta');
    const D = window.DocaDelivery;
    const method = (Store.SHIPPING_METHODS || {})[order.shippingMethod];
    const done = order.statusCode === 'completed' || order.statusCode === 'cancelled';
    const est = !done && D && method ? D.estimate(method, Store.DELIVERY_HOURS, new Date(order.createdAt)) : null;
    const show = Boolean(est) && D.lastDay(est) >= D.today();
    box.hidden = !show;
    box.innerHTML = show ? `${DocaComponents.icon('truck', 'icon-sm')}<span>Dự kiến nhận: <strong>${escapeHtml(D.format(est, new Date()))}</strong></span>` : '';
  }

  function renderProgress(order) {
    const steps = document.querySelectorAll('#progressSteps .step');
    const cancelled = order.statusCode === 'cancelled';
    const current = cancelled ? -1 : STEP_INDEX[order.statusCode];
    steps.forEach((step, i) => {
      step.classList.toggle('done', !cancelled && (i < current || order.statusCode === 'completed'));
      step.classList.toggle('active', !cancelled && i === current && order.statusCode !== 'completed');
    });
    document.getElementById('progressSteps').classList.toggle('is-cancelled', cancelled);
  }

  function renderQr(order) {
    const qrSection = document.getElementById('vietqrSection');
    const bank = Store.bankInfo;
    // Chỉ hiện QR khi khách chọn VietQR, đơn chưa thanh toán, chưa hủy và cửa hàng đã cấu hình tài khoản
    if (order.customer.paymentCode !== 'vietqr' || order.paymentStatus !== 'unpaid' || order.statusCode === 'cancelled' || !bank) {
      qrSection.style.display = 'none';
      return;
    }
    qrSection.style.display = 'grid';
    const query = new URLSearchParams({ amount: order.finalTotal, addInfo: order.orderId, accountName: bank.accountName });
    document.getElementById('vietqrImg').src =
      `https://img.vietqr.io/image/${encodeURIComponent(bank.bankId)}-${encodeURIComponent(bank.accountNo)}-compact2.png?${query}`;
    document.getElementById('qrBank').textContent = bank.bankId;
    document.getElementById('qrAccountName').textContent = bank.accountName;
    document.getElementById('qrAccountNo').textContent = bank.accountNo;
    document.getElementById('qrAmount').textContent = formatVND(order.finalTotal);
    document.getElementById('qrContent').textContent = order.orderId;
  }

  function displayOrder(order) {
    currentOrder = order;
    notFound.style.display = 'none';
    resultCard.style.display = 'block';

    document.getElementById('successBanner').style.display = isNewOrder ? 'block' : 'none';
    document.getElementById('resOrderCode').textContent = order.orderId;
    const statusEl = document.getElementById('resOrderStatus');
    statusEl.textContent = order.status;
    statusEl.classList.toggle('is-cancelled', order.statusCode === 'cancelled');
    statusEl.dataset.status = order.statusCode;

    renderProgress(order);
    renderQr(order);
    Store.configReady.then(() => renderEta(order));

    document.getElementById('resCustomerInfo').innerHTML =
      `<strong>${escapeHtml(order.customer.name)}</strong> • ${escapeHtml(order.customer.phone)}`;
    document.getElementById('resAddressInfo').textContent = order.customer.address;
    document.getElementById('resNoteInfo').textContent =
      order.deliveryNote ? `Ghi chú cho cửa hàng: "${order.deliveryNote}"` : '';

    document.getElementById('resItemsList').innerHTML = order.items.map(item => `
      <div class="res-line">
        <span>${escapeHtml(item.name)} (${escapeHtml(item.variantLabel)}${item.subscription ? ', giao định kỳ' : ''}) × ${item.quantity}</span>
        <strong>${formatVND(item.unitPrice * item.quantity)}</strong>
      </div>
    `).join('');

    document.getElementById('resCostLines').innerHTML =
      `<div class="res-line"><span>Tạm tính</span><span>${formatVND(order.subtotal)}</span></div>` +
      (order.discount > 0 ? `<div class="res-line"><span>Giảm giá (${escapeHtml(order.promoCode)})</span><span>-${formatVND(order.discount)}</span></div>` : '') +
      `<div class="res-line"><span>${escapeHtml(order.shippingLabel)}</span><span>${order.shippingFee === 0 ? 'Miễn phí' : formatVND(order.shippingFee)}</span></div>`;
    document.getElementById('resGrandTotal').textContent = formatVND(order.finalTotal);
    document.getElementById('resPaymentInfo').textContent =
      `${order.customer.paymentMethod} • ${order.paymentStatusLabel}`;

    document.getElementById('resHistory').innerHTML = order.history.map(h => `
      <li><strong>${escapeHtml(h.label)}</strong> <span>${escapeHtml(formatDateTime(h.at))}</span>${h.note ? ` — ${escapeHtml(h.note)}` : ''}</li>
    `).join('');

    document.getElementById('cancelRow').hidden = !order.canCancel;
  }

  function lookup(code, phone) {
    const btn = document.querySelector('#trackingSearchForm button[type="submit"]');
    btn.disabled = true;
    return Store.lookupOrder(code, phone).then(
      (order) => { btn.disabled = false; displayOrder(order); },
      (err) => { btn.disabled = false; showError(err.status === 404 ? null : err.message); }
    );
  }

  document.getElementById('trackingSearchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    lookup(codeInput.value.trim().toUpperCase(), phoneInput.value);
  });

  document.getElementById('cancelOrderBtn').addEventListener('click', () => {
    if (!currentOrder || !confirm(`Bạn chắc chắn muốn hủy đơn ${currentOrder.orderId}?`)) return;
    const btn = document.getElementById('cancelOrderBtn');
    btn.disabled = true;
    Store.cancelOrder(currentOrder.orderId, currentOrder.customer.phone).then(
      (order) => { btn.disabled = false; displayOrder(order); },
      (err) => { btn.disabled = false; DocaComponents.toast(err.message, { type: 'error', duration: 8000 }); }
    );
  });

  // Mở từ trang thanh toán hoặc từ danh sách đơn: ?code=...&phone=...
  const initialCode = params.get('code') || params.get('order');
  if (initialCode) {
    codeInput.value = initialCode;
    // Đơn đặt trên trình duyệt này đã có SĐT lưu sẵn
    const saved = Store.getOrders().find(o => o.orderId === initialCode);
    const phone = params.get('phone') || (saved && saved.customer.phone) || '';
    phoneInput.value = phone;
    Store.configReady.then(() => {
      if (phone) lookup(initialCode, phone);
      else phoneInput.focus();
    });
  }

  DocaAuth.ready.then((user) => {
    const hint = document.getElementById('trackingAccountHint');
    hint.hidden = false;
    hint.innerHTML = user
      ? 'Xem toàn bộ đơn của bạn ở trang <a href="account.html">Tài khoản</a>.'
      : 'Có tài khoản? <a href="login.html?next=%2Faccount.html">Đăng nhập</a> để xem tất cả đơn đã đặt.';
  });

  // ===== Đơn đã đặt trên trình duyệt này =====
  const localSection = document.getElementById('don-tren-may');
  const localList = document.getElementById('localOrdersList');
  const localActions = document.getElementById('localOrdersActions');
  let confirmClear = false;

  function renderLocalOrders() {
    const orders = Store.getOrders();
    localSection.hidden = orders.length === 0;
    if (!orders.length) return;
    localActions.innerHTML = confirmClear
      ? `<span class="local-orders-warn">Chỉ xóa danh sách trên trình duyệt này, đơn trên hệ thống vẫn còn.</span>
         <button type="button" class="btn btn-danger btn-sm" data-local="clear-yes">Xóa danh sách</button>
         <button type="button" class="btn btn-secondary btn-sm" data-local="clear-no">Giữ lại</button>`
      : '<button type="button" class="text-link" data-local="clear-ask">Xóa danh sách trên máy này</button>';
    localList.innerHTML = orders.map((o) => {
      const count = o.items.reduce((n, it) => n + it.quantity, 0);
      const names = o.items.slice(0, 2).map((it) => escapeHtml(it.name)).join(', ') + (o.items.length > 2 ? '…' : '');
      const tone = o.statusCode === 'cancelled' ? 'badge-danger' : (o.statusCode === 'completed' ? 'badge-brand' : 'badge-warning');
      return `
        <li class="local-order">
          <div class="local-order-main">
            <p><strong>${escapeHtml(o.orderId)}</strong> <span class="badge ${tone}">${escapeHtml(o.status)}</span></p>
            <p class="local-order-meta">${escapeHtml(formatDateTime(o.createdAt))} · ${count} món · ${names}</p>
          </div>
          <strong class="local-order-total">${formatVND(o.finalTotal)}</strong>
          <div class="local-order-actions">
            <a class="btn btn-secondary btn-sm" href="tracking.html?code=${encodeURIComponent(o.orderId)}">Xem đơn</a>
            <button type="button" class="btn btn-secondary btn-sm" data-reorder="${escapeHtml(o.orderId)}">Mua lại</button>
          </div>
        </li>`;
    }).join('');
  }

  localSection.addEventListener('click', (e) => {
    const action = e.target.closest('[data-local]');
    if (action) {
      const what = action.dataset.local;
      if (what === 'clear-yes') { Store.clearOrders(); confirmClear = false; }
      else confirmClear = what === 'clear-ask';
      renderLocalOrders();
      return;
    }
    const reorder = e.target.closest('[data-reorder]');
    if (reorder) {
      reorder.disabled = true;
      DocaCatalog.ready.then(() => {
        reorder.disabled = false;
        const res = Store.reorderToCart(reorder.dataset.reorder);
        if (res.message) DocaComponents.toast(res.message, { type: res.ok ? 'info' : 'error', duration: 8000 });
        if (res.ok) DocaComponents.openCart();
      }, () => {
        reorder.disabled = false;
        DocaComponents.toast('Chưa tải được danh sách món, bạn thử lại sau.', { type: 'error' });
      });
    }
  });

  renderLocalOrders();
  if (Store.getOrders().length) {
    DocaAuth.ready.then((user) => Store.syncOrders(Boolean(user))).then(renderLocalOrders, () => {});
  }
  if (location.hash === '#don-tren-may' && !localSection.hidden) localSection.scrollIntoView();
});
