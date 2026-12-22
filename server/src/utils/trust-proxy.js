/**
 * Quyết định máy chủ có tin header X-Forwarded-For hay không (Express "trust proxy").
 *
 * Giới hạn tần suất đếm theo req.ip. Nếu tin header sai cách, người gửi tự đặt
 * X-Forwarded-For giả, mỗi lần một giá trị, là né được mọi giới hạn.
 *
 * - Không khai báo TRUST_PROXY, chạy trên máy: không tin header, req.ip là địa chỉ kết nối thật.
 * - Không khai báo, chạy trên Render (Render luôn đặt RENDER=true): Render đặt IP thật của
 *   khách ở ĐẦU danh sách X-Forwarded-For và giữ nguyên phần khách tự gửi phía sau,
 *   nên dùng true (Express lấy IP đầu danh sách).
 * - Sau Nginx (docs/05): TRUST_PROXY=1. Nginx thêm IP thật vào CUỐI danh sách.
 */
'use strict';

function parseTrustProxy(value, onRender) {
  const v = String(value == null ? '' : value).trim().toLowerCase();
  if (v === '') return Boolean(onRender);
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (/^\d+$/.test(v)) return Number(v);
  throw new Error(`TRUST_PROXY không hợp lệ: "${value}". Dùng true, false hoặc số proxy (vd 1 khi chạy sau Nginx).`);
}

module.exports = { parseTrustProxy };
