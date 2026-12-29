/**
 * Đơn hàng phía khách: đặt hàng, tra cứu, hủy đơn, lịch sử đơn của tài khoản.
 * Khách vãng lai vẫn đặt được; tra cứu cần CẢ mã đơn VÀ số điện thoại
 * (chỉ một trong hai thì người lạ có thể dò xem đơn của người khác).
 */
'use strict';

const express = require('express');
const orders = require('../services/orders');
const notify = require('../services/notify');
const customerMail = require('../services/customer-mail');
const { HttpError, asyncHandler } = require('../utils/http-error');
const { normalizePhone } = require('../utils/validate');
const { requireLogin } = require('../middleware/auth');
const { rateLimit } = require('../middleware/security');

const router = express.Router();

router.post('/', rateLimit({ windowMs: 10 * 60 * 1000, max: 20, message: 'Bạn đặt quá nhiều đơn trong thời gian ngắn, vui lòng thử lại sau.' }),
  asyncHandler(async (req, res) => {
    const created = await orders.createOrder(req.body, req.user);
    // Gửi trùng (cùng requestKey): trả lại đơn đã tạo, không gửi thư lần nữa
    if (created.duplicate) return res.status(200).json(created.dto);
    res.status(201).json(created.dto);
    notify.onOrderCreated(created.dto); // email báo cửa hàng, chạy nền sau khi đã trả lời khách
    customerMail.onOrderCreated(created); // thư "đã nhận đơn" cho khách nếu khách có nhập email
  }));

router.get('/me', requireLogin, asyncHandler(async (req, res) => {
  res.json(await orders.listOrdersForUser(req.user.id));
}));

/** Người xem được đơn: chủ tài khoản đặt đơn, hoặc người biết đúng số điện thoại nhận hàng */
function canAccess(order, req, phone) {
  if (req.user && order.row.user_id === req.user.id) return true;
  // Chuẩn hóa cả số lưu trong đơn: đơn cũ có thể còn lưu dạng +84...
  return Boolean(phone) && normalizePhone(phone) === normalizePhone(order.row.phone);
}

const lookupLimiter = rateLimit({ windowMs: 10 * 60 * 1000, max: 30, message: 'Bạn tra cứu quá nhiều lần, vui lòng thử lại sau.' });

router.get('/lookup', lookupLimiter, asyncHandler(async (req, res) => {
  const code = String(req.query.code || '').trim().toUpperCase();
  if (!code) throw new HttpError(400, 'Vui lòng nhập mã đơn hàng.');
  const order = await orders.getOrderByCode(code);
  // Sai mã hay sai SĐT đều báo "không tìm thấy" để không lộ mã đơn nào có thật
  if (!order || !canAccess(order, req, req.query.phone)) {
    throw new HttpError(404, 'Không tìm thấy đơn hàng khớp với mã đơn và số điện thoại.');
  }
  res.json(order.dto);
}));

// Khách tự hủy khi đơn còn "Chờ xác nhận"
router.post('/:code/cancel', lookupLimiter, asyncHandler(async (req, res) => {
  const code = String(req.params.code).toUpperCase();
  const order = await orders.getOrderByCode(code);
  if (!order || !canAccess(order, req, req.body.phone)) throw new HttpError(404, 'Không tìm thấy đơn hàng.');
  // Điều kiện "Chờ xác nhận" được kiểm tra trong changeStatus sau khi đã khóa dòng đơn,
  // để khách hủy đúng lúc nhân viên xác nhận thì chỉ một bên thành công
  const updated = await orders.changeStatus(code, 'cancelled', {
    userId: req.user ? req.user.id : null,
    note: 'Khách tự hủy đơn',
    onlyFrom: ['pending'],
    onlyFromMessage: 'Đơn đã được cửa hàng xác nhận nên không tự hủy được. Vui lòng gọi hotline để được hỗ trợ.'
  });
  res.json(updated.dto);
}));

module.exports = router;
