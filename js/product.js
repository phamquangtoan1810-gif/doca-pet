// js/product.js — Trang chi tiết món: dữ liệu từ DocaCatalog, giỏ hàng qua DocaStore
document.addEventListener('DOMContentLoaded', () => {
  DocaComponents.renderHeader('collections');
  DocaComponents.renderFooter();

  const allProducts = (window.DocaCatalog && DocaCatalog.products) || [];
  const formatVND = DocaStore.formatVND;
  const params = new URLSearchParams(window.location.search);

  // Tìm món theo ?id=dp-001. Không có hoặc sai ID thì hiện món đầu tiên trong kho
  const product = DocaCatalog.getById(params.get('id')) || allProducts[0];
  if (!product) return;

  // Trạng thái chọn mua
  const selection = {
    variant: product.variants[0],
    isSubscription: false,
    qty: 1
  };

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Đổ dữ liệu món lên giao diện
  document.title = `${product.name} | DOCA PET`;
  document.getElementById('crumbName').textContent = product.name;
  document.getElementById('detailTitle').textContent = product.name;
  document.getElementById('detailSubtitle').textContent = product.shortDesc;

  const mainImg = document.getElementById('mainProductImg');
  mainImg.onerror = () => { mainImg.onerror = null; mainImg.src = product.fallbackImage; };
  mainImg.src = product.image;
  mainImg.alt = product.name;

  const petBadge = document.getElementById('detailPetBadge');
  if (product.species === 'meo') petBadge.textContent = '🐱 Dành riêng cho Mèo';
  else if (product.species === 'cho') petBadge.textContent = '🐶 Dành riêng cho Cún';
  else petBadge.textContent = '🐾 Phù hợp cả Cún & Mèo';

  document.getElementById('detailFullIngredients').textContent = product.mainIngredients;

  // Bảng dinh dưỡng: điền theo thứ tự Đạm, Béo, Xơ, Độ ẩm, Năng lượng
  const nutritionCells = document.querySelectorAll('.guaranteed-analysis li strong');
  const n = product.nutrition;
  [n.protein, n.fat, n.fiber, n.moisture, `${n.kcalPer100g} kcal / 100g`].forEach((value, i) => {
    if (nutritionCells[i]) nutritionCells[i].textContent = value;
  });

  // Đơn giá theo khối lượng đang chọn, giảm 10% nếu giao định kỳ (quy tắc chung trong store.js)
  function updatePricing() {
    const basePrice = selection.variant.price;
    const unitPrice = selection.isSubscription ? DocaStore.getSubscriptionPrice(basePrice) : basePrice;

    document.getElementById('detailPrice').textContent = formatVND(unitPrice);
    document.getElementById('detailComparePrice').textContent =
      unitPrice < basePrice ? formatVND(basePrice) : '';
    document.getElementById('btnTotalPrice').textContent = formatVND(unitPrice * selection.qty);
  }

  // Nút chọn khối lượng lấy từ biến thể thật của món (300g/1kg/3kg, 150g/300g/1kg…)
  const weightOptions = document.getElementById('weightOptions');
  weightOptions.innerHTML = product.variants.map((v, i) => `
    <button type="button" class="variant-pill${i === 0 ? ' active' : ''}" data-index="${i}">
      ${escapeHtml(v.label)} · ${formatVND(v.price)}
    </button>
  `).join('');

  weightOptions.querySelectorAll('.variant-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      weightOptions.querySelectorAll('.variant-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selection.variant = product.variants[parseInt(btn.dataset.index, 10)];
      updatePricing();
    });
  });

  // Chọn mua lẻ / giao định kỳ
  document.querySelectorAll('input[name="purchaseType"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      selection.isSubscription = e.target.value === 'subscribe';
      document.getElementById('oneTimeCard').classList.toggle('active', !selection.isSubscription);
      document.getElementById('subscribeCard').classList.toggle('active', selection.isSubscription);
      updatePricing();
    });
  });

  // Tăng giảm số lượng
  const qtyInput = document.getElementById('qtyInput');
  document.getElementById('qtyMinus').addEventListener('click', () => {
    if (selection.qty > 1) {
      selection.qty--;
      qtyInput.value = selection.qty;
      updatePricing();
    }
  });
  document.getElementById('qtyPlus').addEventListener('click', () => {
    selection.qty++;
    qtyInput.value = selection.qty;
    updatePricing();
  });

  // Tính nhanh khẩu phần ăn theo cân nặng (g)
  const weightInput = document.getElementById('quickWeightInput');
  const portionResult = document.getElementById('quickPortionResult');
  function calcQuickPortion() {
    const kg = parseFloat(weightInput.value) || 0;
    // Công thức ước tính đồ ăn tươi: ~4% trọng lượng cơ thể mỗi ngày
    const grams = Math.round(kg * 40);
    portionResult.innerHTML = kg > 0
      ? `Khẩu phần gợi ý: <strong>~${grams}g / ngày</strong>`
      : `Nhập cân nặng của bé`;
  }
  weightInput.addEventListener('input', calcQuickPortion);
  calcQuickPortion();

  // Thêm vào giỏ hàng chung (cùng giỏ với trang chủ và trang thanh toán)
  document.getElementById('addToCartDetailBtn').addEventListener('click', () => {
    DocaStore.addItem(product, selection.variant.label, selection.qty, {
      subscription: selection.isSubscription
    });
    DocaComponents.updateCartCount();

    if (confirm(`Đã thêm "${product.name}" vào giỏ hàng!\nBạn có muốn tiến hành thanh toán ngay không?`)) {
      window.location.href = 'checkout.html';
    }
  });

  // Chuyển đổi Tabs thông tin
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    });
  });

  // Gợi ý 3 món cùng dòng, ưu tiên cùng loài
  const related = allProducts
    .filter(p => p.id !== product.id && p.category === product.category)
    .sort((a, b) => Number(b.species === product.species) - Number(a.species === product.species))
    .slice(0, 3);
  const relatedGrid = document.getElementById('relatedGrid');
  if (relatedGrid) {
    relatedGrid.innerHTML = related.map(item => `
      <article class="doca-card">
        <a href="product.html?id=${item.id}" class="doca-card-media">
          <img src="${item.image}" alt="${escapeHtml(item.name)}" loading="lazy"
               onerror="this.onerror=null;this.src='${item.fallbackImage}'">
        </a>
        <div class="doca-card-body">
          <h3 class="card-title"><a href="product.html?id=${item.id}">${escapeHtml(item.name)}</a></h3>
          <div class="card-footer">
            <div class="card-price">${formatVND(item.variants[0].price)}</div>
            <a href="product.html?id=${item.id}" class="btn-view-detail">Xem món</a>
          </div>
        </div>
      </article>
    `).join('');
  }

  updatePricing();
});
