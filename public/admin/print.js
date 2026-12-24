/**
 * DOCA PET — In phiếu giao hàng (mở từ trang quản trị).
 * /admin/print.html?codes=DC261223-1234,DC261223-5678[&auto=1]
 * auto=1: mở hộp thoại in ngay khi tải xong. Mỗi đơn một trang A5, có ô đánh dấu để soạn hàng
 * và số tiền shipper cần thu. Quyền xem đơn do máy chủ kiểm tra (chỉ nhân viên, quản trị viên).
 */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const codes = (params.get('codes') || '').split(',').map((c) => c.trim()).filter(Boolean);

  function esc(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function vnd(n) {
    return Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ';
  }
  function dateTime(iso) {
    return new Date(iso).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function showMessage(text) {
    $('prMessage').textContent = text;
    $('prMessage').hidden = false;
    $('prSummary').textContent = 'Không in được phiếu';
  }

  // Shipper cần biết thu bao nhiêu, hoặc không thu
  function collectBox(o) {
    if (o.statusCode === 'cancelled') return '<div class="pr-collect is-alert">ĐƠN ĐÃ HỦY – KHÔNG GIAO</div>';
    if (o.paymentStatus === 'refunded') return '<div class="pr-collect is-alert">ĐÃ HOÀN TIỀN – hỏi lại cửa hàng trước khi giao</div>';
    if (o.paymentStatus === 'paid') return '<div class="pr-collect">ĐÃ THANH TOÁN – KHÔNG THU TIỀN</div>';
    if (o.customer.paymentCode === 'cod') return `<div class="pr-collect is-cod"><span>Thu hộ (COD)</span><strong>${vnd(o.finalTotal)}</strong></div>`;
    return '<div class="pr-collect is-alert">CHƯA NHẬN CHUYỂN KHOẢN – kiểm tra trước khi giao</div>';
  }

  function slip(o, shop) {
    const count = o.items.reduce((s, it) => s + it.quantity, 0);
    const contact = [shop.hotline && 'Hotline ' + shop.hotline, shop.address].filter(Boolean).join(' · ');
    return `
      <article class="pr-slip" data-order="${esc(o.orderId)}">
        <header class="pr-head">
          <div>
            <strong class="pr-shop"><img class="pr-logo" src="/assets/brand/logo-icon.png" alt="" width="28" height="28">${esc(shop.name || 'DOCA PET')}</strong>
            ${contact ? `<small>${esc(contact)}</small>` : ''}
          </div>
          <div class="pr-code">
            <span>PHIẾU GIAO HÀNG</span>
            <strong>${esc(o.orderId)}</strong>
            <small>Đặt lúc ${esc(dateTime(o.createdAt))}</small>
          </div>
        </header>

        <section class="pr-to">
          <div><span class="pr-label">Người nhận</span><strong>${esc(o.customer.name)}</strong> · <strong>${esc(o.customer.phone)}</strong></div>
          <div><span class="pr-label">Địa chỉ</span>${esc(o.customer.address)}</div>
          <div><span class="pr-label">Cách giao</span>${esc(o.shippingLabel)}</div>
          ${o.deliveryNote ? `<div class="pr-note"><span class="pr-label">Ghi chú của khách</span>${esc(o.deliveryNote)}</div>` : ''}
        </section>

        <table class="pr-items">
          <thead><tr><th class="pr-check" aria-label="Đã soạn"></th><th>Sản phẩm</th><th>Quy cách</th><th class="num">SL</th><th class="num">Thành tiền</th></tr></thead>
          <tbody>
            ${o.items.map((it) => `<tr><td class="pr-check">☐</td><td>${esc(it.name)}${it.subscription ? ' <em>(định kỳ)</em>' : ''}</td><td>${esc(it.variantLabel)}</td><td class="num">${it.quantity}</td><td class="num">${vnd(it.unitPrice * it.quantity)}</td></tr>`).join('')}
          </tbody>
          <tfoot>
            <tr><td colspan="3">Tổng số món: ${count}</td><td class="num">Tạm tính</td><td class="num">${vnd(o.subtotal)}</td></tr>
            ${o.discount ? `<tr><td colspan="4" class="num">Giảm giá${o.promoCode ? ' (' + esc(o.promoCode) + ')' : ''}</td><td class="num">-${vnd(o.discount)}</td></tr>` : ''}
            <tr><td colspan="4" class="num">Phí giao hàng</td><td class="num">${o.shippingFee ? vnd(o.shippingFee) : 'Miễn phí'}</td></tr>
            <tr class="pr-total"><td colspan="4" class="num">Tổng cộng</td><td class="num">${vnd(o.finalTotal)}</td></tr>
          </tfoot>
        </table>

        ${collectBox(o)}

        <footer class="pr-sign">
          <div>Người soạn hàng</div>
          <div>Người giao</div>
          <div>Người nhận ký, ghi rõ họ tên</div>
        </footer>
      </article>`;
  }

  if (!codes.length) { showMessage('Chưa chọn đơn hàng nào để in.'); return; }

  $('prClose').addEventListener('click', () => { window.close(); });
  $('prPrint').addEventListener('click', () => window.print());

  DocaAuth.ready.then((user) => {
    if (!user) { DocaAuth.redirectToLogin(); return; }
    if (user.role !== 'staff' && user.role !== 'admin') { showMessage('Tài khoản của bạn không có quyền in phiếu giao hàng.'); return; }
    DocaApi.get('/api/admin/orders/print', { codes: codes.join(',') }).then((res) => {
      $('prSlips').innerHTML = res.orders.map((o) => slip(o, res.shop || {})).join('');
      $('prSummary').textContent = `${res.orders.length} phiếu giao hàng`;
      if (res.missing.length) {
        $('prMessage').textContent = 'Không tìm thấy đơn: ' + res.missing.join(', ');
        $('prMessage').hidden = false;
      }
      $('prPrint').disabled = false;
      document.title = `In ${res.orders.length} phiếu giao hàng | DOCA PET`;
      if (params.get('auto') === '1') setTimeout(() => window.print(), 300);
    }, (err) => {
      if (err.status === 401) { DocaAuth.redirectToLogin(); return; }
      showMessage(err.message);
    });
  });
})();
