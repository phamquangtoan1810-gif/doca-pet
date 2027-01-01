/**
 * Các kịch bản kiểm thử giao diện, chạy lần lượt theo thứ tự trong mảng cuối file.
 * Mỗi kịch bản nhận ctx: { b (Browser), check, shot, sleep, admin, state }.
 * state dùng để truyền dữ liệu giữa các kịch bản (ví dụ mã đơn vừa đặt).
 */
'use strict';

const state = {};

/**
 * Giữ phản hồi API trong trang cho tới khi bước kiểm thử thả ra, để tái hiện "phản hồi về muộn" một cách chắc chắn
 * (không chờ theo thời gian). Giữ ở tầng fetch vì trang quản trị đã chép sẵn các hàm của DocaApi lúc tải.
 * Bộ đếm pending chỉ giảm sau khi các xử lý nối tiếp (vẽ lại, gọi API tiếp) đã chạy xong.
 */
async function holdApi(b, method, pattern) {
  await b.evaluate(`(() => {
    const origFetch = window.fetch;
    const re = new RegExp(${JSON.stringify(pattern)});
    const net = window.__net = { pending: 0, held: [], restore: () => { window.fetch = origFetch; } };
    const settle = () => setTimeout(() => { net.pending -= 1; }, 0);
    window.fetch = function (url, opts) {
      const u = String(url);
      if (!u.includes('/api/')) return origFetch.apply(this, arguments);
      net.pending += 1;
      const run = () => origFetch(url, opts).then(
        (res) => res.text().then((text) => ({ ok: res.ok, status: res.status, text: () => { settle(); return Promise.resolve(text); } })),
        (err) => { settle(); throw err; });
      const m = ((opts && opts.method) || 'GET').toUpperCase();
      if (m === ${JSON.stringify(method)} && re.test(u)) return new Promise((resolve, reject) => net.held.push(() => run().then(resolve, reject)));
      return run();
    };
  })()`);
}
/** Thả mọi phản hồi đang giữ rồi chờ tới khi trang không còn yêu cầu API nào đang xử lý */
async function releaseApi(b) {
  await b.evaluate('window.__net.held.splice(0).forEach((go) => go())');
  await b.waitFor('window.__net.pending === 0 && window.__net.held.length === 0');
}
async function restoreApi(b) {
  await b.evaluate('window.__net && window.__net.restore()');
}

async function homepage({ b, check, shot }) {
  await b.go('/index.html', 'trang chủ');
  await check('Trang chủ: danh mục lấy từ CSDL, gợi ý của cửa hàng, một thẻ h1', async () => {
    await b.waitFor('document.querySelectorAll("#homeCategories .cat-tile").length > 0 && document.querySelectorAll("#homePicks .p-card").length > 0');
    const tiles = await b.evaluate('document.querySelectorAll("#homeCategories .cat-tile").length');
    const picks = await b.evaluate('document.querySelectorAll("#homePicks .p-card").length');
    const h1 = await b.evaluate('document.querySelectorAll("h1").length');
    if (tiles !== 7 || picks > 8 || h1 !== 1) throw new Error(`danh mục ${tiles}, gợi ý ${picks}, h1 ${h1}`);
    return `${tiles} danh mục, ${picks} món gợi ý`;
  });
  await check('Trang chủ: khu "Đang giảm giá" ẩn khi chưa món nào có giá so sánh', async () => {
    if (!await b.evaluate('document.getElementById("homeSaleSection").hidden')) throw new Error('khu giảm giá vẫn hiện');
    const ship = await b.evaluate('document.querySelector("[data-policy=shipping]").textContent');
    return 'chính sách: ' + ship;
  });
  await shot('01-trang-chu-1440', { fullPage: true });
  await check('Tìm "ca hoi" không dấu ở header ra kết quả trên trang thực đơn', async () => {
    await b.evaluate('document.getElementById("headerSearchInput").value = "ca hoi"; document.getElementById("headerSearch").requestSubmit()');
    await b.waitFor('location.pathname.endsWith("collections.html") && !!document.querySelector("#activeFilters [data-remove=q]") && Number(document.getElementById("productCount").textContent) > 0');
    const n = await b.evaluate('document.getElementById("productCount").textContent');
    await b.evaluate('document.querySelector("#activeFilters [data-remove=q]").click()');
    await b.waitFor('!document.querySelector("#activeFilters [data-remove=q]") && Number(document.getElementById("productCount").textContent) > ' + n);
    return n + ' món khớp, bỏ tìm thì hiện lại toàn bộ';
  });
  await check('Đường dẫn cũ index.html#khau-phan chuyển sang trang mới', async () => {
    await b.go('/index.html#khau-phan', 'hash cũ');
    await b.waitFor('location.pathname === "/khau-phan.html"');
    return 'chuyển tới /khau-phan.html';
  });
}

// Hiệu ứng (js/motion.js): chỉ bật khi máy cho phép chuyển động; các kịch bản khác chạy ở chế độ giảm chuyển động
async function motionEffects({ b, check, shot, sleep, db }) {
  await check('Hiệu ứng: bật khi máy cho phép chuyển động, thẻ hiện dần khi cuộn tới', async () => {
    await b.motion(true);
    await b.go('/index.html', 'hiệu ứng');
    await b.waitFor('document.documentElement.classList.contains("mo-on") && document.querySelectorAll("#gearRail .p-card").length > 0');
    const hiddenBefore = await b.evaluate('document.querySelectorAll("#gearRail .p-card.mo-reveal:not(.is-in)").length');
    await b.evaluate('document.getElementById("homeGearSection").scrollIntoView({ block: "center" })');
    await b.waitFor('[...document.querySelectorAll("#gearRail .p-card")].slice(0, 3).every((c) => getComputedStyle(c).opacity === "1")', 4000);
    const bar = await b.evaluate('getComputedStyle(document.querySelector(".mo-progress")).transform');
    if (!hiddenBefore) throw new Error('thẻ dưới màn hình không được ẩn chờ hiện dần');
    if (bar === 'none' || bar.startsWith('matrix(0,')) throw new Error('thanh tiến độ không chạy: ' + bar);
    return `${hiddenBefore} thẻ chờ hiện, cuộn tới thì hiện đủ; thanh tiến độ chạy`;
  });
  await shot('05b-hieu-ung-do-dung');
  await check('Hiệu ứng: ảnh bay vào giỏ, rồi mở ngăn kéo giỏ hàng', async () => {
    await b.evaluate('localStorage.clear()');
    await b.evaluate('document.querySelector("#gearRail [data-card-add]").click()');
    await b.waitFor('!!document.querySelector(".mo-fly")', 1500);
    await b.waitFor('!document.querySelector(".mo-fly") && document.getElementById("cartDrawer").classList.contains("is-open") && document.querySelectorAll("#cartDrawer .cart-line").length === 1', 4000);
    await b.evaluate('document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))');
    return 'ảnh bay, ngăn kéo mở với 1 dòng';
  });
  await check('Dải chữ chạy có nút tạm dừng', async () => {
    await b.evaluate('window.scrollTo(0, 0); document.querySelector("[data-marquee-toggle]").click()');
    const state = await b.evaluate('[document.querySelector("[data-marquee-toggle]").getAttribute("aria-pressed"), getComputedStyle(document.querySelector(".marquee-track")).animationPlayState].join(" ")');
    if (state !== 'true paused') throw new Error(state);
    return 'bấm nút: dừng';
  });
  await check('Menu "Đồ dùng & chăm sóc": mở bằng bàn phím, Esc đóng và trả focus', async () => {
    await b.evaluate('document.querySelector(".nav-mega-btn").focus(); document.querySelector(".nav-mega-btn").click()');
    await b.waitFor('!document.getElementById("navMegaPanel").hidden');
    const items = await b.evaluate('document.querySelectorAll("#navMegaPanel .nav-mega-item").length');
    await b.evaluate('document.querySelector(".nav-mega-btn").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))');
    const closed = await b.evaluate('document.getElementById("navMegaPanel").hidden && document.activeElement === document.querySelector(".nav-mega-btn")');
    const cols = await b.evaluate('document.querySelectorAll("#navMegaPanel .nav-mega-col").length');
    if (items !== 7 || cols !== 3 || !closed) throw new Error(`mục ${items}, nhóm ${cols}, đóng ${closed}`);
    return `${cols} nhóm, ${items} danh mục con, Esc đóng`;
  });
  await check('Nhóm Sức khỏe: trang sản phẩm có lưu ý hỏi bác sĩ thú y', async () => {
    // Cửa hàng chưa có hàng thật nhóm Sức khỏe: bật tạm món mẫu dp-116 để kiểm tra lưu ý
    await db.query("UPDATE products SET is_active = 1 WHERE code = 'dp-116'");
    try {
      await b.go('/product.html?id=dp-116', 'sức khỏe');
      await b.waitFor('!!document.getElementById("healthNote")');
      const text = await b.evaluate('document.getElementById("healthNote").textContent');
      if (!text.includes('bác sĩ thú y')) throw new Error(text);
      return 'có lưu ý';
    } finally {
      await db.query("UPDATE products SET is_active = 0 WHERE code = 'dp-116'");
    }
  });
  await check('Chuyển trang mượt: bấm link giữa các trang, hiệu ứng chạy xong, Console không có lỗi', async () => {
    const { identifier } = await b.send('Page.addScriptToEvaluateOnNewDocument', {
      source: 'addEventListener("pagereveal", (e) => { window.__vt = e.viewTransition ? "chạy" : "không"; if (e.viewTransition) e.viewTransition.finished.then(() => { window.__vt = "xong"; }, () => { window.__vt = "hỏng"; }); });'
    });
    const before = b.problems.length;
    const out = [];
    try {
      await b.go('/collections.html', 'chuyển trang');
      for (const [link, path] of [
        ['#collectionsGrid .p-card-title a', '/product.html'],
        ['.crumbs a[href*=collections]', '/collections.html'],
        ['.crumbs a', '/'],
        ['#homeCategories a', '/collections.html']
      ]) {
        await b.waitFor(`!!document.querySelector('${link}')`);
        await b.evaluate(`document.querySelector('${link}').click()`);
        await b.waitFor(`location.pathname === '${path}' && document.readyState === 'complete' && !!window.__vt && window.__vt !== 'chạy'`);
        out.push(await b.evaluate('window.__vt'));
      }
      await sleep(300);
    } finally {
      await b.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
    }
    if (b.problems.length !== before) throw new Error(b.problems.slice(before).join(' | '));
    if (out.some((x) => x !== 'xong')) throw new Error(out.join(', '));
    return `${out.length} lần chuyển trang`;
  });
  await check('Máy bật "giảm chuyển động": không có hiệu ứng', async () => {
    await b.motion(false);
    await b.go('/index.html', 'giảm chuyển động');
    await b.waitFor('!!window.DocaMotion && document.querySelectorAll("#homePicks .p-card").length > 0');
    const on = await b.evaluate('document.documentElement.classList.contains("mo-on") || DocaMotion.enabled || !!document.querySelector(".mo-reveal, .mo-top")');
    if (on) throw new Error('hiệu ứng vẫn bật');
    return 'trang đứng yên';
  });
}

async function portionsAndGuides({ b, check, shot }) {
  await check('Tính khẩu phần: mèo 4 kg ra số gram và món gợi ý', async () => {
    await b.go('/khau-phan.html', 'khẩu phần');
    await b.evaluate(`(() => {
      document.querySelector('input[name="species"][value="meo"]').click();
      const w = document.getElementById("portionWeight"); w.value = "4"; w.dispatchEvent(new Event("input", { bubbles: true }));
    })()`);
    await b.waitFor('/4 kg/.test(document.getElementById("portionResult").textContent) && document.querySelectorAll("#portionRecs .p-card").length > 0');
    await shot('10-khau-phan');
    return await b.evaluate('document.querySelector(".portion-stats strong").textContent') + ' / ngày';
  });
  await check('Tính khẩu phần: cân nặng ngoài khoảng báo lỗi tại ô', async () => {
    await b.evaluate('(() => { const w = document.getElementById("portionWeight"); w.value = "200"; w.dispatchEvent(new Event("input", { bubbles: true })); })()');
    await b.waitFor('!document.getElementById("portionError").hidden && document.getElementById("portionWeight").getAttribute("aria-invalid") === "true"');
    return await b.evaluate('document.getElementById("portionError").textContent');
  });
  await check('Trang hướng dẫn đổi bữa và bảo quản', async () => {
    await b.go('/huong-dan.html#bao-quan', 'hướng dẫn');
    await b.waitFor('document.querySelectorAll("#bao-quan tbody tr").length === 4 && document.querySelectorAll("#doi-bua .timeline li").length === 4');
    return '4 mốc đổi bữa, 4 dòng bảo quản';
  });
}

async function cartAndVoucher({ b, check, shot }) {
  b.expectedFailures.push(/\/api\/vouchers\/check/);
  await check('Giỏ trống: trang thanh toán hiện hướng dẫn, không bật hộp thoại, không tự chuyển trang', async () => {
    await b.evaluate('localStorage.clear()');
    const dialogsBefore = b.dialogs.length;
    await b.go('/checkout.html', 'thanh toán - giỏ trống');
    await b.waitFor('!document.getElementById("checkoutEmpty").hidden');
    await new Promise((r) => setTimeout(r, 600));
    if (b.dialogs.length !== dialogsBefore) throw new Error('vẫn bật hộp thoại trình duyệt');
    if (!await b.evaluate('location.pathname.endsWith("checkout.html") && document.getElementById("checkoutGrid").hidden')) throw new Error('biểu mẫu vẫn hiện hoặc đã chuyển trang');
    await shot('29-thanh-toan-gio-trong');
    return await b.evaluate('document.querySelector("#checkoutEmpty h2").textContent');
  });
  await check('Thêm vào giỏ, áp mã DOCA10 ở trang thanh toán', async () => {
    await b.go('/product.html?id=dp-144', 'chi tiết - giỏ');
    await b.waitFor('document.querySelectorAll("#weightOptions .variant-pill").length > 0');
    await b.evaluate('document.getElementById("addToCartDetailBtn").click()');
    await b.waitFor('document.querySelectorAll("#cartDrawer .cart-line").length === 1');
    await b.go('/checkout.html', 'thanh toán - mã');
    await b.waitFor('document.querySelectorAll("#summaryItemsList .summary-item").length > 0');
    await b.evaluate('document.getElementById("promoCodeInput").value = "DOCA10"; document.getElementById("applyPromoBtn").click()');
    await b.waitFor('/DOCA10/.test(document.getElementById("promoMessage").textContent)');
    await shot('03-gio-hang-ma-giam');
    return b.evaluate('document.getElementById("promoMessage").textContent');
  });
  await check('Mã không tồn tại báo lỗi', async () => {
    await b.evaluate('document.getElementById("promoCodeInput").value = "SAIMA"; document.getElementById("applyPromoBtn").click()');
    await b.waitFor('/không tồn tại|ngừng/.test(document.getElementById("promoMessage").textContent)');
    const msg = await b.evaluate('document.getElementById("promoMessage").textContent');
    // Trả lại DOCA10 để bước đặt hàng sau có giỏ như cũ
    await b.evaluate('document.getElementById("promoCodeInput").value = "DOCA10"; document.getElementById("applyPromoBtn").click()');
    await b.waitFor('/DOCA10/.test(document.getElementById("promoMessage").textContent)');
    return msg;
  });
}

async function checkoutAndTracking({ b, check, shot, sleep, db }) {
  b.expectedFailures.push(/\/api\/orders\/lookup/);
  await check('Thanh toán: cách giao theo cấu hình máy chủ, VietQR chỉ hiện khi có tài khoản ngân hàng', async () => {
    await b.go('/checkout.html', 'thanh toán - cấu hình');
    await b.waitFor('document.querySelectorAll("#summaryItemsList .summary-item").length > 0');
    const cfg = await b.evaluate('DocaApi.get("/api/config")');
    await b.waitFor('document.querySelectorAll("#shippingOptions input[name=shipping]").length === ' + Object.keys(cfg.shippingMethods).length);
    const checked = await b.evaluate('document.querySelector("#shippingOptions input:checked").value');
    if (checked !== cfg.defaultShipping) throw new Error(`đang chọn ${checked}, máy chủ đặt ${cfg.defaultShipping}`);
    const hasQr = await b.evaluate('!!document.querySelector("input[name=payment][value=vietqr]")');
    if (hasQr !== Boolean(cfg.bank)) throw new Error('VietQR hiện = ' + hasQr + ', có ngân hàng = ' + Boolean(cfg.bank));
    if (!await b.evaluate('document.querySelector("input[name=payment]:checked").value === "cod"')) throw new Error('mặc định không phải COD');
    if (await b.evaluate('getComputedStyle(document.getElementById("checkoutEmpty")).display !== "none"')) throw new Error('giỏ có hàng nhưng vẫn hiện "Giỏ hàng đang trống"');
    return `mặc định ${checked}, VietQR ${hasQr ? 'có' : 'ẩn (chưa cấu hình ngân hàng)'}`;
  });
  await check('Thanh toán: mỗi cách giao ghi ngày nhận dự kiến', async () => {
    const etas = await b.evaluate('[...document.querySelectorAll("#shippingOptions .option-card")].map((c) => (c.querySelector(".option-eta") || {}).textContent || "")');
    if (!etas.length || etas.some((t) => !t.startsWith('Dự kiến nhận: '))) throw new Error(JSON.stringify(etas));
    return etas.join(' | ');
  });
  await check('Thanh toán: chọn tỉnh/thành rồi chọn phường/xã theo danh mục mới', async () => {
    await b.waitFor('document.getElementById("custCity").options.length > 30 && document.getElementById("custDistrict").options.length > 100');
    const count = () => b.evaluate('document.querySelectorAll("#custDistrict option[value]:not([value=\\"\\"])").length');
    const hcm = await count();
    const pick = (v) => b.evaluate(`(() => { const el = document.getElementById("custCity"); el.value = ${JSON.stringify(v)}; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); })()`);
    await pick('Hà Nội');
    const hn = await count();
    await pick('TP. Hồ Chí Minh');
    const groups = await b.evaluate('[...document.querySelectorAll("#custDistrict optgroup")].map((g) => g.label).join(",")');
    if (hcm !== 168 || hn !== 126 || groups !== 'Phường,Xã,Đặc khu') throw new Error(JSON.stringify({ hcm, hn, groups }));
    return `TP.HCM ${hcm} phường/xã, Hà Nội ${hn}; nhóm ${groups}`;
  });
  await check('Thanh toán: hỏa tốc chỉ chọn được khi tỉnh/thành là TP.HCM', async () => {
    const setCity = (v) => b.evaluate(`(() => { const el = document.getElementById("custCity"); el.value = ${JSON.stringify(v)}; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); })()`);
    await setCity('TP. Hồ Chí Minh');
    await b.evaluate('document.querySelector("#shippingOptions input[value=express]").click()');
    if (!await b.evaluate('document.querySelector("#shippingOptions input[value=express]").checked')) throw new Error('không chọn được hỏa tốc ở TP.HCM');
    await setCity('Hà Nội');
    const st = await b.evaluate(`({
      disabled: document.querySelector("#shippingOptions input[value=express]").disabled,
      checked: document.querySelector("#shippingOptions input:checked").value,
      note: !document.querySelector("#shippingOptions .option-area").hidden
    })`);
    if (!st.disabled || st.checked !== 'standard' || !st.note) throw new Error(JSON.stringify(st));
    await shot('30b-thanh-toan-hoa-toc-ngoai-hcm');
    await setCity('TP. Hồ Chí Minh');
    if (await b.evaluate('document.querySelector("#shippingOptions input[value=express]").disabled')) throw new Error('về TP.HCM mà hỏa tốc vẫn bị khóa');
    return 'Hà Nội: khóa hỏa tốc, tự chuyển về tiêu chuẩn';
  });
  await check('Thanh toán: số điện thoại sai báo lỗi ngay dưới ô, không gửi đơn', async () => {
    await b.evaluate(`(() => {
      document.getElementById("custName").value = "Khách Kiểm Thử";
      document.getElementById("custPhone").value = "12345";
      document.getElementById("custDistrict").value = "Phường Bến Thành";
      document.getElementById("custAddress").value = "1 Đường Thử";
      document.getElementById("placeOrderBtn").click();
    })()`);
    await b.waitFor('!document.getElementById("custPhoneError").hidden');
    const st = await b.evaluate(`({
      invalid: document.getElementById("custPhone").getAttribute("aria-invalid"),
      focused: document.activeElement.id,
      onPage: location.pathname.endsWith("checkout.html"),
      others: [...document.querySelectorAll("#checkoutForm [aria-invalid=true]")].length
    })`);
    if (st.invalid !== 'true' || st.focused !== 'custPhone' || !st.onPage || st.others !== 1) throw new Error(JSON.stringify(st));
    await shot('30-thanh-toan-loi-sdt');
    return await b.evaluate('document.getElementById("custPhoneError").textContent');
  });
  await check('Thanh toán: email không bắt buộc, nhập sai thì báo lỗi dưới ô', async () => {
    await b.evaluate(`(() => {
      document.getElementById("custPhone").value = "0901234567";
      document.getElementById("custEmail").value = "khach@";
      document.getElementById("placeOrderBtn").click();
    })()`);
    await b.waitFor('!document.getElementById("custEmailError").hidden');
    const st = await b.evaluate(`({
      focused: document.activeElement.id,
      onPage: location.pathname.endsWith("checkout.html"),
      required: document.getElementById("custEmail").required,
      msg: document.getElementById("custEmailError").textContent
    })`);
    if (st.focused !== 'custEmail' || !st.onPage || st.required) throw new Error(JSON.stringify(st));
    await b.evaluate('(() => { const el = document.getElementById("custEmail"); el.value = ""; el.dispatchEvent(new Event("input", { bubbles: true })); })()');
    if (!await b.evaluate('document.getElementById("custEmailError").hidden')) throw new Error('xóa email mà lỗi vẫn hiện');
    return st.msg;
  });
  await check('Đặt hàng COD ở trang thanh toán → sang trang theo dõi', async () => {
    await b.go('/checkout.html', 'thanh toán');
    await b.waitFor('document.querySelectorAll("#summaryItemsList .summary-item").length > 0 && document.getElementById("custDistrict").options.length > 100');
    await b.evaluate(`(() => {
      document.getElementById("custName").value = "Khách Kiểm Thử";
      document.getElementById("custPhone").value = "0901234567";
      document.getElementById("custEmail").value = "khach.e2e@example.com";
      document.getElementById("custDistrict").value = "Phường Bến Thành";
      document.getElementById("custAddress").value = "1 Đường Thử";
      document.querySelector('input[name="payment"][value="cod"]').checked = true;
    })()`);
    await shot('04-thanh-toan');
    b.label = 'gửi đơn';
    await b.evaluate('document.getElementById("placeOrderBtn").click()');
    await b.waitFor('location.pathname.endsWith("tracking.html") && document.getElementById("orderResultCard").style.display === "block"', 10000);
    state.orderCode = await b.evaluate('document.getElementById("resOrderCode").textContent');
    await b.waitFor('!document.getElementById("resEta").hidden');
    const eta = await b.evaluate('document.getElementById("resEta").textContent');
    if (!eta.startsWith('Dự kiến nhận: ')) throw new Error('ngày dự kiến: ' + eta);
    await sleep(100);
    const sent = require('../../src/services/mailer').outbox.filter((m) => m.to === 'khach.e2e@example.com' && m.subject.includes(state.orderCode));
    if (sent.length !== 1 || !/đã nhận đơn/.test(sent[0].subject)) throw new Error('thư cho khách: ' + JSON.stringify(sent.map((m) => m.subject)));
    await shot('05-theo-doi-don');
    return state.orderCode + ' · ' + await b.evaluate('document.getElementById("resGrandTotal").textContent');
  });
  await check('Thanh toán: giá đổi sau khi mở trang thì báo giá mới, không tạo đơn; bấm lại mới đặt', async () => {
    await b.go('/product.html?id=dp-144', 'chi tiết - giá đổi');
    await b.waitFor('document.querySelectorAll("#weightOptions .variant-pill").length > 0');
    await b.evaluate('document.getElementById("addToCartDetailBtn").click()');
    await b.go('/checkout.html', 'thanh toán - giá đổi');
    await b.waitFor('document.querySelectorAll("#summaryItemsList .summary-item").length === 1 && document.getElementById("custDistrict").options.length > 100');
    const line = JSON.parse(await b.evaluate('JSON.stringify(DocaStore.getCart()[0])'));
    const [{ price }] = await db.query('SELECT price FROM product_variants WHERE id = ?', [line.variantId]);
    const total0 = await b.evaluate('document.getElementById("submitOrderTotal").textContent');
    await db.query('UPDATE product_variants SET price = ? WHERE id = ?', [price + 7000, line.variantId]);
    const expected = /\/api\/orders$/;
    b.expectedFailures.push(expected); // lần gửi đầu được trả 409 có chủ đích
    try {
      await b.evaluate(`(() => {
        document.getElementById("custName").value = "Khách Giá Đổi";
        document.getElementById("custPhone").value = "0901234568";
        document.getElementById("custDistrict").value = "Phường Bến Thành";
        document.getElementById("custAddress").value = "2 Đường Thử";
        document.querySelector('input[name="payment"][value="cod"]').checked = true;
        document.getElementById("placeOrderBtn").click();
      })()`);
      await b.waitFor('!document.getElementById("checkoutError").hidden && /Giá đã thay đổi/.test(document.getElementById("checkoutError").textContent)', 10000);
      if (!await b.evaluate('location.pathname.endsWith("checkout.html")')) throw new Error('đã rời trang thanh toán');
      const [{ n }] = await db.query("SELECT COUNT(*) AS n FROM orders WHERE customer_name = 'Khách Giá Đổi'");
      if (Number(n) !== 0) throw new Error('vẫn tạo đơn khi giá đổi');
      const total1 = await b.evaluate('document.getElementById("submitOrderTotal").textContent');
      if (total1 === total0) throw new Error('tổng tiền chưa cập nhật: ' + total1);
      await shot('34-thanh-toan-gia-doi');
      await b.evaluate('document.getElementById("placeOrderBtn").click()');
      await b.waitFor('location.pathname.endsWith("tracking.html") && document.getElementById("orderResultCard").style.display === "block"', 10000);
      const [{ subtotal }] = await db.query("SELECT subtotal FROM orders WHERE customer_name = 'Khách Giá Đổi'");
      if (subtotal !== price + 7000) throw new Error('tạm tính ' + subtotal);
      return `${total0} → ${total1}, đặt lần hai thành công`;
    } finally {
      b.expectedFailures.splice(b.expectedFailures.indexOf(expected), 1);
      await db.query('UPDATE product_variants SET price = ? WHERE id = ?', [price, line.variantId]);
    }
  });
  await check('Thanh toán: mã giảm giá bị sửa sau khi khách áp mã thì báo tổng mới, không tạo đơn; bấm lại mới đặt', async () => {
    await b.go('/product.html?id=dp-153', 'chi tiết - mã đổi');
    await b.waitFor('document.querySelectorAll("#weightOptions .variant-pill").length > 0');
    await b.evaluate('document.getElementById("addToCartDetailBtn").click()');
    await b.go('/checkout.html', 'thanh toán - mã đổi');
    await b.waitFor('document.querySelectorAll("#summaryItemsList .summary-item").length === 1 && document.getElementById("custDistrict").options.length > 100');
    await b.evaluate('document.getElementById("promoCodeInput").value = "DOCA10"; document.getElementById("applyPromoBtn").click()');
    await b.waitFor('!document.getElementById("discountRow").hidden');
    const total0 = await b.evaluate('document.getElementById("submitOrderTotal").textContent');
    const [{ discount_value: old }] = await db.query("SELECT discount_value FROM vouchers WHERE code = 'DOCA10'");
    await db.query("UPDATE vouchers SET discount_value = 5 WHERE code = 'DOCA10'");
    const expected = /\/api\/orders$/;
    b.expectedFailures.push(expected); // lần gửi đầu được trả 409 có chủ đích
    try {
      await b.evaluate(`(() => {
        document.getElementById("custName").value = "Khách Mã Đổi";
        document.getElementById("custPhone").value = "0901234570";
        document.getElementById("custDistrict").value = "Phường Bến Thành";
        document.getElementById("custAddress").value = "4 Đường Thử";
        document.querySelector('input[name="payment"][value="cod"]').checked = true;
        document.getElementById("placeOrderBtn").click();
      })()`);
      await b.waitFor('!document.getElementById("checkoutError").hidden && /Tổng tiền đã thay đổi/.test(document.getElementById("checkoutError").textContent)', 10000);
      const [{ n }] = await db.query("SELECT COUNT(*) AS n FROM orders WHERE customer_name = 'Khách Mã Đổi'");
      if (Number(n) !== 0) throw new Error('vẫn tạo đơn khi mã đổi');
      const total1 = await b.evaluate('document.getElementById("submitOrderTotal").textContent');
      const text = await b.evaluate('document.getElementById("checkoutError").textContent');
      if (total1 === total0 || !text.includes(total0) || !text.includes(total1)) throw new Error(`${total0} → ${total1}: ${text}`);
      await shot('34b-thanh-toan-ma-doi');
      await b.evaluate('document.getElementById("placeOrderBtn").click()');
      await b.waitFor('location.pathname.endsWith("tracking.html") && document.getElementById("orderResultCard").style.display === "block"', 10000);
      const paid = await b.evaluate('document.getElementById("resGrandTotal").textContent');
      if (paid !== total1) throw new Error(`đơn ${paid}, màn hình ${total1}`);
      return `${total0} → ${total1}, đặt lần hai thành công`;
    } finally {
      b.expectedFailures.splice(b.expectedFailures.indexOf(expected), 1);
      await db.query("UPDATE vouchers SET discount_value = ? WHERE code = 'DOCA10'", [old]);
    }
  });
  await check('Thanh toán: lần bấm trước đã tạo đơn nhưng khách đã sửa thông tin thì báo mã đơn cũ, giữ giỏ; bấm lại mới đặt đơn mới', async () => {
    await b.go('/product.html?id=dp-144', 'chi tiết - đơn trước');
    await b.waitFor('document.querySelectorAll("#weightOptions .variant-pill").length > 0');
    await b.evaluate('document.getElementById("addToCartDetailBtn").click()');
    await b.go('/checkout.html', 'thanh toán - đơn trước');
    await b.waitFor('document.querySelectorAll("#summaryItemsList .summary-item").length === 1 && document.getElementById("custDistrict").options.length > 100');
    // Giả lập lần bấm trước: đơn đã tạo với địa chỉ cũ nhưng phản hồi bị mất, khóa vẫn còn trong trình duyệt
    const key = 'e2e-' + Date.now() + '-truoc-da-tao';
    const prevCode = await b.evaluate(`(async () => {
      DocaStore.saveMeta({ orderKey: "${key}" });
      const line = DocaStore.getCart()[0];
      const res = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        customer: { name: "Khách Đơn Trước", phone: "0901234569", address: "1 Đường Cũ", district: "Phường Bến Thành", city: "TP. Hồ Chí Minh" },
        items: [{ variantId: line.variantId, quantity: line.quantity, subscription: Boolean(line.subscription) }],
        paymentMethod: "cod", requestKey: "${key}" }) });
      return (await res.json()).orderId;
    })()`);
    if (!/^DC/.test(prevCode || '')) throw new Error('không tạo được đơn trước: ' + prevCode);
    const expected = /\/api\/orders$/;
    b.expectedFailures.push(expected); // lần gửi lại với khóa cũ được trả 409 có chủ đích
    try {
      await b.evaluate(`(() => {
        document.getElementById("custName").value = "Khách Đơn Trước";
        document.getElementById("custPhone").value = "0901234569";
        document.getElementById("custDistrict").value = "Phường Bến Thành";
        document.getElementById("custAddress").value = "9 Đường Mới Sửa";
        document.querySelector('input[name="payment"][value="cod"]').checked = true;
        document.getElementById("placeOrderBtn").click();
      })()`);
      await b.waitFor('!document.getElementById("checkoutError").hidden && /đã tạo đơn/.test(document.getElementById("checkoutError").textContent)', 10000);
      const box = JSON.parse(await b.evaluate('JSON.stringify({ text: document.getElementById("checkoutError").textContent, href: (document.querySelector("#checkoutError a") || {}).href || "", cart: DocaStore.getCart().length, key: DocaStore.getMeta().orderKey, page: location.pathname })'));
      if (!box.page.endsWith('checkout.html')) throw new Error('đã rời trang thanh toán');
      if (!box.text.includes(prevCode) || !box.href.includes('tracking.html?code=' + prevCode)) throw new Error('thiếu mã hoặc liên kết đơn trước: ' + box.text);
      if (box.cart !== 1) throw new Error('giỏ hàng bị xóa');
      if (box.key) throw new Error('khóa cũ chưa được bỏ');
      const [{ n }] = await db.query("SELECT COUNT(*) AS n FROM orders WHERE customer_name = 'Khách Đơn Trước'");
      if (Number(n) !== 1) throw new Error('số đơn: ' + n);
      await shot('35-thanh-toan-don-truoc-da-tao');
      await b.evaluate('document.getElementById("placeOrderBtn").click()');
      await b.waitFor('location.pathname.endsWith("tracking.html") && document.getElementById("orderResultCard").style.display === "block"', 10000);
      const rows = await db.query("SELECT order_code, address FROM orders WHERE customer_name = 'Khách Đơn Trước' ORDER BY id");
      if (rows.length !== 2 || !/^9 Đường Mới Sửa/.test(rows[1].address)) throw new Error('đơn mới chưa đúng: ' + JSON.stringify(rows));
      return `báo đơn ${prevCode}, giỏ giữ nguyên; bấm lại tạo đơn ${rows[1].order_code}`;
    } finally {
      b.expectedFailures.splice(b.expectedFailures.indexOf(expected), 1);
    }
  });
  await check('Tra cứu với SĐT sai báo không tìm thấy', async () => {
    await b.go('/tracking.html', 'tra cứu');
    await b.evaluate(`(() => { document.getElementById("trackingCodeInput").value = "${state.orderCode}"; document.getElementById("trackingPhoneInput").value = "0999999999"; document.querySelector("#trackingSearchForm button").click(); })()`);
    await b.waitFor('document.getElementById("trackingNotFound").style.display === "block"');
    return 'hiện thông báo không tìm thấy';
  });
  await check('Khách tự hủy đơn ở trang theo dõi', async () => {
    await b.go(`/tracking.html?code=${state.orderCode}&phone=0901234567`, 'hủy đơn');
    await b.waitFor('!document.getElementById("cancelRow").hidden');
    await b.evaluate('window.confirm = () => true; document.getElementById("cancelOrderBtn").click()');
    await b.waitFor('document.getElementById("resOrderStatus").textContent === "Đã hủy" && document.getElementById("resEta").hidden');
    await shot('06-don-da-huy');
    return 'trạng thái: Đã hủy';
  });
  await check('Trang tra cứu liệt kê đơn đã đặt trên máy, "Mua lại" mở ngăn kéo giỏ', async () => {
    await b.go('/tracking.html#don-tren-may', 'đơn trên máy');
    await b.waitFor('document.querySelectorAll("#localOrdersList .local-order").length > 0');
    const status = await b.evaluate('document.querySelector("#localOrdersList .local-order .badge").textContent');
    await b.evaluate('document.querySelector("#localOrdersList [data-reorder]").click()');
    await b.waitFor('document.getElementById("cartDrawer").classList.contains("is-open") && document.querySelectorAll("#cartDrawer .cart-line").length > 0');
    return 'đơn đầu: ' + status;
  });
}

async function catalogPages({ b, check, shot }) {
  b.expectedFailures.push(/\/api\/products\/dp-999/, /\/abc\/xyz/);
  await check('Trang thực đơn: danh mục động + đếm món', async () => {
    await b.go('/collections.html?category=pate', 'thực đơn');
    await b.waitFor('document.querySelectorAll("#collectionsGrid .p-card").length > 0');
    const boxes = await b.evaluate('document.querySelectorAll(\'input[name="category"]\').length');
    const checked = await b.evaluate('document.querySelector(\'input[name="category"][value="pate"]\').checked');
    await shot('07-thuc-don');
    if (boxes !== 11 || !checked) throw new Error(`ô danh mục ${boxes}, pate checked ${checked}`);
    return await b.evaluate('document.getElementById("productCount").textContent') + ' món pate';
  });
  await check('Trang chi tiết: ngày nhận dự kiến cho từng cách giao', async () => {
    await b.go('/product.html?id=dp-144', 'ngày dự kiến');
    await b.waitFor('!document.getElementById("deliveryEta").hidden');
    const cfg = await b.evaluate('DocaApi.get("/api/config")');
    const rows = await b.evaluate('[...document.querySelectorAll("#deliveryEta li")].map((li) => li.textContent.trim())');
    if (rows.length !== Object.keys(cfg.shippingMethods).length) throw new Error(JSON.stringify(rows));
    return rows.join(' | ');
  });
  await check('Trang chi tiết món dp-144', async () => {
    await b.go('/product.html?id=dp-144', 'chi tiết');
    await b.waitFor('document.querySelectorAll("#weightOptions .variant-pill").length > 0');
    await shot('08-chi-tiet');
    return b.evaluate('document.getElementById("detailTitle").textContent + " · " + document.getElementById("stockNote").textContent');
  });
  await check('Trang chi tiết: máy chủ chèn sẵn canonical, Open Graph, JSON-LD Product (một bản)', async () => {
    const r = await b.evaluate(`(() => {
      const ld = [...document.querySelectorAll('script[type="application/ld+json"]')];
      const data = ld.length ? JSON.parse(ld[0].textContent) : {};
      return { ld: ld.length, type: data["@type"], name: data.name, h1: document.getElementById("detailTitle").textContent,
               canonical: (document.querySelector('link[rel=canonical]') || {}).href || "",
               og: !!document.querySelector('meta[property="og:title"]'), title: document.title };
    })()`);
    if (r.ld !== 1 || r.type !== 'Product' || r.name !== r.h1 || !r.canonical.endsWith('/product.html?id=dp-144') || !r.og) throw new Error(JSON.stringify(r));
    return r.title;
  });
  await check('Trang chi tiết không còn đánh giá giả, huy hiệu cố định, hotline mẫu', async () => {
    const text = await b.evaluate('document.body.innerText');
    for (const bad of ['128 đánh giá', 'FEDIAF', 'Auto-ship', '0909 123 456', 'Thường được mua kèm']) {
      if (text.includes(bad)) throw new Error('vẫn còn: ' + bad);
    }
    await b.waitFor('!!document.querySelector("#app-footer .shop-contact")');
    return 'footer: ' + await b.evaluate('document.querySelector("#app-footer .shop-contact").innerText.replace(/\\s+/g, " ")');
  });
  await check('Trang chi tiết: hiện mã SKU, chọn quy cách bằng phím mũi tên', async () => {
    const sku = await b.evaluate('document.getElementById("detailSku").textContent');
    if (!/^Mã sản phẩm: \S+/.test(sku)) throw new Error('SKU: ' + sku);
    await b.evaluate('document.querySelector("#weightOptions [aria-checked=true]").focus(); document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }))');
    await b.waitFor('document.querySelector("#weightOptions [aria-checked=true]").dataset.index === "1" && document.activeElement.dataset.index === "1"');
    return sku + ', phím mũi tên chuyển sang ' + await b.evaluate('document.querySelector("#weightOptions [aria-checked=true] span").textContent');
  });
  await check('Trang chi tiết mã sai báo không tìm thấy', async () => {
    // Máy chủ trả mã 404 cho mã sản phẩm không có (để công cụ tìm kiếm không lập chỉ mục)
    b.expectedFailures.push(/\/product\.html\?id=dp-999/);
    await b.go('/product.html?id=dp-999', 'chi tiết sai');
    await b.waitFor('!!document.querySelector(".detail-message")');
    return 'có thông báo';
  });
  await check('Trang 404 ở đường dẫn lồng nhau', async () => {
    await b.go('/abc/xyz', '404');
    await b.waitFor('/Không tìm thấy trang/.test(document.body.textContent) && !!document.querySelector(".doca-header")');
    return 'hiện trang 404 có header';
  });
}

// Nút "Quay lại" ở trang danh mục và trang chi tiết
async function backLinks({ b, check, shot }) {
  await check('Quay lại: từ danh mục vào món rồi quay lại đúng danh mục đang lọc', async () => {
    await b.go('/collections.html?category=pate', 'quay lại');
    await b.waitFor('document.querySelectorAll("#collectionsGrid .p-card").length > 0 && !!document.querySelector(".crumbs-back")');
    // Bấm vào món như khách thật, để trình duyệt ghi trang trước
    await b.evaluate('document.querySelector("#collectionsGrid .p-card a[href*=\'product.html\']").click()');
    await b.waitFor('location.pathname === "/product.html" && document.getElementById("crumbName").textContent !== "Đang tải…" && !!document.querySelector(".crumbs-back")');
    await shot('07c-nut-quay-lai');
    await b.evaluate('document.querySelector(".crumbs-back").click()');
    await b.waitFor('location.pathname === "/collections.html" && new URLSearchParams(location.search).get("category") === "pate"');
    return 'về lại ' + await b.evaluate('location.pathname + location.search');
  });
  await check('Quay lại: mở thẳng trang món (không có trang trước) thì về danh mục của món', async () => {
    await b.go('/product.html?id=dp-144', 'quay lại trực tiếp');
    await b.waitFor('document.getElementById("crumbName").textContent !== "Đang tải…" && !!document.querySelector(".crumbs-back")');
    const href = await b.evaluate('document.querySelector(".crumbs-back").getAttribute("href")');
    if (!href.startsWith('/collections.html?category=')) throw new Error('href ' + href);
    await b.evaluate('document.querySelector(".crumbs-back").click()');
    await b.waitFor('location.pathname === "/collections.html"');
    return href;
  });
  await check('Quay lại: mở thẳng trang danh mục thì về trang chủ', async () => {
    await b.go('/collections.html?category=pate', 'quay lại danh mục');
    await b.waitFor('!!document.querySelector(".crumbs-back")');
    await b.evaluate('document.querySelector(".crumbs-back").click()');
    await b.waitFor('location.pathname === "/" || location.pathname === "/index.html"');
    return 'về trang chủ';
  });
}

async function listing({ b, check, shot, sleep }) {
  await check('Danh sách: bộ lọc đọc từ URL, tiêu đề đổi theo bộ lọc', async () => {
    await b.go('/collections.html?pet=cat&category=pate&max=100000&instock=1', 'danh sách lọc');
    await b.waitFor('document.querySelectorAll("#collectionsGrid .p-card").length > 0');
    const title = await b.evaluate('document.getElementById("listingTitle").textContent');
    const chips = await b.evaluate('document.querySelectorAll("#activeFilters .chip").length');
    const checked = await b.evaluate('document.querySelector(\'input[name="category"][value="pate"]\').checked && document.querySelector(\'input[name="pet"][value="cat"]\').checked');
    if (title !== 'Pate & thức ăn ướt cho mèo' || chips !== 4 || !checked) throw new Error(`tiêu đề "${title}", ${chips} chip, ô lọc ${checked}`);
    const prices = await b.evaluate('[...document.querySelectorAll("#collectionsGrid .price-now")].map(e => Number(e.textContent.replace(/\\D/g, "")))');
    if (prices.some((v) => v > 100000)) throw new Error('có giá vượt 100.000đ: ' + prices.join(','));
    await shot('13-danh-sach-loc');
    return `"${title}" · ${await b.evaluate('document.getElementById("productCount").textContent')} món`;
  });
  await check('Danh sách: bỏ chip cập nhật URL và kết quả', async () => {
    const before = Number(await b.evaluate('document.getElementById("productCount").textContent'));
    await b.evaluate('document.querySelector("#activeFilters [data-remove=price]").click()');
    await b.waitFor('!location.search.includes("max=") && Number(document.getElementById("productCount").textContent) >= ' + before);
    return await b.evaluate('location.search');
  });
  await check('Danh sách: giá "từ" lớn hơn "đến" báo lỗi, không lọc', async () => {
    await b.evaluate(`(() => {
      document.getElementById("priceMin").value = "300000";
      const max = document.getElementById("priceMax"); max.value = "100000";
      max.dispatchEvent(new Event("change", { bubbles: true }));
    })()`);
    await b.waitFor('!document.getElementById("priceError").hidden && !location.search.includes("min=")');
    return await b.evaluate('document.getElementById("priceError").textContent');
  });
  await check('Danh sách: 24 món mỗi lần, "Xem thêm" lưu trang trên URL', async () => {
    await b.go('/collections.html', 'danh sách đầy đủ');
    await b.waitFor('document.querySelectorAll("#collectionsGrid .p-card").length > 0');
    const first = await b.evaluate('document.querySelectorAll("#collectionsGrid .p-card").length');
    const total = Number(await b.evaluate('document.getElementById("productCount").textContent'));
    await b.evaluate('document.getElementById("loadMoreBtn").click()');
    await b.waitFor('document.querySelectorAll("#collectionsGrid .p-card").length === ' + Math.min(48, total) + ' && location.search.includes("page=2")');
    const focused = await b.evaluate('document.activeElement === document.querySelectorAll("#collectionsGrid .p-card-title a")[24]');
    if (first !== 24 || !focused) throw new Error(`lần đầu ${first} món, focus đúng chỗ ${focused}`);
    await b.go('/collections.html?page=2&sort=price-asc', 'mở lại trang 2');
    await b.waitFor('document.querySelectorAll("#collectionsGrid .p-card").length === ' + Math.min(48, total) + ' && document.getElementById("sortSelect").value === "price-asc"');
    return `24 → 48 / ${total} món, mở lại link giữ nguyên`;
  });
  await check('Danh sách: thêm vào giỏ từ thẻ món một quy cách', async () => {
    await b.evaluate('localStorage.clear()');
    await b.go('/collections.html?category=do-choi', 'phụ kiện');
    await b.waitFor('document.querySelectorAll("#collectionsGrid .p-card").length > 0');
    const btn = await b.evaluate('!!document.querySelector("#collectionsGrid [data-card-add]")');
    if (!btn) return 'không có món một quy cách trong danh mục này (bỏ qua)';
    await b.evaluate('document.querySelector("#collectionsGrid [data-card-add]").click()');
    await b.waitFor('document.getElementById("cartDrawer").classList.contains("is-open") && document.querySelectorAll("#cartDrawer .cart-line").length === 1');
    await b.evaluate('document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))');
    return 'mở ngăn kéo, 1 dòng';
  });
  await b.viewport(390, 844, true);
  await check('Điện thoại: bảng lọc trượt từ dưới, nút "Xem N kết quả"', async () => {
    await b.go('/collections.html?pet=dog', 'lọc mobile');
    await b.waitFor('document.querySelectorAll("#collectionsGrid .p-card").length > 0');
    const label = await b.evaluate('document.getElementById("filterOpenLabel").textContent');
    if (label !== 'Lọc (1)') throw new Error('nhãn nút: ' + label);
    await b.evaluate('document.getElementById("filterOpenBtn").click()');
    await b.waitFor('document.getElementById("filterSheet").classList.contains("is-open")');
    await b.evaluate('document.querySelector(\'input[name="category"][value="pate"]\').click()');
    await b.waitFor('/^Xem \\d+ kết quả$/.test(document.getElementById("filterApplyBtn").textContent) && location.search.includes("category=pate")');
    await sleep(300);
    await shot('27-mobile-bo-loc');
    const apply = await b.evaluate('document.getElementById("filterApplyBtn").textContent');
    await b.evaluate('document.getElementById("filterApplyBtn").click()');
    await b.waitFor('!document.getElementById("filterSheet").classList.contains("is-open") && document.activeElement === document.getElementById("filterOpenBtn")');
    const cols = await b.evaluate('getComputedStyle(document.getElementById("collectionsGrid")).gridTemplateColumns.split(" ").length');
    if (cols !== 2) throw new Error('lưới ' + cols + ' cột');
    return apply + ', lưới 2 cột';
  });
  await b.viewport(1440, 900);
}

async function sharedLayout({ b, check, shot, sleep }) {
  await check('Header chung: ô tìm kiếm chuyển sang trang thực đơn với ?q=', async () => {
    await b.go('/about.html', 'giới thiệu');
    await b.waitFor('!!document.getElementById("headerSearch")');
    await b.evaluate('document.getElementById("headerSearchInput").value = "pate"; document.getElementById("headerSearch").requestSubmit()');
    await b.waitFor('location.pathname.endsWith("collections.html") && location.search.includes("q=pate")');
    return await b.evaluate('location.pathname + location.search');
  });
  await check('Menu đầu trang có danh mục lấy từ CSDL, đánh dấu trang đang xem', async () => {
    await b.go('/collections.html?pet=cat', 'thực đơn mèo');
    await b.waitFor('document.querySelectorAll("#headerNavList [data-nav-categories] a").length > 0');
    const current = await b.evaluate('document.querySelector("#headerNavList [aria-current=page]")?.textContent');
    if (current !== 'Cho mèo') throw new Error('mục đang chọn: ' + current);
    return await b.evaluate('document.querySelectorAll("#headerNavList [data-nav-categories] a").length') + ' danh mục';
  });
  await check('Thanh đầu trang giữ ở đầu màn hình khi cuộn, không che đích của link #, ở máy tính và điện thoại', async () => {
    const out = [];
    for (const [w, h, isMobile] of [[1440, 900, false], [1024, 768, false], [390, 844, true]]) {
      await b.viewport(w, h, isMobile);
      await b.go('/index.html', 'trang chủ - thanh đầu trang ' + w);
      await b.waitFor('!!document.querySelector(".doca-header") && document.documentElement.scrollHeight > innerHeight + 1500');
      await b.evaluate('window.scrollTo({ top: 1500, behavior: "instant" })');
      await b.waitFor('window.scrollY > 1000');
      const st = await b.evaluate(`(() => {
        const r = document.querySelector(".doca-header").getBoundingClientRect();
        const cart = document.getElementById("openCartBtn").getBoundingClientRect();
        const hit = document.elementFromPoint(cart.left + cart.width / 2, cart.top + cart.height / 2);
        return { top: Math.round(r.top), height: Math.round(r.height), cart: !!hit && !!hit.closest("#openCartBtn") };
      })()`);
      if (st.top !== 0 || !st.cart) throw new Error(w + 'px: ' + JSON.stringify(st));
      if (w !== 1024) await shot('37-thanh-dau-trang-' + w);
      out.push(`${w}px cao ${st.height}px`);
      // Link # nhảy tới đúng chỗ, tiêu đề không nằm dưới thanh đầu trang
      for (const [page, id] of [['/about.html', 'policy'], ['/dai-ly.html', 'dang-ky'], ['/huong-dan.html', 'bao-quan']]) {
        await b.go(page, 'link # - ' + id);
        await b.evaluate(`document.getElementById("${id}").scrollIntoView({ behavior: "instant" })`);
        const gap = await b.evaluate(`Math.round(document.getElementById("${id}").getBoundingClientRect().top - document.querySelector(".doca-header").getBoundingClientRect().bottom)`);
        if (gap < 0) throw new Error(`${w}px: #${id} bị thanh đầu trang che ${-gap}px`);
      }
    }
    await b.viewport(1440, 900);
    return out.join(', ');
  });
  await check('Thêm vào giỏ ở trang chi tiết mở ngăn kéo, không còn hộp confirm', async () => {
    await b.evaluate('localStorage.clear()');
    await b.go('/product.html?id=dp-144', 'chi tiết');
    await b.waitFor('document.querySelectorAll("#weightOptions .variant-pill").length > 0');
    const dialogsBefore = b.dialogs.length;
    await b.evaluate('document.getElementById("addToCartDetailBtn").click()');
    await b.waitFor('document.getElementById("cartDrawer").classList.contains("is-open") && document.querySelectorAll("#cartDrawer .cart-line").length === 1');
    await sleep(300);
    await shot('09-ngan-keo-gio');
    if (b.dialogs.length !== dialogsBefore) throw new Error('vẫn bật hộp thoại trình duyệt');
    return 'badge ' + await b.evaluate('document.getElementById("headerCartCount").textContent');
  });
  await check('Ngăn kéo: tăng số lượng, bỏ món rồi hoàn tác, Esc để đóng', async () => {
    const qty = () => b.evaluate('DocaStore.getCart().reduce((n, i) => n + i.quantity, 0)');
    const q0 = await qty();
    await b.evaluate('document.querySelector("#cartDrawer [data-qty=\'1\']").click()');
    await b.waitFor('document.getElementById("headerCartCount").textContent === "' + (q0 + 1) + '"');
    await b.evaluate('document.querySelector("#cartDrawer [data-remove]").click()');
    await b.waitFor('!document.querySelector("#cartDrawer .cart-line") && !!document.querySelector("#docaToastRegion .toast button")');
    await b.evaluate('document.querySelector("#docaToastRegion .toast button").click()');
    await b.waitFor('document.querySelectorAll("#cartDrawer .cart-line").length === 1');
    await b.evaluate('document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))');
    await b.waitFor('!document.getElementById("cartDrawer").classList.contains("is-open")');
    return `số lượng ${q0} → ${q0 + 1}, hoàn tác được, đóng bằng Esc`;
  });
  await check('Trang thanh toán dùng header rút gọn', async () => {
    await b.go('/checkout.html', 'thanh toán');
    await b.waitFor('!!document.querySelector(".doca-header.is-minimal .header-back")');
    if (await b.evaluate('!!document.getElementById("headerSearch")')) throw new Error('header thanh toán còn ô tìm kiếm');
    return 'có nút Tiếp tục mua';
  });
  await b.viewport(390, 844, true);
  await check('Điện thoại: nút menu mở và đóng menu', async () => {
    await b.go('/collections.html', 'thực đơn mobile');
    await b.waitFor('getComputedStyle(document.getElementById("mobileMenuBtn")).display !== "none"');
    if (await b.evaluate('getComputedStyle(document.querySelector(".header-nav")).display') !== 'none') throw new Error('thanh danh mục vẫn hiện');
    await b.evaluate('document.getElementById("mobileMenuBtn").click()');
    await b.waitFor('document.getElementById("mobileMenu").classList.contains("is-open")');
    await sleep(300);
    await shot('25-mobile-menu');
    await b.evaluate('document.querySelector("#mobileMenu .drawer-head [data-close-menu]").click()');
    await b.waitFor('!document.getElementById("mobileMenu").classList.contains("is-open")');
    return 'mở/đóng được';
  });
  await b.viewport(1440, 900);
}

async function customerAccount({ b, check, shot }) {
  b.expectedFailures.push(/\/api\/admin\//);
  await check('Đăng ký tài khoản khách → vào trang tài khoản', async () => {
    await b.go('/register.html', 'đăng ký');
    const email = 'khach.e2e.' + Date.now() + '@example.com';
    await b.evaluate(`(() => {
      document.getElementById("regName").value = "Khách Kiểm Thử";
      document.getElementById("regEmail").value = "${email}";
      document.getElementById("regPassword").value = "MatKhau123";
      document.getElementById("regPassword2").value = "MatKhau123";
      document.querySelector("#registerForm button").click();
    })()`);
    await b.waitFor('location.pathname.endsWith("account.html") && /Xin chào/.test(document.getElementById("accountHello").textContent)', 10000);
    await b.waitFor('!/Đang tải/.test(document.getElementById("ordersBox").textContent)');
    await shot('09-tai-khoan');
    state.customerEmail = email;
    return email;
  });
  await check('Sổ địa chỉ: báo lỗi từng ô, thêm hai địa chỉ, đổi mặc định', async () => {
    await b.evaluate('location.hash = "#so-dia-chi"');
    await b.waitFor('!document.getElementById("panel-addresses").hidden && document.getElementById("panel-orders").hidden');
    await b.waitFor('/Chưa có địa chỉ/.test(document.getElementById("addressList").textContent)');
    await b.evaluate(`(() => {
      document.getElementById("addAddressBtn").click();
      document.getElementById("adPhone").value = "123";
      document.querySelector("#addressForm button[type=submit]").click();
    })()`);
    await b.waitFor('!document.getElementById("adPhoneError").hidden && !document.getElementById("adStreetError").hidden');
    const fill = (street, district) => `(() => {
      document.getElementById("adPhone").value = "0901234567";
      const city = document.getElementById("adCity");
      city.value = "TP. Hồ Chí Minh";
      city.dispatchEvent(new Event("change", { bubbles: true }));
      document.getElementById("adDistrict").value = "${district}";
      document.getElementById("adStreet").value = "${street}";
      document.querySelector("#addressForm button[type=submit]").click();
    })()`;
    await b.waitFor('document.getElementById("adCity").options.length > 30');
    await b.evaluate(fill('12 Đường Nhà', 'Phường Bàn Cờ'));
    await b.waitFor('document.querySelectorAll("#addressList .address-card").length === 1 && document.getElementById("addressForm").hidden');
    await b.evaluate('document.getElementById("addAddressBtn").click()');
    await b.evaluate(fill('99 Đường Công Ty', 'Phường Bến Thành'));
    await b.waitFor('document.querySelectorAll("#addressList .address-card").length === 2');
    const first = await b.evaluate('document.querySelector("#addressList .is-default").textContent');
    if (!/12 Đường Nhà/.test(first)) throw new Error('địa chỉ đầu tiên không là mặc định: ' + first);
    await b.evaluate('document.querySelector("#addressList [data-act=default]").click()');
    await b.waitFor('/99 Đường Công Ty/.test(document.querySelector("#addressList .is-default").textContent)');
    await shot('32-so-dia-chi');
    return '2 địa chỉ, mặc định chuyển sang "99 Đường Công Ty"';
  });
  await check('Thanh toán khi đã đăng nhập: điền sẵn địa chỉ mặc định, chọn được địa chỉ khác', async () => {
    await b.go('/product.html?id=dp-144', 'chi tiết - khách có tài khoản');
    await b.waitFor('document.querySelectorAll("#weightOptions .variant-pill").length > 0');
    await b.evaluate('document.getElementById("addToCartDetailBtn").click()');
    await b.waitFor('document.querySelectorAll("#cartDrawer .cart-line").length > 0');
    await b.go('/checkout.html', 'thanh toán - có sổ địa chỉ');
    await b.waitFor('!document.getElementById("savedAddressField").hidden');
    const filled = await b.evaluate('document.getElementById("custAddress").value + " / " + document.getElementById("custDistrict").value');
    if (filled !== '99 Đường Công Ty / Phường Bến Thành') throw new Error('điền sẵn: ' + filled);
    if (!await b.evaluate('document.getElementById("saveAddressRow").hidden')) throw new Error('ô "Lưu địa chỉ" hiện khi đang dùng địa chỉ đã lưu');
    await b.evaluate('(() => { const s = document.getElementById("savedAddress"); s.value = [...s.options].find((o) => /12 Đường Nhà/.test(o.text)).value; s.dispatchEvent(new Event("change")) })()');
    if (await b.evaluate('document.getElementById("custAddress").value') !== '12 Đường Nhà') throw new Error('chọn địa chỉ khác không điền lại');
    await b.evaluate('(() => { const s = document.getElementById("savedAddress"); s.value = ""; s.dispatchEvent(new Event("change")) })()');
    if (await b.evaluate('document.getElementById("custAddress").value !== "" || document.getElementById("saveAddressRow").hidden')) throw new Error('"Nhập địa chỉ khác" không xóa ô địa chỉ hoặc không hiện ô lưu');
    await b.evaluate('(() => { const s = document.getElementById("savedAddress"); s.value = s.options[0].value; s.dispatchEvent(new Event("change")) })()');
    await shot('33-thanh-toan-so-dia-chi');
    b.label = 'gửi đơn có tài khoản';
    await b.evaluate('document.getElementById("placeOrderBtn").click()');
    await b.waitFor('location.pathname.endsWith("tracking.html") && document.getElementById("orderResultCard").style.display === "block"', 10000);
    return 'điền sẵn ' + filled;
  });
  await check('Tài khoản: đơn vừa đặt có trong danh sách, "Mua lại" bỏ món vào giỏ', async () => {
    await b.go('/account.html#don-hang', 'tài khoản - đơn hàng');
    await b.waitFor('document.querySelectorAll("#ordersBox .order-row").length === 1');
    await b.evaluate('document.querySelector("#ordersBox [data-reorder]").click()');
    await b.waitFor('document.querySelectorAll("#cartDrawer .cart-line").length === 1 && document.getElementById("cartDrawer").classList.contains("is-open")');
    await shot('34-tai-khoan-mua-lai');
    await b.evaluate('localStorage.removeItem("docapet_cart_v2")');
    return await b.evaluate('document.querySelector("#ordersBox .order-code").textContent');
  });
  await check('Điện thoại: trang tài khoản dạng tab ngang, không tràn', async () => {
    await b.viewport(390, 844, true);
    // Thêm ?m=1 để trình duyệt tải lại trang (chỉ đổi #hash thì không tải lại)
    await b.go('/account.html?m=1#so-dia-chi', 'tài khoản - điện thoại');
    await b.waitFor('document.querySelectorAll("#addressList .address-card").length === 2');
    const r = await b.evaluate('({ sw: document.documentElement.scrollWidth, dir: getComputedStyle(document.querySelector(".account-nav")).flexDirection })');
    await shot('35-mobile-tai-khoan');
    await b.viewport(1440, 900);
    if (r.sw > 392 || r.dir !== 'row') throw new Error(JSON.stringify(r));
    return 'scrollWidth ' + r.sw;
  });
  await check('Khách hàng vào /admin/ bị chặn', async () => {
    await b.go('/admin/', 'admin bằng khách');
    await b.waitFor('/không có quyền/.test(document.getElementById("admLoading").textContent)');
    return 'báo không có quyền';
  });
  await check('Trang liên hệ gửi tin', async () => {
    await b.go('/contact.html', 'liên hệ');
    await b.waitFor('document.getElementById("ctName").value !== ""');
    await b.evaluate('document.getElementById("ctMessage").value = "Bé mèo 4kg nên ăn bao nhiêu pate mỗi ngày?"; document.querySelector("#contactForm button").click()');
    await b.waitFor('document.getElementById("contactMsg").className === "form-ok"');
    return b.evaluate('document.getElementById("contactMsg").textContent');
  });
  await check('Trang đăng ký đại lý: thiếu mục bắt buộc thì báo lỗi, đủ thì gửi được', async () => {
    await b.go('/dai-ly.html', 'đại lý');
    await b.waitFor('document.querySelectorAll("#dealerGoods li").length >= 7 && document.getElementById("dlName").value !== "" && document.getElementById("dlProvince").options.length > 30');
    const goods = await b.evaluate('document.querySelectorAll("#dealerGoods li").length');
    await b.evaluate('document.querySelector("#dealerForm button[type=submit]").click()');
    await b.waitFor('document.getElementById("dealerMsg").className === "form-error"');
    const err = await b.evaluate('document.getElementById("dealerMsg").textContent + " | focus: " + document.activeElement.id');
    if (!/tên cửa hàng/.test(err) || !/dlShop/.test(err)) throw new Error(err);
    await b.evaluate(`(() => {
      document.getElementById("dlShop").value = "Pet Shop E2E";
      document.getElementById("dlProvince").value = "Cần Thơ";
      if (document.getElementById("dlProvince").value !== "Cần Thơ") throw new Error("ô tỉnh/thành chưa có Cần Thơ");
      if (!document.getElementById("dlPhone").value) document.getElementById("dlPhone").value = "0909 123 456";
      document.getElementById("dlType").value = "pet_shop";
      document.querySelector('input[name="interests"][value="do_dung"]').checked = true;
      document.querySelector("#dealerForm button[type=submit]").click();
    })()`);
    await b.waitFor('!/tên cửa hàng/.test(document.getElementById("dealerMsg").textContent)');
    await b.waitFor('/form-ok|form-error/.test(document.getElementById("dealerMsg").className)');
    const after = await b.evaluate('document.getElementById("dealerMsg").className + ": " + document.getElementById("dealerMsg").textContent');
    if (!/^form-ok/.test(after)) throw new Error(after);
    await shot('41-dang-ky-dai-ly');
    return `${goods} nhóm hàng; lỗi thiếu tên đưa focus về ô tên; gửi xong: ` + await b.evaluate('document.getElementById("dealerMsg").textContent');
  });
  await b.go('/index.html', 'đăng xuất');
  await b.evaluate('fetch("/api/auth/logout", { method: "POST" })');
}

async function forgotPassword({ b, check, shot }) {
  b.expectedFailures.push(/\/api\/auth\/reset-password\/check/); // bước cuối cố ý dùng lại link đã dùng
  const email = state.customerEmail;
  let link = '';
  await check('Quên mật khẩu: từ trang đăng nhập gửi yêu cầu, nhận thư có link', async () => {
    await b.evaluate('fetch("/api/auth/logout", { method: "POST" }).then(() => 1)');
    await b.go('/login.html', 'đăng nhập (quên mật khẩu)');
    await b.evaluate('document.querySelector(".auth-forgot a").click()');
    // Chờ trang mới tải xong hẳn (script đã gắn xử lý form) rồi mới điền
    await b.waitFor('location.pathname === "/forgot-password.html" && document.readyState === "complete"');
    await b.evaluate(`document.getElementById("forgotEmail").value = ${JSON.stringify(email)}; document.querySelector("#forgotForm button").click()`);
    // Kiểm tra thật sự ẩn trên màn hình (CSS display có thể đè thuộc tính hidden)
    await b.waitFor('!document.getElementById("forgotDone").hidden && getComputedStyle(document.getElementById("forgotForm")).display === "none"');
    await shot('36-quen-mat-khau');
    await new Promise((r) => setTimeout(r, 100));
    const mail = require('../../src/services/mailer').outbox.filter((m) => m.to === email).pop();
    if (!mail) throw new Error('không có thư đặt lại mật khẩu');
    link = (mail.text.match(/https?:\/\/\S+#token=[A-Za-z0-9_-]{43}/) || [])[0] || '';
    if (!link) throw new Error('thư không có link');
    return mail.subject;
  });
  await check('Mở link trong thư: mã bị xóa khỏi thanh địa chỉ, đặt mật khẩu mới xong vào trang tài khoản', async () => {
    await b.go('/reset-password.html' + link.slice(link.indexOf('#')), 'đặt mật khẩu mới');
    await b.waitFor('!document.getElementById("resetForm").hidden');
    const hash = await b.evaluate('location.hash');
    if (hash) throw new Error('mã vẫn còn trên thanh địa chỉ: ' + hash);
    await b.evaluate('document.getElementById("resetPassword").value = "MatKhauMoi456"; document.getElementById("resetPassword2").value = "MatKhauKhac"; document.querySelector("#resetForm button").click()');
    await b.waitFor('/không khớp/.test(document.getElementById("formError").textContent)');
    await shot('37-dat-mat-khau-moi');
    await b.evaluate('document.getElementById("resetPassword2").value = "MatKhauMoi456"; document.querySelector("#resetForm button").click()');
    await b.waitFor('location.pathname === "/account.html" && !document.getElementById("accountNotice").hidden', 10000);
    await b.waitFor('document.querySelectorAll("#ordersBox .order-row").length > 0 && document.getElementById("addressList").children.length > 0');
    return b.evaluate('document.getElementById("accountNotice").textContent');
  });
  await check('Đăng nhập lại bằng mật khẩu mới; mở lại link cũ thì báo link đã dùng', async () => {
    await b.evaluate('fetch("/api/auth/logout", { method: "POST" }).then(() => 1)');
    await b.go('/login.html', 'đăng nhập mật khẩu mới');
    await b.evaluate(`document.getElementById("loginEmail").value = ${JSON.stringify(email)}; document.getElementById("loginPassword").value = "MatKhauMoi456"; document.querySelector("#loginForm button").click()`);
    // Chờ trang tài khoản tải xong đơn và địa chỉ rồi mới đăng xuất, tránh request bị 401 giữa chừng
    await b.waitFor('location.pathname === "/account.html" && document.querySelectorAll("#ordersBox .order-row").length > 0 && document.getElementById("addressList").children.length > 0', 10000);
    await b.evaluate('fetch("/api/auth/logout", { method: "POST" }).then(() => 1)');
    await b.go('/reset-password.html' + link.slice(link.indexOf('#')), 'link đã dùng');
    await b.waitFor('!document.getElementById("resetBad").hidden && !document.getElementById("resetAgain").hidden');
    if (await b.evaluate('getComputedStyle(document.getElementById("resetForm")).display') !== 'none') throw new Error('form vẫn hiện khi link hỏng');
    return b.evaluate('document.getElementById("resetBad").textContent');
  });
}

async function adminPanel({ b, check, shot, sleep, admin }) {
  await check('Đăng nhập quản trị → /admin/', async () => {
    await b.go('/login.html', 'đăng nhập admin');
    await b.evaluate(`(() => { document.getElementById("loginEmail").value = ${JSON.stringify(admin.email)}; document.getElementById("loginPassword").value = ${JSON.stringify(admin.password)}; document.querySelector("#loginForm button").click(); })()`);
    await b.waitFor('location.pathname === "/admin/" && !document.getElementById("admShell").hidden', 10000);
    await b.waitFor('document.querySelectorAll(".adm-card").length > 0');
    await shot('11-admin-tong-quan');
    return 'thẻ số liệu: ' + await b.evaluate('document.querySelectorAll(".adm-card").length');
  });
  await check('Quản trị: nút Đăng xuất một dòng, logo DOCA PET, màu theo token chung', async () => {
    const r = await b.evaluate(`(() => {
      const btn = document.getElementById("admLogout");
      const lh = parseFloat(getComputedStyle(btn).lineHeight) || 21;
      const brand = document.querySelector(".adm-brand");
      const brandColor = getComputedStyle(document.documentElement).getPropertyValue("--c-brand").trim();
      const probe = document.createElement("button");
      probe.className = "btn primary"; document.body.appendChild(probe);
      const primaryBg = getComputedStyle(probe).backgroundColor; probe.remove();
      const tmp = document.createElement("i"); tmp.style.color = brandColor; document.body.appendChild(tmp);
      const brandRgb = getComputedStyle(tmp).color; tmp.remove();
      return { logoutH: btn.getBoundingClientRect().height, lh, svg: !!brand.querySelector('img[src*=logo-icon]'),
               emoji: /[\u{1F300}-\u{1FAFF}]/u.test(brand.textContent), primaryBg, brandRgb };
    })()`);
    if (r.logoutH > 40 || !r.svg || r.emoji || r.primaryBg !== r.brandRgb) throw new Error(JSON.stringify(r));
    return 'Đăng xuất cao ' + Math.round(r.logoutH) + 'px, nút chính ' + r.primaryBg;
  });
  await check('Quản trị: mở chi tiết đơn và xác nhận đơn', async () => {
    await b.evaluate('location.hash = "#orders"');
    const code = await b.evaluate(`(async () => {
      const prods = await DocaApi.get("/api/products");
      const v = prods.products[0].variants[0];
      const o = await DocaApi.post("/api/orders", { customer: { name: "Khách Thử 2", phone: "0907654321", email: "thu2.e2e@example.com", address: "2 Đường Thử, Quận 3" }, items: [{ variantId: v.id, quantity: 1 }], paymentMethod: "cod", shippingMethod: "standard" });
      return o.orderId;
    })()`);
    await b.evaluate('location.hash = "#dashboard"');
    await sleep(200);
    await b.evaluate('location.hash = "#orders"');
    await b.waitFor(`!!document.querySelector('#orderList [data-order="${code}"]')`);
    await b.evaluate(`document.querySelector('#orderList [data-order="${code}"]').click()`);
    await b.waitFor('!!document.querySelector("#admDialogBody [data-next=confirmed]")');
    if (!await b.evaluate('document.querySelector("#admDialogBody .adm-kv").textContent.includes("thu2.e2e@example.com")')) throw new Error('chi tiết đơn không hiện email khách');
    await shot('12-admin-chi-tiet-don');
    await b.evaluate('document.querySelector("#admDialogBody [data-next=confirmed]").click()');
    await b.waitFor('/Đã xác nhận/.test(document.querySelector("#admDialogBody .adm-kv").textContent)');
    await sleep(100);
    const outbox = require('../../src/services/mailer').outbox;
    if (!outbox.some((m) => m.to === 'thu2.e2e@example.com' && m.subject === `Đơn đã được xác nhận ${code}`)) throw new Error('không có thư báo xác nhận cho khách');
    state.adminOrderCode = code;
    return code + ' → Đã xác nhận, khách nhận thư';
  });
  await check('Email báo đơn mới: có thư cho bếp, link trong thư mở đúng đơn', async () => {
    const code = state.adminOrderCode;
    const mail = require('../../src/services/mailer').outbox.find((m) => m.subject.includes(code));
    if (!mail) throw new Error('không có thư báo đơn ' + code);
    const link = (mail.text.match(/Xử lý đơn: (\S+)/) || [])[1] || '';
    const hash = link.slice(link.indexOf('#'));
    if (hash !== '#orders?q=' + code) throw new Error('link sai: ' + link);
    await b.go('/admin/' + hash, 'admin link email');
    await b.waitFor(`document.querySelectorAll('#orderList [data-order]').length === 1 && !!document.querySelector('#orderList [data-order="${code}"]')`);
    const q = await b.evaluate('document.getElementById("orderSearch").value');
    if (q !== code) throw new Error('ô tìm kiếm: ' + q);
    return mail.to + ' · ' + mail.subject;
  });
  await check('Quản trị: sửa giá một quy cách rồi trả lại', async () => {
    await b.go('/admin/#products', 'admin sản phẩm');
    await b.waitFor('document.querySelectorAll("#prodTable [data-edit]").length > 0');
    await shot('13-admin-san-pham');
    await b.evaluate('document.querySelector("#prodTable [data-edit]").click()');
    await b.waitFor('!!document.querySelector("#admDialogBody [data-save-variant]")');
    const sel = '#admDialogBody tr[data-variant] [data-f=price]';
    const before = await b.evaluate(`document.querySelector("${sel}").value`);
    // Đánh dấu dòng cũ rồi chờ hộp thoại vẽ lại (dòng mới không có dấu) để chắc máy chủ đã lưu xong
    const setPrice = async (v) => {
      await b.evaluate(`(() => { const i = document.querySelector("${sel}"); i.closest("tr").dataset.stale = "1"; i.value = "${v}"; document.querySelector("#admDialogBody [data-save-variant]").click(); })()`);
      await b.waitFor(`(() => { const i = document.querySelector("${sel}"); return i && !i.closest("tr").dataset.stale && i.value === "${v}"; })()`);
    };
    await setPrice(Number(before) + 1000);
    await shot('14-admin-sua-gia');
    await setPrice(before);
    return `giá ${before} → ${Number(before) + 1000} → ${before}`;
  });
  await check('Quản trị: nhập giá gốc → trang bán hiện giá gạch ngang, trang chủ hiện "Đang giảm giá"', async () => {
    const row = '#admDialogBody tr[data-variant]';
    const info = await b.evaluate(`(async () => {
      const tr = document.querySelector("${row}");
      const list = await DocaApi.get("/api/admin/products");
      const p = list.find((x) => x.variants.some((v) => String(v.id) === tr.dataset.variant));
      return { variantId: tr.dataset.variant, code: p.id, price: Number(tr.querySelector("[data-f=price]").value) };
    })()`);
    // Giá gốc không lớn hơn giá bán: bị từ chối
    await b.evaluate(`(() => { const tr = document.querySelector("${row}"); tr.querySelector("[data-f=compareAtPrice]").value = "${info.price}"; tr.querySelector("[data-save-variant]").click(); })()`);
    await b.waitFor('!document.getElementById("admFlash").hidden && document.getElementById("admFlash").classList.contains("err")');
    const cmp = info.price + 20000;
    await b.evaluate(`(() => { const tr = document.querySelector("${row}"); tr.dataset.stale = "1"; tr.querySelector("[data-f=compareAtPrice]").value = "${cmp}"; tr.querySelector("[data-save-variant]").click(); })()`);
    await b.waitFor(`(() => { const tr = document.querySelector("${row}"); return tr && !tr.dataset.stale && tr.querySelector("[data-f=compareAtPrice]").value === "${cmp}"; })()`);

    await b.go('/product.html?id=' + info.code, 'chi tiết đang giảm');
    await b.waitFor('document.getElementById("priceBox").classList.contains("is-sale") && !document.getElementById("detailSaleBadge").hidden');
    const was = await b.evaluate('document.getElementById("detailComparePrice").textContent');
    const badge = await b.evaluate('document.getElementById("detailSaleBadge").textContent');
    await shot('15-chi-tiet-giam-gia');
    await b.go('/index.html', 'trang chủ giảm giá');
    await b.waitFor('!document.getElementById("homeSaleSection").hidden && !!document.querySelector("#homeSale .p-card .badge-sale")');

    // Trả lại như cũ để các kiểm thử khác không bị ảnh hưởng
    await b.evaluate(`(async () => {
      const list = await DocaApi.get("/api/admin/products");
      const v = list.flatMap((p) => p.variants).find((x) => String(x.id) === "${info.variantId}");
      await DocaApi.put("/api/admin/variants/${info.variantId}", { label: v.label, grams: v.grams, price: v.price, compareAtPrice: "", isActive: v.isActive });
    })()`);
    return `${info.code}: gạch ngang ${was}, nhãn ${badge}; mã giá gốc ≤ giá bán bị từ chối`;
  });
  for (const [hash, sel, name] of [
    ['inventory', '#invTable [data-stock]', 'Kho hàng'],
    ['customers', '#custTable tr', 'Khách hàng'],
    ['contacts', '[data-msg]', 'Liên hệ'],
    ['dealers', '[data-dealer]', 'Đăng ký đại lý'],
    ['categories', '[data-cat]', 'Danh mục'],
    ['vouchers', '[data-voucher]', 'Mã giảm giá'],
    ['users', '[data-user]', 'Tài khoản']
  ]) {
    await check('Quản trị: mục ' + name, async () => {
      await b.go('/admin/#' + hash, 'admin ' + hash);
      await b.waitFor(`document.querySelectorAll(${JSON.stringify(sel)}).length > 0`);
      await shot('15-admin-' + hash);
      return 'có dữ liệu';
    });
  }
  await check('Quản trị: cập nhật trạng thái đơn đăng ký đại lý', async () => {
    await b.go('/admin/#dealers', 'admin đại lý');
    await b.waitFor('[...document.querySelectorAll("#admContent tr")].some((tr) => /Pet Shop E2E/.test(tr.textContent))');
    await b.evaluate('[...document.querySelectorAll("#admContent tr")].find((tr) => /Pet Shop E2E/.test(tr.textContent)).querySelector("[data-dealer]").click()');
    await b.waitFor('!!document.getElementById("dealerForm")');
    await b.evaluate('const f = document.getElementById("dealerForm"); f.status.value = "contacting"; f.adminNote.value = "Đã gọi E2E"; f.querySelector("button[type=submit]").click()');
    await b.waitFor('[...document.querySelectorAll("#admContent tr")].some((tr) => /Pet Shop E2E/.test(tr.textContent) && /Đang liên hệ/.test(tr.textContent) && /Đã gọi E2E/.test(tr.textContent))');
    return 'Mới → Đang liên hệ, có ghi chú';
  });
  await check('Quản trị: nhật ký kho có dòng bán hàng', async () => {
    await b.go('/admin/#inventory', 'admin nhật ký kho');
    await b.waitFor('!!document.querySelector("#invTabs [data-tab=logs]")');
    await b.evaluate('document.querySelector("#invTabs [data-tab=logs]").click()');
    await b.waitFor('/Bán hàng/.test(document.getElementById("invBody").textContent)');
    return 'có dòng "Bán hàng"';
  });
  await check('Quản trị: báo cáo doanh thu tháng này khớp API, có bảng theo ngày', async () => {
    await b.go('/admin/#reports', 'admin báo cáo');
    await b.waitFor('document.querySelectorAll("#reportCards .adm-card").length > 0');
    await shot('16-admin-bao-cao');
    const r = await b.evaluate(`(async () => {
      const from = document.getElementById("reportFrom").value, to = document.getElementById("reportTo").value;
      const api = await DocaApi.get("/api/admin/reports/revenue", { from, to });
      const shown = document.querySelector("#reportCards .adm-card strong").textContent.replace(/\\D/g, "");
      return { from, to, apiRevenue: api.summary.revenue, shown: Number(shown), orders: api.summary.orders,
               rows: document.querySelectorAll("#reportBody tr[data-day]").length,
               activeTab: document.querySelector("#reportPresets .is-active").dataset.preset };
    })()`);
    if (r.activeTab !== 'month' || !r.from.endsWith('-01') || r.shown !== r.apiRevenue || r.orders < 1 || r.rows < 1) throw new Error(JSON.stringify(r));
    return r.from + ' → ' + r.to + ': ' + r.orders + ' đơn, ' + r.apiRevenue + 'đ';
  });
  await check('Quản trị: chọn sai khoảng ngày báo lỗi; nút tải CSV tạo file đúng tên và nội dung', async () => {
    await b.evaluate(`(() => {
      document.getElementById("reportFrom").value = "2026-12-10";
      document.getElementById("reportTo").value = "2026-12-01";
      document.querySelector("#reportForm button[type=submit]").click();
    })()`);
    await b.waitFor('!document.getElementById("admFlash").hidden && /trước hoặc bằng/.test(document.getElementById("admFlash").textContent)');
    // Chặn lệnh tải file thật, chỉ ghi lại tên file và nội dung
    await b.evaluate(`(() => {
      window.__csv = [];
      HTMLAnchorElement.prototype.click = function () {
        const a = this;
        if (a.download) fetch(a.href).then((r) => r.text()).then((t) => window.__csv.push({ name: a.download, text: t }));
      };
      document.querySelector("[data-csv=daily]").click();
      document.querySelector("[data-csv=orders]").click();
    })()`);
    await b.waitFor('window.__csv.length === 2');
    const files = await b.evaluate('window.__csv.map((f) => ({ name: f.name, head: f.text.split("\\r\\n")[0], lines: f.text.split("\\r\\n").length, bom: f.text.charCodeAt(0) === 0xFEFF }))');
    const daily = files.find((f) => /theo-ngay/.test(f.name));
    const orders = files.find((f) => /don-hang/.test(f.name));
    if (!daily || !orders || !/^Ngày,Số đơn/.test(daily.head) || !/^Mã đơn,/.test(orders.head) || orders.lines < 3) throw new Error(JSON.stringify(files));
    return daily.name + ' (' + (daily.lines - 1) + ' dòng), ' + orders.name + ' (' + (orders.lines - 1) + ' dòng)';
  });
}

// In phiếu giao, chọn nhiều đơn đổi trạng thái, báo đơn mới (tiếp nối phiên quản trị của adminPanel)
async function adminOrderTools({ b, check, shot, sleep, db }) {
  const newOrder = (name) => b.evaluate(`(async () => {
    const prods = await DocaApi.get("/api/products");
    const v = prods.products[0].variants[0];
    const o = await DocaApi.post("/api/orders", { customer: { name: ${JSON.stringify(name)}, phone: "0907000111", address: "5 Đường Thử", district: "Quận 1", city: "TP. Hồ Chí Minh" }, items: [{ variantId: v.id, quantity: 2 }], paymentMethod: "cod", shippingMethod: "express" });
    return o.orderId;
  })()`);
  const codes = [];
  await check('Báo đơn mới: có đơn khi đang mở trang quản trị thì hiện khung báo và số trên tiêu đề tab', async () => {
    // Thêm ?tai-lai để trình duyệt tải lại hẳn trang (chỉ đổi #hash thì vẫn giữ các hàm kịch bản trước đã thay)
    await b.go('/admin/?tai-lai=1#orders', 'quản trị - báo đơn');
    // Lần hỏi đầu tiên xong thì số đơn chờ trên menu hiện ra
    await b.waitFor('!document.getElementById("admShell").hidden && !document.getElementById("navPending").hidden');
    codes.push(await newOrder('Khách Báo Đơn A'));
    await sleep(5200); // quay lại tab sau hơn 5 giây thì trang hỏi lại ngay
    await b.evaluate('window.dispatchEvent(new Event("focus"))');
    await b.waitFor(`!document.getElementById("admNotice").hidden && document.getElementById("admNoticeText").textContent.includes(${JSON.stringify(codes[0])})`);
    const title = await b.evaluate('document.title');
    if (!title.startsWith('(1) ')) throw new Error('tiêu đề: ' + title);
    await shot('16-admin-bao-don-moi');
    await b.evaluate('document.getElementById("admNoticeView").click()');
    await b.waitFor('document.getElementById("admNotice").hidden && document.querySelector("#orderTabs .is-active").dataset.status === "pending" && !document.title.startsWith("(")');
    return title;
  });
  await check('Chọn nhiều đơn: xác nhận hàng loạt; đơn sai quy trình được báo lại và vẫn đang chọn', async () => {
    codes.push(await newOrder('Khách Báo Đơn B'));
    await b.evaluate('location.hash = "#dashboard"');
    await sleep(200);
    await b.evaluate('location.hash = "#orders"');
    await b.waitFor(codes.map((c) => `!!document.querySelector('#orderList [data-select="${c}"]')`).join(' && '));
    await b.evaluate(`${JSON.stringify(codes)}.forEach((c) => document.querySelector('#orderList [data-select="' + c + '"]').click())`);
    await b.waitFor('!document.getElementById("orderBulk").hidden && document.getElementById("bulkCount").textContent === "Đã chọn 2 đơn"');
    if (await b.evaluate('document.getElementById("admDialog").open')) throw new Error('bấm ô chọn lại mở chi tiết đơn');
    await shot('17-admin-chon-nhieu-don');
    await b.evaluate('window.confirm = () => true; document.querySelector("#orderBulk [data-bulk=confirmed]").click()');
    await b.waitFor('/Đã chuyển 2 đơn/.test(document.getElementById("admFlash").textContent) && document.getElementById("orderBulk").hidden');
    // Từ "Đã xác nhận" không nhảy thẳng sang "Đang giao" được
    await b.evaluate('document.querySelector("#orderTabs [data-status=\'\']").click()');
    await b.waitFor(codes.map((c) => `!!document.querySelector('#orderList [data-select="${c}"]')`).join(' && '));
    await b.evaluate(`${JSON.stringify(codes)}.forEach((c) => document.querySelector('#orderList [data-select="' + c + '"]').click())`);
    await b.evaluate('document.querySelector("#orderBulk [data-bulk=shipping]").click()');
    await b.waitFor('/2 đơn không chuyển được/.test(document.getElementById("admFlash").textContent)');
    const left = await b.evaluate('document.getElementById("bulkCount").textContent');
    if (left !== 'Đã chọn 2 đơn') throw new Error('sau khi lỗi: ' + left);
    return 'xác nhận 2 đơn; chuyển sai quy trình bị từ chối, vẫn chọn ' + left.replace('Đã chọn ', '');
  });
  await check('In phiếu giao: nút In mở trang phiếu, mỗi đơn một phiếu, ghi số tiền thu hộ', async () => {
    await b.evaluate('window.__opened = []; window.open = (u) => { window.__opened.push(u); return {}; }; document.getElementById("bulkPrint").click()');
    const url = await b.evaluate('window.__opened[0] || ""');
    if (!url.startsWith('/admin/print.html?codes=') || !url.endsWith('&auto=1')) throw new Error('url ' + url);
    await b.go(url.replace('&auto=1', ''), 'in phiếu');
    await b.waitFor('document.querySelectorAll(".pr-slip").length === 2');
    const r = await b.evaluate(`({
      codes: [...document.querySelectorAll(".pr-slip")].map((s) => s.dataset.order),
      cod: [...document.querySelectorAll(".pr-collect.is-cod strong")].map((x) => x.textContent),
      checks: document.querySelectorAll(".pr-slip .pr-check").length,
      printable: !document.getElementById("prPrint").disabled
    })`);
    if (r.codes.join() !== codes.join() || r.cod.length !== 2 || !r.printable) throw new Error(JSON.stringify(r));
    await shot('18-phieu-giao-hang', { fullPage: true });
    return r.codes.join(', ') + ' · thu hộ ' + r.cod.join(', ');
  });
  await check('Đơn chuyển khoản chưa nhận tiền: chuyển sang "Đang giao" thì hỏi lại, đồng ý mới chuyển', async () => {
    await b.go('/admin/?tai-lai=2#orders', 'quản trị - chuyển khoản');
    await b.waitFor('!document.getElementById("admShell").hidden');
    const code = await b.evaluate(`(async () => {
      const prods = await DocaApi.get("/api/products");
      const v = prods.products[0].variants[0];
      const o = await DocaApi.post("/api/orders", { customer: { name: "Khách Chuyển Khoản", phone: "0907000222", address: "6 Đường Thử", district: "Phường Bến Thành", city: "TP. Hồ Chí Minh" }, items: [{ variantId: v.id, quantity: 1 }], paymentMethod: "bank" });
      for (const status of ["confirmed", "preparing"]) await DocaApi.patch("/api/admin/orders/" + o.orderId + "/status", { status });
      return o.orderId;
    })()`);
    const expected = /\/api\/admin\/orders\/[^/]+\/status$/;
    b.expectedFailures.push(expected);
    try {
      // Lần đầu bấm Hủy ở câu hỏi: đơn giữ nguyên; lần hai đồng ý: đơn chuyển sang Đang giao
      await b.evaluate(`window.__asked = []; window.__answer = false; window.confirm = (m) => { window.__asked.push(m); return window.__answer; }`);
      await b.evaluate(`location.hash = "#dashboard"`);
      await sleep(200);
      await b.evaluate(`location.hash = "#orders"`);
      await b.waitFor(`!!document.querySelector('#orderList [data-order="${code}"]')`);
      await b.evaluate(`document.querySelector('#orderList [data-order="${code}"] td:nth-child(2)').click()`);
      await b.waitFor('!!document.querySelector("#admDialog [data-next=shipping]")');
      await b.evaluate('document.querySelector("#admDialog [data-next=shipping]").click()');
      await b.waitFor('window.__asked.length === 1');
      await sleep(300);
      const [{ status: s1 }] = await db.query('SELECT status FROM orders WHERE order_code = ?', [code]);
      if (s1 !== 'preparing') throw new Error('bấm Hủy mà đơn vẫn đổi: ' + s1);
      if (!/chưa ghi nhận đã nhận tiền/.test(await b.evaluate('window.__asked[0]'))) throw new Error('câu hỏi: ' + await b.evaluate('window.__asked[0]'));
      await b.evaluate('window.__answer = true; document.querySelector("#admDialog [data-next=shipping]").click()');
      await b.waitFor('/Đã cập nhật trạng thái đơn/.test(document.getElementById("admFlash").textContent)');
      const [{ status: s2 }] = await db.query('SELECT status FROM orders WHERE order_code = ?', [code]);
      if (s2 !== 'shipping') throw new Error('sau khi đồng ý: ' + s2);
      return code + ': hỏi lại, Hủy thì giữ nguyên, đồng ý thì chuyển Đang giao';
    } finally {
      b.expectedFailures.splice(b.expectedFailures.indexOf(expected), 1);
    }
  });
}

// Kho: nhập lô có hạn dùng, xem lô sắp hết hạn, ghi hủy hàng, báo cáo hàng hủy
async function adminInventoryBatches({ b, check, shot }) {
  const soon = new Date(Date.now() + 7 * 3600000 + 3 * 86400000).toISOString().slice(0, 10);
  await check('Sản phẩm: lưu sản phẩm A về muộn sau khi đã mở sản phẩm B thì không thay mất biểu mẫu B đang nhập', async () => {
    await b.go('/admin/#products', 'sản phẩm - lưu muộn');
    await b.waitFor('document.querySelectorAll("#prodTable [data-edit]").length >= 2');
    await holdApi(b, 'PUT', '/api/admin/products/\\d+$');
    try {
      const a = await b.evaluate('document.querySelectorAll("#prodTable [data-edit]")[0].dataset.edit');
      await b.evaluate('document.querySelectorAll("#prodTable [data-edit]")[0].click()');
      await b.waitFor('!!document.getElementById("productForm")');
      await b.evaluate('document.querySelector("#productForm [type=submit]").click()');
      await b.waitFor('window.__net.held.length === 1');
      await b.evaluate('document.getElementById("admDialogClose").click()');
      const bId = await b.evaluate('document.querySelectorAll("#prodTable [data-edit]")[1].dataset.edit');
      await b.evaluate('document.querySelectorAll("#prodTable [data-edit]")[1].click()');
      await b.waitFor('!!document.getElementById("productForm") && document.getElementById("admDialog").open');
      const titleB = await b.evaluate('document.getElementById("admDialogTitle").textContent');
      await b.evaluate('document.querySelector("#productForm [name=name]").value = "Tên đang gõ dở E2E"');
      await releaseApi(b);
      const st = JSON.parse(await b.evaluate(`JSON.stringify({
        open: document.getElementById("admDialog").open,
        title: document.getElementById("admDialogTitle").textContent,
        name: (document.querySelector("#productForm [name=name]") || {}).value,
        flashOk: document.getElementById("admFlash").classList.contains("ok"),
        flash: document.getElementById("admFlash").textContent
      })`));
      if (!st.flashOk) throw new Error('lưu sản phẩm A không thành công: ' + st.flash);
      if (!st.open || st.title !== titleB || st.name !== 'Tên đang gõ dở E2E') {
        throw new Error(`biểu mẫu B bị thay (A=${a}, B=${bId}): ` + JSON.stringify(st));
      }
      await b.evaluate('document.getElementById("admDialogClose").click()');
      return `lưu ${a} xong, biểu mẫu ${bId} còn nguyên; báo: ${st.flash}`;
    } finally {
      await restoreApi(b);
    }
  });
  await check('Kho: bảng tồn kho về muộn sau khi đã chuyển sang tab Lô thì không vẽ đè lên tab Lô', async () => {
    await b.go('/admin/#inventory', 'kho - tải muộn');
    await b.waitFor('!!document.querySelector("#invTable [data-stock]")');
    await holdApi(b, 'GET', '/api/admin/inventory$');
    try {
      // Bấm lại tab Tồn kho (bắt đầu tải, bị giữ), rồi chuyển ngay sang tab Lô
      await b.evaluate('document.querySelector("#invTabs [data-tab=stock]").click()');
      await b.waitFor('window.__net.held.length === 1');
      await b.evaluate('document.querySelector("#invTabs [data-tab=batches]").click()');
      await b.waitFor('!!document.getElementById("batchTable")');
      await releaseApi(b);
      const state = JSON.parse(await b.evaluate(`JSON.stringify({
        tab: document.querySelector("#invTabs .is-active").dataset.tab,
        batchTable: !!document.getElementById("batchTable"),
        invTable: !!document.getElementById("invTable")
      })`));
      if (state.tab !== 'batches' || !state.batchTable || state.invTable) {
        throw new Error('tab Lô bị bảng tồn kho vẽ đè: ' + JSON.stringify(state));
      }
      return 'tab Lô giữ nguyên sau khi bảng tồn kho về muộn';
    } finally {
      await restoreApi(b);
    }
  });
  await check('Kho: lưu nhập kho về muộn sau khi đã đóng hộp thoại và sang tab Lô thì vẫn báo kết quả, không vẽ đè tab Lô', async () => {
    await b.go('/admin/?e2e=luu-muon#inventory', 'kho - lưu muộn');
    await b.waitFor('!!document.querySelector("#invTable [data-stock]")');
    await holdApi(b, 'POST', '/api/admin/variants/\\d+/stock$');
    try {
      await b.evaluate('document.querySelector("#invTable [data-stock]").click()');
      await b.waitFor('!!document.getElementById("stockForm")');
      await b.evaluate(`(() => {
        const f = document.getElementById("stockForm");
        f.querySelector('input[name="kind"][value="adjust"]').click();
        f.elements.qty.value = "1";
        f.elements.note.value = "E2E lưu về muộn";
        f.querySelector("[type=submit]").click();
      })()`);
      await b.waitFor('window.__net.held.length === 1');
      await b.evaluate('document.getElementById("admDialogClose").click()');
      await b.evaluate('document.querySelector("#invTabs [data-tab=batches]").click()');
      await b.waitFor('!!document.getElementById("batchTable")');
      await releaseApi(b);
      const st = JSON.parse(await b.evaluate(`JSON.stringify({
        tab: document.querySelector("#invTabs .is-active").dataset.tab,
        batchTable: !!document.getElementById("batchTable"),
        invTable: !!document.getElementById("invTable"),
        dialogOpen: document.getElementById("admDialog").open,
        flash: document.getElementById("admFlash").textContent
      })`));
      if (st.tab !== 'batches' || !st.batchTable || st.invTable || st.dialogOpen) throw new Error('vẽ đè sau khi lưu: ' + JSON.stringify(st));
      if (!/Tồn kho mới/.test(st.flash)) throw new Error('không báo kết quả lưu: ' + st.flash);
      return 'tab Lô giữ nguyên; báo: ' + st.flash;
    } finally {
      await restoreApi(b);
    }
  });
  await check('Kho: nhập lô có hạn dùng từ hộp thoại, lô hiện ở tab Lô & hạn dùng là "Sắp hết hạn"', async () => {
    await b.go('/admin/?kho=1#inventory', 'kho - nhập lô');
    await b.waitFor('!!document.querySelector("#invTable [data-stock]")');
    const name = await b.evaluate('document.querySelector("#invTable tr[data-variant] td").textContent');
    await b.evaluate('document.querySelector("#invTable [data-stock]").click()');
    await b.waitFor('!!document.getElementById("stockForm") && !!document.querySelector("#variantBatches table")');
    await b.evaluate(`(() => {
      const f = document.getElementById("stockForm");
      f.elements.qty.value = "6";
      f.elements.expiresOn.value = "${soon}";
      f.elements.batchCode.value = "E2E-LO1";
      f.querySelector("[type=submit]").click();
    })()`);
    await b.waitFor('!document.getElementById("admDialog").open && /Tồn kho mới/.test(document.getElementById("admFlash").textContent)');
    await b.evaluate('document.querySelector("#invTabs [data-tab=batches]").click()');
    await b.waitFor('[...document.querySelectorAll("#batchTable tr[data-batch]")].some((tr) => tr.textContent.includes("E2E-LO1"))');
    const row = await b.evaluate('[...document.querySelectorAll("#batchTable tr[data-batch]")].find((tr) => tr.textContent.includes("E2E-LO1")).textContent.replace(/\\s+/g, " ")');
    if (!/Sắp hết hạn/.test(row) || !/6 \/ 6/.test(row)) throw new Error(row);
    const nav = await b.evaluate('document.getElementById("navBatches").hidden');
    await shot('19-kho-lo-han-dung');
    return name.trim() + ' · ' + row.trim().slice(0, 80) + (nav ? '' : ' · menu Kho có số lô cần xử lý');
  });
  await check('Kho: ghi hủy hàng theo lô, có trong báo cáo Hàng hủy và nhật ký kho', async () => {
    await b.evaluate('[...document.querySelectorAll("#batchTable tr[data-batch]")].find((tr) => tr.textContent.includes("E2E-LO1")).querySelector("[data-dispose]").click()');
    await b.waitFor('!!document.getElementById("disposeForm")');
    await shot('20-kho-chi-tiet-lo');
    await b.evaluate(`(() => {
      window.confirm = () => true;
      const f = document.getElementById("disposeForm");
      f.elements.qty.value = "2";
      f.elements.reason.value = "damaged";
      f.elements.note.value = "Móp lon khi xếp kệ";
      f.querySelector("[type=submit]").click();
    })()`);
    await b.waitFor('/Đã ghi hủy 2/.test(document.getElementById("admFlash").textContent)');
    await b.evaluate('document.querySelector("#invTabs [data-tab=disposals]").click()');
    await b.waitFor('!!document.getElementById("disposalRange") && document.body.textContent.includes("Móp lon khi xếp kệ")');
    const total = await b.evaluate('document.querySelector("#invBody .adm-card strong").textContent');
    await shot('21-kho-hang-huy');
    await b.evaluate('document.querySelector("#invTabs [data-tab=logs]").click()');
    await b.waitFor('!!document.querySelector("#invBody table") && document.querySelector("#invBody tbody tr").textContent.includes("Hủy hàng")');
    return 'đã hủy ' + total + ' sản phẩm (Hỏng bao bì, rách túi)';
  });
}

// Giá vốn trong kho, lãi gộp trong báo cáo, đối soát tiền COD, hoàn tiền trong chi tiết đơn
async function adminMoney({ b, check, shot }) {
  await check('Kho: quản trị viên đặt giá vốn, bảng tồn kho hiện giá vốn và biên lãi', async () => {
    await b.go('/admin/?gv=1#inventory', 'kho - giá vốn');
    await b.waitFor('!!document.querySelector("#invTable [data-stock]")');
    await b.evaluate('document.querySelector("#invTable [data-stock]").click()');
    await b.waitFor('!!document.getElementById("costForm")');
    await b.evaluate(`(() => { const f = document.getElementById("costForm"); f.elements.costPrice.value = "20000"; f.querySelector("[type=submit]").click(); })()`);
    await b.waitFor('/Đã lưu giá vốn/.test(document.getElementById("admFlash").textContent)');
    await b.evaluate('document.getElementById("admDialogClose").click()');
    const row = await b.evaluate('document.querySelector("#invTable tr[data-variant]").textContent.replace(/\\s+/g, " ")');
    if (!/20\.000/.test(row) || !/%/.test(row)) throw new Error(row);
    return row.trim().slice(0, 90);
  });
  let code = '';
  await check('Đối soát tiền: đơn COD đã giao hiện trong danh sách chờ, chọn rồi ghi nhận đã nhận tiền', async () => {
    code = await b.evaluate(`(async () => {
      const p = await DocaApi.get("/api/products");
      const v = p.products[0].variants[0];
      const o = await DocaApi.post("/api/orders", { customer: { name: "Khách Đối Soát", phone: "0907000222", address: "8 Đường Thử", city: "TP. Hồ Chí Minh" }, items: [{ variantId: v.id, quantity: 2 }], paymentMethod: "cod" });
      for (const s of ["confirmed", "preparing", "shipping", "completed"]) await DocaApi.patch("/api/admin/orders/" + o.orderId + "/status", { status: s });
      return o.orderId;
    })()`);
    await b.go('/admin/?ds=1#money', 'đối soát tiền');
    await b.waitFor(`!!document.querySelector('#codBox [data-cod="${code}"]')`);
    await b.evaluate(`(() => {
      const cb = document.querySelector('#codBox [data-cod="${code}"]');
      cb.checked = true; cb.dispatchEvent(new Event("change", { bubbles: true }));
      document.querySelector("#codForm [name=note]").value = "Phiên thử 01";
    })()`);
    const sum = await b.evaluate('document.getElementById("codSum").textContent');
    await shot('22-doi-soat-tien');
    await b.evaluate('document.querySelector("#codForm [type=submit]").click()');
    await b.waitFor('/Đã ghi nhận 1 đơn/.test(document.getElementById("admFlash").textContent)');
    await b.waitFor(`!document.querySelector('#codBox [data-cod="${code}"]') && document.body.textContent.includes("Phiên thử 01")`);
    return code + ' · ' + sum.trim();
  });
  await check('Chi tiết đơn: tiền COD đã nhận về, lãi gộp, ghi hoàn tiền có số tiền và lý do', async () => {
    await b.evaluate(`document.querySelector('[data-open-order="${code}"]') ? document.querySelector('[data-open-order="${code}"]').click() : null`);
    await b.go('/admin/?hoan=1#orders', 'đơn - hoàn tiền');
    await b.waitFor('typeof DocaApi !== "undefined" && !!document.querySelector("#admContent table")');
    await b.evaluate(`[...document.querySelectorAll("#admContent tr")].find((tr) => tr.textContent.includes("${code}")).click()`);
    await b.waitFor('!!document.getElementById("payStatus")');
    const info = await b.evaluate('document.getElementById("admDialogBody").textContent.replace(/\\s+/g, " ")');
    if (!/Đã nhận về/.test(info) || !/Lãi gộp/.test(info)) throw new Error(info.slice(0, 300));
    await b.evaluate(`(() => {
      const s = document.getElementById("payStatus"); s.value = "refunded"; s.dispatchEvent(new Event("change"));
      document.getElementById("refundAmount").value = "10000";
      document.getElementById("refundReason").value = "Hộp bị móp khi giao";
    })()`);
    const visible = await b.evaluate('!document.getElementById("refundFields").hidden');
    if (!visible) throw new Error('Không hiện ô số tiền hoàn');
    await b.evaluate('document.getElementById("savePay").click()');
    await b.waitFor('/Đã ghi hoàn tiền/.test(document.getElementById("admFlash").textContent)');
    await b.waitFor('/Hộp bị móp khi giao/.test(document.getElementById("admDialogBody").textContent)');
    await shot('23-don-hoan-tien');
    return 'COD đã nhận về, hoàn 10.000đ';
  });
  await check('Báo cáo: quản trị viên thấy lãi gộp theo ngày, danh mục, sản phẩm', async () => {
    await b.go('/admin/?bc=1#reports', 'báo cáo - lãi gộp');
    await b.waitFor('!!document.getElementById("profitBox")');
    const text = await b.evaluate('document.getElementById("profitBox").textContent.replace(/\\s+/g, " ")');
    if (!/Lãi gộp/.test(text) || !/Hoàn tiền: −10\.000/.test(text)) throw new Error(text.slice(0, 300));
    await shot('24-bao-cao-lai-gop');
    return text.match(/Lãi gộp [^B]{0,40}/)[0].trim();
  });
}

// Khách quên mật khẩu, website chưa gửi được email: quản trị viên tạo link, khách mở link đặt mật khẩu mới
async function adminResetLink({ b, check, shot, db, admin }) {
  await check('Khách hàng: tạo link đặt lại mật khẩu, sao chép; mở link đặt được mật khẩu mới', async () => {
    const name = 'Khách Quên Mật Khẩu';
    await db.query("INSERT INTO users (full_name, email, phone, password_hash, role) VALUES (?, 'quenmk.e2e@example.com', '0908777666', 'chua-dat', 'customer')", [name]);
    await b.go('/admin/?rl=1#customers', 'khách hàng - link mật khẩu');
    const row = `[...document.querySelectorAll("#custTable tr[data-customer]")].find((tr) => tr.textContent.includes("${name}"))`;
    await b.waitFor(`!!${row}`);
    await b.evaluate(`${row}.click()`);
    await b.waitFor('!!document.getElementById("makeResetLink")');
    await b.evaluate('document.getElementById("makeResetLink").click()');
    await b.waitFor('!document.getElementById("resetLinkResult").hidden');
    const link = await b.evaluate('document.getElementById("resetLinkUrl").value');
    if (!link.startsWith(b.baseUrl + '/reset-password.html#token=')) throw new Error('link sai địa chỉ');
    await shot('39-link-dat-lai-mat-khau');
    await b.evaluate('document.getElementById("copyResetLink").click()');
    await b.waitFor('/sao chép/i.test(document.getElementById("resetLinkNote").textContent)');
    const note = await b.evaluate('document.getElementById("resetLinkNote").textContent');
    // Khách mở link trên máy của mình (không đăng nhập quản trị)
    await b.evaluate('fetch("/api/auth/logout", { method: "POST" }).then(() => 1)');
    try {
      await b.go('/reset-password.html' + link.slice(link.indexOf('#')), 'khách mở link');
      await b.waitFor('!document.getElementById("resetForm").hidden');
      await b.evaluate('document.getElementById("resetPassword").value = "MatKhauMoi456"; document.getElementById("resetPassword2").value = "MatKhauMoi456"; document.querySelector("#resetForm button").click()');
      await b.waitFor('location.pathname === "/account.html" && !document.getElementById("accountNotice").hidden && document.getElementById("accountHello").textContent.length > 0', 10000);
      await b.waitFor('!!document.getElementById("ordersBox").textContent.trim() && !/Đang tải/.test(document.getElementById("ordersBox").textContent)');
    } finally {
      await b.evaluate(`fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(${JSON.stringify({ email: admin.email, password: admin.password })}) }).then(() => 1)`);
    }
    return note;
  });
}

// Các lỗi nhỏ sửa ngày 01/01/2027 (L6, L13, L15, L16, L17 trong ket-qua-kiem-thu.md, đơn COD đã hủy)
async function smallFixes({ b, check, shot, db }) {
  await check('Tìm theo tên vị, quy cách: "ca hoi" trong Súp thưởng cho mèo ra món có vị cá hồi', async () => {
    await b.go('/collections.html?q=ca+hoi&pet=cat&category=sup-thuong', 'tìm theo vị');
    await b.waitFor('document.querySelectorAll("#collectionsGrid .p-card").length > 0');
    return b.evaluate('[...document.querySelectorAll("#collectionsGrid .p-card-title")].map((x) => x.textContent.trim()).join(", ")');
  });
  await check('Chi tiết đồ dùng không có tiêu đề trống; đồ ăn vẫn có phần Cho ăn và bảo quản', async () => {
    const shown = async (id) => {
      await b.go('/product.html?id=' + id, 'hướng dẫn ' + id);
      await b.waitFor('!document.getElementById("productInfo").hidden');
      return b.evaluate('getComputedStyle(document.getElementById("guideCol")).display !== "none"');
    };
    if (await shown('dp-161')) throw new Error('đồ dùng vẫn hiện khối trống');
    if (!await shown('dp-144')) throw new Error('đồ ăn mất phần hướng dẫn');
    return 'dp-161 ẩn, dp-144 hiện';
  });
  await check('Trang chủ, Giới thiệu chỉ nhắc chuyển khoản khi cửa hàng có tài khoản nhận tiền', async () => {
    const out = [];
    for (const page of ['/index.html', '/about.html']) {
      await b.go(page, 'câu thanh toán');
      await b.evaluate('DocaStore.configReady.then(() => 1)');
      const r = JSON.parse(await b.evaluate('JSON.stringify({ bank: !!DocaStore.bankInfo, shown: [...document.querySelectorAll("[data-if-bank]")].map((e) => !e.hidden) })'));
      if (r.shown.length !== 1 || r.shown[0] !== r.bank) throw new Error(page + ' ' + JSON.stringify(r));
      out.push(r.bank ? 'có nhắc' : 'không nhắc');
    }
    return out.join(', ');
  });
  await check('Máy chủ lỗi: trang sản phẩm hiện trang báo lỗi; quản trị, tài khoản nói lý do, không đẩy sang đăng nhập', async () => {
    const catalog = require('../../src/services/catalog');
    const real = catalog.getProductByCode;
    const expected = [/product\.html\?id=dp-144/, /auth\/me/, /ERR_BLOCKED_BY_CLIENT/];
    b.expectedFailures.push(...expected);
    try {
      catalog.getProductByCode = async () => { throw new Error('mất kết nối CSDL (giả lập)'); };
      await b.go('/product.html?id=dp-144', 'trang sản phẩm khi lỗi');
      await b.waitFor('/Trang đang gặp sự cố/.test(document.querySelector("h1").textContent)');
      await shot('40-trang-bao-loi');
      catalog.getProductByCode = real;
      await b.evaluate('document.getElementById("reloadBtn").click()');
      await b.waitFor('document.querySelectorAll("#weightOptions .variant-pill").length > 0', 10000);
      await b.send('Network.enable');
      await b.send('Network.setBlockedURLs', { urls: ['*/api/auth/me*'] });
      for (const [url, box] of [['/admin/?loi=1', 'admLoading'], ['/account.html?loi=1', 'accountNotice']]) {
        await b.go(url, 'mất kết nối ' + url);
        await b.waitFor(`!document.getElementById("${box}").hidden && /Không kết nối được máy chủ/.test(document.getElementById("${box}").textContent)`);
      }
    } finally {
      catalog.getProductByCode = real;
      await b.send('Network.setBlockedURLs', { urls: [] });
      expected.forEach((x) => b.expectedFailures.splice(b.expectedFailures.indexOf(x), 1));
    }
    return 'tải lại là vào được sản phẩm';
  });
  await check('Quản trị 390px: thanh đầu trang không bị kéo cao khi trang ít dòng; đơn COD đã hủy không có "Đã thanh toán"', async () => {
    const [o] = await db.query("SELECT order_code FROM orders WHERE payment_method = 'cod' AND payment_status = 'unpaid' AND status = 'cancelled' LIMIT 1");
    await b.viewport(390, 844, true);
    try {
      await b.go('/admin/?nho=1#customers', 'khách hàng 390');
      await b.waitFor('!!document.querySelector("#custTable table, #custTable .adm-empty")');
      const h = await b.evaluate('Math.round(document.querySelector(".adm-side").getBoundingClientRect().height)');
      await shot('41-quan-tri-390');
      if (h > 130) throw new Error('thanh đầu trang cao ' + h + 'px');
      await b.go('/admin/?nho=2#orders', 'đơn COD đã hủy');
      await b.waitFor(`!!document.querySelector('[data-order="${o.order_code}"]')`);
      await b.evaluate(`document.querySelector('[data-order="${o.order_code}"]').click()`);
      await b.waitFor('!!document.getElementById("payStatus")');
      const r = await b.evaluate('[...document.getElementById("payStatus").options].map((x) => x.value).join(",") + " " + document.getElementById("savePay").disabled');
      if (r !== 'unpaid true') throw new Error(r);
      return `cao ${h}px`;
    } finally {
      await b.viewport(1440, 900);
    }
  });
}

async function mobile({ b, check, shot, sleep }) {
  await b.viewport(390, 844, true);
  for (const [url, name, ready] of [
    ['/index.html', '20-mobile-trang-chu', '#homePicks .p-card'],
    ['/khau-phan.html', '26-mobile-khau-phan', '#portionRecs .p-card'],
    ['/collections.html', '21-mobile-thuc-don', '#collectionsGrid .p-card'],
    ['/product.html?id=dp-145', '22-mobile-chi-tiet', '#weightOptions .variant-pill'],
    ['/checkout.html', '24-mobile-thanh-toan', 'form'],
    ['/dai-ly.html', '42-mobile-dai-ly', '#dealerGoods li'],
    ['/admin/#orders', '23-mobile-admin', '#orderList [data-order]'],
    ['/admin/#reports', '32-mobile-bao-cao', '#reportCards .adm-card']
  ]) {
    await check('Điện thoại 390px: ' + url + ' không tràn ngang', async () => {
      await b.go(url, 'mobile ' + url);
      await b.waitFor(`document.querySelectorAll(${JSON.stringify(ready)}).length > 0`);
      await sleep(300);
      await shot(name);
      const sw = await b.evaluate('document.documentElement.scrollWidth');
      // Trang chi tiết: cuộn qua nút chính thì hiện thanh mua cố định
      if (url.startsWith('/product.html')) {
        await b.evaluate('window.scrollTo(0, document.getElementById("addRow").getBoundingClientRect().bottom + window.scrollY + 200)');
        await b.waitFor('!document.getElementById("buyBar").hidden && getComputedStyle(document.getElementById("buyBar")).position === "fixed"');
        await shot('28-mobile-thanh-mua');
        await b.evaluate('window.scrollTo(0, 0)');
        await b.waitFor('document.getElementById("buyBar").hidden');
      }
      // Có món trong giỏ để trang thanh toán ở bước sau hiện đủ nội dung
      if (url.startsWith('/product.html')) {
        await b.evaluate('document.getElementById("addToCartDetailBtn").click()');
        await sleep(800);
      }
      // Trang thanh toán: tóm tắt thu gọn, bấm mở được; nút đặt hàng dính đáy màn hình
      if (url === '/checkout.html') {
        const bar = await b.evaluate(`(() => {
          const r = document.querySelector(".place-order-bar").getBoundingClientRect();
          return { pos: getComputedStyle(document.querySelector(".place-order-bar")).position, bottom: Math.round(r.bottom), h: innerHeight,
                   bodyShown: getComputedStyle(document.getElementById("summaryBody")).display !== "none" };
        })()`);
        if (bar.pos !== 'sticky' || bar.bottom > bar.h + 1 || bar.bodyShown) throw new Error(JSON.stringify(bar));
        await b.evaluate('document.getElementById("summaryToggle").click()');
        await b.waitFor('getComputedStyle(document.getElementById("summaryBody")).display !== "none"');
        await shot('31-mobile-thanh-toan-mo-tom-tat');
      }
      // Quản trị trên điện thoại: menu một hàng cuộn ngang, không chiếm nửa màn hình
      if (url.startsWith('/admin/')) {
        const nav = await b.evaluate('(() => { const n = document.getElementById("admNav"); const tops = new Set([...n.querySelectorAll("a")].map((a) => Math.round(a.getBoundingClientRect().top))); return { rows: tops.size, side: Math.round(document.querySelector(".adm-side").getBoundingClientRect().height) }; })()');
        if (nav.rows !== 1 || nav.side > 150) throw new Error('menu quản trị: ' + JSON.stringify(nav));
      }
      if (sw > 392) throw new Error('scrollWidth = ' + sw);
      return 'scrollWidth ' + sw;
    });
  }
  await b.viewport(1440, 900);
}

module.exports = [homepage, motionEffects, portionsAndGuides, cartAndVoucher, checkoutAndTracking, catalogPages, backLinks, listing, sharedLayout, customerAccount, forgotPassword, adminPanel, adminOrderTools, adminInventoryBatches, adminMoney, adminResetLink, smallFixes, mobile];
