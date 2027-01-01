# 03. Tài liệu API

- Địa chỉ gốc khi chạy trên máy: `http://localhost:3000/api`
- Dữ liệu gửi và nhận ở dạng JSON. Tiền tính bằng đồng (số nguyên).
- Đăng nhập xong, máy chủ đặt cookie `doca_token` (httpOnly). Trình duyệt tự gửi kèm cookie, không cần thêm header.
- Lỗi luôn có dạng `{ "error": "Thông báo tiếng Việt" }` kèm mã HTTP. Một số lỗi có thêm trường `code` và dữ liệu đi kèm (`PRICE_CHANGED`, `TOTAL_CHANGED`, `ORDER_ALREADY_PLACED`, `UNPAID_TRANSFER`, xem mục 3 và 5):

| Mã | Ý nghĩa |
|---|---|
| 400 | Dữ liệu gửi lên sai (thiếu trường, sai định dạng, mã giảm giá không dùng được) |
| 401 | Chưa đăng nhập hoặc phiên hết hạn |
| 403 | Đã đăng nhập nhưng không đủ quyền |
| 404 | Không tìm thấy |
| 409 | Xung đột: email đã đăng ký, hết hàng, chuyển trạng thái sai quy trình, giá đã đổi, lần đặt trước đã tạo đơn với nội dung khác, cần xác nhận đơn chuyển khoản chưa nhận tiền |
| 413 | Dữ liệu gửi lên quá lớn (quá 100 KB) |
| 415 | Charset hoặc kiểu nén của dữ liệu gửi lên không được hỗ trợ |
| 429 | Thử quá nhiều lần, chờ rồi thử lại |

Kiểm thử bằng Postman: tạo request `POST /api/auth/login` trước, Postman sẽ tự lưu cookie cho các request sau cùng địa chỉ.

## 1. Cửa hàng (không cần đăng nhập)

| Phương thức | Đường dẫn | Mô tả |
|---|---|---|
| GET | `/config` | Ngưỡng miễn ship, phí ship, cách giao mặc định `defaultShipping`, mức giảm giao định kỳ, tài khoản nhận chuyển khoản (nếu đã cấu hình), thông tin cửa hàng `shop` (tên, địa chỉ, hotline, email, giờ mở cửa; chuỗi rỗng nếu chưa cấu hình), `accountRecovery` (cửa hàng đã cấu hình email để khách lấy lại mật khẩu chưa) |
| GET | `/categories` | Danh mục đang hiển thị |
| GET | `/products` | `{ labels, categories, products }` — toàn bộ sản phẩm đang bán, kèm quy cách, giá, tồn kho |
| GET | `/products/:code` | Một sản phẩm theo mã, vd `dp-001`. Mỗi quy cách có `compareAtPrice` (giá gốc khi đang giảm, không giảm thì `null`) |
| POST | `/vouchers/check` | Kiểm tra mã giảm giá |
| POST | `/contact` | Gửi tin nhắn liên hệ (tối đa 5 lần / 10 phút / IP) |
| POST | `/dealers` | Đăng ký đại lý `{ shopName, contactName, phone, email?, province, businessType: pet_shop\|phong_kham\|spa\|online\|khac, interests: [thuc_an, do_dung], license: co\|dang_lam\|chua, note? }`. Trả 201 `{ id, message }`. Tối đa 3 lần / 10 phút / IP |
| GET | `/health` | Kiểm tra máy chủ còn chạy |

Ví dụ kiểm tra mã:

```http
POST /api/vouchers/check
{ "code": "doca10", "subtotal": 300000 }
```
```json
{ "code": "DOCA10", "message": "Đã áp dụng mã DOCA10: Giảm 10% tiền món.", "discountType": "percent",
  "discountValue": 10, "minSubtotal": 0, "maxDiscount": null, "discount": 30000 }
```

## 2. Tài khoản

| Phương thức | Đường dẫn | Body | Ghi chú |
|---|---|---|---|
| POST | `/auth/register` | `fullName, email, password, phone?` | Mật khẩu ≥ 8 ký tự, có chữ và số. Thành công thì đăng nhập luôn |
| POST | `/auth/login` | `email, password` | Sai email hay sai mật khẩu đều báo cùng một câu. 10 lần / 15 phút / IP |
| POST | `/auth/logout` | | Xóa cookie |
| GET | `/auth/me` | | `{ user }` hoặc `{ user: null }` |
| PUT | `/auth/me` | `fullName, phone?, address?` | Cần đăng nhập. Không gửi `address` thì giữ nguyên địa chỉ cũ (địa chỉ giao hàng nay nằm trong sổ địa chỉ) |
| PUT | `/auth/password` | `currentPassword, newPassword` | Cần đăng nhập. Đổi xong thì các máy khác bị đăng xuất, máy đang dùng nhận phiên mới; có thư báo nếu đã cấu hình email |
| POST | `/auth/forgot-password` | `email` | Gửi link đặt lại mật khẩu (hiệu lực 30 phút) nếu email là tài khoản **khách hàng** đang hoạt động. Luôn trả cùng một câu, dù email có tài khoản hay không. Tối đa 3 thư / giờ / tài khoản, 5 yêu cầu / 15 phút / IP. Chưa cấu hình email thì 503 |
| POST | `/auth/reset-password/check` | `token` | Link còn dùng được không: 200 hoặc 400 |
| POST | `/auth/reset-password` | `token, password` | Đặt mật khẩu mới, đăng nhập luôn, hủy các phiên cũ và mọi link khác của tài khoản. Link sai / hết hạn / đã dùng: 400 |

### Sổ địa chỉ

Cần đăng nhập. Mọi lệnh trả về cả danh sách sau khi thay đổi, địa chỉ mặc định đứng đầu. Địa chỉ của người khác trả 404.

| Phương thức | Đường dẫn | Body | Ghi chú |
|---|---|---|---|
| GET | `/account/addresses` | | `[{ id, recipientName, phone, street, district, city, isDefault }]` |
| POST | `/account/addresses` | `recipientName, phone, street, district, city, isDefault?` | Tối đa 10 địa chỉ (quá thì 409). Địa chỉ đầu tiên tự thành mặc định. `district` giữ tên cột cũ nhưng nay chứa **phường/xã** (danh mục hành chính hai cấp từ 01/07/2025) |
| PUT | `/account/addresses/:id` | như trên | `isDefault: true` thì đặt làm mặc định |
| POST | `/account/addresses/:id/default` | | Đặt làm mặc định |
| DELETE | `/account/addresses/:id` | | Xóa địa chỉ mặc định thì địa chỉ sửa gần nhất lên thay |

## 3. Đơn hàng

| Phương thức | Đường dẫn | Ghi chú |
|---|---|---|
| POST | `/orders` | Đặt hàng. Không bắt buộc đăng nhập; nếu đã đăng nhập thì đơn gắn với tài khoản. Trả 201 khi tạo đơn mới, 200 khi gửi lại cùng `requestKey` với cùng nội dung (trả đơn đã tạo, không gửi thư lần nữa). Tạo xong, nếu đã cấu hình email thì máy chủ gửi thư báo đơn mới tới `ORDER_NOTIFY_EMAILS` (chạy nền, gửi lỗi không ảnh hưởng kết quả trả về) |
| GET | `/orders/me` | Đơn của tài khoản đang đăng nhập |
| GET | `/orders/lookup?code=&phone=` | Tra cứu, phải đúng cả mã đơn và SĐT |
| POST | `/orders/:code/cancel` | Body `{ phone }`. Chỉ hủy được khi đơn đang "Chờ xác nhận"; điều kiện này được kiểm tra sau khi khóa dòng đơn, nên hủy đúng lúc nhân viên xác nhận thì một bên nhận 409 |

Body đặt hàng:

```json
{
  "customer": { "name": "Nguyễn Văn A", "phone": "0908123456", "email": "a@example.com",
                "address": "12 Lê Lợi", "district": "Phường Bến Thành", "city": "TP. Hồ Chí Minh" },
  "items": [ { "variantId": 1, "quantity": 2, "subscription": false, "expectedUnitPrice": 120000 } ],
  "requestKey": "3f2b6c1e-8d4a-4f7b-9c2e-1a5d7e9b0c34",
  "voucherCode": "DOCA10",
  "shippingMethod": "standard",
  "paymentMethod": "cod",
  "deliveryNote": "Giao sau 17h"
}
```

Tiền luôn do máy chủ tính từ CSDL. Nếu có gửi trường `price` thì máy chủ bỏ qua (kiểm thử TC-20).

Các trường thêm ngày 26/12/2026 (đều không bắt buộc, gọi API trực tiếp không gửi thì máy chủ xử lý như trước):

- `items[].expectedUnitPrice`: đơn giá khách đang thấy. Khác đơn giá hiện tại (đã tính giảm giao định kỳ) thì trả 409, không tạo đơn: `{ "error": "...", "code": "PRICE_CHANGED", "priceChanges": [ { "variantId", "subscription", "name", "label", "oldPrice", "newPrice" } ] }`. Trang thanh toán cập nhật giá trong giỏ, khách xem lại rồi bấm đặt lần nữa (TC-105).
- `expectedTotal` (thêm ngày 29/12/2026): tổng tiền khách đang thấy, số nguyên không âm. Khác tổng máy chủ tính (mã giảm giá vừa bị sửa, phí giao đổi) thì trả 409, không tạo đơn: `{ "error": "...", "code": "TOTAL_CHANGED", "oldTotal", "newTotal", "discount", "shippingFee", "voucher" }`. Nếu giá món cũng đổi thì báo `PRICE_CHANGED` trước. Trang thanh toán cập nhật tổng, khách xem lại rồi bấm đặt lần nữa (TC-110).
- `requestKey`: khóa ngẫu nhiên 16–64 ký tự (chữ, số, `-`, `_`) cho mỗi lần đặt; gửi lại cùng khóa chỉ tạo một đơn (cột `orders.request_key` duy nhất, TC-103). Khóa sai dạng trả 400. Hai lần gửi cùng khóa tới cùng lúc: lần sau chờ lần đầu xong rồi nhận 200 cùng đơn, kể cả khi kho chỉ còn 1 hoặc mã giảm giá còn 1 lượt (TC-107, TC-108). Cùng khóa nhưng nội dung khác (người nhận, SĐT, email, địa chỉ, ghi chú, cách giao, cách thanh toán, mã giảm giá, các dòng hàng; không tính `expectedUnitPrice`, `expectedTotal`) thì không tạo đơn, trả 409 `{ "error": "...", "code": "ORDER_ALREADY_PLACED", "orderCode": "DC..." }`, chỉ có mã đơn trước, xem chi tiết vẫn phải tra bằng mã đơn và SĐT. Trang thanh toán giữ giỏ, bỏ khóa cũ; khách bấm đặt lần nữa thì là đơn mới (TC-106).

`subscription: true` chỉ nhận với món thuộc nhóm đồ ăn (`categories.is_food`); món khác trả 400 (TC-99). Số điện thoại `+84...` được lưu thành `0...`; tra cứu và hủy đơn so sánh sau khi chuẩn hóa cả hai phía, nên đơn cũ còn lưu `+84` vẫn tra được (TC-100). Địa chỉ ghép (địa chỉ, phường/xã, tỉnh/thành) dài quá 255 ký tự trả 400 (TC-104).

Giới hạn: tối đa 50 dòng, mỗi dòng tối đa 99 sản phẩm. `paymentMethod`: `cod` | `vietqr` | `bank`; `vietqr` trả 400 khi cửa hàng chưa cấu hình `BANK_ID`, `BANK_ACCOUNT_NO` (TC-117). `shippingMethod`: `standard` | `express`.

`customer.email` không bắt buộc. Có email thì máy chủ lưu (chữ thường) và gửi thư báo trạng thái đơn cho khách: đã nhận đơn, đã xác nhận, đang giao, đã giao, đã hủy (xem `docs/05`, mục 2). Email sai dạng trả 400. Chi tiết đơn ở trang quản trị (`GET /api/admin/orders/:code`) có thêm trường `customerEmail`.

## 4. Trang do máy chủ tạo (SEO)

Các đường dẫn này nằm ngoài `/api`.

| Phương thức | Đường dẫn | Mô tả |
|---|---|---|
| GET | `/product.html?id=<mã>` (hoặc `/product?id=`) | Trả `product.html` đã chèn `<title>`, meta description, canonical, Open Graph, JSON-LD `Product`. Không có mã / mã sai: 404 kèm `noindex`. Hàng mẫu: `noindex` |
| GET | `/sitemap.xml` | Trang công khai, trang danh mục, sản phẩm đang bán (trừ hàng mẫu), `lastmod` theo lần sửa sản phẩm |
| GET | `/robots.txt` | Chặn `/admin/`, `/api/`, trang tài khoản, thanh toán, đăng nhập, tra cứu đơn; chỉ tới sitemap |

Địa chỉ gốc lấy từ `SITE_URL` trong `.env`; để trống thì lấy theo yêu cầu hiện tại.

## 5. Quản trị (`/admin/*`)

Mọi đường dẫn cần đăng nhập với vai trò `staff` hoặc `admin`. Cột "Quyền" ghi `admin` là chỉ quản trị viên được dùng.

| Phương thức | Đường dẫn | Quyền | Mô tả |
|---|---|---|---|
| GET | `/admin/stats?days=30` | staff | Doanh thu, số đơn, đơn theo trạng thái, theo ngày, bán chạy, hàng sắp hết |
| GET | `/admin/reports/revenue?from=YYYY-MM-DD&to=YYYY-MM-DD` | staff | Báo cáo doanh thu theo khoảng ngày (tính cả hai ngày, giờ Việt Nam, tối đa 366 ngày): `summary` (số đơn, đơn hủy, tiền hàng, giảm giá, phí giao, doanh thu, đã giao xong, đã thanh toán, trung bình/đơn), `daily` đủ từng ngày, `byPayment`, `topProducts` (10 món). Doanh thu = tổng `total` của đơn không hủy |
| GET | `/admin/reports/revenue.csv?from&to&type=daily\|orders` | staff | Tải CSV (UTF-8 có BOM, dấu phẩy, CRLF). `daily`: mỗi ngày một dòng + dòng Tổng. `orders`: từng đơn kể cả đơn hủy. Ô chữ bắt đầu bằng `= + - @` được thêm `'` để Excel không chạy công thức; SĐT ghi dạng `="09..."` để giữ số 0 đầu |
| GET | `/admin/products` | staff | Tất cả sản phẩm, cả đang ẩn |
| POST | `/admin/products` | staff | Thêm sản phẩm kèm ít nhất một quy cách. Trả `{ code }` |
| PUT | `/admin/products/:id` | staff | Sửa thông tin (không gồm giá) |
| PATCH | `/admin/products/:id/active` | staff | `{ isActive }` ẩn / mở bán |
| POST | `/admin/products/:id/variants` | staff | Thêm quy cách `{ label, grams, price, compareAtPrice?, stock }` |
| PUT | `/admin/variants/:id` | staff | Sửa quy cách, giá, giá gốc `compareAtPrice` (phải lớn hơn `price`; chuỗi rỗng = bỏ giảm giá), bật/tắt bán |
| POST | `/admin/variants/:id/stock` | staff | `{ change, reason: import|adjust, note }`. Không cho kho âm |
| GET | `/admin/inventory` | staff | Tồn kho từng quy cách, ít hàng lên trước |
| GET | `/admin/inventory/logs` | staff | 200 lần thay đổi kho gần nhất |
| GET | `/admin/categories` | staff | |
| POST, PUT | `/admin/categories[/:id]` | admin | `{ slug, name, description, isFood, sortOrder, isActive }` |
| GET | `/admin/orders?status=&q=&page=&pageSize=` | staff | `q` tìm theo mã đơn, SĐT, tên |
| GET | `/admin/orders/:code` | staff | Chi tiết + `nextStatuses` (các trạng thái được phép chuyển) |
| PATCH | `/admin/orders/:code/status` | staff | `{ status, note, confirmUnpaid? }`. Chuyển đơn chuyển khoản (`vietqr`, `bank`) chưa ghi nhận đã nhận tiền sang `shipping` thì trả 409 `{ code: "UNPAID_TRANSFER", orders: [...] }`; gửi lại với `confirmUnpaid: true` để vẫn chuyển (TC-102) |
| POST | `/admin/orders/bulk-status` | staff | `{ codes, status, note?, confirmUnpaid? }`. Đổi trạng thái nhiều đơn, trả `{ updated, failed }`; không cho hủy hàng loạt. Có đơn chuyển khoản chưa nhận tiền mà chuyển sang `shipping` thì trả 409 `UNPAID_TRANSFER` như trên, chưa đổi đơn nào |
| PATCH | `/admin/orders/:code/payment` | staff | `{ paymentStatus: unpaid|paid|refunded, refundAmount?, refundReason? }`. `refunded` chỉ dành cho admin, cần số tiền (1đ đến tổng đơn) và lý do; đơn chưa thanh toán trả 409 (TC-109). `paid` cho đơn COD đã hủy mà chưa thu tiền trả 409 (TC-115) |
| GET | `/admin/customers` | staff | `{ members, guests }` — khách có tài khoản và khách vãng lai (gộp theo SĐT) |
| GET | `/admin/customers/:id` | staff | Thông tin + các đơn |
| POST | `/admin/customers/:id/reset-link` | admin | Tạo link đặt lại mật khẩu để quản trị viên tự gửi cho khách, không cần cấu hình email. Trả 201 `{ path, minutes }`; dùng một lần, 30 phút, link cũ chưa dùng hết hiệu lực. Tài khoản bị khóa: 409; không phải khách hàng: 404 (TC-114) |
| GET, POST, PUT | `/admin/vouchers[/:id]` | admin | |
| GET, POST | `/admin/users` | admin | Tạo tài khoản `staff` / `admin` |
| PATCH | `/admin/users/:id` | admin | `{ role, isActive? }`. Không gửi `isActive` thì giữ nguyên trạng thái khóa (TC-119). Không tự sửa chính mình |
| GET | `/admin/contacts` | staff | Tin nhắn liên hệ |
| PATCH | `/admin/contacts/:id` | staff | `{ isHandled }`. Tin nhắn không tồn tại: 404 |
| GET | `/admin/dealers?status=` | staff | Đơn đăng ký đại lý, đơn Mới lên trước. Mỗi đơn có nhãn tiếng Việt cho loại hình, nhóm hàng, trạng thái |
| PATCH | `/admin/dealers/:id` | staff | `{ status: new\|contacting\|signed\|rejected, adminNote }` |
