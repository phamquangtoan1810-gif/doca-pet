/**
 * js/khau-phan.js — Trang tính khẩu phần. Công thức nằm ở portions.js (dùng chung với trang chi tiết).
 * Kết quả cập nhật ngay khi đổi ô nhập; món gợi ý lấy từ danh mục thật (DocaCatalog).
 */
(function () {
  'use strict';

  var C = DocaComponents;
  var Portions = window.DocaPortions;
  C.renderHeader('');
  C.renderFooter();
  C.bindProductCards();

  var form = document.getElementById('portionForm');
  var weight = document.getElementById('portionWeight');
  var errorEl = document.getElementById('portionError');
  var resultEl = document.getElementById('portionResult');
  var recsEl = document.getElementById('portionRecs');
  var catalogLoaded = false;

  function esc(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function species() {
    return form.querySelector('input[name="species"]:checked').value;
  }

  // Báo lỗi ngay tại ô cân nặng, không tự sửa số người dùng nhập
  function validWeight() {
    var value = parseFloat(String(weight.value).replace(',', '.'));
    var ok = Number.isFinite(value) && value >= 0.4 && value <= 80;
    weight.setAttribute('aria-invalid', ok ? 'false' : 'true');
    errorEl.hidden = ok;
    errorEl.textContent = ok ? '' : 'Cân nặng cần trong khoảng 0,4 đến 80 kg.';
    return ok ? value : null;
  }

  function render() {
    var kg = validWeight();
    if (kg === null) return;

    var res = Portions.calculate({
      species: species(),
      weightKg: kg,
      condition: document.getElementById('portionCondition').value,
      activity: document.getElementById('portionActivity').value,
      dietStyle: document.getElementById('portionDiet').value,
      concern: document.getElementById('portionConcern').value
    });

    var breakdown;
    if (res.dietStyle === 'mix') breakdown = res.pateGrams + ' g pate + ' + res.hatGrams + ' g hạt khô';
    else if (res.dietStyle === 'pate') breakdown = 'Khoảng ' + res.patePerMeal + ' g pate mỗi bữa';
    else breakdown = 'Khoảng ' + res.hatPerMeal + ' g hạt khô mỗi bữa';

    resultEl.innerHTML =
      '<p class="portion-for">' + esc(res.speciesLabel) + ' · ' + esc(String(res.weightKg).replace('.', ',')) + ' kg</p>' +
      '<h2 id="portionResultTitle">Khẩu phần gợi ý mỗi ngày</h2>' +
      '<dl class="portion-stats">' +
        '<div><dt>Tổng lượng ăn</dt><dd><strong>' + res.totalGrams + ' g</strong><span>' + esc(breakdown) + '</span></dd></div>' +
        '<div><dt>Số bữa</dt><dd><strong>' + res.mealsPerDay + ' bữa</strong><span>Khoảng ' + res.dailyKcal + ' kcal/ngày</span></dd></div>' +
        '<div><dt>Nước uống thêm</dt><dd><strong>~' + res.extraWaterMl + ' ml</strong><span>Đồ ăn đã có ~' + res.moistureFromFoodMl + ' / ' + res.waterTargetMl + ' ml</span></dd></div>' +
      '</dl>' +
      '<p><strong>Chia bữa:</strong> ' + esc(res.mealNote) + '</p>' +
      '<ul class="portion-tips">' + res.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
      '<p class="field-hint">Số gram tính theo mức năng lượng phổ biến: pate khoảng ' + Portions.kcal.pate + ' kcal, hạt khô khoảng ' + Portions.kcal.hat +
        ' kcal mỗi 100 g. Mỗi hãng một khác, nên ưu tiên bảng cho ăn in trên bao bì của món bạn mua.</p>';

    if (!catalogLoaded) return;
    recsEl.removeAttribute('aria-busy');
    recsEl.innerHTML = res.recommendations.length
      ? res.recommendations.map(function (p) { return C.productCard(p); }).join('')
      : '<p class="state-box">Chưa có món còn hàng khớp lựa chọn này. <a href="/collections.html">Xem toàn bộ sản phẩm</a>.</p>';
  }

  // Đổi loài: gợi ý cân nặng mặc định hợp lý nếu số đang nhập không hợp
  document.getElementById('portionSpecies').addEventListener('change', function () {
    var kg = parseFloat(weight.value);
    if (species() === 'meo' && kg > 10) weight.value = '4.2';
    if (species() === 'cho' && kg < 3) weight.value = '8';
  });

  document.getElementById('weightPresets').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-weight]');
    if (!btn) return;
    weight.value = btn.dataset.weight;
    render();
  });

  form.addEventListener('input', render);
  form.addEventListener('change', render);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    render();
    if (validWeight() === null) { weight.focus(); return; }
    resultEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  render();
  window.DocaCatalog.ready.then(function () {
    catalogLoaded = true;
    render();
  }, function () {
    recsEl.removeAttribute('aria-busy');
    recsEl.innerHTML = '<p class="state-box">Chưa tải được danh sách món. Khẩu phần ở trên vẫn dùng được.</p>';
  });
})();
