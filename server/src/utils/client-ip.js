/**
 * Lấy IP của khách để giới hạn tần suất (đếm số lần thử theo IP).
 *
 * Trên Render, khách tự gửi X-Forwarded-For thì Render chuyển nguyên giá trị đó vào máy chủ,
 * không thêm IP thật (đã thử ngày 22/12/2026, docs/04 lỗi 24). Vì vậy trên Render
 * đọc header CF-Connecting-IP: mọi request đều qua Cloudflare, và Cloudflare tự đặt
 * header này bằng IP thật của người kết nối.
 *
 * CLIENT_IP_HEADER: tên header chứa IP thật do proxy đặt. Để trống thì trên Render tự dùng
 * cf-connecting-ip, nơi khác dùng req.ip (theo TRUST_PROXY). Không đặt biến này khi máy chủ
 * nhận request trực tiếp từ Internet, vì khi đó khách tự gửi header giả được.
 */
'use strict';

const net = require('net');

function parseClientIpHeader(value, onRender) {
  const v = String(value == null ? '' : value).trim().toLowerCase();
  if (v === '') return onRender ? 'cf-connecting-ip' : '';
  if (v === 'none') return '';
  if (!/^[a-z0-9-]+$/.test(v)) throw new Error(`CLIENT_IP_HEADER không hợp lệ: "${value}". Ghi tên header, vd cf-connecting-ip.`);
  return v;
}

let warned = false;

/**
 * @param {import('express').Request} req
 * @param {string} headerName tên header chữ thường, '' thì dùng req.ip
 */
function clientIp(req, headerName) {
  if (headerName) {
    const raw = req.headers && req.headers[headerName];
    const value = String(Array.isArray(raw) ? raw[0] : raw || '').trim();
    if (net.isIP(value)) return value;
    if (!warned) {
      warned = true;
      console.warn(`Cảnh báo: request không có header ${headerName} hợp lệ, giới hạn tần suất tạm dùng req.ip.`);
    }
  }
  return req.ip;
}

module.exports = { parseClientIpHeader, clientIp };
