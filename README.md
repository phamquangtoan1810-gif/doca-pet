# DOCA PET — Bếp thức ăn thật cho chó mèo

Website bán hàng D2C cho thương hiệu **DOCA PET**, viết bằng HTML, CSS và JavaScript thuần: không cần Node, bundler hay bước build. Mở file là chạy.

Dự án gồm **hai phần**, dùng chung một kho món, một giỏ hàng và một bộ quy tắc giá:

1. **Ứng dụng một trang (SPA)** ở `index.html`: cửa hàng, tính khẩu phần, đổi bữa & bảo quản, lịch sử đơn.
2. **Các trang riêng (multi-page)**: thực đơn, chi tiết món, thanh toán, tra cứu đơn, giới thiệu và blog. Header/footer dùng chung được chèn bằng JavaScript.

## Chạy dự án

1. Mở thư mục `doca-pet/` trong VS Code.
2. **Khuyên dùng:** cài extension **Live Server**, chuột phải vào `index.html` rồi chọn **Open with Live Server**.
3. **Hoặc:** nhấp đúp `index.html` để mở bằng trình duyệt (`file://`). Mọi script đều là script cổ điển (không phải ES Module), nên không gặp lỗi CORS.

Ảnh sản phẩm tải từ Unsplash. Khi mất mạng, trang tự chuyển sang hình SVG dự phòng trong `assets/fallback/`.

## Các trang

| Trang | Nội dung | Script dùng |
|---|---|---|
| `index.html` | SPA: Cửa hàng, Tính khẩu phần, Đổi bữa & Bảo quản, Đơn hàng | `products.js`, `portions.js`, `store.js`, `app.js` |
| `collections.html` | Thực đơn có bộ lọc. Hỗ trợ `?pet=dog\|cat` và `?category=pate\|hat-say\|sup-thuong\|banh-thuong` | `products.js`, `store.js`, `components.js`, `collections.js` |
| `product.html?id=…` | Chi tiết một món, thêm vào giỏ | `products.js`, `portions.js`, `store.js`, `components.js`, `product.js` |
| `checkout.html` | Thông tin giao hàng, phí ship, mã giảm giá, đặt hàng | `store.js`, `checkout.js` |
| `tracking.html?order=…` | Tra cứu đơn theo mã đơn hoặc SĐT (`&new=1` khi vừa đặt xong) | `store.js`, `components.js`, `tracking.js` |
| `about.html` | Câu chuyện bếp, tiêu chuẩn nguyên liệu (`#policy`, `#storage`) | `store.js`, `components.js` |
| `blog.html` | Góc dinh dưỡng & chăm sóc | `store.js`, `components.js` |

## Cấu trúc thư mục

```text
doca-pet/
├── index.html, collections.html, product.html,
│   checkout.html, tracking.html, about.html, blog.html
├── css/
│   ├── style.css          # Giao diện nền (giấy kem #F8F6F1, Fraunces & Plus Jakarta Sans), dùng ở mọi trang
│   ├── collections.css    # Header/footer chung và lưới sản phẩm của các trang multi-page
│   ├── product.css        # Trang chi tiết món
│   ├── checkout.css       # Thanh toán và tra cứu đơn
│   └── content.css        # Trang nội dung (about, blog)
├── js/
│   ├── products.js        # Kho 100 món, biến thể khối lượng, ảnh + SVG dự phòng → window.DocaCatalog
│   ├── portions.js        # Ước lượng gram/ngày và số bữa, gợi ý món → window.DocaPortions
│   ├── store.js           # Giỏ hàng, quy tắc giá, đặt & tra cứu đơn qua localStorage → window.DocaStore
│   ├── app.js             # Điều hướng và giao diện của SPA index.html
│   ├── components.js      # Header/footer dùng chung → DocaComponents
│   ├── collections.js     # Bộ lọc và sắp xếp của trang thực đơn
│   ├── product.js         # Trang chi tiết món
│   ├── checkout.js        # Trang thanh toán
│   └── tracking.js        # Trang tra cứu đơn
└── assets/fallback/       # 6 hình SVG dự phòng theo dòng món
```

**Thứ tự tải script có ý nghĩa:** `products.js` → `store.js` → `components.js` → script của trang. Các trang đọc `window.DocaCatalog` (kho món) và `window.DocaStore` (giỏ hàng), nên không tự đọc/ghi `localStorage`.

## Tính năng chính (SPA `index.html`)

- **Điều hướng không tải lại trang** qua hash URL: `#cua-hang`, `#khau-phan`, `#doi-bua`, `#don-hang`.
- **100 món** thuộc 4 dòng: *Pate nấu chậm*, *Hạt sấy lạnh*, *Súp thưởng*, *Bánh thưởng*. Có thể chọn khối lượng (`150g` / `300g` / `1kg` / `3kg` tùy dòng), giá VNĐ cập nhật ngay.
- **Bộ lọc** theo Chó/Mèo, dòng món, nhu cầu (*Bé kén ăn*, *Mèo lười uống nước*, *Tiêu hóa nhạy cảm*, *Lông da xỉn màu*) và ô tìm kiếm theo tên hoặc nguyên liệu.
- **Chi tiết món:** nguyên liệu, tỷ lệ đạm/béo/xơ/độ ẩm, cách bảo quản và lộ trình chuyển sang món mới.
- **Tính khẩu phần:** nhập loài, cân nặng, thể trạng và mức vận động để nhận gram/ngày, số bữa và món gợi ý.
- **Giỏ hàng & đơn hàng** lưu trong `localStorage`, có ghi chú giao hàng và mã giảm giá.

## Mã giảm giá & phí ship (dữ liệu thử nghiệm)

Toàn bộ quy tắc nằm ở **đầu file `js/store.js`**. Sửa ở đó thì mọi trang (SPA, chi tiết món, thanh toán, header) đều cập nhật theo.

| Quy tắc | Giá trị hiện tại | Hằng số |
|---|---|---|
| Miễn phí ship | Đơn sau giảm giá từ 500.000đ | `FREE_SHIP_THRESHOLD` |
| Phí ship | Tiêu chuẩn 30.000đ (mặc định ở SPA) · Hỏa tốc 25.000đ | `SHIPPING_METHODS` |
| Mã giảm giá | `DOCA10`, `CHAO10`: giảm 10% · `BEPMOI`: giảm 25.000đ cho đơn từ 250.000đ | `PROMO_CODES` |
| Giao định kỳ | Giảm 10% đơn giá | `SUBSCRIPTION_DISCOUNT` |

## Dữ liệu trong `localStorage`

Chỉ `store.js` đọc và ghi các key này:

| Key | Nội dung |
|---|---|
| `docapet_cart_v1` | Giỏ hàng (mỗi dòng = món + khối lượng + mua lẻ/định kỳ) |
| `docapet_meta_v1` | Mã giảm giá đang áp dụng, ghi chú giao hàng |
| `docapet_orders_v1` | Lịch sử đơn, dùng cho tab *Đơn hàng* và trang `tracking.html` |

Muốn xóa dữ liệu thử nghiệm: mở DevTools → Application → Local Storage và xóa các key trên.

## Lưu ý

- Đơn hàng chỉ lưu trong trình duyệt của khách, nên chủ shop **chưa nhận được đơn**. Cần thêm nơi nhận đơn (Google Sheets, email hoặc backend) trước khi bán thật.
- Key cũ `doca_cart` và `doca_orders` (của bản trước) không còn được dùng. Có thể xóa trong DevTools.
