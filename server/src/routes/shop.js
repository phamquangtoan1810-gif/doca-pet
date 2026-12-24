/**
 * API công khai cho trang bán hàng: cấu hình cửa hàng, danh mục, sản phẩm,
 * kiểm tra mã giảm giá, gửi liên hệ, đăng ký đại lý. Không cần đăng nhập.
 */
'use strict';

const express = require('express');
const config = require('../config');
const db = require('../db');
const catalog = require('../services/catalog');
const pricing = require('../services/pricing');
const passwordReset = require('../services/password-reset');
const dealers = require('../services/dealers');
const { HttpError, asyncHandler } = require('../utils/http-error');
const v = require('../utils/validate');
const { rateLimit } = require('../middleware/security');

const router = express.Router();

// Quy tắc giá để trình duyệt hiển thị (ngưỡng miễn ship, phí ship, giảm giao định kỳ)
router.get('/config', (req, res) => {
  res.json({
    freeShipThreshold: pricing.SHOP_RULES.freeShipThreshold,
    shippingMethods: pricing.SHOP_RULES.shippingMethods,
    defaultShipping: pricing.SHOP_RULES.defaultShipping,
    deliveryHours: pricing.SHOP_RULES.deliveryHours,
    subscriptionDiscount: pricing.SHOP_RULES.subscriptionDiscount,
    // Chỉ trả thông tin chuyển khoản khi đã cấu hình đủ trong .env
    bank: config.bank.bankId && config.bank.accountNo ? config.bank : null,
    shop: config.shop,
    // Trang quên mật khẩu báo sớm nếu cửa hàng chưa cấu hình email
    accountRecovery: passwordReset.isEnabled()
  });
});

router.get('/categories', asyncHandler(async (req, res) => {
  res.json(await catalog.listCategories());
}));

router.get('/products', asyncHandler(async (req, res) => {
  res.json({
    labels: { species: catalog.SPECIES_LABELS, needs: catalog.NEED_LABELS },
    categories: await catalog.listCategories(),
    products: await catalog.listProducts()
  });
}));

router.get('/products/:code', asyncHandler(async (req, res) => {
  const product = await catalog.getProductByCode(req.params.code);
  if (!product) throw new HttpError(404, 'Không tìm thấy sản phẩm.');
  res.json(product);
}));

// Kiểm tra mã giảm giá trước khi đặt hàng (server vẫn kiểm tra lại lúc tạo đơn)
router.post('/vouchers/check', rateLimit({ windowMs: 60 * 1000, max: 30, message: 'Bạn thử mã quá nhiều lần, vui lòng chờ 1 phút.' }),
  asyncHandler(async (req, res) => {
    const code = String(req.body.code || '').trim().toUpperCase();
    if (!code) throw new HttpError(400, 'Vui lòng nhập mã giảm giá.');
    const subtotal = v.requireInt(req.body.subtotal || 0, 'Tạm tính', { min: 0 });
    const rows = await db.query('SELECT * FROM vouchers WHERE code = ?', [code]);
    const check = pricing.checkVoucher(rows[0], subtotal);
    if (!check.ok) return res.status(400).json({ error: check.message });
    const voucher = rows[0];
    res.json({
      code: voucher.code,
      message: check.message,
      discountType: voucher.discount_type,
      discountValue: voucher.discount_value,
      minSubtotal: voucher.min_subtotal,
      maxDiscount: voucher.max_discount,
      discount: pricing.voucherDiscount(voucher, subtotal)
    });
  }));

router.post('/contact', rateLimit({ windowMs: 10 * 60 * 1000, max: 5, message: 'Bạn đã gửi nhiều tin nhắn, vui lòng thử lại sau ít phút.' }),
  asyncHandler(async (req, res) => {
    const fullName = v.requireText(req.body.fullName, 'Họ tên', { min: 2, max: 120 });
    const message = v.requireText(req.body.message, 'Nội dung', { min: 5, max: 2000 });
    const phone = req.body.phone ? v.normalizePhone(req.body.phone) : null;
    const email = req.body.email ? String(req.body.email).trim() : null;
    if (!phone && !email) throw new HttpError(400, 'Vui lòng để lại số điện thoại hoặc email để cửa hàng liên hệ lại.');
    if (phone && !v.isValidPhone(phone)) throw new HttpError(400, 'Số điện thoại không hợp lệ.');
    if (email && !v.isValidEmail(email)) throw new HttpError(400, 'Email không hợp lệ.');
    await db.query('INSERT INTO contact_messages (full_name, phone, email, message) VALUES (?, ?, ?, ?)',
      [fullName, phone, email, message]);
    res.status(201).json({ message: 'Đã gửi tin nhắn. Cửa hàng sẽ liên hệ lại trong giờ mở cửa.' });
  }));

// Đăng ký làm đại lý (trang dai-ly.html)
router.post('/dealers', rateLimit({ windowMs: 10 * 60 * 1000, max: 3, message: 'Bạn đã gửi nhiều đơn đăng ký, vui lòng thử lại sau ít phút.' }),
  asyncHandler(async (req, res) => {
    const created = await dealers.create(req.body || {});
    dealers.onCreated(created); // email báo cửa hàng, chạy nền
    res.status(201).json({ id: created.id, message: 'Đã nhận đăng ký. Nhân viên DOCA PET sẽ gọi lại theo số điện thoại bạn để lại.' });
  }));

module.exports = router;
