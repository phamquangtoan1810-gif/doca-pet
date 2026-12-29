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
  },
  {
    table: 'product_variants',
    column: 'cost_price',
    ddl: 'ALTER TABLE product_variants ADD COLUMN cost_price INT UNSIGNED NULL AFTER compare_at_price'
  },
  {
    table: 'stock_batches',
    column: 'unit_cost',
    ddl: 'ALTER TABLE stock_batches ADD COLUMN unit_cost INT UNSIGNED NULL AFTER qty_left'
  },
  {
    table: 'inventory_logs',
    column: 'unit_cost',
    ddl: 'ALTER TABLE inventory_logs ADD COLUMN unit_cost INT UNSIGNED NULL AFTER batch_id'
  },
  {
    table: 'order_items',
    column: 'unit_cost',
    ddl: 'ALTER TABLE order_items ADD COLUMN unit_cost INT UNSIGNED NULL AFTER unit_price'
  },
  {
    table: 'orders',
    column: 'customer_email',
    // Email khách nhập lúc đặt hàng để nhận thư báo trạng thái đơn
    ddl: 'ALTER TABLE orders ADD COLUMN customer_email VARCHAR(160) NULL AFTER phone'
  },
  {
    table: 'orders',
    column: 'cod_settled_at',
    ddl: 'ALTER TABLE orders ADD COLUMN cod_settled_at DATETIME NULL AFTER total'
  },
  {
    table: 'orders',
    column: 'cod_settled_by',
    ddl: 'ALTER TABLE orders ADD COLUMN cod_settled_by INT UNSIGNED NULL AFTER cod_settled_at'
  },
  {
    table: 'orders',
    column: 'cod_settle_note',
    ddl: 'ALTER TABLE orders ADD COLUMN cod_settle_note VARCHAR(120) NULL AFTER cod_settled_by'
  },
  {
    table: 'orders',
    column: 'refund_amount',
    ddl: 'ALTER TABLE orders ADD COLUMN refund_amount INT UNSIGNED NULL AFTER cod_settle_note'
  },
  {
    table: 'orders',
    column: 'refund_reason',
    ddl: 'ALTER TABLE orders ADD COLUMN refund_reason VARCHAR(255) NULL AFTER refund_amount'
  },
  {
    table: 'orders',
    column: 'refunded_at',
    ddl: 'ALTER TABLE orders ADD COLUMN refunded_at DATETIME NULL AFTER refund_reason'
  },
  {
    table: 'orders',
    column: 'refunded_by',
    ddl: 'ALTER TABLE orders ADD COLUMN refunded_by INT UNSIGNED NULL AFTER refunded_at'
  },
  {
    table: 'orders',
    column: 'request_key',
    // Khóa chống gửi trùng do trình duyệt sinh cho mỗi lần đặt (khóa duy nhất ở INDEXES)
    ddl: 'ALTER TABLE orders ADD COLUMN request_key VARCHAR(64) NULL AFTER order_code'
  },
  {
    table: 'orders',
    column: 'request_hash',
    // Dấu vân tay nội dung lần đặt, để phân biệt gửi trùng với đặt lại sau khi sửa giỏ
    ddl: 'ALTER TABLE orders ADD COLUMN request_hash CHAR(64) NULL AFTER request_key'
  }
];

// Chỉ mục thêm sau phiên bản đầu (tách khỏi ADD COLUMN để chạy được trên cả MySQL lẫn TiDB)
const INDEXES = [
  {
    table: 'orders',
    index: 'uq_orders_request_key',
    ddl: 'ALTER TABLE orders ADD UNIQUE KEY uq_orders_request_key (request_key)'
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
 * @returns {Promise<string[]>} các bảng / cột / chỉ mục vừa thêm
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
  for (const m of INDEXES) {
    const rows = await query(
      `SELECT 1 FROM information_schema.STATISTICS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?`,
      [m.table, m.index]
    );
    if (rows.length) continue;
    await query(m.ddl);
    added.push(`${m.table}.${m.index}`);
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
