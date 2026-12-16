# 04. Kiểm thử

## 1. Cách chạy

```bash
npm test            # chạy tất cả
npm run test:unit   # chỉ kiểm thử đơn vị, không cần MySQL
npm run test:api    # kiểm thử API, cần MySQL
```

- Kiểm thử API dùng CSDL riêng `DB_NAME_TEST` (mặc định `doca_pet_test`). Mỗi lần chạy, CSDL này bị **xóa và tạo lại** rồi nạp dữ liệu mẫu, nên không bao giờ đặt `DB_NAME_TEST` trùng với CSDL đang dùng thật.
- Công cụ: `node:test` (có sẵn trong Node.js) và `supertest` (gửi request vào ứng dụng Express mà không cần mở cổng).
- Tài khoản quản trị trong kiểm thử: `admin.test@docapet.local`, chỉ tồn tại trong CSDL kiểm thử.

## 2. Kiểm thử đơn vị (`server/tests/unit/`)

Kiểm tra các hàm tính toán và kiểm tra dữ liệu, không cần CSDL.

| Tệp | Nội dung | Kết quả |
|---|---|---|
| pricing.test.js | Giá giao định kỳ giảm 10% làm tròn nghìn; phí ship 30.000đ / 25.000đ; miễn ship từ 500.000đ sau giảm giá; voucher làm tiền xuống dưới ngưỡng thì tính lại ship; voucher cố định cần đơn tối thiểu; voucher % có trần; voucher hết hạn / chưa tới ngày / hết lượt / bị tắt bị từ chối; giảm không vượt tạm tính; giỏ trống không tính ship | Đạt |
| validate.test.js | SĐT Việt Nam; email; chuỗi bắt buộc; số nguyên; băm mật khẩu (đúng/sai, hai lần băm khác nhau); đọc dữ liệu đặt hàng (gộp dòng trùng, chuẩn hóa SĐT); dữ liệu sai bị từ chối; định dạng mã đơn | Đạt |
| security.test.js | Giới hạn tần suất trả 429 sau số lần cho phép; header bảo mật có trên mọi phản hồi | Đạt |
| reports.test.js | Khoảng ngày báo cáo đổi đúng sang mốc UTC theo giờ Việt Nam; ngày không có thật, ngày đảo ngược, khoảng quá 366 ngày bị từ chối; ô CSV bọc dấu phẩy/nháy kép/xuống dòng, chặn công thức, giữ số 0 đầu SĐT; file có BOM và CRLF | Đạt |

Tổng: 23 / 23 đạt (chạy ngày 16/12/2026).

## 3. Kiểm thử API (`server/tests/api/api.test.js`)

| Mã | Tình huống | Kết quả mong đợi | Kết quả |
|---|---|---|---|
| TC-01 | Lấy danh sách sản phẩm | 106 sản phẩm (100 đồ ăn + 6 phụ kiện mẫu), 6 danh mục, mỗi sản phẩm có quy cách, giá, tồn kho | Đạt |
| TC-02 | Lấy sản phẩm không tồn tại | 404 | Đạt |
| TC-10 | Đăng ký → xem hồ sơ → đăng xuất → đăng nhập | Các bước đều thành công, cookie được đặt và xóa đúng | Đạt |
| TC-11 | Đăng ký với email trùng / mật khẩu yếu / email sai | 409 / 400 / 400 | Đạt |
| TC-12 | Đăng nhập sai mật khẩu và email không tồn tại | Cùng 401, cùng thông báo | Đạt |
| TC-20 | Đặt hàng có gửi kèm giá giả 1.000đ | Máy chủ bỏ qua, tính theo giá CSDL; kho giảm đúng | Đạt |
| TC-21 | Đặt nhiều hơn tồn kho | 409, tồn kho không đổi | Đạt |
| TC-22 | Đặt hàng thiếu tên, SĐT sai, số lượng âm, quy cách không có | 400 | Đạt |
| TC-30 | Kiểm tra mã: đúng / không tồn tại / chưa đủ đơn tối thiểu | 200 / 400 / 400 | Đạt |
| TC-31 | Đặt hàng có mã DOCA10 | Giảm đúng 10%, `used_count` tăng 1 | Đạt |
| TC-40 | Tra cứu đơn với SĐT sai | 404 (không lộ đơn của người khác) | Đạt |
| TC-41 | Khách hủy đơn chờ xác nhận, rồi hủy lần nữa | Lần 1 thành công và hoàn kho; lần 2 bị chặn | Đạt |
| TC-42 | Khách đăng nhập rồi đặt hàng | Đơn xuất hiện trong `/orders/me` | Đạt |
| TC-43 | Thêm hai địa chỉ, đổi mặc định, sửa, xóa địa chỉ mặc định | Luôn đúng một địa chỉ mặc định | Đạt |
| TC-44 | Địa chỉ sai dữ liệu; thêm địa chỉ thứ 11; người khác sửa/xóa địa chỉ | 400; 409; 404 | Đạt |
| TC-45 | Sửa hồ sơ không gửi địa chỉ | Địa chỉ cũ giữ nguyên | Đạt |
| TC-50 | Gọi API quản trị khi chưa đăng nhập / bằng tài khoản khách | 401 / 403 | Đạt |
| TC-51 | Đổi trạng thái đơn theo đúng thứ tự và nhảy cóc | Đúng thứ tự thành công; nhảy cóc 409; COD giao xong thành "Đã thanh toán" | Đạt |
| TC-52 | Nhập kho, rồi giảm quá số đang có | Có dòng nhật ký; giảm quá bị 400 | Đạt |
| TC-53 | Đổi giá rồi đặt đơn mới | Đơn mới theo giá mới, đơn cũ giữ giá cũ | Đạt |
| TC-54 | Thêm sản phẩm mới, rồi ẩn | Được mã `dp-107`; ẩn xong không còn ở trang bán | Đạt |
| TC-55 | Admin tạo voucher; nhân viên gọi API voucher và tài khoản | Admin thành công; nhân viên 403 | Đạt |
| TC-56 | Admin tự khóa mình; khóa một tài khoản khác rồi tài khoản đó đăng nhập | 400; tài khoản bị khóa nhận 403 | Đạt |
| TC-57 | Xem thống kê | Có doanh thu, số đơn, đơn theo trạng thái | Đạt |
| TC-60 | Ô tìm đơn nhập `' OR 1=1 --` | Không lỗi, không trả về toàn bộ đơn | Đạt |
| TC-61 | Gửi liên hệ hợp lệ / thiếu cả SĐT lẫn email | 201 / 400 | Đạt |
| TC-70 | Mở trang sản phẩm | Máy chủ chèn tiêu đề, mô tả, canonical, Open Graph, JSON-LD Product đúng giá; không có điểm đánh giá | Đạt |
| TC-71 | Trang sản phẩm mã sai / hàng mẫu / mô tả có `</script>` | 404 + noindex / noindex / không chèn được mã lạ | Đạt |
| TC-72 | Mở `/sitemap.xml` | Có sản phẩm đang bán, danh mục; không có hàng mẫu và trang riêng tư | Đạt |
| TC-73 | Mở `/robots.txt` | Chặn trang riêng tư, có dòng Sitemap | Đạt |
| TC-74 | Tải CSS hai lần, tải ảnh trong assets | `no-cache` + 304 khi không đổi; ảnh giữ 7 ngày | Đạt |
| TC-75 | Báo cáo doanh thu với 4 đơn mẫu quanh nửa đêm | Đơn 0h30 sáng tính vào đúng ngày theo giờ Việt Nam; đơn hủy không vào doanh thu; tiền hàng, giảm giá, phí giao, theo hình thức thanh toán, món bán chạy đúng từng đồng; tổng các ngày = tổng kỳ | Đạt |
| TC-76 | Báo cáo với ngày sai, thiếu, đảo ngược, quá 366 ngày; khách và người chưa đăng nhập gọi | 400 kèm thông báo; 401 / 403; nhân viên xem được | Đạt |
| TC-77 | Tải CSV theo ngày | `text/csv`, tên file theo kỳ, có BOM, đủ từng ngày kể cả ngày không có đơn, dòng Tổng khớp báo cáo | Đạt |
| TC-78 | Tải CSV từng đơn, tên khách có `=HYPERLINK(...)` và dấu phẩy, nháy kép | Có cả đơn hủy; ô được bọc đúng; công thức bị vô hiệu bằng `'`; SĐT giữ số 0 đầu | Đạt |

Tổng: 38 / 38 đạt (chạy ngày 16/12/2026, Node.js 25.1, MariaDB 10.4 của XAMPP). Lệnh `npm test` chạy 61 kiểm thử (23 đơn vị + 38 API) trong khoảng 12 giây.

## 4. Kiểm thử giao diện tự động (trình duyệt)

Một script điều khiển Chrome headless qua DevTools Protocol, bấm và điền form như người dùng thật, đồng thời ghi lại mọi lỗi JavaScript và request lỗi trên console. Chạy ngày 16/12/2026: **63 / 63 đạt, không có lỗi JavaScript**. Các request lỗi ghi nhận được (400 khi thử mã giảm giá sai, 404 khi tra SĐT sai, 404 ở đường dẫn không tồn tại) đều là tình huống cố ý.

Các luồng đã chạy: tải sản phẩm từ API; lọc danh mục dựng từ CSDL; tìm "ca hoi" không dấu; mở chi tiết phụ kiện (không có bảng dinh dưỡng); thêm giỏ và áp mã DOCA10; mã sai báo lỗi; đặt hàng COD ở trang thanh toán rồi sang trang theo dõi; tra cứu với SĐT sai; khách tự hủy đơn; tab Đơn hàng đồng bộ trạng thái; trang thực đơn; trang chi tiết (mã đúng và sai); đăng ký rồi vào trang tài khoản; khách vào /admin/ bị chặn; gửi liên hệ; trang 404; đăng nhập quản trị; xác nhận đơn; sửa giá rồi trả lại; mở từng mục quản trị; nhật ký kho; báo cáo doanh thu tháng này khớp API, chọn ngày đảo ngược bị báo lỗi, hai nút tải CSV tạo đúng tên file và nội dung; các trang ở khổ điện thoại 390px (kể cả trang báo cáo) không bị tràn ngang.

Ảnh chụp màn hình từ lần chạy này nằm trong `docs/images/` (dữ liệu trong ảnh là dữ liệu kiểm thử).

## 5. Kiểm thử giao diện (thủ công)

Làm trên Chrome máy tính và điện thoại (hoặc chế độ giả lập 390px trong DevTools). Ghi Đạt / Lỗi và mô tả lỗi nếu có.

| Mã | Thao tác | Mong đợi | Máy tính | Điện thoại |
|---|---|---|---|---|
| UI-01 | Mở trang chủ khi máy chủ đang tắt | Hiện thông báo không kết nối được, có nút tải lại | [ ] | [ ] |
| UI-02 | Lọc "Cho Mèo" + "Súp thưởng", tìm "ca hoi" (không dấu) | Kết quả đúng, có dòng tóm tắt bộ lọc | [ ] | [ ] |
| UI-03 | Chọn quy cách đã hết hàng (dùng admin đặt tồn = 0) | Nút đổi thành "Tạm hết hàng", không bấm được | [ ] | [ ] |
| UI-04 | Thêm vào giỏ nhiều hơn tồn kho | Báo "Chỉ còn ... sản phẩm" | [ ] | [ ] |
| UI-05 | Áp mã BEPMOI khi giỏ dưới 250.000đ | Báo chưa đủ điều kiện | [ ] | [ ] |
| UI-06 | Đặt hàng COD | Chuyển sang trang theo dõi, có mã đơn | [ ] | [ ] |
| UI-07 | Đặt hàng VietQR khi chưa cấu hình tài khoản ngân hàng | Không hiện QR | [ ] | [ ] |
| UI-08 | Tra cứu đơn với SĐT sai | Báo không tìm thấy | [ ] | [ ] |
| UI-09 | Hủy đơn ở trang theo dõi | Trạng thái "Đã hủy", nút hủy biến mất | [ ] | [ ] |
| UI-10 | Đăng ký, đăng nhập, sửa hồ sơ, đổi mật khẩu | Thành công, thông báo rõ ràng | [ ] | [ ] |
| UI-11 | Vào `/admin/` bằng tài khoản khách | Báo không có quyền | [ ] | [ ] |
| UI-12 | Nhân viên đăng nhập trang quản trị | Không thấy mục Danh mục, Mã giảm giá, Tài khoản | [ ] | [ ] |
| UI-13 | Admin đổi giá một quy cách | Trang bán hàng hiện giá mới sau khi tải lại | [ ] | [ ] |
| UI-14 | Mở đường dẫn không tồn tại, vd `/abc/xyz` | Trang 404 có nút về trang chủ | [ ] | [ ] |

## 6. Lỗi phát hiện và đã sửa

| # | Mô tả | Nguyên nhân | Cách sửa | Kiểm thử lại |
|---|---|---|---|---|
| 1 | Hai trang dùng hai danh sách sản phẩm và hai cách tính phí ship khác nhau | Mỗi trang tự viết dữ liệu và quy tắc riêng | Gom về một nguồn: lúc đầu là `store.js`, sau chuyển hẳn về máy chủ (`services/pricing.js`) | pricing.test.js |
| 2 | Khách có thể sửa giá trong localStorage rồi đặt hàng | Bản đầu tính tiền ở trình duyệt | Máy chủ tự tính lại từ CSDL | TC-20 |
| 3 | Câu SQL `FIELD(role, "admin", ...)` viết chuỗi bằng nháy kép | Nháy kép không phải chuẩn SQL cho chuỗi, sẽ lỗi nếu MySQL bật chế độ ANSI_QUOTES | Đổi sang nháy đơn | TC-55, TC-56 |
| 4 | `node --test server/tests` báo không tìm thấy module trên Node 25 | Node bản mới không nhận thư mục làm tham số | Dùng mẫu đường dẫn `"server/tests/**/*.test.js"` | chạy `npm test` |
| 5 | Kiểm thử API bị chặn 429 giữa chừng | Bộ giới hạn tần suất tính cả request kiểm thử | Tắt giới hạn khi `NODE_ENV=test`, kiểm thử riêng bộ giới hạn ở security.test.js | security.test.js |
| 6 | Header các trang phụ bị đẩy cụm nút xuống dòng, đè lên nội dung | `style.css` của trang chủ đặt `flex-wrap: wrap` cho `.header-inner`, trang phụ dùng chung tên lớp này; thêm link Đăng nhập và Liên hệ làm hết chỗ | Chặn xuống dòng riêng cho header trang phụ, ẩn hai nút "Cho Cún / Cho Mèo" khi màn hình dưới 1500px | Chụp lại ở 1440px và 1024px |
| 7 | Biểu đồ doanh thu xếp đơn đặt lúc 0h–7h sáng vào ngày hôm trước | CSDL lưu giờ UTC, câu SQL nhóm theo ngày UTC | Đổi sang giờ Việt Nam (`CONVERT_TZ(..., "+07:00")`) ở cả máy chủ và trang quản trị | Đơn đặt sáng 15/12 hiện đúng cột 15/12 |
| 8 | Nút "Tra cứu đơn" bị ép thành 3 dòng chữ | Thêm ô số điện thoại nhưng khung form vẫn rộng như cũ | Nới khung, giữ chữ trên một dòng | Chụp lại màn hình |
| 9 | Trình duyệt báo lỗi 404 `/favicon.ico` ở mọi trang | Chưa có biểu tượng trang | Thêm `favicon.svg` cho tất cả trang | Kiểm thử tự động không còn lỗi này |
| [ ] | | | | |
