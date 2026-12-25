/**
 * Ô chọn Tỉnh/Thành phố và Phường/Xã theo danh mục hành chính hai cấp (hiệu lực từ 01/07/2025:
 * 34 tỉnh/thành, 3.321 phường, xã, đặc khu; không còn cấp quận/huyện).
 *
 * Dữ liệu: /assets/data/dia-gioi-hanh-chinh.json, tải một lần rồi dùng chung.
 * Cột trong CSDL giữ nguyên: city = tỉnh/thành, district = phường/xã (tên cột cũ).
 *
 * Địa chỉ đã lưu theo kiểu cũ (vd "Quận 1") không có trong danh mục thì vẫn hiện, ghi "(địa chỉ cũ)",
 * để đơn và sổ địa chỉ cũ không mất. Không tải được dữ liệu thì đổi ô chọn về ô nhập tay.
 *
 *   const picker = DocaAddress.attach(selectTinh, selectXa);   // selectXa có thể bỏ (trang đại lý)
 *   picker.set('TP. Hồ Chí Minh', 'Phường Bến Thành');
 */
(function (root) {
  'use strict';

  var DATA_URL = '/assets/data/dia-gioi-hanh-chinh.json';
  var TYPES = ['Phường', 'Xã', 'Đặc khu'];
  var dataPromise = null;

  function load() {
    if (!dataPromise) {
      dataPromise = fetch(DATA_URL).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      });
      dataPromise.catch(function () { dataPromise = null; });
    }
    return dataPromise;
  }

  /** Khóa so khớp: bỏ dấu, chữ thường, bỏ "TP."/"Thành phố"/"Tỉnh" ở đầu, bỏ ký tự không phải chữ số */
  function key(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase()
      .replace(/^\s*(thanh pho|tp\.?|tinh)\s*/, '').replace(/[^a-z0-9]/g, '');
  }

  function wardType(name) {
    for (var i = 0; i < TYPES.length; i++) {
      if (name.indexOf(TYPES[i] + ' ') === 0) return i;
    }
    return -1;
  }

  function option(value, text) {
    var o = document.createElement('option');
    o.value = value;
    o.textContent = text;
    return o;
  }

  /** Đổi ô chọn thành ô nhập tay, giữ id, name, nhãn lỗi, autocomplete, required */
  function toTextInput(select, value) {
    var input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 80;
    ['id', 'name', 'autocomplete', 'aria-describedby'].forEach(function (a) {
      if (select.hasAttribute(a)) input.setAttribute(a, select.getAttribute(a));
    });
    input.required = select.required;
    input.value = value || '';
    select.replaceWith(input);
    return input;
  }

  function attach(citySel, wardSel) {
    var data = null;
    var failed = false;
    var pending = { city: citySel.getAttribute('data-default') || '', ward: '' };

    function findCity(value) {
      var k = key(value);
      if (!k) return null;
      for (var i = 0; i < data.tinh.length; i++) {
        if (key(data.tinh[i][0]) === k) return data.tinh[i];
      }
      return null;
    }

    function fillCities(value) {
      var found = findCity(value);
      citySel.innerHTML = '';
      citySel.appendChild(option('', 'Chọn tỉnh / thành phố'));
      if (value && !found) citySel.appendChild(option(value, value + ' (địa chỉ cũ)'));
      data.tinh.forEach(function (t) { citySel.appendChild(option(t[0], t[0])); });
      citySel.value = found ? found[0] : (value || '');
    }

    function fillWards(value) {
      if (!wardSel) return;
      var city = findCity(citySel.value);
      wardSel.innerHTML = '';
      if (!city) {
        // Chưa chọn tỉnh, hoặc tỉnh theo địa chỉ cũ: chỉ giữ phường/xã đã lưu (nếu có)
        wardSel.appendChild(option('', citySel.value ? 'Chọn phường / xã' : 'Chọn tỉnh / thành phố trước'));
        if (value) wardSel.appendChild(option(value, value + ' (địa chỉ cũ)'));
        wardSel.value = value || '';
        wardSel.disabled = !value;
        return;
      }
      wardSel.disabled = false;
      wardSel.appendChild(option('', 'Chọn phường / xã'));
      var k = key(value);
      var match = '';
      var groups = TYPES.map(function (t) {
        var g = document.createElement('optgroup');
        g.label = t;
        return g;
      });
      city[1].forEach(function (name) {
        var t = wardType(name);
        if (k && (key(name) === k || key(name.slice(TYPES[t].length + 1)) === k)) match = name;
        groups[t].appendChild(option(name, name.slice(TYPES[t].length + 1)));
      });
      if (value && !match) wardSel.appendChild(option(value, value + ' (địa chỉ cũ)'));
      groups.forEach(function (g) { if (g.children.length) wardSel.appendChild(g); });
      wardSel.value = match || value || '';
    }

    function set(city, ward) {
      pending = { city: city || '', ward: ward || '' };
      if (failed) {
        document.getElementById(citySel.id).value = pending.city;
        if (wardSel) document.getElementById(wardSel.id).value = pending.ward;
        return;
      }
      if (!data) return;
      fillCities(pending.city);
      fillWards(pending.ward);
    }

    citySel.addEventListener('change', function () { fillWards(''); });
    if (wardSel) wardSel.disabled = true;

    var ready = load().then(function (d) {
      data = d;
      set(pending.city, pending.ward);
    }, function () {
      failed = true;
      citySel = toTextInput(citySel, pending.city);
      if (wardSel) wardSel = toTextInput(wardSel, pending.ward);
    });

    return { set: set, ready: ready };
  }

  root.DocaAddress = { attach: attach, load: load, key: key };
})(window);
