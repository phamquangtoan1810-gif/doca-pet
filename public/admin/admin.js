/**
 * DOCA PET — Trang quản trị (một trang, chuyển mục bằng #hash).
 * Mọi quyền được máy chủ kiểm tra lại; ở đây chỉ ẩn các mục mà vai trò hiện tại không dùng được.
 */
(function () {
  'use strict';

  // Mỗi lần chuyển mục tăng routeGen. Kết quả GET của mục cũ về muộn thì bỏ qua,
  // để không ghi đè lên màn hình đang xem (bấm chuyển mục nhanh).
  let routeGen = 0;
  const never = () => new Promise(() => {});
  const api = Object.assign({}, window.DocaApi, {
    get(path, params) {
      const gen = routeGen;
      return window.DocaApi.get(path, params).then(
        (res) => (gen === routeGen ? res : never()),
        (err) => { if (gen !== routeGen) return never(); throw err; }
      );
    }
  });
  // Trong cùng một mục còn có tab, bộ lọc, hộp thoại: mỗi vùng hiển thị (slot) chỉ nhận kết quả của lần tải
  // gần nhất. Ví dụ đang tải bảng tồn kho thì bấm sang tab Lô: bảng tồn kho về sau không được vẽ đè lên tab Lô.
  const slotGen = {};
  function latest(slot, promise) {
    const gen = (slotGen[slot] = (slotGen[slot] || 0) + 1);
    return promise.then(
      (res) => (gen === slotGen[slot] ? res : never()),
      (err) => { if (gen !== slotGen[slot]) return never(); throw err; }
    );
  }
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const content = $('#admContent');
  const actions = $('#admActions');
  const dialog = $('#admDialog');
  const dialogBody = $('#admDialogBody');

  let me = null;
  const isAdmin = () => me && me.role === 'admin';

  const NEED_LABELS = {
    'ken-an': 'Bé kén ăn',
    'luoi-uong-nuoc': 'Mèo lười uống nước',
    'tieu-hoa': 'Tiêu hóa nhạy cảm',
    'long-da': 'Lông da xỉn màu'
  };
  const SPECIES_LABELS = { cho: 'Chó', meo: 'Mèo', chung: 'Chó & Mèo' };
  const ROLE_LABELS = { customer: 'Khách hàng', staff: 'Nhân viên', admin: 'Quản trị viên' };
  const REASON_LABELS = { order: 'Bán hàng', cancel: 'Hủy đơn, hoàn kho', import: 'Nhập kho', adjust: 'Điều chỉnh', dispose: 'Hủy hàng' };
  const ORDER_STATUSES = [
    ['', 'Tất cả'], ['pending', 'Chờ xác nhận'], ['confirmed', 'Đã xác nhận'], ['preparing', 'Đang chuẩn bị hàng'],
    ['shipping', 'Đang giao'], ['completed', 'Đã giao'], ['cancelled', 'Đã hủy']
  ];

  // ==================== TIỆN ÍCH ====================
  function esc(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function vnd(n) {
    return Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ';
  }
  function dateTime(iso) {
    return iso ? new Date(iso).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  }
  function dateOnly(iso) {
    return iso ? new Date(iso).toLocaleDateString('vi-VN') : '';
  }
  function badge(cls, text) {
    return `<span class="adm-badge ${esc(cls)}">${esc(text)}</span>`;
  }
  // ISO → giá trị cho ô datetime-local (giờ máy người dùng) và ngược lại
  function toLocalInput(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }
  function fromLocalInput(value) {
    return value ? new Date(value).toISOString() : null;
  }

  let flashTimer = null;
  function flash(ok, message) {
    const el = $('#admFlash');
    el.className = 'adm-flash ' + (ok ? 'ok' : 'err');
    el.textContent = message;
    el.hidden = false;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { el.hidden = true; }, ok ? 3000 : 7000);
  }

  // Mỗi lần mở hộp thoại từ trạng thái đóng là một "phiên" mới; đóng hộp thoại cũng kết thúc phiên
  let dialogSession = 0;
  function openDialog(title, html) {
    $('#admDialogTitle').textContent = title;
    dialogBody.innerHTML = html;
    if (!dialog.open) { dialogSession += 1; dialog.showModal(); }
    return dialogBody;
  }
  function closeDialog() { if (dialog.open) dialog.close(); }
  // Đóng hộp thoại (nút X, Esc, hay đóng bằng mã) thì nội dung đang tải cho nó về muộn không mở lại hộp thoại
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    dialogSession += 1;
    slotGen.dialog = (slotGen.dialog || 0) + 1;
  });

  /**
   * Ghi lại chỗ người dùng đứng lúc bấm lưu (mục và phiên hộp thoại). Yêu cầu lưu về muộn thì vẫn báo kết quả,
   * nhưng chỉ đóng hộp thoại / vẽ lại khi người dùng còn ở đúng chỗ đó, không đè lên chỗ họ đã chuyển sang.
   */
  function here() {
    const route = routeGen;
    const session = dialogSession;
    const inSection = () => route === routeGen;
    return {
      inSection,
      inDialog: () => inSection() && session === dialogSession && dialog.open
    };
  }
  /** Sau khi lưu: đóng hộp thoại đã bấm lưu (nếu còn mở) và vẽ lại mục (nếu còn ở mục đó) */
  function afterSave(spot, { close = false, refresh = null } = {}) {
    if (close && spot.inDialog()) closeDialog();
    if (refresh && spot.inSection()) refresh();
  }
  $('#admDialogClose').addEventListener('click', closeDialog);

  /** Đọc form theo thuộc tính name; checkbox thành true/false */
  function readForm(form) {
    const data = {};
    $$('[name]', form).forEach((el) => {
      if (el.type === 'checkbox') {
        if (el.dataset.multi) {
          data[el.name] = data[el.name] || [];
          if (el.checked) data[el.name].push(el.value);
        } else {
          data[el.name] = el.checked;
        }
      } else {
        data[el.name] = el.value.trim();
      }
    });
    return data;
  }

  /** Khóa nút trong lúc chờ máy chủ; lỗi thì hiện trong form (nếu có) hoặc thanh thông báo */
  function busy(button, promise, errorTarget) {
    if (button) button.disabled = true;
    return promise.then(
      (res) => { if (button) button.disabled = false; return res; },
      (err) => {
        if (button) button.disabled = false;
        if (err.cancelled) throw err; // người dùng đã bấm Hủy ở câu hỏi xác nhận
        if (err.status === 401) { DocaAuth.redirectToLogin(); }
        if (errorTarget) {
          errorTarget.textContent = err.message;
          errorTarget.hidden = false;
        } else {
          flash(false, err.message);
        }
        throw err;
      }
    );
  }
  const swallow = () => {};

  /**
   * Gửi đổi trạng thái; nếu máy chủ hỏi lại vì đơn chuyển khoản chưa ghi nhận đã nhận tiền (UNPAID_TRANSFER)
   * thì hiện câu hỏi, nhân viên đồng ý mới gửi lại với confirmUnpaid. Không đồng ý thì dừng, không báo lỗi.
   */
  function sendWithUnpaidCheck(send) {
    return send(false).catch((err) => {
      if (!(err.data && err.data.code === 'UNPAID_TRANSFER')) throw err;
      if (confirm(err.message)) return send(true);
      const stop = new Error('');
      stop.cancelled = true;
      throw stop;
    });
  }

  function loadingBox() {
    content.innerHTML = '<div class="adm-empty">Đang tải...</div>';
  }
  function errorBox(err) {
    if (err && err.status === 401) { DocaAuth.redirectToLogin(); return; }
    content.innerHTML = `<div class="adm-flash err">${esc(err.message)}</div>`;
  }

  function table(headers, rowsHtml, emptyText) {
    return `<div class="adm-table-wrap"><table class="adm-table">
      <thead><tr>${headers.map((h) => (Array.isArray(h) ? `<th class="${h[1]}">${h[0]}</th>` : `<th>${h}</th>`)).join('')}</tr></thead>
      <tbody>${rowsHtml || `<tr><td colspan="${headers.length}"><div class="adm-empty">${emptyText || 'Không có dữ liệu.'}</div></td></tr>`}</tbody>
    </table></div>`;
  }

  // ==================== TỔNG QUAN ====================
  const dashboardState = { days: 30 };

  function renderDashboard() {
    actions.innerHTML = `
      <select id="statDays" aria-label="Khoảng thời gian">
        ${[7, 30, 90, 365].map((d) => `<option value="${d}"${d === dashboardState.days ? ' selected' : ''}>${d} ngày gần nhất</option>`).join('')}
      </select>`;
    $('#statDays').addEventListener('change', (e) => { dashboardState.days = Number(e.target.value); renderDashboard(); });

    loadingBox();
    latest('main', api.get('/api/admin/stats', { days: dashboardState.days })).then((s) => {
      updateNavCounts(s);
      // Điền đủ từng ngày (ngày không có đơn = 0) để biểu đồ không bị dồn cột
      const byDay = {};
      s.daily.forEach((d) => { byDay[d.day] = d; });
      const days = [];
      for (let i = s.days - 1; i >= 0; i -= 1) {
        // Ngày theo giờ Việt Nam, khớp với cách máy chủ nhóm đơn
        const key = new Date(Date.now() + 7 * 3600000 - i * 86400000).toISOString().slice(0, 10);
        days.push(byDay[key] || { day: key, orders: 0, revenue: 0 });
      }
      const maxRevenue = Math.max(1, ...days.map((d) => d.revenue));

      content.innerHTML = `
        <div class="adm-cards">
          <div class="adm-card"><span>Doanh thu (không tính đơn hủy)</span><strong>${vnd(s.revenue)}</strong><small>Đã giao xong: ${vnd(s.completedRevenue)}</small></div>
          <div class="adm-card"><span>Số đơn</span><strong>${s.orders}</strong><small>${s.cancelled} đơn bị hủy</small></div>
          <div class="adm-card"><span>Giá trị trung bình / đơn</span><strong>${vnd(s.averageOrder)}</strong></div>
          <div class="adm-card${s.pendingOrders ? ' warn' : ''}"><span>Đơn chờ xác nhận</span><strong>${s.pendingOrders}</strong><small><a href="#orders" data-goto-status="pending">Xử lý ngay</a></small></div>
          <div class="adm-card${s.lowStock ? ' warn' : ''}"><span>Quy cách sắp hết (≤ ${s.lowStockThreshold})</span><strong>${s.lowStock}</strong><small><a href="#inventory" data-low-only>Xem kho</a></small></div>
          <div class="adm-card${s.expiredBatches ? ' warn' : ''}"><span>Lô quá hạn còn trong kho</span><strong>${s.expiredBatches}</strong><small><a href="#inventory" data-batch-state="expired">Xử lý hàng hủy</a></small></div>
          <div class="adm-card${s.expiringBatches ? ' warn' : ''}"><span>Lô hết hạn trong ${s.expiryWarnDays} ngày</span><strong>${s.expiringBatches}</strong><small><a href="#inventory" data-batch-state="soon">Ưu tiên bán trước</a></small></div>
          ${s.codUnsettledTotal !== undefined ? `
          <div class="adm-card"><span>Tiền COD chưa nhận về</span><strong>${vnd(s.codUnsettledTotal)}</strong><small>${s.codUnsettledCount} đơn đã giao · <a href="#money">Đối soát</a></small></div>
          <div class="adm-card${s.transfersOverdue ? ' warn' : ''}"><span>Chuyển khoản chờ tiền quá ${s.transferWaitHours} giờ</span><strong>${s.transfersOverdue}</strong><small><a href="#money">Xem đơn</a></small></div>` : ''}
          <div class="adm-card"><span>Khách có tài khoản</span><strong>${s.customers}</strong><small>+${s.newCustomers} trong kỳ</small></div>
          <div class="adm-card${s.openMessages ? ' warn' : ''}"><span>Tin nhắn chưa xử lý</span><strong>${s.openMessages}</strong></div>
          <div class="adm-card${s.newDealers ? ' warn' : ''}"><span>Đăng ký đại lý mới</span><strong>${s.newDealers}</strong><small><a href="#dealers">Xem</a></small></div>
        </div>

        <div class="adm-grid-2">
          <div class="adm-box">
            <h2>Doanh thu theo ngày</h2>
            <div class="adm-bars">
              ${days.map((d) => `<div style="height:${Math.round((d.revenue / maxRevenue) * 100)}%" title="${esc(dateOnly(d.day + 'T00:00:00Z'))}: ${vnd(d.revenue)} · ${d.orders} đơn"></div>`).join('')}
            </div>
            <div class="adm-bars-legend"><span>${esc(dateOnly(days[0].day + 'T00:00:00Z'))}</span><span>Cao nhất: ${vnd(maxRevenue === 1 ? 0 : maxRevenue)}</span><span>${esc(dateOnly(days[days.length - 1].day + 'T00:00:00Z'))}</span></div>
          </div>
          <div class="adm-box">
            <h2>Đơn theo trạng thái (toàn thời gian)</h2>
            ${s.byStatus.length ? `<table class="adm-table">${s.byStatus.map((r) => `<tr><td>${badge(r.status, r.label)}</td><td class="num">${r.count}</td></tr>`).join('')}</table>` : '<p class="muted">Chưa có đơn.</p>'}
          </div>
        </div>

        <div class="adm-box">
          <h2>Bán chạy nhất trong kỳ</h2>
          ${table(['Mã', 'Sản phẩm', ['Số lượng', 'num'], ['Doanh thu', 'num']],
            s.topProducts.map((p) => `<tr><td>${esc(p.code)}</td><td>${esc(p.name)}</td><td class="num">${p.quantity}</td><td class="num">${vnd(p.revenue)}</td></tr>`).join(''),
            'Chưa có đơn trong khoảng thời gian này.')}
        </div>`;
    }, errorBox);
  }

  function updateNavCounts(s) {
    const pending = $('#navPending');
    pending.hidden = !s.pendingOrders;
    pending.textContent = s.pendingOrders;
    const msgs = $('#navMessages');
    msgs.hidden = !s.openMessages;
    msgs.textContent = s.openMessages;
    const dealers = $('#navDealers');
    dealers.hidden = !s.newDealers;
    dealers.textContent = s.newDealers;
    const toCheck = s.batchesToCheck != null ? s.batchesToCheck : (s.expiredBatches || 0) + (s.expiringBatches || 0);
    const batches = $('#navBatches');
    batches.hidden = !toCheck;
    batches.textContent = toCheck;
    batches.title = toCheck ? toCheck + ' lô quá hạn hoặc sắp hết hạn' : '';
    if (s.transfersOverdue !== undefined) {
      const money = $('#navMoney');
      money.hidden = !s.transfersOverdue;
      money.textContent = s.transfersOverdue;
      money.title = s.transfersOverdue ? s.transfersOverdue + ' đơn chuyển khoản chờ tiền quá 24 giờ' : '';
    }
  }

  content.addEventListener('click', (e) => {
    const s = e.target.closest('[data-goto-status]');
    if (s) ordersState.status = s.dataset.gotoStatus;
    if (e.target.closest('[data-low-only]')) { inventoryState.lowOnly = true; inventoryState.tab = 'stock'; }
    const bs = e.target.closest('[data-batch-state]');
    if (bs) { inventoryState.tab = 'batches'; inventoryState.batchState = bs.dataset.batchState; }
  });

  // ==================== BÁO CÁO DOANH THU ====================
  // Ngày theo giờ Việt Nam, khớp với cách máy chủ nhóm đơn
  const DAY_MS = 86400000;
  const vnDay = (offsetDays) => new Date(Date.now() + 7 * 3600000 + (offsetDays || 0) * DAY_MS).toISOString().slice(0, 10);
  function monthRange(back) {
    const today = vnDay();
    const y = Number(today.slice(0, 4));
    const m = Number(today.slice(5, 7)) - 1 - back;
    const first = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
    const last = back ? new Date(Date.UTC(y, m + 1, 0)).toISOString().slice(0, 10) : today;
    return [first, last];
  }
  const REPORT_PRESETS = [
    ['today', 'Hôm nay', () => [vnDay(), vnDay()]],
    ['7d', '7 ngày qua', () => [vnDay(-6), vnDay()]],
    ['30d', '30 ngày qua', () => [vnDay(-29), vnDay()]],
    ['month', 'Tháng này', () => monthRange(0)],
    ['lastMonth', 'Tháng trước', () => monthRange(1)]
  ];
  const reportState = { preset: 'month', from: '', to: '' };

  function dayLabel(day) {
    return day.slice(8, 10) + '/' + day.slice(5, 7) + '/' + day.slice(0, 4);
  }

  /** Tải file CSV (cookie đăng nhập đi kèm); lỗi thì báo trên thanh thông báo, không mở trang lỗi */
  function downloadCsv(type, button) {
    const query = '?from=' + encodeURIComponent(reportState.from) + '&to=' + encodeURIComponent(reportState.to) + '&type=' + type;
    button.disabled = true;
    fetch('/api/admin/reports/revenue.csv' + query, { credentials: 'same-origin' })
      .then((res) => {
        if (!res.ok) {
          return res.json().catch(() => ({})).then((body) => {
            const err = new Error(body.error || 'Không tải được file (mã ' + res.status + ').');
            err.status = res.status;
            throw err;
          });
        }
        const match = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') || '');
        return res.blob().then((blob) => {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = match ? match[1] : 'bao-cao-doanh-thu.csv';
          document.body.appendChild(a);
          a.click();
          setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        });
      }, () => { throw new Error('Không kết nối được máy chủ.'); })
      .then(() => { button.disabled = false; }, (err) => {
        button.disabled = false;
        if (err.status === 401) { DocaAuth.redirectToLogin(); return; }
        flash(false, err.message);
      });
  }

  function renderReports() {
    actions.innerHTML = '';
    if (!reportState.from) {
      const [from, to] = REPORT_PRESETS.find((p) => p[0] === reportState.preset)[2]();
      Object.assign(reportState, { from, to });
    }
    content.innerHTML = `
      <div class="adm-tabs" id="reportPresets">
        ${REPORT_PRESETS.map(([key, label]) => `<button type="button" data-preset="${key}" class="${key === reportState.preset ? 'is-active' : ''}">${label}</button>`).join('')}
      </div>
      <form class="adm-filters adm-report-range" id="reportForm" novalidate>
        <label>Từ ngày <input type="date" id="reportFrom" value="${esc(reportState.from)}" max="${vnDay()}" required></label>
        <label>Đến ngày <input type="date" id="reportTo" value="${esc(reportState.to)}" max="${vnDay()}" required></label>
        <button type="submit" class="btn">Xem</button>
        <span class="adm-report-export">
          <button type="button" class="btn" data-csv="daily">Tải CSV theo ngày</button>
          <button type="button" class="btn" data-csv="orders">Tải CSV từng đơn</button>
        </span>
      </form>
      <div id="reportBody"><div class="adm-empty">Đang tải...</div></div>
      ${isAdmin() ? '<div id="profitBody"><div class="adm-empty">Đang tính lãi...</div></div>' : ''}`;

    $('#reportPresets').addEventListener('click', (e) => {
      const b = e.target.closest('[data-preset]');
      if (!b) return;
      const [from, to] = REPORT_PRESETS.find((p) => p[0] === b.dataset.preset)[2]();
      Object.assign(reportState, { preset: b.dataset.preset, from, to });
      renderReports();
    });
    $('#reportForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const from = $('#reportFrom').value;
      const to = $('#reportTo').value;
      if (!from || !to) { flash(false, 'Chọn đủ ngày bắt đầu và ngày kết thúc.'); return; }
      if (from > to) { flash(false, 'Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.'); return; }
      Object.assign(reportState, { preset: '', from, to });
      renderReports();
    });
    content.onclick = (e) => {
      const b = e.target.closest('[data-csv]');
      if (b) downloadCsv(b.dataset.csv, b);
    };

    if (isAdmin()) loadProfit();
    latest('main', api.get('/api/admin/reports/revenue', { from: reportState.from, to: reportState.to })).then((r) => {
      const s = r.summary;
      const activeDays = r.daily.filter((d) => d.orders > 0);
      const period = r.from === r.to ? dayLabel(r.from) : `${dayLabel(r.from)} – ${dayLabel(r.to)} (${r.days} ngày)`;
      $('#reportBody').innerHTML = `
        <p class="muted adm-report-note">Kỳ báo cáo: <strong>${esc(period)}</strong>, tính theo ngày đặt đơn, giờ Việt Nam.
          Doanh thu là tổng tiền khách phải trả của các đơn không bị hủy, kể cả đơn đang xử lý.</p>
        <div class="adm-cards" id="reportCards">
          <div class="adm-card"><span>Doanh thu</span><strong>${vnd(s.revenue)}</strong><small>Đã giao xong: ${vnd(s.completedRevenue)}</small></div>
          <div class="adm-card"><span>Đã ghi nhận thanh toán</span><strong>${vnd(s.paidRevenue)}</strong><small>Đơn được đánh dấu "Đã thanh toán"</small></div>
          <div class="adm-card"><span>Số đơn</span><strong>${s.orders}</strong><small>${s.cancelled} đơn bị hủy</small></div>
          <div class="adm-card"><span>Giá trị trung bình / đơn</span><strong>${vnd(s.averageOrder)}</strong><small>Không tính đơn hủy</small></div>
          <div class="adm-card"><span>Tiền hàng</span><strong>${vnd(s.subtotal)}</strong><small>Giảm giá: ${vnd(s.discount)} · Phí giao: ${vnd(s.shipping)}</small></div>
        </div>

        <div class="adm-box">
          <h2>Theo ngày</h2>
          ${table(['Ngày', ['Số đơn', 'num'], ['Đơn hủy', 'num'], ['Tiền hàng', 'num'], ['Giảm giá', 'num'], ['Phí giao', 'num'], ['Doanh thu', 'num']],
            activeDays.length ? activeDays.map((d) => `<tr data-day="${esc(d.day)}"><td>${esc(dayLabel(d.day))}</td><td class="num">${d.orders}</td><td class="num">${d.cancelled}</td><td class="num">${vnd(d.subtotal)}</td><td class="num">${d.discount ? '−' + vnd(d.discount) : vnd(0)}</td><td class="num">${vnd(d.shipping)}</td><td class="num"><strong>${vnd(d.revenue)}</strong></td></tr>`).join('')
              + `<tr class="adm-total-row"><td>Tổng</td><td class="num">${s.orders}</td><td class="num">${s.cancelled}</td><td class="num">${vnd(s.subtotal)}</td><td class="num">${s.discount ? '−' + vnd(s.discount) : vnd(0)}</td><td class="num">${vnd(s.shipping)}</td><td class="num">${vnd(s.revenue)}</td></tr>` : '',
            'Không có đơn nào trong kỳ này.')}
          ${activeDays.length && activeDays.length < r.days ? `<p class="muted adm-report-note">Chỉ liệt kê ${activeDays.length} ngày có đơn. File CSV theo ngày có đủ ${r.days} ngày.</p>` : ''}
        </div>

        <div class="adm-grid-2">
          <div class="adm-box">
            <h2>Bán chạy trong kỳ (theo doanh thu)</h2>
            ${table(['Mã', 'Sản phẩm', ['Số lượng', 'num'], ['Doanh thu', 'num']],
              r.topProducts.map((p) => `<tr><td>${esc(p.code)}</td><td>${esc(p.name)}</td><td class="num">${p.quantity}</td><td class="num">${vnd(p.revenue)}</td></tr>`).join(''),
              'Chưa có món nào được bán trong kỳ.')}
          </div>
          <div class="adm-box">
            <h2>Theo hình thức thanh toán</h2>
            ${table(['Hình thức', ['Số đơn', 'num'], ['Doanh thu', 'num']],
              r.byPayment.map((p) => `<tr><td>${esc(p.label)}</td><td class="num">${p.orders}</td><td class="num">${vnd(p.revenue)}</td></tr>`).join(''),
              'Không có đơn.')}
          </div>
        </div>`;
    }, (err) => {
      if (err && err.status === 401) { DocaAuth.redirectToLogin(); return; }
      $('#reportBody').innerHTML = `<div class="adm-flash err">${esc(err.message)}</div>`;
    });
  }

  // ==================== LÃI GỘP (quản trị viên) ====================
  const pct = (x) => (x === null || x === undefined ? '—' : (Math.round(x * 1000) / 10).toLocaleString('vi-VN') + '%');
  function profitCell(x) {
    if (x.costedSales === 0) return '<span class="muted">Chưa có giá vốn</span>';
    return `<span class="${x.grossProfit < 0 ? 'adm-down' : ''}">${vnd(x.grossProfit)}</span>`;
  }

  function loadProfit() {
    latest('profit', api.get('/api/admin/reports/profit', { from: reportState.from, to: reportState.to })).then((r) => {
      const s = r.summary;
      const box = $('#profitBody');
      if (!box) return;
      const products = r.products.slice(0, 50);
      box.innerHTML = `
        <div class="adm-box" id="profitBox">
          <h2>Lãi gộp trong kỳ</h2>
          <p class="muted adm-report-note">Lãi gộp = tiền hàng sau giảm giá − giá vốn lúc bán. Không tính phí giao và các chi phí khác (mặt bằng, lương, quảng cáo).
            Giá vốn lấy từ giá nhập khi nhập kho (bình quân) hoặc giá vốn đặt trong Kho hàng.</p>
          ${s.uncostedSales > 0 ? `<div class="adm-flash err">${vnd(s.uncostedSales)} tiền hàng (${pct(s.netSales ? s.uncostedSales / s.netSales : 0)}) bán ra khi món đó chưa có giá vốn nên chưa tính được lãi.
            Ghi giá nhập khi nhập kho hoặc đặt giá vốn ở <a href="#inventory">Kho hàng</a>; đơn đặt sau đó mới có lãi.</div>` : ''}
          <div class="adm-cards">
            <div class="adm-card"><span>Tiền hàng sau giảm giá</span><strong>${vnd(s.netSales)}</strong><small>${s.quantity} sản phẩm</small></div>
            <div class="adm-card"><span>Giá vốn hàng bán</span><strong>${vnd(s.cogs)}</strong><small>Trên ${vnd(s.costedSales)} tiền hàng có giá vốn</small></div>
            <div class="adm-card"><span>Lãi gộp</span><strong class="${s.grossProfit < 0 ? 'adm-down' : ''}">${vnd(s.grossProfit)}</strong><small>Biên lãi ${pct(s.margin)}</small></div>
            <div class="adm-card${s.disposalCost || s.refunds ? ' warn' : ''}"><span>Còn lại sau hàng hủy và hoàn tiền</span><strong class="${s.profitAfterLosses < 0 ? 'adm-down' : ''}">${vnd(s.profitAfterLosses)}</strong>
              <small>Hàng hủy: −${vnd(s.disposalCost)}${s.disposalUncostedQty ? ` (thêm ${s.disposalUncostedQty} sp chưa có giá vốn)` : ''} · Hoàn tiền: −${vnd(s.refunds)}</small></div>
          </div>
          <div class="adm-grid-2">
            <div>
              <h3 class="adm-subhead">Theo ngày</h3>
              ${table(['Ngày', ['Tiền hàng', 'num'], ['Giá vốn', 'num'], ['Lãi gộp', 'num'], ['Biên', 'num']],
                r.daily.map((d) => `<tr><td>${esc(dayLabel(d.day))}</td><td class="num">${vnd(d.netSales)}</td><td class="num">${vnd(d.cogs)}</td><td class="num">${profitCell(d)}</td><td class="num">${pct(d.margin)}</td></tr>`).join(''),
                'Không có đơn nào trong kỳ này.')}
            </div>
            <div>
              <h3 class="adm-subhead">Theo danh mục</h3>
              ${table(['Danh mục', ['Tiền hàng', 'num'], ['Lãi gộp', 'num'], ['Biên', 'num']],
                r.byCategory.map((c) => `<tr><td>${esc(c.name)}</td><td class="num">${vnd(c.netSales)}</td><td class="num">${profitCell(c)}</td><td class="num">${pct(c.margin)}</td></tr>`).join(''),
                'Không có đơn nào trong kỳ này.')}
            </div>
          </div>
          <h3 class="adm-subhead">Theo sản phẩm (bán nhiều nhất trước)</h3>
          ${table(['Mã', 'Sản phẩm', ['SL', 'num'], ['Tiền hàng', 'num'], ['Giá vốn', 'num'], ['Lãi gộp', 'num'], ['Biên', 'num'], ''],
            products.map((p) => `<tr data-product="${esc(p.code)}"><td>${esc(p.code)}</td><td>${esc(p.name)}</td><td class="num">${p.quantity}</td><td class="num">${vnd(p.netSales)}</td>
              <td class="num">${p.costedSales ? vnd(p.cogs) : '—'}</td><td class="num">${profitCell(p)}</td><td class="num">${pct(p.margin)}</td>
              <td>${p.lowMargin ? badge('low', 'Lãi thấp') : ''}${p.missingCost ? ' ' + badge('', 'Thiếu giá vốn') : ''}</td></tr>`).join(''),
            'Chưa có món nào được bán trong kỳ.')}
          <p class="muted adm-report-note">"Lãi thấp": biên lãi dưới ${pct(r.lowMargin)}. ${r.products.length > 50 ? `Đang hiện 50 trên ${r.products.length} sản phẩm.` : ''}</p>
        </div>`;
    }, (err) => {
      const box = $('#profitBody');
      if (box) box.innerHTML = `<div class="adm-flash err">${esc(err.message)}</div>`;
    });
  }

  // ==================== ĐỐI SOÁT TIỀN (quản trị viên) ====================
  const moneyState = { from: '', to: '', selected: new Set() };

  function renderMoney() {
    actions.innerHTML = '';
    if (!moneyState.from) { moneyState.from = vnDay(-29); moneyState.to = vnDay(); }
    loadingBox();
    latest('main', api.get('/api/admin/reconcile', { from: moneyState.from, to: moneyState.to })).then((r) => {
      const valid = new Set(r.codPending.map((o) => o.orderId));
      moneyState.selected.forEach((c) => { if (!valid.has(c)) moneyState.selected.delete(c); });
      const overdue = r.transfers.filter((t) => t.overdue);
      content.innerHTML = `
        <div class="adm-cards">
          <div class="adm-card${r.codPending.length ? ' warn' : ''}"><span>Tiền COD shipper chưa chuyển về</span><strong>${vnd(r.codPendingTotal)}</strong><small>${r.codPending.length} đơn đã giao xong</small></div>
          <div class="adm-card${overdue.length ? ' warn' : ''}"><span>Chuyển khoản chờ tiền quá ${r.waitHours} giờ</span><strong>${overdue.length}</strong><small>${r.transfers.length} đơn chuyển khoản chưa nhận tiền</small></div>
          <div class="adm-card"><span>COD đã nhận trong kỳ</span><strong>${vnd(r.settledTotal)}</strong><small>${r.settled.length} đơn</small></div>
          <div class="adm-card${r.refunds.length ? ' warn' : ''}"><span>Đã hoàn tiền trong kỳ</span><strong>${vnd(r.refundTotal)}</strong><small>${r.refunds.length} đơn</small></div>
        </div>

        <div class="adm-box" id="codBox">
          <h2>COD đã giao, chưa nhận tiền</h2>
          <p class="muted adm-report-note">Đối chiếu với bảng kê của bên giao hàng. Chọn các đơn có trong bảng kê rồi bấm "Đã nhận tiền". Ghi mã phiên đối soát để sau này tra lại.</p>
          <form class="adm-bulk" id="codForm">
            <span id="codSum">Chưa chọn đơn nào</span>
            <input name="note" maxlength="120" aria-label="Ghi chú đối soát" placeholder="Mã phiên đối soát / ghi chú" style="flex:1;min-width:200px">
            <button type="submit" class="btn primary" disabled>Đã nhận tiền</button>
          </form>
          ${table([`<input type="checkbox" class="adm-select" id="codAll" aria-label="Chọn tất cả">`, 'Mã đơn', 'Giao xong lúc', 'Khách', 'SĐT', ['Tiền thu hộ', 'num']],
            r.codPending.map((o) => `<tr><td><input type="checkbox" class="adm-select" data-cod="${esc(o.orderId)}" aria-label="Chọn đơn ${esc(o.orderId)}"${moneyState.selected.has(o.orderId) ? ' checked' : ''}></td>
              <td><a href="#orders" data-open-order="${esc(o.orderId)}"><strong>${esc(o.orderId)}</strong></a></td><td class="nowrap">${o.completedAt ? esc(dateTime(o.completedAt)) : ''}</td>
              <td>${esc(o.customerName)}</td><td>${esc(o.phone)}</td><td class="num">${vnd(o.total)}</td></tr>`).join(''),
            'Không còn đơn COD nào chờ nhận tiền.')}
        </div>

        <div class="adm-box">
          <h2>Chuyển khoản chưa nhận tiền</h2>
          <p class="muted adm-report-note">Kiểm tra sao kê ngân hàng. Đã nhận thì mở đơn, chọn "Đã thanh toán". Quá ${r.waitHours} giờ chưa thấy tiền thì gọi khách hoặc hủy đơn để trả hàng về kho.</p>
          ${table(['Mã đơn', 'Đặt lúc', 'Chờ', 'Khách', 'SĐT', 'Hình thức', 'Trạng thái đơn', ['Tổng', 'num']],
            r.transfers.map((t) => `<tr><td><a href="#orders" data-open-order="${esc(t.orderId)}"><strong>${esc(t.orderId)}</strong></a></td>
              <td class="nowrap">${esc(dateTime(t.createdAt))}</td><td>${t.overdue ? badge('off', t.hours + ' giờ') : t.hours + ' giờ'}</td>
              <td>${esc(t.customerName)}</td><td>${esc(t.phone)}</td><td>${esc(t.paymentMethod)}</td><td>${badge(t.statusCode, t.status)}</td><td class="num">${vnd(t.total)}</td></tr>`).join(''),
            'Không có đơn chuyển khoản nào chờ tiền.')}
        </div>

        <form class="adm-filters adm-report-range" id="moneyRange">
          <label>Từ ngày <input type="date" name="from" value="${esc(r.from)}" required></label>
          <label>Đến ngày <input type="date" name="to" value="${esc(r.to)}" required></label>
          <button type="submit" class="btn sm">Xem</button>
        </form>
        <div class="adm-grid-2">
          <div class="adm-box">
            <h2>COD đã nhận trong kỳ</h2>
            ${table(['Ngày nhận', 'Mã đơn', 'Ghi chú', 'Người ghi', ['Tiền', 'num'], ''],
              r.settled.map((s) => `<tr><td class="nowrap">${esc(dateTime(s.settledAt))}</td><td>${esc(s.orderId)}</td><td>${esc(s.note)}</td><td>${esc(s.userName)}</td><td class="num">${vnd(s.total)}</td>
                <td><button type="button" class="btn sm" data-unsettle="${esc(s.orderId)}">Bỏ ghi nhận</button></td></tr>`).join(''),
              'Chưa ghi nhận tiền COD nào trong kỳ.')}
          </div>
          <div class="adm-box">
            <h2>Hoàn tiền trong kỳ</h2>
            ${table(['Ngày hoàn', 'Mã đơn', 'Lý do', 'Người ghi', ['Số tiền', 'num']],
              r.refunds.map((x) => `<tr><td class="nowrap">${esc(dateTime(x.refundedAt))}</td><td>${esc(x.orderId)}</td><td>${esc(x.reason)}</td><td>${esc(x.userName)}</td><td class="num">${vnd(x.amount)}</td></tr>`).join(''),
              'Không có đơn hoàn tiền trong kỳ.')}
          </div>
        </div>`;

      const totals = new Map(r.codPending.map((o) => [o.orderId, o.total]));
      const form = $('#codForm');
      const sync = () => {
        const n = moneyState.selected.size;
        let sum = 0;
        moneyState.selected.forEach((c) => { sum += totals.get(c) || 0; });
        $('#codSum').innerHTML = n ? `Đã chọn <strong>${n}</strong> đơn · <strong>${vnd(sum)}</strong>` : 'Chưa chọn đơn nào';
        form.querySelector('[type=submit]').disabled = !n;
        const all = $('#codAll');
        if (all) all.checked = n > 0 && n === totals.size;
      };
      $('#codBox').addEventListener('change', (e) => {
        if (e.target.id === 'codAll') {
          $$('[data-cod]').slice(0, 50).forEach((cb) => { cb.checked = e.target.checked; if (e.target.checked) moneyState.selected.add(cb.dataset.cod); else moneyState.selected.delete(cb.dataset.cod); });
          if (!e.target.checked) moneyState.selected.clear();
        } else if (e.target.dataset.cod) {
          if (e.target.checked) moneyState.selected.add(e.target.dataset.cod); else moneyState.selected.delete(e.target.dataset.cod);
        }
        sync();
      });
      sync();
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const codes = [...moneyState.selected];
        if (codes.length > 50) { flash(false, 'Mỗi lần ghi nhận tối đa 50 đơn.'); return; }
        const spot = here();
        busy(form.querySelector('[type=submit]'), api.post('/api/admin/reconcile/cod', { codes, note: form.elements.note.value.trim() })).then((res) => {
          moneyState.selected.clear();
          flash(res.failed.length === 0, `Đã ghi nhận ${res.updated.length} đơn, ${vnd(res.amount)}.` +
            (res.failed.length ? ' Không ghi được: ' + res.failed.map((f) => f.orderId + ' (' + f.error + ')').join(', ') : ''));
          afterSave(spot, { refresh: renderMoney });
        }, swallow);
      });
      $('#moneyRange').addEventListener('submit', (e) => {
        e.preventDefault();
        if (e.target.elements.from.value > e.target.elements.to.value) { flash(false, 'Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.'); return; }
        moneyState.from = e.target.elements.from.value;
        moneyState.to = e.target.elements.to.value;
        renderMoney();
      });
      content.onclick = (e) => {
        const open = e.target.closest('[data-open-order]');
        if (open) { e.preventDefault(); openOrder(open.dataset.openOrder); return; }
        const un = e.target.closest('[data-unsettle]');
        if (un && confirm(`Bỏ ghi nhận tiền COD của đơn ${un.dataset.unsettle}? Đơn sẽ quay lại danh sách chờ nhận tiền.`)) {
          const spot = here();
          busy(un, api.del('/api/admin/reconcile/cod/' + encodeURIComponent(un.dataset.unsettle)))
            .then((res) => { flash(true, res.message); afterSave(spot, { refresh: renderMoney }); }, swallow);
        }
      };
    }, errorBox);
  }

  // ==================== ĐƠN HÀNG ====================
  // selected: mã đơn đang chọn để in phiếu / đổi trạng thái hàng loạt (giữ khi chuyển trang danh sách)
  const ordersState = { status: '', q: '', page: 1, selected: new Set() };
  const BULK_STATUSES = ['confirmed', 'preparing', 'shipping', 'completed'];

  function renderOrders() {
    actions.innerHTML = '';
    content.innerHTML = `
      <div class="adm-tabs" id="orderTabs">
        ${ORDER_STATUSES.map(([code, label]) => `<button type="button" data-status="${code}" class="${code === ordersState.status ? 'is-active' : ''}">${label}</button>`).join('')}
      </div>
      <div class="adm-filters">
        <input type="search" id="orderSearch" aria-label="Tìm đơn hàng" placeholder="Tìm mã đơn, SĐT, tên khách" value="${esc(ordersState.q)}" style="min-width:260px">
      </div>
      <div class="adm-bulk" id="orderBulk" hidden>
        <strong id="bulkCount"></strong>
        <button type="button" class="btn sm primary" id="bulkPrint">In phiếu giao</button>
        <span class="muted">Chuyển sang:</span>
        ${BULK_STATUSES.map((s) => `<button type="button" class="btn sm" data-bulk="${s}">${esc(ORDER_STATUSES.find((x) => x[0] === s)[1])}</button>`).join('')}
        <button type="button" class="btn sm" id="bulkClear">Bỏ chọn</button>
      </div>
      <div id="orderList"><div class="adm-empty">Đang tải...</div></div>`;

    $('#orderBulk').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.id === 'bulkClear') { ordersState.selected.clear(); syncSelection(); return; }
      if (b.id === 'bulkPrint') { openPrint([...ordersState.selected]); return; }
      if (b.dataset.bulk) bulkStatus(b.dataset.bulk, b);
    });

    $('#orderTabs').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      ordersState.status = b.dataset.status;
      ordersState.page = 1;
      ordersState.selected.clear();
      $$('#orderTabs button').forEach((x) => x.classList.toggle('is-active', x === b));
      loadOrderList();
    });
    let t = null;
    $('#orderSearch').addEventListener('input', (e) => {
      clearTimeout(t);
      t = setTimeout(() => { ordersState.q = e.target.value.trim(); ordersState.page = 1; loadOrderList(); }, 300);
    });
    loadOrderList();
  }

  let orderListSeq = 0;
  function loadOrderList() {
    const box = $('#orderList');
    if (!box) return;
    const seq = ++orderListSeq;
    latest('orderList', api.get('/api/admin/orders', { status: ordersState.status, q: ordersState.q, page: ordersState.page, pageSize: 20 })).then((res) => {
      if (seq !== orderListSeq) return; // đã có lần tìm mới hơn
      const pages = Math.max(1, Math.ceil(res.total / res.pageSize));
      box.innerHTML = table(
        [['<input type="checkbox" id="orderSelectAll" aria-label="Chọn tất cả đơn trên trang này">', 'adm-select'], 'Mã đơn', 'Ngày đặt', 'Khách hàng', 'SĐT', ['Tổng tiền', 'num'], 'Thanh toán', 'Trạng thái'],
        res.items.map((o) => `
          <tr class="clickable" data-order="${esc(o.orderId)}">
            <td class="adm-select"><input type="checkbox" data-select="${esc(o.orderId)}" aria-label="Chọn đơn ${esc(o.orderId)}"${ordersState.selected.has(o.orderId) ? ' checked' : ''}></td>
            <td><strong>${esc(o.orderId)}</strong></td>
            <td class="nowrap">${esc(dateTime(o.createdAt))}</td>
            <td>${esc(o.customerName)}</td>
            <td>${esc(o.phone)}</td>
            <td class="num">${vnd(o.total)}</td>
            <td>${esc(o.paymentMethod)}<br>${badge(o.paymentStatus, o.paymentStatusLabel)}</td>
            <td>${badge(o.statusCode, o.status)}</td>
          </tr>`).join(''),
        'Không có đơn nào khớp.'
      ) + `
        <div class="adm-pager">
          <span>${res.total} đơn · trang ${res.page}/${pages}</span>
          <button type="button" class="btn sm" data-page="${res.page - 1}"${res.page <= 1 ? ' disabled' : ''}>‹ Trước</button>
          <button type="button" class="btn sm" data-page="${res.page + 1}"${res.page >= pages ? ' disabled' : ''}>Sau ›</button>
        </div>`;
      box.onclick = (e) => {
        const pg = e.target.closest('[data-page]');
        if (pg) { ordersState.page = Number(pg.dataset.page); loadOrderList(); return; }
        if (e.target.closest('.adm-select')) return; // bấm ô chọn: không mở chi tiết đơn
        const row = e.target.closest('[data-order]');
        if (row) openOrder(row.dataset.order);
      };
      box.onchange = (e) => {
        const one = e.target.closest('[data-select]');
        if (one) {
          if (one.checked) ordersState.selected.add(one.dataset.select); else ordersState.selected.delete(one.dataset.select);
        } else if (e.target.id === 'orderSelectAll') {
          $$('[data-select]', box).forEach((cb) => {
            cb.checked = e.target.checked;
            if (cb.checked) ordersState.selected.add(cb.dataset.select); else ordersState.selected.delete(cb.dataset.select);
          });
        }
        syncSelection();
      };
      syncSelection();
    }, (err) => { box.innerHTML = `<div class="adm-flash err">${esc(err.message)}</div>`; });
  }

  // Cập nhật ô chọn, ô "chọn tất cả" và thanh thao tác theo các đơn đang chọn
  function syncSelection() {
    const bar = $('#orderBulk');
    if (!bar) return;
    const n = ordersState.selected.size;
    bar.hidden = n === 0;
    $('#bulkCount').textContent = `Đã chọn ${n} đơn`;
    const boxes = $$('#orderList [data-select]');
    boxes.forEach((cb) => { cb.checked = ordersState.selected.has(cb.dataset.select); });
    const all = $('#orderSelectAll');
    if (all) {
      const on = boxes.filter((cb) => cb.checked).length;
      all.checked = boxes.length > 0 && on === boxes.length;
      all.indeterminate = on > 0 && on < boxes.length;
    }
  }

  // Mở trang in phiếu giao ở tab mới; trang đó tự mở hộp thoại in
  function openPrint(codes) {
    if (!codes.length) return;
    const url = '/admin/print.html?codes=' + encodeURIComponent(codes.join(',')) + '&auto=1';
    if (!window.open(url, '_blank')) flash(false, 'Trình duyệt đã chặn cửa sổ in. Cho phép mở cửa sổ bật lên cho trang quản trị rồi bấm lại.');
  }

  function bulkStatus(status, button) {
    const codes = [...ordersState.selected];
    const label = ORDER_STATUSES.find((x) => x[0] === status)[1];
    if (!codes.length || !confirm(`Chuyển ${codes.length} đơn sang "${label}"?`)) return;
    busy(button, sendWithUnpaidCheck((ok) => window.DocaApi.post('/api/admin/orders/bulk-status', { codes, status, confirmUnpaid: ok || undefined }))).then((res) => {
      let msg = `Đã chuyển ${res.updated.length} đơn sang "${res.statusLabel}".`;
      if (res.failed.length) msg += ` ${res.failed.length} đơn không chuyển được (vẫn đang chọn): ` + res.failed.map((f) => `${f.orderId}: ${f.error}`).join(' ');
      flash(!res.failed.length, msg);
      ordersState.selected = new Set(res.failed.map((f) => f.orderId));
      loadOrderList();
      checkNewOrders();
    }, swallow);
  }

  function openOrder(code) {
    openDialog('Đơn ' + code, '<div class="adm-empty">Đang tải...</div>');
    latest('dialog', api.get('/api/admin/orders/' + encodeURIComponent(code))).then(renderOrderDetail, (err) => {
      dialogBody.innerHTML = `<div class="adm-flash err">${esc(err.message)}</div>`;
    });
  }

  /** Thông tin tiền nội bộ của đơn: đã nhận tiền COD chưa, hoàn tiền, lãi gộp (quản trị viên) */
  function orderMoneyInfo(o) {
    const m = o.money;
    if (!m) return '';
    const rows = [];
    if (o.paymentMethodCode === 'cod') {
      if (m.codSettledAt) rows.push(`<dt>Tiền COD</dt><dd>${badge('on', 'Đã nhận về')} ${esc(dateTime(m.codSettledAt))}${m.codSettledBy ? ' · ' + esc(m.codSettledBy) : ''}${m.codSettleNote ? ' · ' + esc(m.codSettleNote) : ''}</dd>`);
      else if (o.statusCode === 'completed') rows.push(`<dt>Tiền COD</dt><dd>${badge('low', 'Chưa nhận về')}${isAdmin() ? ' <a href="#money">Đối soát</a>' : ''}</dd>`);
    }
    if (m.refundAmount != null) rows.push(`<dt>Đã hoàn</dt><dd><strong>${vnd(m.refundAmount)}</strong> · ${esc(m.refundReason)}<br><small class="muted">${esc(dateTime(m.refundedAt))}${m.refundedBy ? ' · ' + esc(m.refundedBy) : ''}</small></dd>`);
    if (m.grossProfit !== undefined) {
      rows.push(m.grossProfit === null
        ? '<dt>Lãi gộp</dt><dd class="muted">Có món chưa có giá vốn lúc bán</dd>'
        : `<dt>Lãi gộp</dt><dd><strong class="${m.grossProfit < 0 ? 'adm-down' : ''}">${vnd(m.grossProfit)}</strong> <small class="muted">giá vốn ${vnd(m.cogs)}, chưa tính phí giao</small></dd>`);
    }
    return rows.length ? `<dl class="adm-kv">${rows.join('')}</dl>` : '';
  }

  function renderOrderDetail(o) {
    // COD hủy trước khi giao xong: chưa thu tiền, máy chủ cũng từ chối đánh dấu đã thanh toán
    const codNeverPaid = o.statusCode === 'cancelled' && o.paymentMethodCode === 'cod' && o.paymentStatus === 'unpaid';
    openDialog('Đơn ' + o.orderId, `
      <dl class="adm-kv">
        <dt>Trạng thái</dt><dd>${badge(o.statusCode, o.status)}</dd>
        <dt>Ngày đặt</dt><dd>${esc(dateTime(o.createdAt))}</dd>
        <dt>Khách hàng</dt><dd>${esc(o.customer.name)} · ${esc(o.customer.phone)} ${o.userId ? badge('on', 'Có tài khoản') : badge('', 'Khách vãng lai')}</dd>
        <dt>Email</dt><dd>${o.customerEmail ? `${esc(o.customerEmail)} <small class="muted">· nhận thư báo trạng thái</small>` : '<span class="muted">Khách không nhập email</span>'}</dd>
        <dt>Địa chỉ</dt><dd>${esc(o.customer.address)}</dd>
        <dt>Ghi chú</dt><dd>${esc(o.deliveryNote) || '<span class="muted">Không có</span>'}</dd>
        <dt>Giao hàng</dt><dd>${esc(o.shippingLabel)}</dd>
        <dt>Thanh toán</dt><dd>${esc(o.customer.paymentMethod)} · ${badge(o.paymentStatus, o.paymentStatusLabel)}</dd>
      </dl>
      ${orderMoneyInfo(o)}
      <p><button type="button" class="btn sm" id="printOne">In phiếu giao</button></p>

      ${table(['Sản phẩm', 'Quy cách', ['Đơn giá', 'num'], ['SL', 'num'], ['Thành tiền', 'num']],
        o.items.map((it) => `<tr><td>${esc(it.name)}${it.subscription ? ' ' + badge('', 'Định kỳ') : ''}</td><td>${esc(it.variantLabel)}</td><td class="num">${vnd(it.unitPrice)}</td><td class="num">${it.quantity}</td><td class="num">${vnd(it.unitPrice * it.quantity)}</td></tr>`).join('') +
        `<tr><td colspan="4" class="num">Tạm tính</td><td class="num">${vnd(o.subtotal)}</td></tr>` +
        (o.discount ? `<tr><td colspan="4" class="num">Giảm giá (${esc(o.promoCode)})</td><td class="num">-${vnd(o.discount)}</td></tr>` : '') +
        `<tr><td colspan="4" class="num">Phí giao hàng</td><td class="num">${o.shippingFee ? vnd(o.shippingFee) : 'Miễn phí'}</td></tr>` +
        `<tr><td colspan="4" class="num"><strong>Tổng cộng</strong></td><td class="num"><strong>${vnd(o.finalTotal)}</strong></td></tr>`)}

      ${o.nextStatuses.length ? `
        <div class="adm-actionbar">
          <strong>Chuyển trạng thái:</strong>
          <input type="text" id="statusNote" aria-label="Ghi chú khi chuyển trạng thái" placeholder="Ghi chú (không bắt buộc)" maxlength="255" style="flex:1;min-width:180px">
          ${o.nextStatuses.map((s) => `<button type="button" class="btn ${s.status === 'cancelled' ? 'danger' : 'primary'}" data-next="${s.status}">${esc(s.label)}</button>`).join('')}
        </div>` : '<p class="muted">Đơn đã kết thúc, không đổi trạng thái được nữa.</p>'}

      <div class="adm-actionbar">
        <strong>Thanh toán:</strong>
        <select id="payStatus" aria-label="Tình trạng thanh toán">
          ${[['unpaid', 'Chưa thanh toán'], ['paid', 'Đã thanh toán'], ['refunded', 'Đã hoàn tiền']]
            .filter(([k]) => k !== 'refunded' || o.paymentStatus === 'refunded' || (isAdmin() && o.paymentStatus === 'paid'))
            .filter(([k]) => k !== 'paid' || !codNeverPaid)
            .map(([k, l]) => `<option value="${k}"${k === o.paymentStatus ? ' selected' : ''}>${l}</option>`).join('')}
        </select>
        <span id="refundFields" hidden>
          <input type="number" id="refundAmount" min="1" max="${o.finalTotal}" step="1" aria-label="Số tiền hoàn" placeholder="Số tiền hoàn" value="${o.money && o.money.refundAmount != null ? o.money.refundAmount : o.finalTotal}" style="width:130px">
          <input type="text" id="refundReason" maxlength="255" aria-label="Lý do hoàn tiền" placeholder="Lý do hoàn tiền" value="${esc(o.money ? o.money.refundReason : '')}" style="min-width:200px">
        </span>
        <button type="button" class="btn" id="savePay"${codNeverPaid ? ' disabled' : !isAdmin() && o.paymentStatus === 'refunded' ? ' disabled title="Chỉ quản trị viên được đổi"' : ''}>Lưu</button>
        ${codNeverPaid ? '<small class="muted">Đơn COD đã hủy, chưa thu tiền nên không ghi thanh toán.</small>' : isAdmin() && o.paymentStatus === 'unpaid' ? '<small class="muted">Đơn phải "Đã thanh toán" mới ghi hoàn tiền được.</small>' : ''}
      </div>

      <h3 class="adm-subhead">Lịch sử xử lý</h3>
      <ul class="adm-timeline">
        ${o.history.map((h) => `<li>${esc(h.label)} <small>${esc(dateTime(h.at))}</small>${h.note ? `<br><small>${esc(h.note)}</small>` : ''}</li>`).join('')}
      </ul>`);

    $$('[data-next]', dialogBody).forEach((btn) => btn.addEventListener('click', () => {
      const next = btn.dataset.next;
      if (next === 'cancelled' && !confirm('Hủy đơn này? Hàng sẽ được cộng lại vào kho.')) return;
      const spot = here();
      busy(btn, sendWithUnpaidCheck((ok) => api.patch(`/api/admin/orders/${encodeURIComponent(o.orderId)}/status`, { status: next, note: $('#statusNote').value, confirmUnpaid: ok || undefined })))
        .then(() => {
          flash(true, 'Đã cập nhật trạng thái đơn ' + o.orderId);
          if (spot.inDialog()) openOrder(o.orderId);
          afterSave(spot, { refresh: loadOrderList });
          checkNewOrders();
        }, swallow);
    }));
    $('#printOne').addEventListener('click', () => openPrint([o.orderId]));
    const syncRefund = () => { $('#refundFields').hidden = $('#payStatus').value !== 'refunded'; };
    $('#payStatus').addEventListener('change', syncRefund);
    syncRefund();
    $('#savePay').addEventListener('click', (e) => {
      const body = { paymentStatus: $('#payStatus').value };
      if (body.paymentStatus === 'refunded') {
        body.refundAmount = Number($('#refundAmount').value);
        body.refundReason = $('#refundReason').value.trim();
        if (!Number.isInteger(body.refundAmount) || body.refundAmount < 1 || body.refundAmount > o.finalTotal) { flash(false, `Số tiền hoàn phải từ 1đ đến ${vnd(o.finalTotal)}.`); return; }
        if (body.refundReason.length < 3) { flash(false, 'Ghi lý do hoàn tiền (ít nhất 3 ký tự).'); return; }
      }
      const spot = here();
      busy(e.target, api.patch(`/api/admin/orders/${encodeURIComponent(o.orderId)}/payment`, body))
        .then((res) => {
          flash(true, res.message);
          if (spot.inDialog()) openOrder(o.orderId);
          afterSave(spot, { refresh: loadOrderList });
        }, swallow);
    });
  }

  // ==================== BÁO ĐƠN MỚI ====================
  // Hỏi máy chủ mỗi 30 giây (và ngay khi quay lại tab). Có đơn mới thì: hiện khung báo, cập nhật số trên menu,
  // thêm số đơn mới vào tiêu đề tab, kêu chuông (nếu bật) và hiện thông báo của máy (nếu đã cho phép, khi đang ở tab khác).
  const PULSE_MS = 30000;
  const SOUND_KEY = 'docapet_admin_sound';
  const pulse = { lastId: null, busy: false, lastAt: 0, unseen: 0, items: [], stopped: false };
  let baseTitle = document.title;
  let audioCtx = null;

  function soundOn() {
    try { return localStorage.getItem(SOUND_KEY) !== 'off'; } catch (e) { return true; }
  }
  // Trình duyệt chỉ cho phát âm thanh sau khi người dùng đã bấm vào trang một lần
  document.addEventListener('pointerdown', () => {
    if (audioCtx || !window.AudioContext) return;
    try { audioCtx = new AudioContext(); } catch (e) { audioCtx = null; }
  });
  function chime() {
    if (!soundOn() || !audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t0 = audioCtx.currentTime;
    [[784, 0], [1046, 0.22]].forEach(([freq, at]) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t0 + at);
      gain.gain.exponentialRampToValueAtTime(0.3, t0 + at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 0.2);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t0 + at);
      osc.stop(t0 + at + 0.22);
    });
  }

  function setTitle() {
    document.title = (pulse.unseen ? `(${pulse.unseen}) ` : '') + baseTitle;
  }

  function showNewOrders() {
    const box = $('#admNotice');
    $('#admNoticeText').innerHTML = `<strong>${pulse.unseen} đơn mới</strong>
      <ul>${pulse.items.map((o) => `<li><strong>${esc(o.orderId)}</strong> · ${esc(o.customerName)} · ${vnd(o.total)}${o.shippingMethod === 'express' ? ' · ' + badge('pending', 'Hỏa tốc') : ''} <small>${esc(dateTime(o.createdAt))}</small></li>`).join('')}</ul>`;
    box.hidden = false;
    setTitle();
  }

  function clearNewOrders() {
    pulse.unseen = 0;
    pulse.items = [];
    $('#admNotice').hidden = true;
    setTitle();
  }

  function desktopNotify(res) {
    if (!('Notification' in window) || Notification.permission !== 'granted' || !document.hidden) return;
    const o = res.newOrders[0];
    const n = new Notification(res.newCount > 1 ? `${res.newCount} đơn mới · DOCA PET` : 'Đơn mới · DOCA PET', {
      body: `${o.orderId} · ${o.customerName} · ${vnd(o.total)}${o.shippingMethod === 'express' ? ' · Hỏa tốc' : ''}`,
      tag: 'docapet-new-order'
    });
    n.onclick = () => { window.focus(); n.close(); };
  }

  function checkNewOrders() {
    if (pulse.busy || pulse.stopped) return;
    pulse.busy = true;
    pulse.lastAt = Date.now();
    window.DocaApi.get('/api/admin/orders/pulse', { afterId: pulse.lastId === null ? undefined : pulse.lastId }).then((res) => {
      pulse.busy = false;
      updateNavCounts(res);
      const first = pulse.lastId === null;
      pulse.lastId = res.lastId;
      if (first || !res.newCount) return;
      pulse.unseen += res.newCount;
      pulse.items = res.newOrders.concat(pulse.items).slice(0, 5);
      showNewOrders();
      chime();
      desktopNotify(res);
      if ($('#orderList')) loadOrderList();
    }, (err) => {
      pulse.busy = false;
      if (err.status === 401 || err.status === 403) {
        pulse.stopped = true;
        flash(false, 'Phiên đăng nhập đã hết nên trang không còn báo đơn mới. Tải lại trang để đăng nhập.');
      }
    });
  }

  function startPulse() {
    const sound = $('#admSound');
    sound.checked = soundOn();
    sound.addEventListener('change', () => {
      try { localStorage.setItem(SOUND_KEY, sound.checked ? 'on' : 'off'); } catch (e) { /* bỏ qua */ }
    });
    const perm = $('#admNotifyPerm');
    perm.hidden = !('Notification' in window) || Notification.permission !== 'default';
    perm.addEventListener('click', () => {
      Notification.requestPermission().then(() => { perm.hidden = Notification.permission !== 'default'; });
    });
    $('#admNoticeView').addEventListener('click', (e) => {
      e.preventDefault();
      clearNewOrders();
      ordersState.status = 'pending';
      ordersState.q = '';
      ordersState.page = 1;
      if (location.hash === '#orders') route(); else location.hash = '#orders';
    });
    $('#admNoticeHide').addEventListener('click', clearNewOrders);

    checkNewOrders();
    setInterval(checkNewOrders, PULSE_MS);
    const soon = () => { if (!document.hidden && Date.now() - pulse.lastAt > 5000) checkNewOrders(); };
    window.addEventListener('focus', soon);
    document.addEventListener('visibilitychange', soon);
  }

  // ==================== SẢN PHẨM ====================
  const productsState = { q: '', category: '', showHidden: false, list: [], categories: [] };

  function renderProducts() {
    actions.innerHTML = '<button type="button" class="btn primary" id="newProduct">+ Thêm sản phẩm</button>';
    $('#newProduct').addEventListener('click', () => productForm(null));
    loadingBox();
    latest('main', Promise.all([api.get('/api/admin/products'), api.get('/api/admin/categories')])).then(([list, cats]) => {
      productsState.list = list;
      productsState.categories = cats;
      content.innerHTML = `
        <div class="adm-filters">
          <input type="search" id="prodSearch" aria-label="Tìm sản phẩm" placeholder="Tìm tên, mã, SKU" value="${esc(productsState.q)}" style="min-width:240px">
          <select id="prodCat" aria-label="Lọc theo danh mục"><option value="">Mọi danh mục</option>${cats.map((c) => `<option value="${esc(c.slug)}"${c.slug === productsState.category ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
          <label><input type="checkbox" id="prodHidden"${productsState.showHidden ? ' checked' : ''}> Hiện cả sản phẩm đang ẩn</label>
        </div>
        <div id="prodTable"></div>`;
      $('#prodSearch').addEventListener('input', (e) => { productsState.q = e.target.value; drawProductTable(); });
      $('#prodCat').addEventListener('change', (e) => { productsState.category = e.target.value; drawProductTable(); });
      $('#prodHidden').addEventListener('change', (e) => { productsState.showHidden = e.target.checked; drawProductTable(); });
      drawProductTable();
    }, errorBox);
  }

  function drawProductTable() {
    const q = productsState.q.trim().toLowerCase();
    const list = productsState.list.filter((p) =>
      (productsState.showHidden || p.isActive) &&
      (!productsState.category || p.category === productsState.category) &&
      (!q || (p.name + ' ' + p.id + ' ' + p.sku).toLowerCase().includes(q)));

    $('#prodTable').innerHTML = `<p class="muted">${list.length} sản phẩm</p>` + table(
      ['Mã', 'Tên sản phẩm', 'Danh mục', 'Quy cách & giá', ['Tồn kho', 'num'], 'Trạng thái', ''],
      list.map((p) => {
        const stock = p.variants.reduce((n, v) => n + (v.isActive ? v.stock : 0), 0);
        return `
          <tr class="${p.isActive ? '' : 'is-off'}">
            <td class="nowrap">${esc(p.id)}<br><small class="muted">${esc(p.sku)}</small></td>
            <td>${esc(p.name)} ${p.isSample ? badge('', 'Hàng mẫu') : ''} ${p.featured ? badge('on', 'Nổi bật') : ''}</td>
            <td>${esc(p.categoryLabel)}</td>
            <td>${p.variants.map((v) => `<span class="nowrap${v.isActive ? '' : ' muted'}">${esc(v.label)}: ${vnd(v.price)}${v.compareAtPrice ? ` <s class="muted">${vnd(v.compareAtPrice)}</s>` : ''}</span>`).join('<br>')}</td>
            <td class="num">${stock}</td>
            <td>${p.isActive ? badge('on', 'Đang bán') : badge('off', 'Đang ẩn')}</td>
            <td class="nowrap">
              <button type="button" class="btn sm" data-edit="${p.dbId}">Sửa</button>
              <button type="button" class="btn sm" data-toggle="${p.dbId}" data-active="${p.isActive ? 1 : 0}">${p.isActive ? 'Ẩn' : 'Mở bán'}</button>
            </td>
          </tr>`;
      }).join(''),
      'Không có sản phẩm nào khớp.'
    );
    $('#prodTable').onclick = (e) => {
      const ed = e.target.closest('[data-edit]');
      if (ed) { productForm(productsState.list.find((p) => p.dbId === Number(ed.dataset.edit))); return; }
      const tg = e.target.closest('[data-toggle]');
      if (tg) {
        const activate = tg.dataset.active !== '1';
        const spot = here();
        busy(tg, api.patch(`/api/admin/products/${tg.dataset.toggle}/active`, { isActive: activate }))
          .then((res) => { flash(true, res.message); afterSave(spot, { refresh: renderProducts }); }, swallow);
      }
    };
  }

  function productForm(p) {
    const cats = productsState.categories;
    const catId = p ? (cats.find((c) => c.slug === p.category) || {}).id : (cats[0] || {}).id;
    const html = `
      <form class="adm-form" id="productForm" novalidate>
        <label>Mã SKU *<input name="sku" required maxlength="30" value="${esc(p ? p.sku : '')}"></label>
        <label>Danh mục *
          <select name="categoryId">${cats.map((c) => `<option value="${c.id}"${c.id === catId ? ' selected' : ''}>${esc(c.name)}${c.isActive ? '' : ' (đang ẩn)'}</option>`).join('')}</select>
        </label>
        <label class="full">Tên sản phẩm *<input name="name" required maxlength="160" value="${esc(p ? p.name : '')}"></label>
        <label>Dành cho
          <select name="species">${Object.keys(SPECIES_LABELS).map((k) => `<option value="${k}"${p && p.species === k ? ' selected' : ''}>${SPECIES_LABELS[k]}</option>`).join('')}</select>
        </label>
        <label>Ảnh (đường dẫn)<input name="imageUrl" maxlength="500" value="${esc(p && p.image !== p.fallbackImage ? p.image : '')}" placeholder="https://... hoặc assets/..."></label>
        <div class="full"><strong style="font-size:13px">Nhu cầu phù hợp</strong><br>
          ${Object.keys(NEED_LABELS).map((k) => `<label class="inline" style="display:inline-flex;margin-right:14px"><input type="checkbox" name="needs" data-multi="1" value="${k}"${p && p.needs.includes(k) ? ' checked' : ''}> ${NEED_LABELS[k]}</label>`).join('')}
        </div>
        <label class="full">Thành phần chính<textarea name="mainIngredients" rows="2" maxlength="2000">${esc(p ? p.mainIngredients : '')}</textarea></label>
        <label class="full">Mô tả ngắn<textarea name="shortDesc" rows="2" maxlength="500">${esc(p ? p.shortDesc : '')}</textarea></label>
        <label class="inline full"><input type="checkbox" name="featured"${p && p.featured ? ' checked' : ''}> Hiện ở mục "Món chủ lực" trên trang chủ</label>

        ${p ? '' : `
          <div class="full">
            <strong style="font-size:13px">Quy cách & giá *</strong> <small>(ít nhất một dòng)</small>
            <table class="adm-table" id="newVariants">
              <thead><tr><th>Quy cách</th><th>Khối lượng (g)</th><th>Giá bán (đ)</th><th title="Giá trước khi giảm, hiện gạch ngang. Để trống nếu không giảm">Giá gốc (đ)</th><th>Tồn kho ban đầu</th></tr></thead>
              <tbody>${variantInputRow()}</tbody>
            </table>
            <button type="button" class="btn sm" id="addVariantRow" style="margin-top:6px">+ Thêm quy cách</button>
          </div>`}

        <p class="adm-form-error" id="productError" hidden></p>
        <div class="adm-form-actions">
          <button type="button" class="btn" data-close>Đóng</button>
          <button type="submit" class="btn primary">${p ? 'Lưu thông tin' : 'Tạo sản phẩm'}</button>
        </div>
      </form>
      ${p ? variantsEditor(p) : ''}`;

    openDialog(p ? `Sửa ${p.id} — ${p.name}` : 'Thêm sản phẩm', html);
    $('[data-close]', dialogBody).addEventListener('click', closeDialog);
    const addRow = $('#addVariantRow');
    if (addRow) addRow.addEventListener('click', () => $('#newVariants tbody').insertAdjacentHTML('beforeend', variantInputRow()));

    $('#productForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const data = readForm(e.target);
      const errEl = $('#productError');
      errEl.hidden = true;
      const btn = e.submitter || $('button[type="submit"]', e.target);
      if (p) {
        const spot = here();
        busy(btn, api.put('/api/admin/products/' + p.dbId, data), errEl)
          .then((res) => { flash(true, res.message); refreshProductsKeepDialog(p.dbId, spot); }, swallow);
      } else {
        data.variants = $$('#newVariants tbody tr').map((tr) => ({
          label: $('[data-f="label"]', tr).value.trim(),
          grams: $('[data-f="grams"]', tr).value,
          price: $('[data-f="price"]', tr).value,
          compareAtPrice: $('[data-f="compareAtPrice"]', tr).value,
          stock: $('[data-f="stock"]', tr).value
        })).filter((v) => v.label || v.price);
        const spot = here();
        busy(btn, api.post('/api/admin/products', data), errEl)
          .then((res) => { flash(true, 'Đã tạo sản phẩm ' + res.code); afterSave(spot, { close: true, refresh: renderProducts }); }, swallow);
      }
    });

    if (p) bindVariantsEditor(p);
  }

  function variantInputRow() {
    return `<tr>
      <td><input data-f="label" aria-label="Quy cách" maxlength="60" placeholder="vd: 300g" style="width:100%"></td>
      <td><input data-f="grams" aria-label="Khối lượng (g)" type="number" min="1" class="small"></td>
      <td><input data-f="price" aria-label="Giá bán (đ)" type="number" min="1000" step="1000" style="width:120px"></td>
      <td><input data-f="compareAtPrice" aria-label="Giá gốc (đ)" type="number" min="1000" step="1000" style="width:120px" placeholder="Không giảm"></td>
      <td><input data-f="stock" aria-label="Tồn kho ban đầu" type="number" min="0" value="0" class="small"></td>
    </tr>`;
  }

  function variantsEditor(p) {
    return `
      <h3 class="adm-subhead" style="margin-top:22px">Quy cách & giá bán</h3>
      <p class="muted" style="margin-top:-4px">Đổi giá chỉ áp dụng cho đơn mới; đơn cũ giữ nguyên giá lúc đặt. Giá gốc: giá trước khi giảm, hiện gạch ngang trên trang bán; để trống nếu không giảm. Tồn kho sửa ở mục Kho hàng để có nhật ký.</p>
      ${table(['Quy cách', 'Khối lượng (g)', 'Giá bán (đ)', 'Giá gốc (đ)', ['Tồn', 'num'], 'Đang bán', ''],
        p.variants.map((v) => `
          <tr data-variant="${v.id}">
            <td><input data-f="label" aria-label="Quy cách" value="${esc(v.label)}" maxlength="60" style="width:110px"></td>
            <td><input data-f="grams" aria-label="Khối lượng (g)" type="number" min="1" value="${v.grams == null ? '' : v.grams}" class="small"></td>
            <td><input data-f="price" aria-label="Giá bán (đ)" type="number" min="1000" step="1000" value="${v.price}" style="width:120px"></td>
            <td><input data-f="compareAtPrice" aria-label="Giá gốc (đ)" type="number" min="1000" step="1000" value="${v.compareAtPrice || ''}" style="width:120px" placeholder="Không giảm"></td>
            <td class="num">${v.stock}</td>
            <td><input data-f="isActive" type="checkbox" aria-label="Đang bán"${v.isActive ? ' checked' : ''}></td>
            <td><button type="button" class="btn sm" data-save-variant>Lưu</button></td>
          </tr>`).join('') +
        `<tr id="addVariantTr">
          <td><input data-f="label" aria-label="Quy cách" maxlength="60" placeholder="Quy cách mới" style="width:110px"></td>
          <td><input data-f="grams" aria-label="Khối lượng (g)" type="number" min="1" class="small"></td>
          <td><input data-f="price" aria-label="Giá bán (đ)" type="number" min="1000" step="1000" style="width:120px"></td>
          <td><input data-f="compareAtPrice" aria-label="Giá gốc (đ)" type="number" min="1000" step="1000" style="width:120px" placeholder="Không giảm"></td>
          <td><input data-f="stock" aria-label="Tồn kho ban đầu" type="number" min="0" value="0" class="small" title="Tồn kho ban đầu"></td>
          <td></td>
          <td><button type="button" class="btn sm primary" data-add-variant>Thêm</button></td>
        </tr>`)}`;
  }

  function bindVariantsEditor(p) {
    $$('[data-save-variant]', dialogBody).forEach((btn) => btn.addEventListener('click', () => {
      const tr = btn.closest('tr');
      const body = {
        label: $('[data-f="label"]', tr).value.trim(),
        grams: $('[data-f="grams"]', tr).value,
        price: $('[data-f="price"]', tr).value,
        compareAtPrice: $('[data-f="compareAtPrice"]', tr).value,
        isActive: $('[data-f="isActive"]', tr).checked
      };
      const spot = here();
      busy(btn, api.put('/api/admin/variants/' + tr.dataset.variant, body))
        .then((res) => { flash(true, res.message); refreshProductsKeepDialog(p.dbId, spot); }, swallow);
    }));
    const addBtn = $('[data-add-variant]', dialogBody);
    addBtn.addEventListener('click', () => {
      const tr = $('#addVariantTr');
      const body = {
        label: $('[data-f="label"]', tr).value.trim(),
        grams: $('[data-f="grams"]', tr).value,
        price: $('[data-f="price"]', tr).value,
        compareAtPrice: $('[data-f="compareAtPrice"]', tr).value,
        stock: $('[data-f="stock"]', tr).value
      };
      const spot = here();
      busy(addBtn, api.post(`/api/admin/products/${p.dbId}/variants`, body))
        .then(() => { flash(true, 'Đã thêm quy cách ' + body.label); refreshProductsKeepDialog(p.dbId, spot); }, swallow);
    });
  }

  // Tải lại danh sách rồi mở lại đúng sản phẩm đang sửa (để thấy giá mới). Chỉ mở lại khi hộp thoại của sản phẩm
  // đó vẫn đang mở: người dùng đã đóng và mở sản phẩm khác thì không thay mất biểu mẫu họ đang nhập.
  function refreshProductsKeepDialog(dbId, spot) {
    api.get('/api/admin/products').then((list) => {
      if (!spot.inSection()) return;
      productsState.list = list;
      if ($('#prodTable')) drawProductTable();
      const p = list.find((x) => x.dbId === dbId);
      if (p && spot.inDialog()) productForm(p);
    }, (err) => flash(false, err.message));
  }

  // ==================== KHO HÀNG ====================
  // Tồn kho theo quy cách; lô hàng có hạn dùng (hàng quá hạn không bán được, cần hủy); báo cáo hàng hủy; nhật ký.
  const inventoryState = { tab: 'stock', q: '', lowOnly: false, data: null, batchState: 'all', disposalFrom: '', disposalTo: '' };
  const EXPIRY_BADGE = { expired: ['off', 'Quá hạn'], soon: ['low', 'Sắp hết hạn'], ok: ['on', 'Còn hạn'] };

  function renderInventory() {
    actions.innerHTML = '';
    const tabs = [['stock', 'Tồn kho'], ['batches', 'Lô & hạn dùng'], ['disposals', 'Hàng hủy'], ['logs', 'Nhật ký nhập / xuất']];
    content.innerHTML = `
      <div class="adm-tabs" id="invTabs">
        ${tabs.map(([k, l]) => `<button type="button" data-tab="${k}" class="${inventoryState.tab === k ? 'is-active' : ''}">${l}</button>`).join('')}
      </div>
      <div id="invBody"><div class="adm-empty">Đang tải...</div></div>`;
    $('#invTabs').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      inventoryState.tab = b.dataset.tab;
      renderInventory();
    });
    loadInventoryTab();
  }

  /** Tải lại tab Kho đang mở */
  function loadInventoryTab() {
    if (!$('#invBody')) return;
    ({ stock: loadStock, batches: loadBatches, disposals: loadDisposals, logs: loadLogs })[inventoryState.tab]();
  }

  function invError(err) {
    if (err && err.status === 401) { DocaAuth.redirectToLogin(); return; }
    $('#invBody').innerHTML = `<div class="adm-flash err">${esc(err.message)}</div>`;
  }

  function loadStock() {
    latest('main', api.get('/api/admin/inventory')).then((data) => {
      inventoryState.data = data;
      $('#invBody').innerHTML = `
        <div class="adm-filters">
          <input type="search" id="invSearch" aria-label="Tìm trong kho" placeholder="Tìm sản phẩm" value="${esc(inventoryState.q)}" style="min-width:240px">
          <label><input type="checkbox" id="invLow"${inventoryState.lowOnly ? ' checked' : ''}> Chỉ hàng sắp hết (≤ ${data.threshold})</label>
        </div>
        <div id="invTable"></div>`;
      $('#invSearch').addEventListener('input', (e) => { inventoryState.q = e.target.value; drawStock(); });
      $('#invLow').addEventListener('change', (e) => { inventoryState.lowOnly = e.target.checked; drawStock(); });
      drawStock();
    }, invError);
  }

  function expiryCell(it) {
    const parts = [];
    if (it.expired) parts.push(badge('off', `${it.expired} quá hạn`));
    if (it.expiringSoon) parts.push(badge('low', `${it.expiringSoon} sắp hết hạn`));
    if (it.nextExpiry) parts.push(`<small class="muted">Gần nhất: ${esc(dateOnly(it.nextExpiry + 'T00:00:00Z'))}</small>`);
    if (it.unassigned > 0 && it.batched > 0) parts.push(`<small class="muted">${it.unassigned} chưa gán lô</small>`);
    return parts.join(' ') || '<span class="muted">Chưa có lô</span>';
  }

  function drawStock() {
    const { threshold, items, showCost } = inventoryState.data;
    const q = inventoryState.q.trim().toLowerCase();
    const list = items.filter((it) =>
      (!inventoryState.lowOnly || (it.isActive && it.stock <= threshold)) &&
      (!q || (it.productName + ' ' + it.productCode).toLowerCase().includes(q)));
    $('#invTable').innerHTML = table(
      ['Sản phẩm', 'Quy cách', 'Danh mục', ['Giá', 'num'], ...(showCost ? [['Giá vốn', 'num'], ['Biên lãi', 'num']] : []), ['Tồn', 'num'], 'Hạn dùng', ''],
      list.slice(0, 300).map((it) => `
        <tr class="${it.isActive ? '' : 'is-off'}" data-variant="${it.variantId}">
          <td>${esc(it.productCode)} · ${esc(it.productName)}</td>
          <td>${esc(it.label)}</td>
          <td>${esc(it.category)}</td>
          <td class="num">${vnd(it.price)}</td>
          ${showCost ? `<td class="num">${it.costPrice != null ? vnd(it.costPrice) : '<span class="muted">Chưa có</span>'}</td>
            <td class="num">${it.costPrice != null ? pct((it.price - it.costPrice) / it.price) : ''}</td>` : ''}
          <td class="num">${it.stock <= threshold ? badge('low', it.stock) : it.stock}</td>
          <td>${expiryCell(it)}</td>
          <td class="nowrap"><button type="button" class="btn sm" data-stock>Nhập / điều chỉnh</button></td>
        </tr>`).join(''),
      'Không có quy cách nào khớp.'
    ) + (list.length > 300 ? '<p class="muted">Đang hiện 300 dòng đầu, hãy tìm theo tên để thu hẹp.</p>' : '');

    $('#invTable').onclick = (e) => {
      const btn = e.target.closest('[data-stock]');
      if (!btn) return;
      const item = inventoryState.data.items.find((it) => it.variantId === Number(btn.closest('tr').dataset.variant));
      if (item) stockDialog(item);
    };
  }

  // Hộp thoại nhập kho / điều chỉnh / hủy hàng cho một quy cách, kèm danh sách lô của quy cách đó
  function stockDialog(item) {
    const reasons = inventoryState.data.reasons;
    openDialog(`${item.productCode} · ${item.productName} – ${item.label}`, `
      <p class="muted">Tồn ${item.stock} · trong lô ${item.batched} · chưa gán lô ${item.unassigned}${item.expired ? ` · <strong class="adm-down">${item.expired} quá hạn, không bán được</strong>` : ''}</p>
      <form class="adm-form" id="stockForm">
        <fieldset class="full adm-seg">
          <legend>Việc cần làm</legend>
          <label class="inline"><input type="radio" name="kind" value="import" checked> Nhập kho</label>
          <label class="inline"><input type="radio" name="kind" value="adjust"> Điều chỉnh khi kiểm kê</label>
          <label class="inline"><input type="radio" name="kind" value="dispose"> Hủy hàng chưa gán lô</label>
        </fieldset>
        <label>Số lượng <input type="number" name="qty" min="1" step="1" required>
          <small data-for="adjust" hidden>Nhập số âm nếu kiểm kê thấy thiếu, số dương nếu thấy dư.</small></label>
        <label data-for="dispose" hidden>Lý do hủy
          <select name="disposeReason">${Object.keys(reasons).map((k) => `<option value="${k}">${esc(reasons[k])}</option>`).join('')}</select></label>
        <label data-for="import">Hạn dùng <input type="date" name="expiresOn">
          <small>Bỏ trống nếu hàng không có hạn dùng (đồ dùng, đồ chơi).</small></label>
        <label data-for="import">Ngày sản xuất <small>(không bắt buộc)</small><input type="date" name="producedOn"></label>
        <label data-for="import">Mã lô <small>(không bắt buộc)</small><input name="batchCode" maxlength="40" placeholder="Vd: L2612-01"></label>
        <label data-for="import">Giá nhập 1 sản phẩm (đ) <small>(không bắt buộc)</small><input type="number" name="unitCost" min="0" step="1" placeholder="Vd: 32000">
          <small>Dùng để tính giá vốn bình quân và lãi gộp.</small></label>
        <label class="full">Ghi chú <input name="note" maxlength="255" placeholder="Vd: nhập mẻ sáng 23/12, hỏng 2 túi khi vận chuyển"></label>
        <p class="adm-form-error" id="stockError" hidden></p>
        <div class="adm-form-actions"><button type="submit" class="btn primary">Lưu</button></div>
      </form>
      ${inventoryState.data.showCost ? `
      <form class="adm-actionbar" id="costForm">
        <strong>Giá vốn hiện tại:</strong>
        <input type="number" name="costPrice" min="0" step="1" value="${item.costPrice != null ? item.costPrice : ''}" aria-label="Giá vốn 1 sản phẩm" placeholder="Chưa có" style="width:140px">
        <span class="muted">đ / sản phẩm · giá bán ${vnd(item.price)}</span>
        <button type="submit" class="btn">Lưu giá vốn</button>
      </form>
      <p class="muted adm-report-note">Tự cập nhật theo bình quân khi nhập kho có giá nhập. Sửa tay khi hàng đang có trong kho chưa từng ghi giá nhập. Đơn đã đặt giữ giá vốn lúc bán.</p>` : ''}
      <h3 class="adm-subhead">Lô của quy cách này</h3>
      <div id="variantBatches"><div class="adm-empty">Đang tải...</div></div>`);

    const form = $('#stockForm');
    const qty = form.elements.qty;
    const sync = () => {
      const kind = form.elements.kind.value;
      $$('[data-for]', form).forEach((el) => { el.hidden = el.dataset.for !== kind; });
      qty.min = kind === 'adjust' ? '' : '1';
    };
    form.addEventListener('change', (e) => { if (e.target.name === 'kind') sync(); });
    sync();

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const kind = form.elements.kind.value;
      const n = Number(qty.value);
      const err = $('#stockError');
      err.hidden = true;
      if (!Number.isInteger(n) || n === 0 || (kind !== 'adjust' && n < 0)) {
        err.textContent = kind === 'adjust' ? 'Nhập số khác 0 (âm là thiếu, dương là dư).' : 'Nhập số lượng lớn hơn 0.';
        err.hidden = false;
        return;
      }
      const body = { change: kind === 'dispose' ? -n : n, reason: kind, note: form.elements.note.value.trim() };
      if (kind === 'import') Object.assign(body, { expiresOn: form.elements.expiresOn.value, producedOn: form.elements.producedOn.value, batchCode: form.elements.batchCode.value.trim(), unitCost: form.elements.unitCost.value });
      if (kind === 'dispose') body.disposeReason = form.elements.disposeReason.value;
      const spot = here();
      busy(form.querySelector('[type=submit]'), api.post(`/api/admin/variants/${item.variantId}/stock`, body), err).then((res) => {
        flash(true, 'Đã cập nhật. Tồn kho mới: ' + res.stock);
        // Tải lại tab đang mở (người dùng có thể đã sang tab Lô trong lúc chờ), không mặc định bảng tồn kho
        afterSave(spot, { close: true, refresh: loadInventoryTab });
        checkNewOrders();
      }, swallow);
    });

    const costForm = $('#costForm');
    if (costForm) {
      costForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const spot = here();
        busy(costForm.querySelector('[type=submit]'), api.patch(`/api/admin/variants/${item.variantId}/cost`, { costPrice: costForm.elements.costPrice.value }))
          .then((res) => {
            flash(true, res.message);
            item.costPrice = res.costPrice;
            if (spot.inSection() && $('#invTable')) drawStock();
          }, swallow);
      });
    }

    latest('dialog', api.get('/api/admin/batches', { variantId: item.variantId })).then((res) => {
      const box = $('#variantBatches');
      if (box) box.innerHTML = batchTable(res.items, { compact: true });
    }, (err) => {
      const box = $('#variantBatches');
      if (box) box.innerHTML = `<div class="adm-flash err">${esc(err.message)}</div>`;
    });
    $('#variantBatches').onclick = batchTableClick;
  }

  function batchTable(items, { compact = false } = {}) {
    return table(
      [...(compact ? [] : ['Sản phẩm', 'Quy cách']), 'Mã lô', 'Ngày SX', 'Hạn dùng', ['Còn / nhập', 'num'], 'Tình trạng', ''],
      items.map((b) => {
        const [cls, label] = EXPIRY_BADGE[b.state];
        const left = b.state === 'expired' ? `quá ${-b.daysLeft} ngày` : (b.daysLeft === 0 ? 'hết hạn hôm nay' : `còn ${b.daysLeft} ngày`);
        return `<tr data-batch="${b.id}" class="clickable">
          ${compact ? '' : `<td>${esc(b.productCode)} · ${esc(b.productName)}</td><td>${esc(b.label)}</td>`}
          <td>${esc(b.batchCode) || '<span class="muted">—</span>'}</td>
          <td class="nowrap">${b.producedOn ? esc(dateOnly(b.producedOn + 'T00:00:00Z')) : '<span class="muted">—</span>'}</td>
          <td class="nowrap"><strong>${esc(dateOnly(b.expiresOn + 'T00:00:00Z'))}</strong></td>
          <td class="num">${b.qtyLeft} / ${b.qtyIn}</td>
          <td>${badge(cls, label)} <small class="muted">${left}</small></td>
          <td class="nowrap"><button type="button" class="btn sm${b.state === 'expired' ? ' danger' : ''}" data-dispose="${b.id}">Hủy hàng</button></td>
        </tr>`;
      }).join(''),
      'Không có lô nào còn hàng.'
    );
  }

  // Bấm "Hủy hàng" trên một lô → hộp thoại hủy; bấm vào dòng → chi tiết lô (đơn đã lấy từ lô, các lần hủy)
  function batchTableClick(e) {
    const d = e.target.closest('[data-dispose]');
    if (d) { e.stopPropagation(); openBatch(Number(d.dataset.dispose), true); return; }
    const row = e.target.closest('[data-batch]');
    if (row) openBatch(Number(row.dataset.batch), false);
  }

  function openBatch(id, focusDispose) {
    openDialog('Lô hàng', '<div class="adm-empty">Đang tải...</div>');
    latest('dialog', api.get('/api/admin/batches/' + id)).then((b) => {
      const reasons = b.reasons;
      const [cls, label] = EXPIRY_BADGE[b.state];
      openDialog(`Lô ${b.batchCode || '#' + b.id} · ${b.productName} – ${b.label}`, `
        <dl class="adm-kv">
          <dt>Hạn dùng</dt><dd><strong>${esc(dateOnly(b.expiresOn + 'T00:00:00Z'))}</strong> ${badge(cls, label)}</dd>
          <dt>Ngày sản xuất</dt><dd>${b.producedOn ? esc(dateOnly(b.producedOn + 'T00:00:00Z')) : '<span class="muted">Không ghi</span>'}</dd>
          <dt>Còn / đã nhập</dt><dd>${b.qtyLeft} / ${b.qtyIn}</dd>
          <dt>Nhập lúc</dt><dd>${esc(dateTime(b.createdAt))}${b.createdBy ? ' · ' + esc(b.createdBy) : ''}</dd>
          ${b.note ? `<dt>Ghi chú</dt><dd>${esc(b.note)}</dd>` : ''}
        </dl>
        ${b.qtyLeft > 0 ? `
        <form class="adm-actionbar" id="disposeForm">
          <strong>Hủy hàng:</strong>
          <input type="number" name="qty" min="1" max="${b.qtyLeft}" value="${b.state === 'expired' ? b.qtyLeft : ''}" aria-label="Số lượng hủy" placeholder="SL" class="small" required>
          <select name="reason" aria-label="Lý do hủy">${Object.keys(reasons).map((k) => `<option value="${k}"${k === (b.state === 'expired' ? 'expired' : 'damaged') ? ' selected' : ''}>${esc(reasons[k])}</option>`).join('')}</select>
          <input name="note" maxlength="255" aria-label="Ghi chú hủy hàng" placeholder="Ghi chú" style="flex:1;min-width:140px">
          <button type="submit" class="btn danger">Ghi hủy</button>
        </form>` : '<p class="muted">Lô đã hết hàng.</p>'}
        <h3 class="adm-subhead">Đơn đã lấy hàng từ lô này (${b.orders.length})</h3>
        ${table(['Mã đơn', 'Ngày đặt', 'Khách', 'SĐT', ['SL', 'num'], 'Trạng thái'],
          b.orders.map((o) => `<tr><td><strong>${esc(o.orderId)}</strong></td><td class="nowrap">${esc(dateTime(o.createdAt))}</td><td>${esc(o.customerName)}</td><td>${esc(o.phone)}</td><td class="num">${o.qty}</td><td>${badge(o.statusCode, o.status)}</td></tr>`).join(''),
          'Chưa có đơn nào lấy hàng từ lô này.')}
        ${b.disposals.length ? `<h3 class="adm-subhead">Đã hủy</h3>` + table(['Thời gian', ['SL', 'num'], 'Lý do', 'Người làm', 'Ghi chú'],
          b.disposals.map((d) => `<tr><td class="nowrap">${esc(dateTime(d.at))}</td><td class="num">${d.qty}</td><td>${esc(d.reasonLabel)}</td><td>${esc(d.userName)}</td><td>${esc(d.note)}</td></tr>`).join('')) : ''}`);
      const form = $('#disposeForm');
      if (!form) return;
      if (focusDispose) form.elements.qty.focus();
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const qty = Number(form.elements.qty.value);
        if (!Number.isInteger(qty) || qty < 1 || qty > b.qtyLeft) { flash(false, `Nhập số lượng từ 1 đến ${b.qtyLeft}.`); return; }
        if (!confirm(`Ghi hủy ${qty} sản phẩm của lô này? Tồn kho sẽ giảm ${qty}.`)) return;
        const spot = here();
        busy(form.querySelector('[type=submit]'), api.post(`/api/admin/batches/${b.id}/dispose`, {
          qty, reason: form.elements.reason.value, note: form.elements.note.value.trim()
        })).then((res) => {
          flash(true, res.message + ' Tồn kho mới: ' + res.stock);
          afterSave(spot, { close: true, refresh: loadInventoryTab });
          checkNewOrders();
        }, swallow);
      });
    }, (err) => { dialogBody.innerHTML = `<div class="adm-flash err">${esc(err.message)}</div>`; });
  }

  function loadBatches() {
    latest('main', api.get('/api/admin/batches', { state: inventoryState.batchState })).then((res) => {
      const filters = [['all', 'Tất cả lô còn hàng'], ['expired', 'Quá hạn'], ['soon', `Hết hạn trong ${res.warnDays} ngày`]];
      $('#invBody').innerHTML = `
        <div class="adm-tabs adm-tabs-sub" id="batchFilter">
          ${filters.map(([k, l]) => `<button type="button" data-state="${k}" class="${k === inventoryState.batchState ? 'is-active' : ''}">${l}</button>`).join('')}
        </div>
        <p class="adm-report-note muted">Hàng quá hạn không bán được trên website cho tới khi ghi hủy. Khi khách đặt, hệ thống lấy lô có hạn gần nhất trước. Bấm vào một lô để xem đơn đã lấy hàng từ lô đó.</p>
        <div id="batchTable">${batchTable(res.items)}</div>`;
      $('#batchFilter').addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        inventoryState.batchState = b.dataset.state;
        loadBatches();
      });
      $('#batchTable').onclick = batchTableClick;
    }, invError);
  }

  function loadDisposals() {
    if (!inventoryState.disposalFrom) {
      inventoryState.disposalTo = vnDay(0);
      inventoryState.disposalFrom = vnDay(-29);
    }
    latest('main', api.get('/api/admin/disposals', { from: inventoryState.disposalFrom, to: inventoryState.disposalTo })).then((res) => {
      $('#invBody').innerHTML = `
        <form class="adm-filters adm-report-range" id="disposalRange">
          <label>Từ ngày <input type="date" name="from" value="${esc(res.from)}" required></label>
          <label>Đến ngày <input type="date" name="to" value="${esc(res.to)}" required></label>
          <button type="submit" class="btn sm">Xem</button>
        </form>
        <div class="adm-cards">
          <div class="adm-card${res.totalQty ? ' warn' : ''}"><span>Số sản phẩm đã hủy</span><strong>${res.totalQty}</strong></div>
          <div class="adm-card${res.totalQty ? ' warn' : ''}"><span>Giá trị hàng hủy</span><strong>${vnd(res.totalValue)}</strong><small>${isAdmin() ? `Theo giá vốn lúc hủy${res.atPriceQty ? `; ${res.atPriceQty} sp chưa có giá vốn tạm tính theo giá bán` : ''}` : 'Theo giá bán'}</small></div>
          ${res.byReason.map((r) => `<div class="adm-card"><span>${esc(r.label)}</span><strong>${r.qty}</strong><small>${vnd(r.value)}</small></div>`).join('')}
        </div>
        ${table(['Thời gian', 'Sản phẩm', 'Quy cách', 'Lô', ['SL', 'num'], ['Giá trị', 'num'], 'Lý do', 'Người làm', 'Ghi chú'],
          res.items.map((d) => `<tr>
            <td class="nowrap">${esc(dateTime(d.at))}</td>
            <td>${esc(d.productCode)} · ${esc(d.productName)}</td>
            <td>${esc(d.label)}</td>
            <td>${d.expiresOn ? `${esc(d.batchCode || '')} <small class="muted">HSD ${esc(dateOnly(d.expiresOn + 'T00:00:00Z'))}</small>` : '<span class="muted">Chưa gán lô</span>'}</td>
            <td class="num">${d.qty}</td>
            <td class="num">${vnd(d.value)}${isAdmin() && d.atPrice ? '<br><small class="muted">theo giá bán</small>' : ''}</td>
            <td>${esc(d.reasonLabel)}</td>
            <td>${esc(d.userName)}</td>
            <td>${esc(d.note)}</td>
          </tr>`).join(''),
          'Không có hàng hủy trong khoảng ngày này.')}`;
      $('#disposalRange').addEventListener('submit', (e) => {
        e.preventDefault();
        inventoryState.disposalFrom = e.target.elements.from.value;
        inventoryState.disposalTo = e.target.elements.to.value;
        loadDisposals();
      });
    }, invError);
  }

  function loadLogs() {
    latest('main', api.get('/api/admin/inventory/logs')).then((logs) => {
      $('#invBody').innerHTML = `<p class="muted">200 thay đổi gần nhất</p>` + table(
        ['Thời gian', 'Sản phẩm', 'Quy cách', ['Thay đổi', 'num'], ['Tồn sau', 'num'], 'Lý do', 'Lô', 'Đơn', 'Người làm', 'Ghi chú'],
        logs.map((l) => `
          <tr>
            <td class="nowrap">${esc(dateTime(l.at))}</td>
            <td>${esc(l.productCode)} · ${esc(l.productName)}</td>
            <td>${esc(l.label)}</td>
            <td class="num ${l.change > 0 ? 'adm-up' : 'adm-down'}">${l.change > 0 ? '+' : ''}${l.change}</td>
            <td class="num">${l.stockAfter}</td>
            <td>${esc(REASON_LABELS[l.reason] || l.reason)}${l.disposeReason ? `<br><small class="muted">${esc(l.disposeReason)}</small>` : ''}</td>
            <td>${l.batchExpiresOn ? `${esc(l.batchCode)} <small class="muted">HSD ${esc(dateOnly(l.batchExpiresOn + 'T00:00:00Z'))}</small>` : ''}</td>
            <td>${esc(l.orderCode || '')}</td>
            <td>${esc(l.userName || '')}</td>
            <td>${esc(l.note || '')}</td>
          </tr>`).join(''),
        'Chưa có thay đổi nào.'
      );
    }, invError);
  }

  // ==================== DANH MỤC ====================
  function renderCategories() {
    actions.innerHTML = '<button type="button" class="btn primary" id="newCat">+ Thêm danh mục</button>';
    $('#newCat').addEventListener('click', () => categoryForm(null));
    loadingBox();
    latest('main', api.get('/api/admin/categories')).then((cats) => {
      content.innerHTML = `<p class="muted">Danh mục bị ẩn thì toàn bộ sản phẩm trong đó cũng ẩn khỏi trang bán hàng.</p>` + table(
        [['Thứ tự', 'num'], 'Tên', 'Slug', 'Loại', 'Nhóm', ['Số SP đang bán', 'num'], 'Trạng thái', ''],
        cats.map((c) => `
          <tr class="${c.isActive ? '' : 'is-off'}">
            <td class="num">${c.sortOrder}</td>
            <td>${esc(c.name)}<br><small class="muted">${esc(c.description || '')}</small></td>
            <td>${esc(c.slug)}</td>
            <td>${c.isFood ? 'Đồ ăn' : 'Phụ kiện / khác'}</td>
            <td>${esc(c.group || '')}</td>
            <td class="num">${c.productCount}</td>
            <td>${c.isActive ? badge('on', 'Hiển thị') : badge('off', 'Đang ẩn')}</td>
            <td><button type="button" class="btn sm" data-cat="${c.id}">Sửa</button></td>
          </tr>`).join('')
      );
      content.onclick = (e) => {
        const b = e.target.closest('[data-cat]');
        if (b) categoryForm(cats.find((c) => c.id === Number(b.dataset.cat)));
      };
    }, errorBox);
  }

  function categoryForm(c) {
    openDialog(c ? 'Sửa danh mục' : 'Thêm danh mục', `
      <form class="adm-form" id="catForm" novalidate>
        <label>Tên danh mục *<input name="name" required maxlength="120" value="${esc(c ? c.name : '')}"></label>
        <label>Slug (đường dẫn) *<input name="slug" required maxlength="60" pattern="[a-z0-9-]+" value="${esc(c ? c.slug : '')}"><small>Chữ thường không dấu, số, dấu gạch ngang. Vd: do-choi</small></label>
        <label class="full">Mô tả<input name="description" maxlength="255" value="${esc(c ? c.description || '' : '')}"></label>
        <label>Nhóm<input name="group" maxlength="60" list="catGroups" value="${esc(c ? c.group || '' : '')}"><small>Gom danh mục trong menu "Đồ dùng & chăm sóc", vd: Vệ sinh. Để trống với đồ ăn.</small></label>
        <datalist id="catGroups"><option value="Phụ kiện & đồ dùng"><option value="Vệ sinh"><option value="Sức khỏe"><option value="Đồ chơi"></datalist>
        <label>Thứ tự hiển thị<input name="sortOrder" type="number" min="0" max="999" value="${c ? c.sortOrder : 0}"></label>
        <div>
          <label class="inline"><input type="checkbox" name="isFood"${c ? (c.isFood ? ' checked' : '') : ' checked'}> Là đồ ăn (có bảng dinh dưỡng, dùng cho gợi ý khẩu phần)</label>
          <label class="inline"><input type="checkbox" name="isActive"${!c || c.isActive ? ' checked' : ''}> Hiển thị trên trang bán hàng</label>
        </div>
        <p class="adm-form-error" id="catError" hidden></p>
        <div class="adm-form-actions">
          <button type="button" class="btn" data-close>Hủy</button>
          <button type="submit" class="btn primary">Lưu</button>
        </div>
      </form>`);
    $('[data-close]', dialogBody).addEventListener('click', closeDialog);
    $('#catForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const data = readForm(e.target);
      const req = c ? api.put('/api/admin/categories/' + c.id, data) : api.post('/api/admin/categories', data);
      const spot = here();
      busy($('button[type="submit"]', e.target), req, $('#catError'))
        .then(() => { flash(true, 'Đã lưu danh mục.'); afterSave(spot, { close: true, refresh: renderCategories }); }, swallow);
    });
  }

  // ==================== KHÁCH HÀNG ====================
  const customersState = { tab: 'members', q: '' };

  function renderCustomers() {
    actions.innerHTML = '';
    loadingBox();
    latest('main', api.get('/api/admin/customers')).then((data) => {
      content.innerHTML = `
        <div class="adm-tabs" id="custTabs">
          <button type="button" data-tab="members" class="${customersState.tab === 'members' ? 'is-active' : ''}">Có tài khoản (${data.members.length})</button>
          <button type="button" data-tab="guests" class="${customersState.tab === 'guests' ? 'is-active' : ''}">Khách vãng lai (${data.guests.length})</button>
        </div>
        <div class="adm-filters"><input type="search" id="custSearch" aria-label="Tìm khách hàng" placeholder="Tìm tên, SĐT, email" value="${esc(customersState.q)}" style="min-width:240px"></div>
        <div id="custTable"></div>`;
      const draw = () => {
        const q = customersState.q.trim().toLowerCase();
        const match = (x) => !q || [x.fullName, x.phone, x.email].join(' ').toLowerCase().includes(q);
        if (customersState.tab === 'members') {
          $('#custTable').innerHTML = table(
            ['Họ tên', 'Email', 'SĐT', ['Số đơn', 'num'], ['Đã chi', 'num'], 'Đơn gần nhất', 'Ngày tạo', 'Trạng thái'],
            data.members.filter(match).map((m) => `
              <tr class="clickable" data-customer="${m.id}">
                <td>${esc(m.fullName)}</td><td>${esc(m.email)}</td><td>${esc(m.phone || '')}</td>
                <td class="num">${m.orderCount}</td><td class="num">${vnd(m.totalSpent)}</td>
                <td>${esc(dateOnly(m.lastOrderAt))}</td><td>${esc(dateOnly(m.createdAt))}</td>
                <td>${m.isActive ? badge('on', 'Hoạt động') : badge('off', 'Đã khóa')}</td>
              </tr>`).join(''), 'Chưa có khách đăng ký.');
        } else {
          $('#custTable').innerHTML = `<p class="muted">Khách đặt không cần tài khoản, gộp theo số điện thoại. Bấm một dòng để xem các đơn.</p>` + table(
            ['Họ tên (đơn gần nhất)', 'SĐT', ['Số đơn', 'num'], ['Đã chi', 'num'], 'Đơn gần nhất'],
            data.guests.filter(match).map((g) => `
              <tr class="clickable" data-guest="${esc(g.phone)}">
                <td>${esc(g.fullName)}</td><td>${esc(g.phone)}</td>
                <td class="num">${g.orderCount}</td><td class="num">${vnd(g.totalSpent)}</td><td>${esc(dateOnly(g.lastOrderAt))}</td>
              </tr>`).join(''), 'Chưa có khách vãng lai.');
        }
      };
      $('#custTabs').addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        customersState.tab = b.dataset.tab;
        $$('#custTabs button').forEach((x) => x.classList.toggle('is-active', x === b));
        draw();
      });
      $('#custSearch').addEventListener('input', (e) => { customersState.q = e.target.value; draw(); });
      $('#custTable').addEventListener('click', (e) => {
        const m = e.target.closest('[data-customer]');
        if (m) { openCustomer(Number(m.dataset.customer)); return; }
        const g = e.target.closest('[data-guest]');
        if (g) { ordersState.q = g.dataset.guest; ordersState.status = ''; ordersState.page = 1; location.hash = '#orders'; }
      });
      draw();
    }, errorBox);
  }

  function openCustomer(id) {
    openDialog('Khách hàng', '<div class="adm-empty">Đang tải...</div>');
    latest('dialog', api.get('/api/admin/customers/' + id)).then((c) => {
      openDialog(c.fullName, `
        <dl class="adm-kv">
          <dt>Email</dt><dd>${esc(c.email)}</dd>
          <dt>SĐT</dt><dd>${esc(c.phone || '')}</dd>
          <dt>Địa chỉ</dt><dd>${esc(c.address || '')}</dd>
          <dt>Ngày tạo</dt><dd>${esc(dateTime(c.createdAt))}</dd>
          <dt>Trạng thái</dt><dd>${c.isActive ? badge('on', 'Hoạt động') : badge('off', 'Đã khóa')}</dd>
        </dl>
        ${isAdmin() && c.isActive ? `
        <div class="adm-reset" id="resetLinkBox">
          <button type="button" class="btn" id="makeResetLink">Tạo link đặt lại mật khẩu</button>
          <small class="muted">Dùng khi khách quên mật khẩu. Trước khi gửi, gọi lại SĐT của tài khoản hoặc hỏi mã đơn gần nhất để chắc đúng khách.</small>
          <div id="resetLinkResult" hidden>
            <div class="adm-reset-row">
              <input type="text" id="resetLinkUrl" readonly aria-label="Link đặt lại mật khẩu">
              <button type="button" class="btn primary" id="copyResetLink">Sao chép</button>
            </div>
            <small id="resetLinkNote" role="status"></small>
          </div>
          <p class="adm-form-error" id="resetLinkError" role="alert" hidden></p>
        </div>` : ''}
        ${table(['Mã đơn', 'Ngày', ['Tổng', 'num'], 'Trạng thái'],
          c.orders.map((o) => `<tr class="clickable" data-order="${esc(o.orderId)}"><td>${esc(o.orderId)}</td><td>${esc(dateTime(o.createdAt))}</td><td class="num">${vnd(o.finalTotal)}</td><td>${badge(o.statusCode, o.status)}</td></tr>`).join(''),
          'Khách chưa đặt đơn nào.')}`);
      dialogBody.onclick = (e) => {
        const r = e.target.closest('[data-order]');
        if (r) { dialogBody.onclick = null; openOrder(r.dataset.order); }
      };
      if ($('#makeResetLink')) bindResetLink(c.id);
    }, (err) => { dialogBody.innerHTML = `<div class="adm-flash err">${esc(err.message)}</div>`; });
  }

  /** Nút "Tạo link đặt lại mật khẩu" trong hộp thoại khách hàng (chỉ quản trị viên) */
  function bindResetLink(customerId) {
    // Giữ sẵn các ô của hộp thoại này: link về muộn không ghi sang hộp thoại của khách khác
    const makeBtn = $('#makeResetLink');
    const errorEl = $('#resetLinkError');
    const result = $('#resetLinkResult');
    const url = $('#resetLinkUrl');
    const note = $('#resetLinkNote');
    makeBtn.addEventListener('click', () => {
      errorEl.hidden = true;
      result.hidden = true; // link cũ hết hiệu lực ngay khi tạo link mới
      busy(makeBtn, api.post(`/api/admin/customers/${customerId}/reset-link`), errorEl).then((res) => {
        url.value = location.origin + res.path;
        const until = new Date(Date.now() + res.minutes * 60000).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
        note.textContent = `Dùng một lần, hết hạn lúc ${until}. Chỉ gửi cho đúng khách này. Tạo link mới thì link cũ hết hiệu lực.`;
        result.hidden = false;
        makeBtn.textContent = 'Tạo link khác';
        url.focus();
        url.select();
      }, swallow);
    });
    $('#copyResetLink').addEventListener('click', () => {
      const manual = () => { url.focus(); url.select(); note.textContent = 'Trình duyệt không cho sao chép tự động. Link đã được bôi đen, bấm Ctrl+C.'; };
      if (!navigator.clipboard) { manual(); return; }
      navigator.clipboard.writeText(url.value).then(() => { note.textContent = 'Đã sao chép. Dán vào Zalo hoặc tin nhắn gửi khách.'; }, manual);
    });
  }

  // ==================== MÃ GIẢM GIÁ ====================
  function renderVouchers() {
    actions.innerHTML = '<button type="button" class="btn primary" id="newVoucher">+ Tạo mã</button>';
    $('#newVoucher').addEventListener('click', () => voucherForm(null));
    loadingBox();
    latest('main', api.get('/api/admin/vouchers')).then((list) => {
      const now = Date.now();
      content.innerHTML = table(
        ['Mã', 'Mô tả', 'Mức giảm', ['Đơn tối thiểu', 'num'], ['Đã dùng', 'num'], 'Thời hạn', 'Trạng thái', ''],
        list.map((x) => {
          const expired = x.endsAt && new Date(x.endsAt).getTime() < now;
          const full = x.usageLimit && x.usedCount >= x.usageLimit;
          const state = !x.isActive ? badge('off', 'Tắt') : expired ? badge('off', 'Hết hạn') : full ? badge('off', 'Hết lượt') : badge('on', 'Đang chạy');
          return `
            <tr class="${x.isActive ? '' : 'is-off'}">
              <td><strong>${esc(x.code)}</strong></td>
              <td>${esc(x.description || '')}</td>
              <td class="nowrap">${x.discountType === 'percent' ? x.discountValue + '%' : vnd(x.discountValue)}${x.maxDiscount ? `<br><small class="muted">tối đa ${vnd(x.maxDiscount)}</small>` : ''}</td>
              <td class="num">${vnd(x.minSubtotal)}</td>
              <td class="num">${x.usedCount}${x.usageLimit ? ' / ' + x.usageLimit : ''}</td>
              <td class="nowrap">${x.startsAt ? esc(dateOnly(x.startsAt)) : '—'} → ${x.endsAt ? esc(dateOnly(x.endsAt)) : 'không hạn'}</td>
              <td>${state}</td>
              <td><button type="button" class="btn sm" data-voucher="${x.id}">Sửa</button></td>
            </tr>`;
        }).join(''),
        'Chưa có mã giảm giá.'
      );
      content.onclick = (e) => {
        const b = e.target.closest('[data-voucher]');
        if (b) voucherForm(list.find((x) => x.id === Number(b.dataset.voucher)));
      };
    }, errorBox);
  }

  function voucherForm(x) {
    openDialog(x ? 'Sửa mã ' + x.code : 'Tạo mã giảm giá', `
      <form class="adm-form" id="voucherForm" novalidate>
        <label>Mã *<input name="code" required maxlength="30" value="${esc(x ? x.code : '')}" style="text-transform:uppercase"></label>
        <label>Mô tả<input name="description" maxlength="255" value="${esc(x ? x.description || '' : '')}"></label>
        <label>Loại giảm
          <select name="discountType">
            <option value="percent"${!x || x.discountType === 'percent' ? ' selected' : ''}>Theo phần trăm</option>
            <option value="fixed"${x && x.discountType === 'fixed' ? ' selected' : ''}>Số tiền cố định</option>
          </select>
        </label>
        <label>Mức giảm *<input name="discountValue" type="number" min="1" value="${x ? x.discountValue : ''}"><small>Phần trăm (1–100) hoặc số tiền (đ)</small></label>
        <label>Đơn tối thiểu (đ)<input name="minSubtotal" type="number" min="0" step="1000" value="${x ? x.minSubtotal : 0}"></label>
        <label>Giảm tối đa (đ)<input name="maxDiscount" type="number" min="0" step="1000" value="${x && x.maxDiscount ? x.maxDiscount : ''}"><small>Bỏ trống nếu không giới hạn</small></label>
        <label>Tổng số lượt dùng<input name="usageLimit" type="number" min="1" value="${x && x.usageLimit ? x.usageLimit : ''}"><small>Bỏ trống nếu không giới hạn</small></label>
        <label class="inline" style="align-self:end"><input type="checkbox" name="isActive"${!x || x.isActive ? ' checked' : ''}> Đang bật</label>
        <label>Bắt đầu<input name="startsAt" type="datetime-local" value="${esc(toLocalInput(x && x.startsAt))}"></label>
        <label>Kết thúc<input name="endsAt" type="datetime-local" value="${esc(toLocalInput(x && x.endsAt))}"></label>
        <p class="adm-form-error" id="voucherError" hidden></p>
        <div class="adm-form-actions">
          <button type="button" class="btn" data-close>Hủy</button>
          <button type="submit" class="btn primary">Lưu</button>
        </div>
      </form>`);
    $('[data-close]', dialogBody).addEventListener('click', closeDialog);
    $('#voucherForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const data = readForm(e.target);
      data.startsAt = fromLocalInput(data.startsAt);
      data.endsAt = fromLocalInput(data.endsAt);
      const req = x ? api.put('/api/admin/vouchers/' + x.id, data) : api.post('/api/admin/vouchers', data);
      const spot = here();
      busy($('button[type="submit"]', e.target), req, $('#voucherError'))
        .then(() => { flash(true, 'Đã lưu mã giảm giá.'); afterSave(spot, { close: true, refresh: renderVouchers }); }, swallow);
    });
  }

  // ==================== TÀI KHOẢN & PHÂN QUYỀN ====================
  function renderUsers() {
    actions.innerHTML = '<button type="button" class="btn primary" id="newStaff">+ Tạo tài khoản nhân viên</button>';
    $('#newStaff').addEventListener('click', staffForm);
    loadingBox();
    latest('main', api.get('/api/admin/users')).then((users) => {
      content.innerHTML = `<p class="muted">Nhân viên: xử lý đơn, sản phẩm, kho, khách hàng, liên hệ. Quản trị viên: thêm danh mục, mã giảm giá và phân quyền.</p>` + table(
        ['Họ tên', 'Email', 'Vai trò', 'Hoạt động', 'Ngày tạo', ''],
        users.map((u) => {
          const self = u.id === me.id;
          return `
            <tr data-user="${u.id}" class="${u.isActive ? '' : 'is-off'}">
              <td>${esc(u.fullName)}${self ? ' ' + badge('on', 'Bạn') : ''}</td>
              <td>${esc(u.email)}</td>
              <td><select data-f="role" aria-label="Vai trò của ${esc(u.fullName)}"${self ? ' disabled' : ''}>${Object.keys(ROLE_LABELS).map((r) => `<option value="${r}"${r === u.role ? ' selected' : ''}>${ROLE_LABELS[r]}</option>`).join('')}</select></td>
              <td><input type="checkbox" data-f="isActive" aria-label="Tài khoản ${esc(u.fullName)} đang hoạt động"${u.isActive ? ' checked' : ''}${self ? ' disabled' : ''}></td>
              <td>${esc(dateOnly(u.createdAt))}</td>
              <td>${self ? '' : '<button type="button" class="btn sm" data-save-user>Lưu</button>'}</td>
            </tr>`;
        }).join('')
      );
      content.onclick = (e) => {
        const btn = e.target.closest('[data-save-user]');
        if (!btn) return;
        const tr = btn.closest('tr');
        const spot = here();
        busy(btn, api.patch('/api/admin/users/' + tr.dataset.user, {
          role: $('[data-f="role"]', tr).value,
          isActive: $('[data-f="isActive"]', tr).checked
        })).then((res) => { flash(true, res.message); afterSave(spot, { refresh: renderUsers }); }, swallow);
      };
    }, errorBox);
  }

  function staffForm() {
    openDialog('Tạo tài khoản nhân viên', `
      <form class="adm-form" id="staffForm" novalidate>
        <label>Họ tên *<input name="fullName" required maxlength="120"></label>
        <label>Email *<input name="email" type="email" required></label>
        <label>Vai trò
          <select name="role"><option value="staff">Nhân viên</option><option value="admin">Quản trị viên</option></select>
        </label>
        <label>Mật khẩu tạm *<input name="password" type="text" required minlength="8" autocomplete="off"><small>Ít nhất 8 ký tự, có chữ và số. Gửi riêng cho nhân viên và nhắc đổi sau khi đăng nhập.</small></label>
        <p class="adm-form-error" id="staffError" hidden></p>
        <div class="adm-form-actions">
          <button type="button" class="btn" data-close>Hủy</button>
          <button type="submit" class="btn primary">Tạo tài khoản</button>
        </div>
      </form>`);
    $('[data-close]', dialogBody).addEventListener('click', closeDialog);
    $('#staffForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const spot = here();
      busy($('button[type="submit"]', e.target), api.post('/api/admin/users', readForm(e.target)), $('#staffError'))
        .then(() => { flash(true, 'Đã tạo tài khoản.'); afterSave(spot, { close: true, refresh: renderUsers }); }, swallow);
    });
  }

  // ==================== LIÊN HỆ ====================
  function renderContacts() {
    actions.innerHTML = '';
    loadingBox();
    latest('main', api.get('/api/admin/contacts')).then((list) => {
      content.innerHTML = table(
        ['Thời gian', 'Người gửi', 'Liên hệ', 'Nội dung', 'Trạng thái', ''],
        list.map((m) => `
          <tr class="${m.isHandled ? 'is-off' : ''}">
            <td class="nowrap">${esc(dateTime(m.createdAt))}</td>
            <td>${esc(m.fullName)}</td>
            <td>${esc(m.phone || '')}${m.phone && m.email ? '<br>' : ''}${esc(m.email || '')}</td>
            <td style="max-width:420px;white-space:pre-wrap">${esc(m.message)}</td>
            <td>${m.isHandled ? badge('on', 'Đã xử lý') : badge('pending', 'Chưa xử lý')}</td>
            <td><button type="button" class="btn sm" data-msg="${m.id}" data-handled="${m.isHandled ? 1 : 0}">${m.isHandled ? 'Mở lại' : 'Đánh dấu đã xử lý'}</button></td>
          </tr>`).join(''),
        'Chưa có tin nhắn nào.'
      );
      content.onclick = (e) => {
        const b = e.target.closest('[data-msg]');
        if (!b) return;
        const spot = here();
        busy(b, api.patch('/api/admin/contacts/' + b.dataset.msg, { isHandled: b.dataset.handled !== '1' }))
          .then(() => afterSave(spot, { refresh: renderContacts }), swallow);
      };
    }, errorBox);
  }

  // ==================== ĐĂNG KÝ ĐẠI LÝ ====================
  const DEALER_STATUS = { new: ['pending', 'Mới'], contacting: ['confirmed', 'Đang liên hệ'], signed: ['completed', 'Đã ký'], rejected: ['cancelled', 'Không hợp tác'] };
  const dealersState = { status: '' };

  function renderDealers() {
    actions.innerHTML = `
      <select id="dealerStatus" aria-label="Lọc theo trạng thái">
        <option value="">Mọi trạng thái</option>
        ${Object.entries(DEALER_STATUS).map(([k, [, label]]) => `<option value="${k}"${dealersState.status === k ? ' selected' : ''}>${label}</option>`).join('')}
      </select>`;
    $('#dealerStatus').addEventListener('change', (e) => { dealersState.status = e.target.value; renderDealers(); });
    loadingBox();
    latest('main', api.get('/api/admin/dealers' + (dealersState.status ? '?status=' + dealersState.status : ''))).then((list) => {
      content.innerHTML = `<p class="muted">Đơn gửi từ trang Đăng ký đại lý. Gọi lại cho khách rồi cập nhật trạng thái và ghi chú để người khác trong nhóm biết.</p>` + table(
        ['Thời gian', 'Cửa hàng', 'Liên hệ', 'Khu vực, loại hình', 'Muốn nhập', 'Trạng thái', ''],
        list.map((d) => `
          <tr class="${d.status === 'rejected' ? 'is-off' : ''}">
            <td class="nowrap">${esc(dateTime(d.createdAt))}</td>
            <td>${esc(d.shopName)}<br><small class="muted">${esc(d.licenseLabel)}</small></td>
            <td>${esc(d.contactName)}<br><a href="tel:${esc(d.phone)}">${esc(d.phone)}</a>${d.email ? `<br>${esc(d.email)}` : ''}</td>
            <td>${esc(d.province)}<br><small class="muted">${esc(d.businessTypeLabel)}</small></td>
            <td>${esc(d.interestLabels.join(', '))}${d.note ? `<br><small class="muted" style="white-space:pre-wrap">${esc(d.note)}</small>` : ''}</td>
            <td>${badge(DEALER_STATUS[d.status][0], d.statusLabel)}${d.adminNote ? `<br><small class="muted">${esc(d.adminNote)}</small>` : ''}</td>
            <td><button type="button" class="btn sm" data-dealer="${d.id}">Cập nhật</button></td>
          </tr>`).join(''),
        'Chưa có đơn đăng ký nào.'
      );
      content.onclick = (e) => {
        const b = e.target.closest('[data-dealer]');
        if (b) dealerForm(list.find((d) => d.id === Number(b.dataset.dealer)));
      };
    }, errorBox);
  }

  function dealerForm(d) {
    openDialog('Đăng ký đại lý: ' + d.shopName, `
      <form class="adm-form" id="dealerForm" novalidate>
        <label>Trạng thái
          <select name="status">${Object.entries(DEALER_STATUS).map(([k, [, label]]) => `<option value="${k}"${d.status === k ? ' selected' : ''}>${label}</option>`).join('')}</select>
        </label>
        <label class="full">Ghi chú nội bộ<input name="adminNote" maxlength="500" value="${esc(d.adminNote || '')}" placeholder="Vd: đã gọi 22/12, hẹn gửi bảng giá"></label>
        <p class="adm-form-error" id="dealerError" hidden></p>
        <div class="adm-form-actions">
          <button type="button" class="btn" data-close>Hủy</button>
          <button type="submit" class="btn primary">Lưu</button>
        </div>
      </form>`);
    $('[data-close]', dialogBody).addEventListener('click', closeDialog);
    $('#dealerForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const spot = here();
      busy($('button[type="submit"]', e.target), api.patch('/api/admin/dealers/' + d.id, readForm(e.target)), $('#dealerError'))
        .then(() => {
          flash(true, 'Đã cập nhật đơn đăng ký.');
          afterSave(spot, { close: true, refresh: renderDealers });
          window.DocaApi.get('/api/admin/stats', { days: 1 }).then(updateNavCounts, swallow);
        }, swallow);
    });
  }

  // ==================== ĐIỀU HƯỚNG ====================
  const SECTIONS = {
    dashboard: { title: 'Tổng quan', render: renderDashboard },
    reports: { title: 'Báo cáo doanh thu', render: renderReports },
    money: { title: 'Đối soát tiền', render: renderMoney, adminOnly: true },
    orders: { title: 'Đơn hàng', render: renderOrders },
    products: { title: 'Sản phẩm & giá', render: renderProducts },
    inventory: { title: 'Kho hàng', render: renderInventory },
    customers: { title: 'Khách hàng', render: renderCustomers },
    contacts: { title: 'Tin nhắn liên hệ', render: renderContacts },
    dealers: { title: 'Đăng ký đại lý', render: renderDealers },
    categories: { title: 'Danh mục sản phẩm', render: renderCategories, adminOnly: true },
    vouchers: { title: 'Mã giảm giá', render: renderVouchers, adminOnly: true },
    users: { title: 'Tài khoản & phân quyền', render: renderUsers, adminOnly: true }
  };

  function route() {
    // #orders?q=DC261216-1428: link trong email báo đơn mới, mở danh sách đơn đã lọc sẵn theo mã
    const [hashKey, hashQuery] = location.hash.replace('#', '').split('?');
    let key = hashKey || 'dashboard';
    if (key === 'orders' && hashQuery) {
      const q = (new URLSearchParams(hashQuery).get('q') || '').trim().slice(0, 40);
      if (q) { ordersState.q = q; ordersState.status = ''; ordersState.page = 1; }
    }
    if (!SECTIONS[key] || (SECTIONS[key].adminOnly && !isAdmin())) key = 'dashboard';
    routeGen += 1;
    closeDialog();
    content.onclick = null;
    $('#admTitle').textContent = SECTIONS[key].title;
    baseTitle = SECTIONS[key].title + ' | Quản trị DOCA PET';
    setTitle();
    $$('#admNav a').forEach((a) => a.classList.toggle('is-active', a.dataset.section === key));
    SECTIONS[key].render();
  }

  $('#admLogout').addEventListener('click', () => {
    DocaAuth.logout().then(() => { location.href = '/login.html'; });
  });

  DocaAuth.ready.then((user) => {
    if (!user && DocaAuth.loadError) { DocaAuth.showLoadError($('#admLoading')); return; }
    if (!user) { DocaAuth.redirectToLogin(); return; }
    if (user.role !== 'staff' && user.role !== 'admin') {
      $('#admLoading').innerHTML = 'Tài khoản của bạn không có quyền vào trang quản trị. <a href="/index.html">Về trang chủ</a>';
      return;
    }
    me = user;
    $('#admUserName').textContent = user.fullName;
    $('#admUserRole').textContent = user.role === 'admin' ? 'Quản trị viên' : 'Nhân viên';
    $$('[data-admin-only]').forEach((el) => { el.hidden = !isAdmin(); });
    $('#admLoading').hidden = true;
    $('#admShell').hidden = false;
    window.addEventListener('hashchange', route);
    route();
    // Báo đơn mới; cũng cập nhật số đơn chờ / tin nhắn mới trên thanh bên
    startPulse();
  });
})();
