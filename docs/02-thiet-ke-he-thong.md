# 02. Thiết kế hệ thống

Sơ đồ viết bằng Mermaid. Xem trực tiếp trên GitHub, VS Code (extension Markdown Preview Mermaid) hoặc dán vào https://mermaid.live để xuất ảnh đưa vào báo cáo.

## 1. Kiến trúc tổng thể

Hệ thống gồm ba lớp. Trình duyệt chỉ hiển thị và gửi yêu cầu; mọi quy tắc tính tiền, kiểm tra tồn kho, phân quyền nằm ở máy chủ.

```mermaid
flowchart LR
  subgraph Client["Trình duyệt"]
    UI["Trang bán hàng<br/>HTML/CSS/JS"]
    ADM["Trang quản trị<br/>/admin/"]
    LS[("localStorage<br/>giỏ hàng")]
  end
  subgraph Server["Máy chủ Node.js + Express"]
    ST["Phục vụ file tĩnh<br/>public/"]
    API["REST API /api/*"]
    MW["Middleware<br/>header bảo mật, đọc cookie,<br/>xác thực, giới hạn tần suất"]
    SV["Services<br/>pricing, catalog, orders,<br/>stock, reports, mailer"]
  end
  DB[("MySQL<br/>15 bảng")]
  UI -- "fetch JSON + cookie" --> API
  ADM -- "fetch JSON + cookie" --> API
  UI --- LS
  API --> MW --> SV --> DB
  Client -- "GET trang, ảnh" --> ST
```

**Vì sao chọn như vậy**
- Node.js + Express: cùng ngôn ngữ JavaScript với phần giao diện, ít thứ phải học thêm; Express nhỏ, dễ đọc luồng xử lý.
- MySQL: dữ liệu bán hàng có quan hệ rõ (đơn – dòng đơn – sản phẩm), cần giao dịch để trừ kho chính xác.
- Giao diện viết bằng HTML/CSS/JS thuần: dự án đã có sẵn phần giao diện tĩnh, giữ nguyên để tập trung thời gian vào máy chủ.
- Giỏ hàng để ở trình duyệt để khách chưa đăng nhập vẫn chọn món được; giá trong giỏ chỉ để hiển thị.

## 2. Luồng một yêu cầu đặt hàng

```mermaid
sequenceDiagram
  participant B as Trình duyệt (store.js)
  participant R as routes/orders.js
  participant S as services/orders.js
  participant D as MySQL
  B->>R: POST /api/orders {customer, items[{variantId, quantity}], voucherCode}
  R->>S: createOrder(body, user)
  S->>S: parseOrderInput: kiểm tra tên, SĐT, địa chỉ, gộp dòng trùng
  S->>D: BEGIN
  S->>D: SELECT biến thể ... FOR UPDATE (khóa dòng)
  S->>S: còn đủ hàng? lấy giá từ CSDL
  S->>D: SELECT voucher ... FOR UPDATE
  S->>S: computeTotals: tạm tính, giảm giá, phí ship
  S->>D: INSERT orders, order_items, order_status_history
  S->>D: UPDATE product_variants SET stock = stock - n
  S->>D: INSERT inventory_logs; UPDATE vouchers used_count + 1
  S->>D: COMMIT
  S-->>B: 201 + đơn hàng (số tiền do máy chủ tính)
```

Nếu bất kỳ bước nào lỗi (hết hàng, mã sai), toàn bộ giao dịch bị hủy (ROLLBACK) nên không có chuyện trừ kho mà không tạo đơn.

## 3. Sơ đồ Use Case

```mermaid
flowchart LR
  G(("Khách<br/>vãng lai"))
  C(("Khách hàng"))
  S(("Nhân viên"))
  A(("Quản trị viên"))
  D(("Cửa hàng muốn<br/>làm đại lý"))

  subgraph Web["Website DOCA PET"]
    U1["Xem, tìm, lọc sản phẩm"]
    U2["Tính khẩu phần ăn"]
    U3["Quản lý giỏ hàng"]
    U4["Áp mã giảm giá"]
    U5["Đặt hàng"]
    U6["Tra cứu / hủy đơn"]
    U7["Gửi liên hệ"]
    U8["Đăng ký, đăng nhập"]
    U9["Xem lịch sử đơn, sửa hồ sơ"]
    U10["Xử lý đơn hàng"]
    U11["Quản lý sản phẩm, giá"]
    U12["Quản lý kho"]
    U13["Xem khách hàng, liên hệ"]
    U14["Xem thống kê"]
    U15["Quản lý danh mục"]
    U16["Quản lý mã giảm giá"]
    U17["Quản lý tài khoản, phân quyền"]
    U18["Gửi đăng ký đại lý"]
    U19["Xử lý đơn đăng ký đại lý"]
  end

  G --- U1 & U2 & U3 & U4 & U5 & U6 & U7 & U8
  C --- U9
  C -. "kế thừa quyền của" .-> G
  S --- U10 & U11 & U12 & U13 & U14 & U19
  D --- U18
  A --- U15 & U16 & U17
  A -. "kế thừa quyền của" .-> S
```

## 4. Activity: khách đặt hàng

```mermaid
flowchart TD
  A([Bắt đầu]) --> B[Chọn sản phẩm, quy cách]
  B --> C{Còn hàng?}
  C -- Không --> B
  C -- Có --> D[Thêm vào giỏ]
  D --> E{Mua thêm?}
  E -- Có --> B
  E -- Không --> F[Mở trang thanh toán]
  F --> G{Có mã giảm giá?}
  G -- Có --> H[Máy chủ kiểm tra mã]
  H --> I{Hợp lệ?}
  I -- Không --> G
  I -- Có --> J
  G -- Không --> J[Nhập thông tin nhận hàng, chọn giao hàng, thanh toán]
  J --> K[Gửi đơn]
  K --> L{Máy chủ kiểm tra: dữ liệu, tồn kho, mã}
  L -- Lỗi --> M[Hiện lỗi, giữ nguyên giỏ] --> J
  L -- Đạt --> N[Tạo đơn, trừ kho]
  N --> O{Thanh toán VietQR?}
  O -- Có --> P[Hiện mã QR với số tiền và nội dung là mã đơn]
  O -- Không --> Q
  P --> Q[Trang theo dõi đơn]
  Q --> R([Kết thúc])
```

## 5. Activity: nhân viên xử lý đơn

```mermaid
flowchart TD
  A([Đơn mới: Chờ xác nhận]) --> B{Gọi được khách,<br/>thông tin đúng?}
  B -- Không --> X[Hủy đơn, ghi lý do<br/>hệ thống hoàn kho]
  B -- Có --> C[Xác nhận]
  C --> D[Đang chuẩn bị hàng]
  D --> E[Đang giao]
  E --> F{Giao thành công?}
  F -- Có --> G[Đã giao<br/>COD tự chuyển sang Đã thanh toán]
  F -- Không --> X
  X --> Z([Kết thúc])
  G --> Z
```

## 6. Trạng thái đơn hàng

```mermaid
stateDiagram-v2
  [*] --> pending: khách đặt
  pending --> confirmed
  pending --> cancelled: khách tự hủy / nhân viên hủy
  confirmed --> preparing
  confirmed --> cancelled
  preparing --> shipping
  preparing --> cancelled
  shipping --> completed
  shipping --> cancelled
  completed --> [*]
  cancelled --> [*]
```

Máy chủ chặn chuyển trạng thái không theo sơ đồ (ví dụ nhảy từ `pending` sang `completed`). Khi hủy, số lượng được cộng lại vào kho và lượt dùng mã giảm giá được trả lại.

## 7. Cơ sở dữ liệu (ERD)

```mermaid
erDiagram
  users ||--o{ orders : "đặt"
  users ||--o{ user_addresses : "lưu"
  users ||--o{ password_resets : "quên mật khẩu"
  users ||--o{ order_status_history : "đổi trạng thái"
  users ||--o{ inventory_logs : "thực hiện"
  categories ||--o{ products : "gồm"
  products ||--|{ product_variants : "có quy cách"
  product_variants ||--o{ inventory_logs : "biến động"
  product_variants ||--o{ stock_batches : "nhập theo lô"
  stock_batches ||--o{ order_batch_items : "xuất cho đơn"
  orders ||--o{ order_batch_items : "lấy từ lô"
  orders ||--|{ order_items : "gồm"
  orders ||--|{ order_status_history : "lịch sử"
  orders ||--o{ inventory_logs : "gây ra"
  products ||--o{ order_items : "được bán"
  product_variants ||--o{ order_items : "được bán"

  users {
    int id PK
    varchar email UK
    varchar password_hash
    enum role "customer|staff|admin"
    tinyint is_active
    datetime password_changed_at
  }
  password_resets {
    int id PK
    int user_id FK
    char token_hash UK "SHA-256 của mã trong link"
    datetime expires_at
    datetime used_at
  }
  categories {
    int id PK
    varchar slug UK
    varchar name
    tinyint is_food
    tinyint is_active
  }
  products {
    int id PK
    varchar code UK "dp-001"
    varchar sku UK
    int category_id FK
    enum species "cho|meo|chung"
    json needs
    json nutrition "NULL với phụ kiện"
    tinyint is_sample
    tinyint is_active
  }
  product_variants {
    int id PK
    int product_id FK
    varchar label "300g, 1kg..."
    int price "VND"
    int stock "CHECK >= 0"
  }
  vouchers {
    int id PK
    varchar code UK
    enum discount_type "percent|fixed"
    int discount_value
    int min_subtotal
    int usage_limit
    int used_count
  }
  orders {
    int id PK
    varchar order_code UK "DCyymmdd-xxxx"
    int user_id FK "NULL nếu khách vãng lai"
    varchar phone
    enum status
    enum payment_method
    enum payment_status
    varchar voucher_code
    int subtotal
    int discount
    int shipping_fee
    int total
  }
  order_items {
    int id PK
    int order_id FK
    int variant_id FK
    varchar product_name "chụp lại lúc mua"
    int unit_price "chụp lại lúc mua"
    int quantity
  }
  order_status_history {
    int id PK
    int order_id FK
    varchar from_status
    varchar to_status
    int changed_by FK
  }
  inventory_logs {
    int id PK
    int variant_id FK
    int change_qty
    int stock_after
    enum reason "order|cancel|import|adjust|dispose"
    int batch_id "lô liên quan"
    int unit_cost "giá nhập hoặc giá vốn"
  }
  stock_batches {
    int id PK
    int variant_id FK
    varchar batch_code
    date produced_on
    date expires_on "hạn dùng"
    int qty_in
    int qty_left "tổng ≤ stock"
    int unit_cost "giá nhập"
  }
  order_batch_items {
    int id PK
    int order_id FK
    int batch_id FK
    int variant_id
    int qty
  }
  user_addresses {
    int id PK
    int user_id FK
    varchar recipient_name
    varchar phone
    varchar street
    varchar district
    varchar city
    tinyint is_default
  }
  contact_messages {
    int id PK
    varchar full_name
    text message
    tinyint is_handled
  }
  dealer_applications {
    int id PK
    varchar shop_name
    varchar contact_name
    varchar phone
    varchar province
    enum business_type
    varchar interests "thuc_an,do_dung"
    enum license "co|dang_lam|chua"
    enum status "new|contacting|signed|rejected"
    varchar admin_note
  }
```

**Một số quyết định thiết kế**
- Tách `products` và `product_variants`: một món có nhiều khối lượng (300g, 1kg, 3kg), mỗi khối lượng có giá và tồn kho riêng.
- `order_items` lưu lại tên và đơn giá tại thời điểm mua. Sau này đổi giá hay đổi tên sản phẩm thì đơn cũ vẫn đúng (kiểm thử TC-53).
- Không xóa sản phẩm mà chỉ ẩn (`is_active = 0`), để đơn cũ vẫn tham chiếu được.
- Tiền lưu bằng số nguyên (đồng), không dùng số thực, tránh sai số làm tròn.
- `inventory_logs` ghi mọi lần kho thay đổi, có lý do và người thực hiện, để đối chiếu khi số liệu lệch.
- Thời gian lưu theo giờ UTC, trình duyệt tự đổi sang giờ Việt Nam khi hiển thị.
- `password_resets` chỉ lưu SHA-256 của mã trong link quên mật khẩu. Người đọc được CSDL (ví dụ bản sao lưu bị lộ) cũng không dùng được link. Mỗi link hết hạn sau 30 phút, dùng một lần.
- `dealer_applications` lưu đơn đăng ký đại lý gửi từ `dai-ly.html`. Bảng đứng riêng, không có khóa ngoại: người gửi không cần tài khoản, và đơn đăng ký chưa phải khách hàng hay đơn hàng. Nhóm hàng muốn nhập chỉ có hai giá trị nên lưu thành chuỗi `thuc_an,do_dung` thay vì tách bảng.
- `stock_batches` lưu từng lô nhập có hạn dùng, `order_batch_items` ghi đơn đã lấy hàng từ lô nào. Bán lấy lô hạn gần nhất trước, hủy đơn trả về đúng lô. `product_variants.stock` vẫn là tổng số đang có, nên hàng không có hạn dùng không cần gán lô.
- `users.password_changed_at`: phiên đăng nhập (JWT) không lưu trên máy chủ nên không xóa từng phiên được. Thay vào đó, máy chủ ghi lại lúc đổi mật khẩu và từ chối mọi phiên tạo trước mốc đó. Đổi hoặc đặt lại mật khẩu vì thế đăng xuất các máy khác.

## 8. Cấu trúc thư mục

```
doca-pet/
├── public/                 # mọi thứ trình duyệt tải về
│   ├── *.html              # trang bán hàng
│   ├── admin/              # trang quản trị
│   ├── css/, js/, assets/
├── server/
│   ├── src/
│   │   ├── app.js          # khởi tạo Express, gắn middleware và route
│   │   ├── server.js       # điểm chạy chương trình
│   │   ├── config.js, db.js
│   │   ├── middleware/     # auth.js, security.js
│   │   ├── routes/         # shop.js, auth.js, orders.js, admin.js
│   │   ├── services/       # pricing.js, catalog.js, orders.js
│   │   └── utils/          # password.js, validate.js, http-error.js
│   ├── database/           # schema.sql, init.js, seed/
│   └── tests/              # unit/, api/
├── docs/
└── .env.example
```

## 9. Thiết kế giao diện

- Bảng màu: nền kem `#F8F6F1`, chữ `#1E2420`, màu nhấn đất nung `#D95D39` (nút mua), xanh lá xám `#3F6251` (trạng thái tốt).
- Phông: Fraunces cho tiêu đề, Be Vietnam Pro cho nội dung (hỗ trợ tiếng Việt tốt).
- Bản vẽ Figma: [ ] (chưa làm; giao diện được dựng trực tiếp bằng HTML/CSS. Nếu người hướng dẫn yêu cầu, em sẽ vẽ lại các màn hình chính trên Figma.)
- Ảnh chụp màn hình các trang: [ ] (chụp sau khi chạy máy chủ, đặt trong `docs/images/`)
