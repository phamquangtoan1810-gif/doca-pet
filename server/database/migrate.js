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
    table: 'dealer_applications',
    ddl: `CREATE TABLE IF NOT EXISTS dealer_applications (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  shop_name     VARCHAR(160) NOT NULL,
  contact_name  VARCHAR(120) NOT NULL,
  phone         VARCHAR(20)  NOT NULL,
  email         VARCHAR(160) NULL,
  province      VARCHAR(80)  NOT NULL,
  business_type ENUM('pet_shop','phong_kham','spa','online','khac') NOT NULL,
  interests     VARCHAR(60)  NOT NULL,
  license       ENUM('co','dang_lam','chua') NOT NULL,
  note          TEXT         NULL,
  status        ENUM('new','contacting','signed','rejected') NOT NULL DEFAULT 'new',
  admin_note    VARCHAR(500) NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_dealer_applications_status (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  },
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
  },
  {
    table: 'password_resets',
    ddl: `CREATE TABLE IF NOT EXISTS password_resets (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     INT UNSIGNED NOT NULL,
  token_hash  CHAR(64)     NOT NULL,
  expires_at  DATETIME     NOT NULL,
  used_at     DATETIME     NULL,
  request_ip  VARCHAR(45)  NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_password_resets_token (token_hash),
  KEY idx_password_resets_user (user_id, created_at),
  CONSTRAINT fk_password_resets_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  }
];

// Lô hàng và hàng hủy (services/stock.js). Thứ tự: stock_batches trước order_batch_items
TABLES.push(
  { table: 'stock_batches', ddl: `CREATE TABLE IF NOT EXISTS stock_batches (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  variant_id  INT UNSIGNED NOT NULL,
  batch_code  VARCHAR(40)  NULL,
  produced_on DATE         NULL,
  expires_on  DATE         NOT NULL,
  qty_in      INT UNSIGNED NOT NULL,
  qty_left    INT UNSIGNED NOT NULL,
  note        VARCHAR(255) NULL,
  created_by  INT UNSIGNED NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_batches_variant (variant_id, expires_on),
  KEY idx_batches_expiry (expires_on),
  CONSTRAINT fk_batches_variant FOREIGN KEY (variant_id) REFERENCES product_variants (id) ON DELETE CASCADE,
  CONSTRAINT fk_batches_user FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci` },
  { table: 'order_batch_items', ddl: `CREATE TABLE IF NOT EXISTS order_batch_items (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id   INT UNSIGNED NOT NULL,
  batch_id   INT UNSIGNED NOT NULL,
  variant_id INT UNSIGNED NOT NULL,
  qty        INT UNSIGNED NOT NULL,
  KEY idx_order_batch_order (order_id),
  KEY idx_order_batch_batch (batch_id),
  CONSTRAINT fk_order_batch_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
  CONSTRAINT fk_order_batch_batch FOREIGN KEY (batch_id) REFERENCES stock_batches (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci` }
);

const COLUMNS = [
  {
    table: 'product_variants',
    column: 'compare_at_price',
    // Giá gốc để hiện gạch ngang khi đang giảm giá; NULL = không giảm
    ddl: 'ALTER TABLE product_variants ADD COLUMN compare_at_price INT UNSIGNED NULL AFTER price'
  },
  {
    table: 'users',
    column: 'password_changed_at',
    // Phiên đăng nhập tạo trước lần đổi mật khẩu gần nhất bị hủy
    ddl: 'ALTER TABLE users ADD COLUMN password_changed_at DATETIME NULL AFTER is_active'
  },
  {
    table: 'categories',
    column: 'group_name',
    // Gom danh mục ngoài thức ăn thành nhóm (Phụ kiện & đồ dùng, Vệ sinh, Sức khỏe, Đồ chơi)
    ddl: 'ALTER TABLE categories ADD COLUMN group_name VARCHAR(60) NULL AFTER is_food'
  },
  {
    table: 'inventory_logs',
    column: 'dispose_reason',
    ddl: 'ALTER TABLE inventory_logs ADD COLUMN dispose_reason VARCHAR(20) NULL AFTER reason'
  },
  {
    table: 'inventory_logs',
    column: 'batch_id',
    ddl: 'ALTER TABLE inventory_logs ADD COLUMN batch_id INT UNSIGNED NULL AFTER dispose_reason'
  }
];

// Thêm giá trị mới vào cột ENUM đã có (chỉ thêm vào cuối danh sách, dữ liệu cũ giữ nguyên)
const ENUM_VALUES = [
  {
    table: 'inventory_logs',
    column: 'reason',
    value: 'dispose',
    ddl: "ALTER TABLE inventory_logs MODIFY COLUMN reason ENUM('order', 'cancel', 'import', 'adjust', 'dispose') NOT NULL"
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
  for (const m of ENUM_VALUES) {
    const rows = await query(
      `SELECT COLUMN_TYPE AS t FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      [m.table, m.column]
    );
    if (!rows.length || String(rows[0].t).includes(`'${m.value}'`)) continue;
    await query(m.ddl);
    added.push(`${m.table}.${m.column} += ${m.value}`);
  }
  return added;
}

module.exports = { migrate };
