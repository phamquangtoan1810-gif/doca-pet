-- =====================================================================
-- DOCA PET — Lược đồ cơ sở dữ liệu MySQL (8.0 trở lên)
-- Chạy bằng: npm run db:init   (script tự tạo CSDL theo DB_NAME trong .env)
-- Bảng mã utf8mb4 để lưu đủ tiếng Việt có dấu và emoji.
-- Tiền lưu bằng số nguyên (đơn vị: đồng) để tránh sai số thập phân.
-- =====================================================================

-- Tài khoản: khách hàng, nhân viên, quản trị viên
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name     VARCHAR(120) NOT NULL,
  email         VARCHAR(160) NOT NULL,
  phone         VARCHAR(20)  NULL,
  address       VARCHAR(255) NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('customer', 'staff', 'admin') NOT NULL DEFAULT 'customer',
  is_active     TINYINT(1)   NOT NULL DEFAULT 1,
  -- Lần đổi mật khẩu gần nhất (UTC). Phiên đăng nhập tạo trước mốc này bị hủy.
  password_changed_at DATETIME NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Link đặt lại mật khẩu (quên mật khẩu). Chỉ lưu SHA-256 của mã trong link, không lưu mã gốc.
-- Mỗi link dùng một lần, hết hạn sau 30 phút. Giữ khớp với server/database/migrate.js
CREATE TABLE IF NOT EXISTS password_resets (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sổ địa chỉ giao hàng của khách (mỗi khách tối đa 10 địa chỉ, một địa chỉ mặc định)
-- Giữ khớp với server/database/migrate.js
CREATE TABLE IF NOT EXISTS user_addresses (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Danh mục sản phẩm (Pate, Hạt sấy lạnh, Súp, Bánh thưởng, Chăm sóc, Đồ chơi...)
CREATE TABLE IF NOT EXISTS categories (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug        VARCHAR(60)  NOT NULL,
  name        VARCHAR(120) NOT NULL,
  description VARCHAR(255) NULL,
  is_food     TINYINT(1)   NOT NULL DEFAULT 1,
  -- Nhóm để gom danh mục trong menu và trang chủ (vd "Vệ sinh", "Sức khỏe"); NULL = nhóm thức ăn
  group_name  VARCHAR(60)  NULL,
  sort_order  INT          NOT NULL DEFAULT 0,
  is_active   TINYINT(1)   NOT NULL DEFAULT 1,
  UNIQUE KEY uq_categories_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sản phẩm. Giá và tồn kho nằm ở bảng biến thể (mỗi khối lượng / quy cách một dòng)
CREATE TABLE IF NOT EXISTS products (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code             VARCHAR(20)  NOT NULL,          -- mã công khai trên URL, vd dp-001
  sku              VARCHAR(30)  NOT NULL,
  name             VARCHAR(160) NOT NULL,
  category_id      INT UNSIGNED NOT NULL,
  species          ENUM('cho', 'meo', 'chung') NOT NULL DEFAULT 'chung',
  needs            JSON         NULL,              -- vd ["tieu-hoa","ken-an"]
  main_ingredients TEXT         NULL,
  short_desc       VARCHAR(500) NULL,
  nutrition        JSON         NULL,              -- đạm/béo/xơ/ẩm/kcal; NULL với phụ kiện
  storage_badge    VARCHAR(120) NULL,
  storage_detail   TEXT         NULL,
  first_feeding    TEXT         NULL,
  image_url        VARCHAR(500) NULL,
  fallback_image   VARCHAR(255) NULL,
  is_featured      TINYINT(1)   NOT NULL DEFAULT 0,
  in_strip         TINYINT(1)   NOT NULL DEFAULT 0,
  is_sample        TINYINT(1)   NOT NULL DEFAULT 0,  -- sản phẩm mẫu dùng thử nghiệm
  is_active        TINYINT(1)   NOT NULL DEFAULT 1,
  created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_products_code (code),
  UNIQUE KEY uq_products_sku (sku),
  KEY idx_products_category (category_id),
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Biến thể: khối lượng / quy cách, giá bán và tồn kho
CREATE TABLE IF NOT EXISTS product_variants (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id INT UNSIGNED NOT NULL,
  label      VARCHAR(60)  NOT NULL,                -- vd "300g", "1kg (20 gói)", "Chai 300ml"
  grams      INT UNSIGNED NULL,
  price      INT UNSIGNED NOT NULL,
  compare_at_price INT UNSIGNED NULL,               -- giá gốc hiện gạch ngang khi giảm giá; NULL = không giảm
  cost_price INT UNSIGNED NULL,                     -- giá vốn bình quân 1 sản phẩm; NULL = chưa nhập giá vốn
  stock      INT          NOT NULL DEFAULT 0,
  sort_order INT          NOT NULL DEFAULT 0,
  is_active  TINYINT(1)   NOT NULL DEFAULT 1,
  UNIQUE KEY uq_variant_label (product_id, label),
  CONSTRAINT fk_variants_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
  CONSTRAINT chk_variant_stock CHECK (stock >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Mã giảm giá / khuyến mãi
CREATE TABLE IF NOT EXISTS vouchers (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code           VARCHAR(30)  NOT NULL,
  description    VARCHAR(255) NULL,
  discount_type  ENUM('percent', 'fixed') NOT NULL,
  discount_value INT UNSIGNED NOT NULL,             -- % hoặc số đồng
  min_subtotal   INT UNSIGNED NOT NULL DEFAULT 0,
  max_discount   INT UNSIGNED NULL,                 -- trần giảm cho loại %
  usage_limit    INT UNSIGNED NULL,                 -- NULL = không giới hạn
  used_count     INT UNSIGNED NOT NULL DEFAULT 0,
  starts_at      DATETIME     NULL,
  ends_at        DATETIME     NULL,
  is_active      TINYINT(1)   NOT NULL DEFAULT 1,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_vouchers_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Đơn hàng. Lưu lại tên/SĐT/địa chỉ tại thời điểm đặt (khách vãng lai không cần tài khoản)
CREATE TABLE IF NOT EXISTS orders (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_code      VARCHAR(20)  NOT NULL,
  request_key     VARCHAR(64)  NULL,                 -- khóa chống gửi trùng do trình duyệt sinh cho mỗi lần đặt
  request_hash    CHAR(64)     NULL,                 -- SHA-256 nội dung lần đặt: gửi lại cùng khóa mà nội dung khác thì không coi là gửi trùng
  user_id         INT UNSIGNED NULL,
  customer_name   VARCHAR(120) NOT NULL,
  phone           VARCHAR(20)  NOT NULL,
  customer_email  VARCHAR(160) NULL,                 -- email nhận thư báo trạng thái đơn (khách tự nhập, không bắt buộc)
  address         VARCHAR(255) NOT NULL,
  delivery_note   VARCHAR(500) NULL,
  shipping_method ENUM('standard', 'express') NOT NULL DEFAULT 'standard',
  payment_method  ENUM('cod', 'vietqr', 'bank') NOT NULL DEFAULT 'cod',
  payment_status  ENUM('unpaid', 'paid', 'refunded') NOT NULL DEFAULT 'unpaid',
  status          ENUM('pending', 'confirmed', 'preparing', 'shipping', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
  voucher_code    VARCHAR(30)  NULL,
  subtotal        INT UNSIGNED NOT NULL,
  discount        INT UNSIGNED NOT NULL DEFAULT 0,
  shipping_fee    INT UNSIGNED NOT NULL DEFAULT 0,
  total           INT UNSIGNED NOT NULL,
  cod_settled_at  DATETIME     NULL,                 -- đơn COD: lúc cửa hàng nhận được tiền shipper chuyển về
  cod_settled_by  INT UNSIGNED NULL,
  cod_settle_note VARCHAR(120) NULL,
  refund_amount   INT UNSIGNED NULL,                 -- khi payment_status = 'refunded'
  refund_reason   VARCHAR(255) NULL,
  refunded_at     DATETIME     NULL,
  refunded_by     INT UNSIGNED NULL,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_orders_code (order_code),
  UNIQUE KEY uq_orders_request_key (request_key),
  KEY idx_orders_user (user_id),
  KEY idx_orders_status (status),
  KEY idx_orders_created (created_at),
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Chi tiết đơn. Lưu tên món, quy cách, đơn giá tại thời điểm mua (giá sau này đổi cũng không ảnh hưởng đơn cũ)
CREATE TABLE IF NOT EXISTS order_items (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id      INT UNSIGNED NOT NULL,
  product_id    INT UNSIGNED NULL,
  variant_id    INT UNSIGNED NULL,
  product_code  VARCHAR(20)  NOT NULL,
  product_name  VARCHAR(160) NOT NULL,
  variant_label VARCHAR(60)  NOT NULL,
  unit_price    INT UNSIGNED NOT NULL,
  unit_cost     INT UNSIGNED NULL,                 -- giá vốn 1 sản phẩm lúc bán; NULL = chưa có giá vốn
  quantity      INT UNSIGNED NOT NULL,
  subscription  TINYINT(1)   NOT NULL DEFAULT 0,
  line_total    INT UNSIGNED NOT NULL,
  KEY idx_items_order (order_id),
  CONSTRAINT fk_items_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
  CONSTRAINT fk_items_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE SET NULL,
  CONSTRAINT fk_items_variant FOREIGN KEY (variant_id) REFERENCES product_variants (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Lịch sử đổi trạng thái đơn (ai đổi, lúc nào)
CREATE TABLE IF NOT EXISTS order_status_history (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id    INT UNSIGNED NOT NULL,
  from_status VARCHAR(20)  NULL,
  to_status   VARCHAR(20)  NOT NULL,
  changed_by  INT UNSIGNED NULL,
  note        VARCHAR(255) NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_history_order (order_id),
  CONSTRAINT fk_history_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
  CONSTRAINT fk_history_user FOREIGN KEY (changed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Nhật ký kho: mọi thay đổi tồn kho đều ghi lại để đối soát
-- Lô hàng có hạn dùng (services/stock.js). Tổng qty_left của một quy cách luôn ≤ product_variants.stock
CREATE TABLE IF NOT EXISTS stock_batches (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  variant_id  INT UNSIGNED NOT NULL,
  batch_code  VARCHAR(40)  NULL,
  produced_on DATE         NULL,
  expires_on  DATE         NOT NULL,
  qty_in      INT UNSIGNED NOT NULL,
  qty_left    INT UNSIGNED NOT NULL,
  unit_cost   INT UNSIGNED NULL,                   -- giá nhập 1 sản phẩm của lô
  note        VARCHAR(255) NULL,
  created_by  INT UNSIGNED NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_batches_variant (variant_id, expires_on),
  KEY idx_batches_expiry (expires_on),
  CONSTRAINT fk_batches_variant FOREIGN KEY (variant_id) REFERENCES product_variants (id) ON DELETE CASCADE,
  CONSTRAINT fk_batches_user FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Đơn lấy hàng từ lô nào (để hủy đơn thì trả đúng lô, và truy lô đã giao cho khách nào)
CREATE TABLE IF NOT EXISTS order_batch_items (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id   INT UNSIGNED NOT NULL,
  batch_id   INT UNSIGNED NOT NULL,
  variant_id INT UNSIGNED NOT NULL,
  qty        INT UNSIGNED NOT NULL,
  KEY idx_order_batch_order (order_id),
  KEY idx_order_batch_batch (batch_id),
  CONSTRAINT fk_order_batch_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
  CONSTRAINT fk_order_batch_batch FOREIGN KEY (batch_id) REFERENCES stock_batches (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS inventory_logs (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  variant_id INT UNSIGNED NOT NULL,
  change_qty INT          NOT NULL,                 -- âm: xuất kho, dương: nhập kho
  stock_after INT         NOT NULL,
  reason     ENUM('order', 'cancel', 'import', 'adjust', 'dispose') NOT NULL,
  dispose_reason VARCHAR(20) NULL,                 -- khi reason = 'dispose': expired, damaged, quality, other (thawed: lý do cũ, không còn chọn được)
  batch_id   INT UNSIGNED NULL,                    -- lô liên quan (nhập lô, hủy lô)
  unit_cost  INT UNSIGNED NULL,                    -- nhập kho: giá nhập; hủy hàng: giá vốn lúc hủy
  order_id   INT UNSIGNED NULL,
  user_id    INT UNSIGNED NULL,
  note       VARCHAR(255) NULL,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_inventory_variant (variant_id),
  CONSTRAINT fk_inventory_variant FOREIGN KEY (variant_id) REFERENCES product_variants (id) ON DELETE CASCADE,
  CONSTRAINT fk_inventory_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE SET NULL,
  CONSTRAINT fk_inventory_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tin nhắn từ form liên hệ
-- Đơn đăng ký làm đại lý (trang dai-ly.html). Nhân viên gọi lại rồi cập nhật trạng thái
CREATE TABLE IF NOT EXISTS dealer_applications (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contact_messages (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name  VARCHAR(120) NOT NULL,
  phone      VARCHAR(20)  NULL,
  email      VARCHAR(160) NULL,
  message    TEXT         NOT NULL,
  is_handled TINYINT(1)   NOT NULL DEFAULT 0,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
