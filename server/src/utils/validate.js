/**
 * Kiểm tra dữ liệu đầu vào. Mọi dữ liệu từ trình duyệt đều phải kiểm tra lại ở server,
 * vì người dùng có thể gửi request trực tiếp (Postman, curl) mà không qua form.
 */
'use strict';

const { HttpError } = require('./http-error');

// Số di động/cố định Việt Nam: bắt đầu bằng 0 hoặc +84, 10–11 chữ số (cho phép dấu cách, chấm)
const PHONE_RE = /^(\+84|0)\d{9,10}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Bỏ dấu cách, chấm, gạch, ngoặc; đổi đầu số +84 thành 0 để một số điện thoại chỉ có một cách lưu
 * (đặt bằng +84908... rồi tra bằng 0908... vẫn khớp). Dữ liệu cũ còn lưu +84 thì so sánh qua hàm này cả hai phía.
 */
function normalizePhone(value) {
  const compact = String(value || '').replace(/[\s.\-()]/g, '');
  return compact.startsWith('+84') ? '0' + compact.slice(3) : compact;
}

function isValidPhone(value) {
  return PHONE_RE.test(normalizePhone(value));
}

function isValidEmail(value) {
  return EMAIL_RE.test(String(value || '').trim()) && String(value).length <= 160;
}

/** Chỉ nhận chuỗi, số hoặc bỏ trống: object, mảng đổi sang chuỗi sẽ thành "[object Object]" và lọt vào CSDL */
function assertTextLike(value, field) {
  if (value != null && typeof value !== 'string' && typeof value !== 'number') throw new HttpError(400, `${field} không hợp lệ.`);
}

/** Chuỗi bắt buộc, cắt khoảng trắng, giới hạn độ dài. Sai thì ném lỗi 400 */
function requireText(value, field, { min = 1, max = 255 } = {}) {
  assertTextLike(value, field);
  const text = String(value == null ? '' : value).trim();
  if (text.length < min) throw new HttpError(400, `${field} không được để trống${min > 1 ? ` và phải có ít nhất ${min} ký tự` : ''}.`);
  if (text.length > max) throw new HttpError(400, `${field} dài tối đa ${max} ký tự.`);
  return text;
}

function optionalText(value, field, { max = 255 } = {}) {
  assertTextLike(value, field);
  if (value == null || String(value).trim() === '') return null;
  return requireText(value, field, { max });
}

/** Số nguyên trong khoảng [min, max] */
function requireInt(value, field, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < min || num > max) {
    throw new HttpError(400, `${field} phải là số nguyên từ ${min} đến ${max}.`);
  }
  return num;
}

/** Object JSON, không phải null, mảng hay chuỗi */
function requireObject(value, field) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, `${field} không hợp lệ.`);
  return value;
}

function oneOf(value, field, allowed) {
  if (!allowed.includes(value)) throw new HttpError(400, `${field} không hợp lệ.`);
  return value;
}

module.exports = { normalizePhone, isValidPhone, isValidEmail, requireText, optionalText, requireInt, requireObject, oneOf };
