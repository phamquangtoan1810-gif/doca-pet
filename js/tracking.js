// js/tracking.js — Tra cứu đơn theo mã đơn hoặc SĐT (đơn lưu chung qua DocaStore)
document.addEventListener('DOMContentLoaded', () => {
  DocaComponents.renderHeader('tracking');
  DocaComponents.renderFooter();

  const Store = window.DocaStore;
  const formatVND = Store.formatVND;
  const params = new URLSearchParams(window.location.search);
  const initialOrderCode = params.get('order');
  const isNewOrder = params.get('new') === '1';

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function displayOrder(order) {
    const resultCard = document.getElementById('orderResultCard');
    const notFound = document.getElementById('trackingNotFound');

    if (!order) {
      resultCard.style.display = 'none';
      notFound.style.display = 'block';
      return;
    }

    notFound.style.display = 'none';
    resultCard.style.display = 'block';

    document.getElementById('successBanner').style.display = isNewOrder ? 'block' : 'none';
    document.getElementById('resOrderCode').textContent = order.orderId;
    document.getElementById('resOrderStatus').textContent = order.status;

    // Nếu thanh toán VietQR, tạo ảnh mã QR động từ VietQR API
    const qrSection = document.getElementById('vietqrSection');
    if (order.customer.paymentCode === 'vietqr') {
      qrSection.style.display = 'grid';
      const amount = order.finalTotal;
      const addInfo = encodeURIComponent(order.orderId);
      const accountName = encodeURIComponent('PHAM QUANG TOAN');
      document.getElementById('vietqrImg').src =
        `https://img.vietqr.io/image/MB-0909123456-compact2.png?amount=${amount}&addInfo=${addInfo}&accountName=${accountName}`;
      document.getElementById('qrAmount').textContent = formatVND(amount);
      document.getElementById('qrContent').textContent = order.orderId;
    } else {
      qrSection.style.display = 'none';
    }

    document.getElementById('resCustomerInfo').innerHTML =
      `<strong>${escapeHtml(order.customer.name)}</strong> • ${escapeHtml(order.customer.phone)}`;
    document.getElementById('resAddressInfo').textContent = order.customer.address;
    document.getElementById('resNoteInfo').textContent =
      order.deliveryNote ? `Ghi chú bếp: "${order.deliveryNote}"` : '';

    document.getElementById('resItemsList').innerHTML = order.items.map(item => `
      <div style="display:flex; justify-content:space-between; margin-bottom:6px; font-size:0.9rem;">
        <span>${escapeHtml(item.name)} (${escapeHtml(item.variantLabel)}${item.subscription ? ', giao định kỳ' : ''}) × ${item.quantity}</span>
        <strong>${formatVND(item.unitPrice * item.quantity)}</strong>
      </div>
    `).join('');

    document.getElementById('resGrandTotal').textContent = formatVND(order.finalTotal);
  }

  // Tự động hiển thị nếu vừa đặt hàng xong
  if (initialOrderCode) {
    document.getElementById('trackingQueryInput').value = initialOrderCode;
    displayOrder(Store.findOrder(initialOrderCode));
  }

  // Tìm đơn bằng mã đơn hoặc SĐT
  document.getElementById('trackingSearchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    displayOrder(Store.findOrder(document.getElementById('trackingQueryInput').value));
  });
});
