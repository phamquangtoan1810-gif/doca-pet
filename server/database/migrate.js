/**
 * Nâng cấp cấu trúc bảng cho CSDL đã tạo từ phiên bản cũ.
 * schema.sql dùng CREATE TABLE IF NOT EXISTS nên không tự thêm cột vào bảng đã có;
 * danh sách dưới đây bù phần đó. Mỗi bước tự kiểm tra trước, chạy lại nhiều lần vẫn an toàn.
 *
 * Được gọi ở: init.js (npm run db:init / db:reset) và server.js (mỗi lần bật máy chủ).
 */
'use strict';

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
 * @returns {Promise<string[]>} các cột vừa thêm
 */
async function migrate(query) {
  const added = [];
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
