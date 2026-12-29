/**
 * Quy tắc tính tiền — NGUỒN CHÍNH THỨC. Trình duyệt chỉ tính để hiển thị trước;
 * khi đặt hàng, server tính lại toàn bộ bằng các hàm dưới đây với giá lấy từ CSDL.
 * Các hàm ở đây là hàm "thuần" (không đọc CSDL) nên kiểm thử đơn vị dễ dàng.
 */
'use strict';

const SHOP_RULES = {
  freeShipThreshold: 500000,
  shippingMethods: {
    standard: { label: 'Giao hàng tiêu chuẩn (2 – 4 ngày)', shortLabel: 'Giao tiêu chuẩn', fee: 30000, delivery: { minDays: 2, maxDays: 4 } },
    express: { label: 'Giao hỏa tốc 2H (trong TP.HCM)', shortLabel: 'Hỏa tốc trong TP.HCM', fee: 25000, delivery: { hours: 2 },
      // Chỉ nhận khi tỉnh/thành giao hàng là TP.HCM (so khớp không dấu, bỏ dấu cách: "TP. Hồ Chí Minh", "HCM", "Sài Gòn"...)
      area: { name: 'TP.HCM', match: ['hochiminh', 'hcm', 'saigon'] } }
  },
  // Giờ nhận đơn để tính ngày nhận dự kiến (public/js/delivery.js): đặt từ giờ chốt trở đi tính như đặt sáng hôm sau.
  // Số liệu tạm, chờ cửa hàng xác nhận (docs/09-noi-dung-can-xac-nhan.md)
  deliveryHours: { open: 8, cutoff: 17 },
  defaultShipping: 'standard',
  subscriptionDiscount: 0.1
};

/** Làm tròn đến nghìn đồng gần nhất (giá hiển thị đẹp: 52.000đ thay vì 52.200đ) */
function roundThousand(amount) {
  return Math.round(amount / 1000) * 1000;
}

/** Đơn giá thực tế của một dòng: giảm 10% nếu chọn giao định kỳ */
function unitPriceFor(basePrice, subscription) {
  return subscription ? roundThousand(basePrice * (1 - SHOP_RULES.subscriptionDiscount)) : basePrice;
}

/**
 * Kiểm tra voucher có dùng được không.
 * @returns {{ ok: boolean, message: string }}
 */
function checkVoucher(voucher, subtotal, now = new Date()) {
  if (!voucher || !voucher.is_active) return { ok: false, message: 'Mã giảm giá không tồn tại hoặc đã ngừng áp dụng.' };
  if (voucher.starts_at && now < new Date(voucher.starts_at)) return { ok: false, message: 'Mã giảm giá chưa đến thời gian áp dụng.' };
  if (voucher.ends_at && now > new Date(voucher.ends_at)) return { ok: false, message: 'Mã giảm giá đã hết hạn.' };
  if (voucher.usage_limit !== null && voucher.usage_limit !== undefined && voucher.used_count >= voucher.usage_limit) {
    return { ok: false, message: 'Mã giảm giá đã hết lượt sử dụng.' };
  }
  if (subtotal < voucher.min_subtotal) {
    return { ok: false, message: `Mã chỉ áp dụng cho đơn từ ${voucher.min_subtotal.toLocaleString('vi-VN')}đ.` };
  }
  return { ok: true, message: voucher.description ? `Đã áp dụng mã ${voucher.code}: ${voucher.description}.` : `Đã áp dụng mã ${voucher.code}.` };
}

/** Quy tắc của mã trả về trình duyệt để hiển thị số tiền giảm */
function voucherRule(voucher) {
  return {
    code: voucher.code,
    discountType: voucher.discount_type,
    discountValue: voucher.discount_value,
    minSubtotal: voucher.min_subtotal,
    maxDiscount: voucher.max_discount
  };
}

/** Số tiền được giảm (đã kiểm tra điều kiện bằng checkVoucher trước đó) */
function voucherDiscount(voucher, subtotal) {
  if (!voucher || subtotal <= 0) return 0;
  let discount = 0;
  if (voucher.discount_type === 'percent') {
    discount = roundThousand((subtotal * voucher.discount_value) / 100);
    if (voucher.max_discount) discount = Math.min(discount, voucher.max_discount);
  } else {
    discount = voucher.discount_value;
  }
  return Math.min(discount, subtotal);
}

/**
 * Tính tổng đơn.
 * @param {Array<{unitPrice:number, quantity:number}>} lines
 * @param {object|null} voucher dòng trong bảng vouchers, đã kiểm tra hợp lệ (hoặc null)
 * @param {string} shippingMethod 'standard' | 'express'
 */
function computeTotals(lines, voucher, shippingMethod) {
  const method = SHOP_RULES.shippingMethods[shippingMethod] ? shippingMethod : SHOP_RULES.defaultShipping;
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const discount = voucherDiscount(voucher, subtotal);
  const afterDiscount = subtotal - discount;
  const shippingFee = subtotal === 0 || afterDiscount >= SHOP_RULES.freeShipThreshold
    ? 0
    : SHOP_RULES.shippingMethods[method].fee;
  return {
    subtotal,
    discount,
    shippingMethod: method,
    shippingFee,
    total: afterDiscount + shippingFee
  };
}

module.exports = { SHOP_RULES, roundThousand, unitPriceFor, checkVoucher, voucherRule, voucherDiscount, computeTotals };
