/**
 * js/delivery.js — Tính ngày nhận hàng dự kiến theo cách giao.
 *
 * Dùng chung cho trình duyệt (window.DocaDelivery) và kiểm thử trên Node (require).
 * Quy tắc lấy từ /api/config (server/src/services/pricing.js):
 *   cách giao có delivery.minDays / maxDays: nhận sau từ minDays đến maxDays ngày;
 *   cách giao có delivery.hours: giao trong ngần ấy giờ, chỉ nhận đơn trong giờ làm việc.
 *   deliveryHours.open / cutoff: giờ bắt đầu và giờ chốt đơn trong ngày.
 *   Đặt từ giờ chốt trở đi thì tính như đặt sáng hôm sau.
 * Mọi giờ tính theo giờ Việt Nam (UTC+7, không đổi giờ theo mùa), dù máy khách đặt múi giờ nào.
 *
 * inArea(): cách giao có area chỉ dùng được khi tỉnh/thành khớp khu vực (máy chủ cũng kiểm tra lại).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DocaDelivery = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var OFFSET = 7 * 3600 * 1000;
  var DAY = 24 * 3600 * 1000;
  var DAY_NAMES = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  // Số thứ tự ngày (theo giờ Việt Nam) và số phút đã qua trong ngày đó
  function vnClock(date) {
    var t = date.getTime() + OFFSET;
    var day = Math.floor(t / DAY);
    return { day: day, minutes: Math.floor((t - day * DAY) / 60000) };
  }

  function dayText(day) {
    var t = new Date(day * DAY);
    return DAY_NAMES[t.getUTCDay()] + ' ' + pad(t.getUTCDate()) + '/' + pad(t.getUTCMonth() + 1);
  }

  /**
   * @param {{ delivery?: { minDays?: number, maxDays?: number, hours?: number } }} method
   * @param {{ open: number, cutoff: number }} hours
   * @param {Date} from thời điểm đặt hàng
   * @returns {null | { type: 'days', fromDay: number, toDay: number } | { type: 'time', day: number, minutes: number }}
   */
  function estimate(method, hours, from) {
    var rule = method && method.delivery;
    if (!rule || !hours) return null;
    var clock = vnClock(from || new Date());
    var open = hours.open * 60;
    var cutoff = hours.cutoff * 60;

    if (rule.hours) {
      var span = rule.hours * 60;
      if (clock.minutes < open) return { type: 'time', day: clock.day, minutes: open + span };
      if (clock.minutes >= cutoff) return { type: 'time', day: clock.day + 1, minutes: open + span };
      // Làm tròn lên mốc 30 phút cho dễ đọc
      return { type: 'time', day: clock.day, minutes: Math.ceil((clock.minutes + span) / 30) * 30 };
    }
    if (rule.minDays != null && rule.maxDays != null) {
      var start = clock.day + (clock.minutes >= cutoff ? 1 : 0);
      return { type: 'days', fromDay: start + rule.minDays, toDay: start + rule.maxDays };
    }
    return null;
  }

  /** Câu hiển thị. "hôm nay", "ngày mai" tính so với now; ngày khác ghi thứ và ngày tháng. */
  function format(est, now) {
    if (!est) return '';
    if (est.type === 'days') {
      return est.fromDay === est.toDay ? dayText(est.fromDay) : dayText(est.fromDay) + ' – ' + dayText(est.toDay);
    }
    var today = vnClock(now || new Date()).day;
    var when = est.day === today ? 'hôm nay'
      : est.day === today + 1 ? 'ngày mai (' + dayText(est.day) + ')'
        : dayText(est.day);
    return when + ', khoảng ' + pad(Math.floor(est.minutes / 60)) + ':' + pad(est.minutes % 60);
  }

  /** Ngày cuối cùng của khoảng dự kiến, để biết dự kiến đã qua hay chưa */
  function lastDay(est) {
    if (!est) return null;
    return est.type === 'days' ? est.toDay : est.day;
  }

  function today(now) { return vnClock(now || new Date()).day; }

  // "TP. Hồ Chí Minh" → "tphochiminh": bỏ dấu, chữ thường, chỉ giữ chữ và số
  function compact(text) {
    return String(text == null ? '' : text).toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
      .replace(/[^a-z0-9]/g, '');
  }

  /** Tỉnh/thành có nằm trong khu vực giao của cách giao không. Cách giao không giới hạn khu vực thì luôn đúng. */
  function inArea(city, area) {
    if (!area || !area.match || !area.match.length) return true;
    var c = compact(city);
    return Boolean(c) && area.match.some(function (key) { return c.indexOf(compact(key)) !== -1; });
  }

  return { estimate: estimate, format: format, lastDay: lastDay, today: today, inArea: inArea };
}));
