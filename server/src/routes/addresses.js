/**
 * Sổ địa chỉ của khách đã đăng nhập: xem, thêm, sửa, xóa, đặt mặc định.
 * Mỗi khách tối đa MAX_ADDRESSES địa chỉ; luôn có đúng một địa chỉ mặc định khi sổ không trống.
 * Mọi câu lệnh đều lọc theo user_id của phiên đăng nhập, khách không đụng được địa chỉ của người khác.
 */
'use strict';

const express = require('express');
const db = require('../db');
const { HttpError, asyncHandler } = require('../utils/http-error');
const v = require('../utils/validate');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();
router.use(requireLogin);

const MAX_ADDRESSES = 10;

function toDto(row) {
  return {
    id: row.id,
    recipientName: row.recipient_name,
    phone: row.phone,
    street: row.street,
    district: row.district,
    city: row.city,
    isDefault: Boolean(row.is_default)
  };
}

/** Cùng quy tắc với ô nhập ở trang thanh toán */
function parseAddress(body) {
  const recipientName = v.requireText(body.recipientName, 'Họ tên người nhận', { min: 2, max: 120 });
  const phone = v.normalizePhone(body.phone);
  if (!v.isValidPhone(phone)) throw new HttpError(400, 'Số điện thoại không hợp lệ (ví dụ: 0908123456).');
  return {
    recipientName,
    phone,
    street: v.requireText(body.street, 'Địa chỉ', { min: 5, max: 200 }),
    district: v.requireText(body.district, 'Quận/huyện', { min: 1, max: 80 }),
    city: v.requireText(body.city, 'Tỉnh/thành phố', { min: 1, max: 80 }),
    isDefault: body.isDefault === true
  };
}

function listFor(userId, conn = db) {
  return conn.query(
    'SELECT * FROM user_addresses WHERE user_id = ? ORDER BY is_default DESC, updated_at DESC, id DESC',
    [userId]
  );
}

async function findOwned(tx, userId, id) {
  const rows = await tx.query('SELECT * FROM user_addresses WHERE id = ? AND user_id = ? FOR UPDATE', [id, userId]);
  if (!rows.length) throw new HttpError(404, 'Không tìm thấy địa chỉ này.');
  return rows[0];
}

async function makeDefault(tx, userId, id) {
  await tx.query('UPDATE user_addresses SET is_default = (id = ?) WHERE user_id = ?', [id, userId]);
}

router.get('/', asyncHandler(async (req, res) => {
  res.json((await listFor(req.user.id)).map(toDto));
}));

router.post('/', asyncHandler(async (req, res) => {
  const a = parseAddress(req.body);
  const list = await db.withTransaction(async (tx) => {
    // Khóa dòng người dùng để hai yêu cầu cùng lúc không vượt giới hạn
    await tx.query('SELECT id FROM users WHERE id = ? FOR UPDATE', [req.user.id]);
    const [{ n }] = await tx.query('SELECT COUNT(*) AS n FROM user_addresses WHERE user_id = ?', [req.user.id]);
    if (n >= MAX_ADDRESSES) throw new HttpError(409, `Sổ địa chỉ chỉ lưu tối đa ${MAX_ADDRESSES} địa chỉ. Hãy xóa bớt địa chỉ cũ.`);
    const result = await tx.query(
      'INSERT INTO user_addresses (user_id, recipient_name, phone, street, district, city) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.id, a.recipientName, a.phone, a.street, a.district, a.city]
    );
    // Địa chỉ đầu tiên tự thành mặc định
    if (a.isDefault || Number(n) === 0) await makeDefault(tx, req.user.id, result.insertId);
    return listFor(req.user.id, tx);
  });
  res.status(201).json(list.map(toDto));
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const id = v.requireInt(req.params.id, 'Mã địa chỉ', { min: 1 });
  const a = parseAddress(req.body);
  const list = await db.withTransaction(async (tx) => {
    await findOwned(tx, req.user.id, id);
    await tx.query(
      'UPDATE user_addresses SET recipient_name = ?, phone = ?, street = ?, district = ?, city = ? WHERE id = ? AND user_id = ?',
      [a.recipientName, a.phone, a.street, a.district, a.city, id, req.user.id]
    );
    if (a.isDefault) await makeDefault(tx, req.user.id, id);
    return listFor(req.user.id, tx);
  });
  res.json(list.map(toDto));
}));

router.post('/:id/default', asyncHandler(async (req, res) => {
  const id = v.requireInt(req.params.id, 'Mã địa chỉ', { min: 1 });
  const list = await db.withTransaction(async (tx) => {
    await findOwned(tx, req.user.id, id);
    await makeDefault(tx, req.user.id, id);
    return listFor(req.user.id, tx);
  });
  res.json(list.map(toDto));
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const id = v.requireInt(req.params.id, 'Mã địa chỉ', { min: 1 });
  const list = await db.withTransaction(async (tx) => {
    const row = await findOwned(tx, req.user.id, id);
    await tx.query('DELETE FROM user_addresses WHERE id = ? AND user_id = ?', [id, req.user.id]);
    // Xóa địa chỉ mặc định: địa chỉ mới sửa gần nhất lên làm mặc định
    if (row.is_default) {
      const [next] = await tx.query(
        'SELECT id FROM user_addresses WHERE user_id = ? ORDER BY updated_at DESC, id DESC LIMIT 1', [req.user.id]
      );
      if (next) await makeDefault(tx, req.user.id, next.id);
    }
    return listFor(req.user.id, tx);
  });
  res.json(list.map(toDto));
}));

module.exports = router;
module.exports.MAX_ADDRESSES = MAX_ADDRESSES;
