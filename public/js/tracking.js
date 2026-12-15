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

    renderProgress(order);
    renderQr(order);

    document.getElementById('resCustomerInfo').innerHTML =
      `<strong>${escapeHtml(order.customer.name)}</strong> • ${escapeHtml(order.customer.phone)}`;
    document.getElementById('resAddressInfo').textContent = order.customer.address;
    document.getElementById('resNoteInfo').textContent =
      order.deliveryNote ? `Ghi chú cho bếp: "${order.deliveryNote}"` : '';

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
      (err) => { btn.disabled = false; alert(err.message); }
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
});
