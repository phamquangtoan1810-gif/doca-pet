/**
 * Lỗi có kèm mã HTTP. Ném lỗi này ở bất kỳ đâu trong route, middleware xử lý lỗi
 * sẽ trả về JSON { error: message } với đúng mã trạng thái.
 *   400 dữ liệu sai · 401 chưa đăng nhập · 403 không đủ quyền · 404 không tìm thấy · 409 xung đột
 */
'use strict';

class HttpError extends Error {
  /**
   * @param {number} status mã HTTP
   * @param {string} message thông báo cho người dùng
   * @param {object} [extra] trường thêm vào JSON trả về, vd { code: 'PRICE_CHANGED', priceChanges: [...] }
   */
  constructor(status, message, extra = null) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

/** Bọc hàm async để lỗi tự chuyển cho Express (Express 4 không tự bắt lỗi của Promise) */
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = { HttpError, asyncHandler };
