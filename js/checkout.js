// js/checkout.js — Trang thanh toán: đọc giỏ hàng, tính tiền và đặt hàng qua DocaStore
document.addEventListener('DOMContentLoaded', () => {
  const Store = window.DocaStore;
  const formatVND = Store.formatVND;

  // Nếu giỏ hàng trống, điều hướng về trang thực đơn
  if (Store.getCart().length === 0) {
    alert('Giỏ hàng của bé đang trống. Hãy chọn món trước nhé!');
    window.location.href = 'collections.html';
    return;
  }

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getShippingMethod() {
    const checked = document.querySelector('input[name="shipping"]:checked');
    return checked ? checked.value : 'standard';
  }

  // Hiện phí ship theo cấu hình chung trong store.js
  document.querySelectorAll('input[name="shipping"]').forEach(input => {
    const method = Store.SHIPPING_METHODS[input.value];
    if (!method) return;
    input.dataset.fee = method.fee;
    const priceLabel = input.closest('.radio-card').querySelector('.radio-card-price');
    if (priceLabel) priceLabel.textContent = formatVND(method.fee);
  });

  // Điền sẵn mã giảm giá khách đã áp dụng ở trang chủ (nếu có)
  const promoInput = document.getElementById('promoCodeInput');
  promoInput.value = Store.getMeta().promoCode;

  function renderSummary() {
    const cart = Store.getCart();
    const totals = Store.getTotals(getShippingMethod());

    document.getElementById('summaryItemCount').textContent = totals.totalCount;
    document.getElementById('summaryItemsList').innerHTML = cart.map(item => `
      <div class="summary-item">
        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}"
             onerror="this.onerror=null;this.src='${escapeHtml(item.fallbackImage)}'">
        <div class="summary-item-info">
          <strong>${escapeHtml(item.name)} × ${item.quantity}</strong>
          <span>${escapeHtml(item.variantLabel)}${item.subscription ? ' • Giao định kỳ' : ''}</span>
        </div>
        <strong>${formatVND(item.unitPrice * item.quantity)}</strong>
      </div>
    `).join('');

    const freeShipTip = document.getElementById('freeShipTip');
    if (totals.remainingForFreeShip === 0) {
      freeShipTip.innerHTML = '🎉 Đơn hàng đã được <strong>MIỄN PHÍ VẬN CHUYỂN</strong>!';
    } else {
      freeShipTip.innerHTML = `💡 Mua thêm <strong>${formatVND(totals.remainingForFreeShip)}</strong> để được miễn phí vận chuyển (đơn từ ${formatVND(totals.freeShipThreshold)})!`;
    }

    document.getElementById('subtotalDisplay').textContent = formatVND(totals.subtotal);
    document.getElementById('shippingDisplay').textContent =
      totals.shippingFee === 0 ? 'Miễn phí' : formatVND(totals.shippingFee);

    const discountRow = document.getElementById('discountRow');
    if (totals.discount > 0) {
      discountRow.style.display = 'flex';
      document.getElementById('discountDisplay').textContent = '-' + formatVND(totals.discount);
    } else {
      discountRow.style.display = 'none';
    }

    document.getElementById('grandTotalDisplay').textContent = formatVND(totals.finalTotal);
    document.getElementById('submitOrderTotal').textContent = formatVND(totals.finalTotal);
  }

  // Đổi phương thức giao hàng
  document.querySelectorAll('input[name="shipping"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      document.querySelectorAll('#shippingOptions .radio-card').forEach(c => c.classList.remove('active'));
      e.target.closest('.radio-card').classList.add('active');
      renderSummary();
    });
  });

  // Đổi phương thức thanh toán
  document.querySelectorAll('input[name="payment"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      e.target.closest('.radio-card-list').querySelectorAll('.radio-card').forEach(c => c.classList.remove('active'));
      e.target.closest('.radio-card').classList.add('active');
    });
  });

  // Áp mã giảm giá (danh sách mã nằm trong store.js)
  document.getElementById('applyPromoBtn').addEventListener('click', () => {
    const result = Store.applyPromoCode(promoInput.value);
    const msgEl = document.getElementById('promoMessage');
    msgEl.style.color = result.ok ? '#2D4A3E' : '#C86D51';
    msgEl.textContent = (result.ok ? '✓ ' : '✕ ') + result.message;
    renderSummary();
  });

  // Đặt hàng
  document.getElementById('checkoutForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const citySelect = document.getElementById('custCity');

    const result = Store.placeOrder({
      name: document.getElementById('custName').value,
      phone: document.getElementById('custPhone').value,
      address: document.getElementById('custAddress').value,
      district: document.getElementById('custDistrict').value,
      city: citySelect.options[citySelect.selectedIndex].text,
      deliveryNote: document.getElementById('petNote').value,
      paymentMethod: document.querySelector('input[name="payment"]:checked').value,
      shippingMethod: getShippingMethod()
    });

    if (!result.ok) {
      alert(result.message);
      return;
    }

    // Chuyển sang trang xác nhận & hiển thị VietQR
    window.location.href = `tracking.html?order=${encodeURIComponent(result.order.orderId)}&new=1`;
  });

  renderSummary();
});
