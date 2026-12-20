/**
 * Kết nối MySQL qua "pool": giữ sẵn vài kết nối để tái sử dụng thay vì mở mới mỗi request.
 * Luôn dùng câu lệnh có tham số (dấu ?) để chống SQL Injection, không ghép chuỗi SQL.
 */
'use strict';

const mysql = require('mysql2/promise');
const config = require('./config');

const pool = mysql.createPool({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.database,
  ssl: config.db.ssl,
  charset: 'utf8mb4',
  connectionLimit: 10,
  dateStrings: false,
  timezone: 'Z',
  // Trả cột DECIMAL/BIGINT về dạng số
  decimalNumbers: true
});

// Lưu và đọc thời gian theo UTC ở mọi kết nối; trình duyệt tự đổi sang giờ Việt Nam khi hiển thị.
// Nếu bỏ dòng này, CURRENT_TIMESTAMP sẽ theo múi giờ máy chủ MySQL và giờ đặt hàng bị lệch.
pool.pool.on('connection', (conn) => {
  conn.query("SET time_zone = '+00:00'");
});

/** Chạy một câu SQL, trả về mảng dòng (SELECT) hoặc kết quả ghi (INSERT/UPDATE). */
async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

/**
 * Chạy nhiều câu SQL trong một giao dịch (transaction): hoặc tất cả thành công,
 * hoặc hủy hết. Dùng cho đặt hàng (trừ kho + tạo đơn phải đi cùng nhau).
 */
async function withTransaction(work) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await work({
      query: async (sql, params = []) => {
        const [rows] = await conn.query(sql, params);
        return rows;
      }
    });
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { pool, query, withTransaction };
