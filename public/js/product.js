// js/product.js — Trang chi tiết món: dữ liệu từ API (DocaCatalog), giỏ hàng qua DocaStore
document.addEventListener('DOMContentLoaded', () => {
  DocaComponents.renderHeader('collections');
  DocaComponents.renderFooter();

  const formatVND = DocaStore.formatVND;
  const params = new URLSearchParams(window.location.search);

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function showMessage(html) {
    document.getElementById('productDetailContainer').innerHTML =
      `<div class="detail-message">${html}</div>`;
    document.querySelectorAll('.product-tabs-section, .related-products').forEach(el => { el.hidden = true; });
  }

  // Chạy các phần dùng chung (tab, tính khẩu phần) ngay, phần dữ liệu món chờ API
  bindTabs();
  bindQuickPortion();

  DocaCatalog.ready.then(() => {
    const product = DocaCatalog.getById(params.get('id'));
    if (!product) {
      showMessage('<h1>Không tìm thấy sản phẩm</h1><p>Món này có thể đã ngừng bán hoặc đường dẫn bị sai.</p>' +
        '<p><a class="btn-primary" href="collections.html">Xem thực đơn</a></p>');
      return;
    }
    renderProduct(product);
  }, (err) => {
    showMessage(`<h1>Chưa tải được sản phẩm</h1><p>${escapeHtml(err.message)}</p>` +
      '<p><button type="button" class="btn-primary" onclick="location.reload()">Tải lại</button></p>');
  });

  function renderProduct(product) {
    // Mặc định chọn quy cách đầu tiên còn hàng
    const selection = {
      variant: product.variants.find(v => v.stock > 0) || product.variants[0],
      isSubscription: false,
      qty: 1
    };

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

    // Bảng dinh dưỡng chỉ có ở đồ ăn; phụ kiện thì ẩn bảng và phần khẩu phần, giao định kỳ
    const analysis = document.querySelector('.guaranteed-analysis');
    const n = product.nutrition;
    if (n) {
      const cells = analysis.querySelectorAll('li strong');
      [n.protein, n.fat, n.fiber, n.moisture, `${n.kcalPer100g} kcal / 100g`].forEach((value, i) => {
        if (cells[i]) cells[i].textContent = value;
      });
    } else {
      analysis.hidden = true;
      document.querySelectorAll('.inline-portion-box, .no-nasties').forEach(el => { el.hidden = true; });
      document.querySelector('.tab-btn[data-tab="ingredients"]').textContent = 'Mô tả sản phẩm';
    }
    if (!product.isFood) {
      // Giao định kỳ chỉ áp dụng cho đồ ăn
      const typeBlock = document.querySelector('input[name="purchaseType"]').closest('.option-block');
      if (typeBlock) typeBlock.hidden = true;
    }

    // Tab hướng dẫn: dùng nội dung bảo quản / cho ăn riêng của món nếu có
    if (product.storageDetail || product.firstFeeding) {
      const guide = document.querySelector('#tab-feeding .guide-list');
      guide.innerHTML =
        (product.firstFeeding ? `<li><strong>${product.isFood ? 'Cho ăn lần đầu' : 'Cách dùng'}:</strong> ${escapeHtml(product.firstFeeding)}</li>` : '') +
        (product.storageDetail ? `<li><strong>Bảo quản:</strong> ${escapeHtml(product.storageDetail)}</li>` : '');
    }
    if (product.isSample) {
      document.getElementById('detailSubtitle').insertAdjacentHTML('afterend',
        '<p class="sample-note">Đây là sản phẩm mẫu, thêm vào để thử chức năng quản lý nhiều danh mục.</p>');
    }

    // Dòng báo tồn kho ngay dưới nút chọn quy cách
    const weightOptions = document.getElementById('weightOptions');
    let stockNote = document.getElementById('stockNote');
    if (!stockNote) {
      stockNote = document.createElement('p');
      stockNote.id = 'stockNote';
      stockNote.className = 'stock-note';
      weightOptions.insertAdjacentElement('afterend', stockNote);
    }

    const addBtn = document.getElementById('addToCartDetailBtn');
    const qtyInput = document.getElementById('qtyInput');

    function updatePricing() {
      const basePrice = selection.variant.price;
      const unitPrice = selection.isSubscription ? DocaStore.getSubscriptionPrice(basePrice) : basePrice;
      const stock = selection.variant.stock;

      document.getElementById('detailPrice').textContent = formatVND(unitPrice);
      document.getElementById('detailComparePrice').textContent = unitPrice < basePrice ? formatVND(basePrice) : '';
      document.getElementById('btnTotalPrice').textContent = formatVND(unitPrice * selection.qty);

      stockNote.textContent = stock <= 0 ? 'Quy cách này đang tạm hết hàng.'
        : (stock <= 10 ? `Chỉ còn ${stock} sản phẩm.` : 'Còn hàng.');
      stockNote.classList.toggle('is-out', stock <= 0);
      addBtn.disabled = stock <= 0;
      qtyInput.max = Math.max(1, stock);
    }

    weightOptions.innerHTML = product.variants.map((v, i) => `
      <button type="button" class="variant-pill${v === selection.variant ? ' active' : ''}${v.stock <= 0 ? ' is-out' : ''}" data-index="${i}">
        ${escapeHtml(v.label)} · ${formatVND(v.price)}${v.stock <= 0 ? ' (hết)' : ''}
      </button>
    `).join('');

    weightOptions.querySelectorAll('.variant-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        weightOptions.querySelectorAll('.variant-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selection.variant = product.variants[parseInt(btn.dataset.index, 10)];
        selection.qty = Math.min(selection.qty, Math.max(1, selection.variant.stock));
        qtyInput.value = selection.qty;
        updatePricing();
      });
    });

    document.querySelectorAll('input[name="purchaseType"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        selection.isSubscription = e.target.value === 'subscribe';
        document.getElementById('oneTimeCard').classList.toggle('active', !selection.isSubscription);
        document.getElementById('subscribeCard').classList.toggle('active', selection.isSubscription);
        updatePricing();
      });
    });

    document.getElementById('qtyMinus').addEventListener('click', () => {
      if (selection.qty > 1) {
        selection.qty--;
        qtyInput.value = selection.qty;
        updatePricing();
      }
    });
    document.getElementById('qtyPlus').addEventListener('click', () => {
      if (selection.qty < selection.variant.stock) {
        selection.qty++;
        qtyInput.value = selection.qty;
        updatePricing();
      }
    });

    addBtn.addEventListener('click', () => {
      const res = DocaStore.addItem(product, selection.variant.label, selection.qty, {
        subscription: selection.isSubscription
      });
      if (!res.ok) {
        alert(res.message);
        return;
      }
      DocaComponents.updateCartCount();
      if (confirm(`Đã thêm "${product.name}" vào giỏ hàng!\nBạn có muốn tiến hành thanh toán ngay không?`)) {
        window.location.href = 'checkout.html';
      }
    });

    // Gợi ý 3 món cùng dòng, ưu tiên cùng loài
    const related = DocaCatalog.products
      .filter(p => p.id !== product.id && p.category === product.category)
      .sort((a, b) => Number(b.species === product.species) - Number(a.species === product.species))
      .slice(0, 3);
    const relatedGrid = document.getElementById('relatedGrid');
    if (relatedGrid) {
      relatedGrid.innerHTML = related.map(item => `
        <article class="doca-card">
          <a href="product.html?id=${encodeURIComponent(item.id)}" class="doca-card-media">
            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy"
                 data-fallback="${escapeHtml(item.fallbackImage)}"
                 onerror="this.onerror=null;this.src=this.dataset.fallback">
          </a>
          <div class="doca-card-body">
            <h3 class="card-title"><a href="product.html?id=${encodeURIComponent(item.id)}">${escapeHtml(item.name)}</a></h3>
            <div class="card-footer">
              <div class="card-price">${formatVND(item.variants[0].price)}</div>
              <a href="product.html?id=${encodeURIComponent(item.id)}" class="btn-view-detail">Xem món</a>
            </div>
          </div>
        </article>
      `).join('');
    }

    updatePricing();
  }

  function bindTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
      });
    });
  }

  // Tính nhanh khẩu phần ăn theo cân nặng (g)
  function bindQuickPortion() {
    const weightInput = document.getElementById('quickWeightInput');
    const portionResult = document.getElementById('quickPortionResult');
    function calcQuickPortion() {
      const kg = parseFloat(weightInput.value) || 0;
      // Ước tính đồ ăn tươi: khoảng 4% trọng lượng cơ thể mỗi ngày
      const grams = Math.round(kg * 40);
      portionResult.innerHTML = kg > 0
        ? `Khẩu phần gợi ý: <strong>~${grams}g / ngày</strong>`
        : 'Nhập cân nặng của bé';
    }
    weightInput.addEventListener('input', calcQuickPortion);
    calcQuickPortion();
  }
});
