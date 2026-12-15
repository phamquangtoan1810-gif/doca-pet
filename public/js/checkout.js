// js/checkout.js — Trang thanh toán: đọc giỏ hàng, hiển thị tạm tính và gửi đơn lên máy chủ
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

  // Hiện phí ship theo cấu hình lấy từ máy chủ
  function paintShippingFees() {
    document.querySelectorAll('input[name="shipping"]').forEach(input => {
      const method = Store.SHIPPING_METHODS[input.value];
      if (!method) return;
      input.dataset.fee = method.fee;
      const priceLabel = input.closest('.radio-card').querySelector('.radio-card-price');
      if (priceLabel) priceLabel.textContent = formatVND(method.fee);
    });
  }

  const promoInput = document.getElementById('promoCodeInput');
  const promoMsg = document.getElementById('promoMessage');
  promoInput.value = Store.getMeta().promoCode;

  // Ô báo lỗi khi đặt hàng (tạo bằng JS để không phải sửa HTML)
  const submitBtn = document.getElementById('placeOrderBtn');
  const errorBox = document.createElement('p');
  errorBox.className = 'checkout-error';
  errorBox.setAttribute('role', 'alert');
  errorBox.hidden = true;
  submitBtn.insertAdjacentElement('beforebegin', errorBox);

  function renderSummary() {
    const cart = Store.getCart();
    const totals = Store.getTotals(getShippingMethod());

    document.getElementById('summaryItemCount').textContent = totals.totalCount;
    document.getElementById('summaryItemsList').innerHTML = cart.map(item => `
      <div class="summary-item">
        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}"
             data-fallback="${escapeHtml(item.fallbackImage)}"
             onerror="this.onerror=null;this.src=this.dataset.fallback">
        <div class="summary-item-info">
          <strong>${escapeHtml(item.name)} × ${item.quantity}</strong>
          <span>${escapeHtml(item.variantLabel)}${item.subscription ? ' • Giao định kỳ' : ''}</span>
        </div>
        <strong>${formatVND(item.unitPrice * item.quantity)}</strong>
      </div>
    `).join('');

    const freeShipTip = document.getElementById('freeShipTip');
    if (totals.remainingForFreeShip === 0) {
      freeShipTip.innerHTML = '🎉 Đơn hàng đã được <strong>miễn phí vận chuyển</strong>!';
    } else {
      freeShipTip.innerHTML = `💡 Mua thêm <strong>${formatVND(totals.remainingForFreeShip)}</strong> để được miễn phí vận chuyển (đơn từ ${formatVND(totals.freeShipThreshold)}).`;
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
    if (totals.promoNotMet) {
      promoMsg.style.color = '#C86D51';
      promoMsg.textContent = `✕ Giỏ hàng chưa đủ điều kiện dùng mã ${totals.promoCode}.`;
    }

    document.getElementById('grandTotalDisplay').textContent = formatVND(totals.finalTotal);
    document.getElementById('submitOrderTotal').textContent = formatVND(totals.finalTotal);
  }

  document.querySelectorAll('input[name="shipping"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      document.querySelectorAll('#shippingOptions .radio-card').forEach(c => c.classList.remove('active'));
      e.target.closest('.radio-card').classList.add('active');
      renderSummary();
    });
  });

  document.querySelectorAll('input[name="payment"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      e.target.closest('.radio-card-list').querySelectorAll('.radio-card').forEach(c => c.classList.remove('active'));
      e.target.closest('.radio-card').classList.add('active');
    });
  });

  // Áp mã giảm giá: máy chủ kiểm tra mã
  const applyBtn = document.getElementById('applyPromoBtn');
  applyBtn.addEventListener('click', () => {
    applyBtn.disabled = true;
    Store.applyPromoCode(promoInput.value).then((result) => {
      applyBtn.disabled = false;
      promoMsg.style.color = result.ok ? '#2D4A3E' : '#C86D51';
      promoMsg.textContent = (result.ok ? '✓ ' : '✕ ') + result.message;
      renderSummary();
    });
  });

  // Đặt hàng
  document.getElementById('checkoutForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const citySelect = document.getElementById('custCity');

    submitBtn.disabled = true;
    errorBox.hidden = true;
    const oldLabel = submitBtn.innerHTML;
    submitBtn.textContent = 'Đang gửi đơn...';

    Store.placeOrder({
      name: document.getElementById('custName').value,
      phone: document.getElementById('custPhone').value,
      address: document.getElementById('custAddress').value,
      district: document.getElementById('custDistrict').value,
      city: citySelect.options[citySelect.selectedIndex].text.replace(/\s*\(.*\)\s*$/, ''),
      deliveryNote: document.getElementById('petNote').value,
      paymentMethod: document.querySelector('input[name="payment"]:checked').value,
      shippingMethod: getShippingMethod()
    }).then((result) => {
      if (!result.ok) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = oldLabel;
        errorBox.textContent = result.message;
        errorBox.hidden = false;
        errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      // Trang theo dõi cần mã đơn + SĐT để tải đơn từ máy chủ
      const ord = result.order;
      window.location.href = `tracking.html?code=${encodeURIComponent(ord.orderId)}&phone=${encodeURIComponent(ord.customer.phone)}&new=1`;
    });
  });

  // Điền sẵn thông tin nếu khách đã đăng nhập (chỉ điền ô còn trống)
  DocaAuth.ready.then((user) => {
    if (!user) return;
    const fill = (id, value) => {
      const el = document.getElementById(id);
      if (el && !el.value && value) el.value = value;
    };
    fill('custName', user.fullName);
    fill('custPhone', user.phone);
    fill('custAddress', user.address);
  });

  // Cập nhật giá trong giỏ theo danh mục mới nhất, rồi vẽ lại
  Store.configReady.then(() => { paintShippingFees(); renderSummary(); });
  DocaCatalog.ready.then(() => {
    const removed = Store.syncCartWithCatalog(DocaCatalog);
    if (removed.length) {
      errorBox.textContent = 'Đã bỏ khỏi giỏ các món ngừng bán: ' + removed.join(', ');
      errorBox.hidden = false;
    }
    if (!Store.getCart().length) {
      window.location.href = 'collections.html';
      return;
    }
    renderSummary();
  }, () => { /* lỗi mạng: vẫn hiển thị giỏ đã lưu, lỗi sẽ báo khi bấm đặt hàng */ });

  paintShippingFees();
  renderSummary();
});
