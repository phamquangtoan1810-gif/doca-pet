/**
 * js/dealer.js — Trang Đăng ký đại lý.
 * - "Hàng có thể nhập": số món theo danh mục, lấy từ DocaCatalog (dữ liệu thật đang bán)
 * - Gửi form tới POST /api/dealers
 */
(function () {
  'use strict';
  const C = DocaComponents;
  const esc = docaEscape;

  // Ô chọn tỉnh/thành theo danh mục hành chính mới (public/js/address-picker.js)
  DocaAddress.attach(document.getElementById('dlProvince'));

  // ----- Hàng có thể nhập -----
  const goods = document.getElementById('dealerGoods');
  DocaCatalog.ready.then(() => {
    const counts = {};
    DocaCatalog.products.forEach((p) => { counts[p.category] = (counts[p.category] || 0) + 1; });
    const cats = (DocaCatalog.categories || []).filter((c) => counts[c.slug]);
    const row = (href, name, n) =>
      `<li><a href="${esc(href)}"><span>${esc(name)}</span><small>${n} sản phẩm</small></a></li>`;
    const food = cats.filter((c) => c.isFood !== false);
    const gear = C.groupCategories(cats.filter((c) => c.isFood === false));
    goods.innerHTML =
      `<div><h3>Thức ăn</h3><ul>${food.map((c) => row('/collections.html?category=' + encodeURIComponent(c.slug), c.name, counts[c.slug])).join('')}</ul></div>` +
      (gear.length ? `<div><h3>Đồ dùng</h3><ul>${gear.map((g) => row(C.categoriesHref(g.items), g.name,
        g.items.reduce((n, c) => n + counts[c.slug], 0))).join('')}</ul></div>` : '');
    goods.removeAttribute('aria-busy');
  }, () => {
    goods.innerHTML = '<p class="field-hint">Chưa tải được danh mục. Bạn xem ở trang <a href="/collections.html">Sản phẩm</a>.</p>';
    goods.removeAttribute('aria-busy');
  });

  // ----- Form -----
  const form = document.getElementById('dealerForm');
  const msg = document.getElementById('dealerMsg');
  function setMessage(ok, text) {
    msg.className = ok ? 'form-ok' : 'form-error';
    msg.textContent = text;
    msg.hidden = false;
  }

  // Đã đăng nhập thì điền sẵn tên, SĐT, email
  DocaAuth.ready.then((user) => {
    if (!user) return;
    const set = (id, v) => { const el = document.getElementById(id); if (!el.value && v) el.value = v; };
    set('dlName', user.fullName); set('dlPhone', user.phone); set('dlEmail', user.email);
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = (name) => (form.elements[name].value || '').trim();
    const data = {
      shopName: val('shopName'),
      contactName: val('contactName'),
      phone: val('phone'),
      email: val('email'),
      province: val('province'),
      businessType: form.elements.businessType.value,
      interests: [...form.querySelectorAll('input[name="interests"]:checked')].map((x) => x.value),
      license: (form.querySelector('input[name="license"]:checked') || {}).value,
      note: val('note')
    };
    // Báo lỗi ngay ở trình duyệt cho nhanh; máy chủ vẫn kiểm tra lại
    const missing = [
      [!data.shopName, 'dlShop', 'tên cửa hàng'], [!data.contactName, 'dlName', 'người liên hệ'],
      [!data.phone, 'dlPhone', 'số điện thoại'], [!data.province, 'dlProvince', 'tỉnh/thành'],
      [!data.businessType, 'dlType', 'loại hình kinh doanh']
    ].find(([bad]) => bad);
    if (missing) {
      setMessage(false, `Vui lòng nhập ${missing[2]}.`);
      document.getElementById(missing[1]).focus();
      return;
    }
    if (!data.interests.length) { setMessage(false, 'Vui lòng chọn ít nhất một nhóm hàng muốn nhập.'); return; }

    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    DocaApi.post('/api/dealers', data).then((res) => {
      btn.disabled = false;
      form.reset();
      setMessage(true, res.message);
      msg.setAttribute('tabindex', '-1');
      msg.focus(); // đưa người dùng (và trình đọc màn hình) tới thông báo đã gửi
    }, (err) => {
      btn.disabled = false;
      setMessage(false, err.message);
    });
  });
})();
