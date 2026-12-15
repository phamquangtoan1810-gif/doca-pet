/**
 * Nâng cấp cấu trúc bảng cho CSDL đã tạo từ phiên bản cũ.
 * schema.sql dùng CREATE TABLE IF NOT EXISTS nên không tự thêm cột vào bảng đã có;
 * danh sách dưới đây bù phần đó. Mỗi bước tự kiểm tra trước, chạy lại nhiều lần vẫn an toàn.
 *
 * Được gọi ở: init.js (npm run db:init / db:reset) và server.js (mỗi lần bật máy chủ).
 */
'use strict';

// Bảng mới thêm sau phiên bản đầu (DDL giữ khớp với schema.sql)
const TABLES = [
  {
    table: 'user_addresses',
    ddl: `CREATE TABLE IF NOT EXISTS user_addresses (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id        INT UNSIGNED NOT NULL,
  recipient_name VARCHAR(120) NOT NULL,
  phone          VARCHAR(20)  NOT NULL,
  street         VARCHAR(200) NOT NULL,
  district       VARCHAR(80)  NOT NULL,
  city           VARCHAR(80)  NOT NULL,
  is_default     TINYINT(1)   NOT NULL DEFAULT 0,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_user_addresses_user (user_id),
  CONSTRAINT fk_user_addresses_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  }
];

const COLUMNS = [
  {
    table: 'product_variants',
    column: 'compare_at_price',
    // Giá gốc để hiện gạch ngang khi đang giảm giá; NULL = không giảm
    ddl: 'ALTER TABLE product_variants ADD COLUMN compare_at_price INT UNSIGNED NULL AFTER price'
  }
];

/**
 * @param {(sql: string, params?: any[]) => Promise<any[]>} query  hàm chạy SQL trả về mảng dòng
 * @returns {Promise<string[]>} các bảng / cột vừa thêm
 */
async function migrate(query) {
  const added = [];
  for (const m of TABLES) {
    const rows = await query(
      `SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`,
      [m.table]
    );
    if (rows.length) continue;
    await query(m.ddl);
    added.push(m.table);
  }
  for (const m of COLUMNS) {
    const rows = await query(
      `SELECT 1 FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      [m.table, m.column]
    );
    if (rows.length) continue;
    await query(m.ddl);
    added.push(`${m.table}.${m.column}`);
  }
  return added;
}

module.exports = { migrate };
