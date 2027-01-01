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
| validate.test.js | SĐT Việt Nam; email; chuỗi bắt buộc; số nguyên; băm mật khẩu (đúng/sai, hai lần băm khác nhau); đọc dữ liệu đặt hàng (gộp dòng trùng, chuẩn hóa SĐT, +84 đổi thành 0); dữ liệu sai bị từ chối; định dạng mã đơn | Đạt |
| security.test.js | Giới hạn tần suất trả 429 sau số lần cho phép; header bảo mật có trên mọi phản hồi; `TRUST_PROXY` đọc đúng (trống trên máy thì không tin header, trên Render thì tin); gửi `X-Forwarded-For` giả không đổi được IP dùng để đếm; trên Render đếm theo `CF-Connecting-IP` | Đạt |
| compression.test.js | Đọc `Accept-Encoding` (kể cả `gzip;q=0`); phản hồi ghi nhiều lần được nén và giải nén ra đúng nội dung; không nén phản hồi dưới 1 KB và ảnh | Đạt |
| customer-mail.test.js | Thư báo trạng thái đơn cho khách: có thư cho Đã nhận, Đã xác nhận, Đang giao, Đã giao, Đã hủy, không có thư cho Đang chuẩn bị hàng; đơn không email thì không có thư; thư không ghi địa chỉ, số điện thoại; tên khách được mã hóa HTML; link tra cứu chỉ chứa mã đơn, không có `SITE_URL` thì không gắn link; thư Đã nhận có ngày nhận dự kiến; đang giao COD chưa trả có câu nhắc chuẩn bị tiền; hủy đơn đã thanh toán có câu nhắc liên hệ | Đạt |
| notify.test.js | Email báo đơn mới: gửi đủ người nhận; tiêu đề có mã đơn, tổng tiền, tên khách; giờ Việt Nam; từng món (có giao định kỳ); dòng giảm giá kèm mã, phí giao hoặc "Miễn phí"; link mở đúng đơn trong trang quản trị; chữ khách nhập không chèn được HTML, không chèn được dòng mới vào tiêu đề; tên quá dài bị cắt | Đạt |
| noindex.test.js | Bản demo đặt `SITE_NOINDEX=true`: mọi phản hồi có `X-Robots-Tag: noindex, nofollow`; `robots.txt` chặn toàn bộ, không giới thiệu sitemap | Đạt |
| view-transition.test.js | Trang nào nạp `motion.css` cũng bật `@view-transition` ngay trong `<head>` | Đạt |
| reports.test.js | Khoảng ngày báo cáo đổi đúng sang mốc UTC theo giờ Việt Nam; ngày không có thật, ngày đảo ngược, khoảng quá 366 ngày bị từ chối; ô CSV bọc dấu phẩy/nháy kép/xuống dòng, chặn công thức, giữ số 0 đầu SĐT; file có BOM và CRLF | Đạt |

Tổng: 58 / 58 đạt (chạy ngày 01/01/2027).

## 3. Kiểm thử API (`server/tests/api/api.test.js`)

| Mã | Tình huống | Kết quả mong đợi | Kết quả |
|---|---|---|---|
| TC-01 | Lấy danh sách sản phẩm | 55 món đang bán (5 hạt khô Freshtrino + 50 món hàng thật theo ảnh cửa hàng); 100 món bếp cũ và 26 sản phẩm mẫu vẫn trong CSDL nhưng ẩn, không trả về; 17 danh mục; danh mục ngoài thức ăn thuộc đúng 4 nhóm, danh mục thức ăn không có nhóm; mỗi sản phẩm có quy cách, giá, tồn kho | Đạt |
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
| TC-54 | Thêm sản phẩm mới, rồi ẩn | Được mã `dp-182`; ẩn xong không còn ở trang bán | Đạt |
| TC-54b | Thêm danh mục có nhóm, sửa bỏ nhóm, nhập nhóm dài quá 60 ký tự | Lưu và đọc lại đúng nhóm; bỏ trống thì nhóm là rỗng; quá dài trả 400 | Đạt |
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
| TC-79 | Gọi `/api/products`, trang chi tiết, `/api/health` với và không với `Accept-Encoding: gzip` | Có gzip thì nén (kèm `Vary: Accept-Encoding`), dữ liệu giải nén đúng; không gzip thì gửi thường; phản hồi dưới 1 KB không nén | Đạt |
| TC-80 | File CSS có `If-None-Match`, request HEAD, video có `Range` | CSS nén, ETag yếu `W/...` vẫn trả 304; HEAD và video 206 không nén | Đạt |
| TC-81 | Đặt một đơn hợp lệ, một đơn không hợp lệ; rồi giả lập máy chủ thư hỏng và đặt thêm một đơn | Đơn hợp lệ có đúng 1 thư gửi `ORDER_NOTIFY_EMAILS`, tiêu đề có mã đơn và tên khách, có link `#orders?q=mã đơn`; đơn lỗi không có thư; thư lỗi thì đơn vẫn tạo được (201, trạng thái Chờ xác nhận), lỗi ghi vào log kèm mã đơn | Đạt |
| TC-82 | Quên mật khẩu với email chưa đăng ký, email khách hàng (chữ hoa), email quản trị, email sai dạng, tài khoản bị khóa; gửi 4 lần trong một giờ | Ba email hợp lệ nhận cùng một câu trả lời; chỉ khách hàng đang hoạt động nhận thư; email sai dạng 400; CSDL chỉ lưu SHA-256 của mã; tối đa 3 thư / giờ | Đạt |
| TC-83 | Mã sai dạng, mã không có; mật khẩu yếu; đặt mật khẩu đúng; dùng lại link, dùng link cũ hơn; link quá 30 phút | 400 với link sai; mật khẩu yếu 400 và link vẫn dùng được; đặt xong thì đăng nhập luôn, mật khẩu cũ 401, mật khẩu mới 200; có thư báo đã đổi; link đã dùng, link cũ hơn và link hết hạn đều 400 | Đạt |
| TC-84 | Một tài khoản đăng nhập trên hai máy; tự đổi mật khẩu trên máy 1; sau đó đặt lại bằng link | Đổi mật khẩu: máy 1 vẫn đăng nhập, máy 2 bị đăng xuất (401); đặt lại bằng link: máy 1 cũng bị đăng xuất | Đạt |
| TC-85 | Gửi đăng ký đại lý hợp lệ; rồi SĐT sai, loại hình lạ, không chọn nhóm hàng, nhóm hàng lạ, thiếu đăng ký kinh doanh, thiếu tên; tên cửa hàng có xuống dòng và thẻ HTML | 201, SĐT lưu dạng `0912345678`, đúng 1 thư cho cửa hàng; các trường hợp sai 400; tiêu đề thư không có xuống dòng, HTML trong thư được escape | Đạt |
| TC-86 | Nhân viên xem, lọc, đổi trạng thái đơn đại lý; trạng thái lạ; mã đơn không có; khách và người chưa đăng nhập gọi API | Có nhãn tiếng Việt, cập nhật được ghi chú; 400; 404; khách 403, chưa đăng nhập 401 | Đạt |
| TC-96 | Đặt đơn có email (chữ hoa, có khoảng trắng), đổi trạng thái lần lượt tới Đã giao; đặt đơn khác rồi khách tự hủy; đổi trạng thái hàng loạt; đặt đơn không có email; email sai dạng; giả lập máy chủ thư hỏng | Email lưu dạng chữ thường, hiện trong chi tiết đơn ở trang quản trị; khách nhận thư Đã nhận đơn, Đã xác nhận, Đang giao (có câu nhắc chuẩn bị tiền COD), Đã giao; Bếp chuẩn bị không gửi thư; hủy và đổi hàng loạt đều có thư; đơn không email chỉ có thư cho bếp; email sai trả 400; thư lỗi thì trạng thái vẫn đổi, lỗi ghi log kèm mã đơn | Đạt |
| TC-97 | Kho còn 5, gửi 12 đơn mỗi đơn 1 món cùng lúc | Đúng 5 đơn 201, 7 đơn 409; kho còn 0; tổng số đã bán là 5 | Đạt |
| TC-98 | Lặp 15 lần: tạo đơn, rồi gửi cùng lúc nhân viên xác nhận và khách tự hủy; sau đó nhân viên hủy một đơn đã xác nhận | Mỗi lần đúng một bên 200, bên kia 409, trạng thái cuối khớp bên thắng; nhân viên vẫn hủy được đơn đã xác nhận | Đạt |
| TC-99 | Phụ kiện gửi `subscription: true`; phụ kiện mua lẻ; đồ ăn giao định kỳ | 400, kho không đổi; 201 giá gốc; 201 giảm 10% | Đạt |
| TC-100 | Đặt bằng `+84 908 765 432`, tra bằng `0908765432` và `+84908765432`; sửa đơn thành dạng +84 rồi tra và hủy bằng số 0; đăng ký tài khoản với số +84 | Đơn lưu `0908765432`; tra được cả hai cách, số sai 404; đơn cũ +84 vẫn tra và hủy được; tài khoản lưu dạng 0 | Đạt |
| TC-101 | Giả lập lỗi CSDL khi đọc phiên đăng nhập; rồi gửi token sai chữ ký | Lỗi CSDL: 500, không xóa cookie, lần sau vẫn đăng nhập; token sai: xóa cookie | Đạt |
| TC-102 | Chuyển đơn chuyển khoản chưa nhận tiền sang Đang giao (từng đơn và hàng loạt cùng một đơn COD); đơn đã nhận tiền | 409 `UNPAID_TRANSFER` kèm mã đơn, chưa đổi đơn nào; gửi lại với `confirmUnpaid` thì 200; đơn đã nhận tiền và COD không hỏi | Đạt |
| TC-103 | Gửi cùng lúc hai lần cùng `requestKey`, rồi gửi lại lần ba; khóa khác; khóa sai dạng | Một lần 201, các lần sau 200 cùng mã đơn; kho trừ một lần; một thư báo cửa hàng; khóa khác tạo đơn mới; khóa sai 400 | Đạt |
| TC-104 | Địa chỉ ghép dài hơn 255 ký tự; ghi chú 150 KB | 400 "Địa chỉ giao hàng quá dài", kho không đổi; 413 "Dữ liệu gửi lên quá lớn." | Đạt |
| TC-105 | Tăng giá trong CSDL rồi đặt với `expectedUnitPrice` cũ; đặt với giá mới; đặt không gửi đơn giá | 409 `PRICE_CHANGED` kèm giá cũ và mới, không tạo đơn, kho không đổi; 201 theo giá mới; 201 | Đạt |
| TC-106 | Đặt 1 món với khóa K; gửi lại khóa K với địa chỉ mới và thêm món; lần lượt đổi từng trường (tên, SĐT, email, ghi chú, cách giao, cách thanh toán, mã giảm giá, số lượng, giao định kỳ); gửi lại đúng nội dung cũ; khóa mới | Các lần đổi nội dung: 409 `ORDER_ALREADY_PLACED` chỉ kèm `orderCode` của đơn trước, không tạo đơn, đơn cũ giữ địa chỉ và 1 dòng hàng, kho không đổi; đúng nội dung cũ: 200 đơn cũ; khóa mới: 201 đơn mới | Đạt |
| TC-107 | Lặp 15 lần: kho còn 1, gửi cùng lúc hai yêu cầu giống hệt cùng khóa | Mỗi lần một 201, một 200, cùng mã đơn; kho còn 0 | Đạt |
| TC-108 | Lặp 10 lần: mã giảm giá còn đúng 1 lượt, gửi cùng lúc hai yêu cầu giống hệt cùng khóa | Mỗi lần một 201, một 200, cùng mã đơn, giảm đúng; mã chỉ tăng 1 lượt dùng | Đạt |
| TC-109 | Đơn COD chưa thu tiền: ghi hoàn 10.000đ; chuyển Đã thanh toán, ghi hoàn 10.000đ, sửa thành 12.000đ; giao xong đơn | 409, đối soát và lãi gộp không đổi; 200, tiền hoàn tăng đúng 12.000đ; đơn vẫn Đã hoàn tiền, còn số tiền hoàn | Đạt |
| TC-110 | Áp mã giảm 10.000đ, quản trị sửa còn 4.000đ, đặt với `expectedTotal` cũ; đặt lại với tổng mới; gửi trùng; đặt không gửi tổng; tổng sai dạng | 409 `TOTAL_CHANGED` kèm tổng cũ và mới, không tạo đơn, kho và lượt dùng mã không đổi; 201 đúng tổng mới; 200 cùng đơn; 201; 400 | Đạt |
| TC-111 | Đặt giá vốn 12.347đ, ghi hủy 3 sản phẩm, xem Hàng hủy bằng hai vai trò | Quản trị viên thấy theo giá vốn; nhân viên thấy theo giá bán ở mọi dòng và mọi tổng, dữ liệu trả về không có giá vốn | Đạt |
| TC-112 | Lặp 40 lần: gửi cùng lúc một đơn mua và một lượt hủy lô của cùng món; hủy lô không tồn tại | Mỗi lần đơn 201, hủy lô 200; kho và lô khớp nhau; 404 | Đạt |
| TC-113 | Ẩn danh mục rồi đặt món thuộc danh mục đó; hiện lại rồi đặt; quy cách không tồn tại | 409 "đã ngừng bán", kho không đổi; 201; 409 | Đạt |
| TC-114 | Quản trị viên tạo link đặt lại mật khẩu cho khách 5 lần; đặt mật khẩu bằng link cũ, link mới, dùng lại link; khách, nhân viên, người chưa đăng nhập tạo link; tài khoản bị khóa; tài khoản nhân viên | Chỉ link mới nhất dùng được, một lần; không gửi thư; CSDL chỉ giữ SHA-256; 403, 403, 401; 409; 404 | Đạt |
| TC-115 | Đánh dấu Đã thanh toán cho đơn đã hủy: COD chưa thu tiền, chuyển khoản, COD đã thu trước khi hủy | COD chưa thu: 409; chuyển khoản: 200 và ghi hoàn được; COD đã thu trước: ghi hoàn và bỏ ghi hoàn được | Đạt |
| TC-116 | CSDL lỗi khi mở trang sản phẩm bằng trình duyệt và khi gọi API | Trang HTML "Trang đang gặp sự cố" mã 500, không lộ chi tiết lỗi; API vẫn trả JSON | Đạt |
| TC-117 | Gửi đơn `vietqr` qua API khi chưa cấu hình ngân hàng, rồi khi đã cấu hình | 400 "chưa nhận chuyển khoản VietQR", không tạo đơn, kho không đổi; 201 | Đạt |
| TC-118 | Request hỏng: charset lạ, kiểu nén lạ, `%E0%A4%A` trong địa chỉ, dòng hàng hoặc quy cách không phải object, danh mục không tồn tại khi sửa sản phẩm | 415 với hai kiểu đầu, 400 với các kiểu còn lại; sản phẩm không đổi | Đạt |
| TC-119 | Đổi vai trò mà không gửi `isActive`, với tài khoản đang mở và đang khóa; cập nhật tin nhắn không tồn tại; đánh dấu đã xử lý hai lần | Trạng thái khóa giữ nguyên; 404; 200 cả hai lần | Đạt |
| TC-120 | Tìm đơn với `%`, `_`, `\`; tìm tên khách có chứa các ký tự này | Không có đơn nào khớp thì trả 0; có thì ra đúng đơn đó | Đạt |
| TC-121 | Gửi object hoặc mảng vào họ tên, địa chỉ, ghi chú, tin nhắn, mã lô | 400, không lưu "[object Object]" | Đạt |

TC-97 đến TC-108 thêm ngày 26/12/2026, sau kỳ thực tập, cùng với các bản sửa lỗi 30–42 ở mục 6. TC-109 đến TC-113 thêm ngày 29/12/2026 cùng bản sửa lỗi 43–47; chạy trên mã trước khi sửa thì cả năm đều không đạt. TC-114 thêm cùng ngày cho nút tạo link đặt lại mật khẩu. TC-115, TC-116 thêm ngày 01/01/2027 cùng bản sửa lỗi 49–54; cả hai không đạt trên mã trước khi sửa. TC-117 đến TC-121 thêm cùng ngày với bản sửa lỗi 55–60; cả năm không đạt trên mã trước khi sửa.

Tổng: 83 / 83 đạt (chạy ngày 01/01/2027, Node.js 25.1, MariaDB 10.4 của XAMPP). Lệnh `npm test` chạy 141 kiểm thử (58 đơn vị, 83 API), tất cả đạt.

Trước khi đưa bản demo lên TiDB Cloud, toàn bộ `npm test` và `npm run test:e2e` được chạy thêm một lần với chế độ SQL chặt giống TiDB (`ONLY_FULL_GROUP_BY`, `STRICT_TRANS_TABLES`): đều đạt, sau khi sửa câu truy vấn danh sách khách hàng ở trang quản trị (`GROUP BY u.id` lấy thêm cột không nằm trong `GROUP BY`; MariaDB chế độ chặt báo lỗi). Khi thử câu truy vấn cũ trên TiDB thật thì TiDB không báo lỗi, vì nó nhận ra `u.id` là khóa chính; bản sửa chạy đúng ở cả hai.

## 4. Kiểm thử giao diện tự động (trình duyệt)

Một script điều khiển Chrome headless qua DevTools Protocol, bấm và điền form như người dùng thật, đồng thời ghi lại mọi lỗi JavaScript và request lỗi trên console. Chạy lại ngày 21/12/2026 sau khi thêm trang đăng ký đại lý: **77 / 77 đạt, không có lỗi JavaScript**. Chạy lại ngày 24/12/2026 sau khi thêm thư báo trạng thái đơn cho khách: **93 / 93 đạt** (bước mới: ô email ở trang thanh toán không bắt buộc, nhập sai thì báo lỗi dưới ô; đặt hàng có email thì khách nhận thư Đã nhận đơn; chi tiết đơn ở trang quản trị hiện email, xác nhận đơn thì khách nhận thư). Chạy lại ngày 25/12/2026 sau khi thêm 50 món theo ảnh cửa hàng và danh mục Quần áo: **93 / 93 đạt** (số ô danh mục ở trang lọc 16 → 17, số mục trong menu Đồ dùng 11 → 12). Chạy lại cùng ngày sau khi ẩn 100 món bếp cũ và 26 sản phẩm mẫu: **93 / 93 đạt**. Chạy lại ngày 26/12/2026 sau khi sửa lỗi 30–37: **96 / 96 đạt, không có lỗi JavaScript** (bước mới: giá đổi sau khi mở trang thanh toán thì báo giá mới, không tạo đơn, bấm lại mới đặt; chuyển đơn chuyển khoản chưa nhận tiền sang Đang giao thì trang quản trị hỏi lại, bấm Hủy thì giữ nguyên). `npm run test:audit` cùng ngày: 0 lỗi. Sau khi sửa thêm lỗi 38–39 cùng ngày: **97 / 97 đạt** (bước mới: lần bấm trước đã tạo đơn mà khách đã sửa địa chỉ thì trang thanh toán báo mã đơn cũ kèm liên kết xem đơn, giỏ giữ nguyên, bấm lại mới tạo đơn mới). Hai lần chạy trước đó có bước lỗi. Lần thứ nhất hỏng hai bước Kho (bảng lô không hiện, rồi bước ghi hủy hỏng theo): đây là lỗi thật của trang quản trị (lỗi 40), không phải máy chậm. Lần thứ hai hỏng ở bước bộ lọc danh sách vì chụp ảnh quá 15 giây; em chưa tìm ra nguyên nhân lần này, và không gặp lại trong 10 lần chạy sau đó. `npm run test:audit` chạy lại: 0 lỗi.

Sau khi sửa lỗi 40–42 (cùng ngày 26/12/2026): **100 / 100 đạt ba lần chạy liên tiếp** trên cùng một bản mã, không có lỗi JavaScript hay request lỗi. Ba bước mới giữ phản hồi API trong trang tới khi bước kiểm thử thả ra (`holdApi` trong `scenarios.js`, giữ ở tầng `fetch`; không dùng chờ theo thời gian): bảng tồn kho về muộn sau khi đã sang tab Lô; lưu nhập kho về muộn sau khi đã đóng hộp thoại và sang tab Lô; lưu sản phẩm A về muộn sau khi đã mở sản phẩm B và đang gõ dở. Chạy với `admin.js` trước khi sửa: bước thứ nhất trượt với mã trước lỗi 40, hai bước sau trượt với mã trước lỗi 41 (tab Lô bị bảng tồn kho vẽ đè; biểu mẫu B bị thay bằng sản phẩm A). `npm run test:audit` chạy hai lần sau khi sửa lỗi 42: 0 lỗi, không có request lỗi. Các bước trang chi tiết, giỏ, thanh toán chuyển sang món thật `dp-144`, `dp-145`; bước lưu ý nhóm Sức khỏe bật tạm món mẫu `dp-116` vì cửa hàng chưa có hàng thật nhóm này; danh mục chưa có món đang bán không hiện ở menu (trang lọc còn 11 ô, menu Đồ dùng 7 mục trong 3 nhóm, trang chủ 7 ô danh mục). Trình duyệt kiểm thử mặc định giả lập máy bật "giảm chuyển động" để ảnh chụp ổn định; 6 bước riêng bật chuyển động để kiểm tra hiệu ứng (hiện dần khi cuộn, ảnh bay vào giỏ, nút dừng dải chữ, menu Đồ dùng bằng bàn phím, lưu ý nhóm Sức khỏe, tắt hiệu ứng khi giảm chuyển động). Các request lỗi ghi nhận được (400 khi thử mã giảm giá sai, 404 khi tra SĐT sai, 404 ở đường dẫn không tồn tại) đều là tình huống cố ý.

Ngày 29/12/2026, sau khi sửa lỗi 43–48: **102 / 102 đạt**, thêm hai bước: mã giảm giá bị sửa trong lúc khách ở trang thanh toán (255.000đ → 267.000đ, đặt lần hai thành công); thanh đầu trang giữ lại khi cuộn và không che đích của link `#` (1440, 1024, 390 px). `test:audit` 0 lỗi. Thêm nút tạo link đặt lại mật khẩu (cùng ngày): **103 / 103 đạt**. Ngày 01/01/2027, sau khi sửa lỗi 49–54, thêm năm bước: **108 / 108 đạt**, `test:audit` 0 lỗi; thử thêm bằng cách tắt hẳn MySQL thì trang sản phẩm, quản trị và tài khoản đều báo lý do. Cùng ngày, sau khi sửa lỗi 55–61, thêm bước bấm link qua bốn lần chuyển trang với hiệu ứng bật: **109 / 109 đạt**, `test:audit` 0 lỗi.

Các luồng đã chạy: tải sản phẩm từ API; lọc danh mục dựng từ CSDL; tìm "ca hoi" không dấu; mở chi tiết phụ kiện (không có bảng dinh dưỡng); thêm giỏ và áp mã DOCA10; mã sai báo lỗi; đặt hàng COD ở trang thanh toán rồi sang trang theo dõi; tra cứu với SĐT sai; khách tự hủy đơn; tab Đơn hàng đồng bộ trạng thái; trang thực đơn; trang chi tiết (mã đúng và sai); đăng ký rồi vào trang tài khoản; khách vào /admin/ bị chặn; gửi liên hệ; trang 404; đăng nhập quản trị; xác nhận đơn; sửa giá rồi trả lại; mở từng mục quản trị; nhật ký kho; báo cáo doanh thu tháng này khớp API, chọn ngày đảo ngược bị báo lỗi, hai nút tải CSV tạo đúng tên file và nội dung; đặt đơn xong có email báo đơn cho bếp, mở link trong thư thì trang quản trị lọc đúng đơn đó; quên mật khẩu từ trang đăng nhập, mở link trong thư (mã bị xóa khỏi thanh địa chỉ), nhập hai mật khẩu không khớp bị báo lỗi, đặt mật khẩu mới rồi đăng nhập lại được, mở lại link cũ thì báo link đã dùng; các trang ở khổ điện thoại 390px (kể cả trang báo cáo) không bị tràn ngang.

Ảnh chụp màn hình từ lần chạy này nằm trong `docs/images/` (dữ liệu trong ảnh là dữ liệu kiểm thử).

### 4.1. Rà soát toàn site (Phase 4, `npm run test:audit`)

Script `server/tests/e2e/audit.js` mở 25 trang (cửa hàng, tài khoản, thanh toán, theo dõi đơn, 6 mục quản trị) ở 3 khổ màn hình 1440, 1024 và 390 px, chụp toàn trang vào `server/tests/e2e/shots/audit/` để xem bằng mắt và tự kiểm tra:

- tràn ngang; vùng cuộn ngang ẩn thanh cuộn trên máy tính (chuột không tới được phần bị khuất);
- ảnh thiếu `alt`, ảnh lỗi, ảnh thiếu `width`/`height`;
- ô nhập, nút, liên kết không có tên cho trình đọc màn hình; id trùng; thứ tự tiêu đề;
- độ tương phản chữ theo WCAG AA (4,5:1, chữ lớn 3:1), tính cả nền trong suốt chồng lên nhau;
- vùng bấm trên điện thoại theo WCAG 2.2 (24 × 24 px, hoặc đủ khoảng cách với vùng bấm khác);
- `lang`, `title`, meta description cho trang công khai, `noindex` cho trang riêng tư;
- hiệu năng ở khổ điện thoại với mạng 4G chậm (150 ms, 1,6 Mbps) và CPU chậm 4 lần, cấu hình giống Lighthouse cho điện thoại: LCP, CLS, thời gian bị chặn (TBT), số request, dung lượng.

Không dùng Lighthouse vì máy chưa cài và phải tải thêm gói; các phép đo trên lấy cùng chỉ số từ Chrome (PerformanceObserver). Ngoài ra đã bấm Tab 25 lần trên 7 trang chính: phần tử nào nhận focus cũng có viền.

Kết quả ngày 16/12/2026: **0 lỗi** trên 23 trang × 3 khổ, không có lỗi console hay lỗi mạng. Lần chạy đầu có 192 dòng lỗi (gộp lại 10 vấn đề, xem mục 6, lỗi 10–19). Ngày 20/12/2026 thêm hai trang Quên mật khẩu và Đặt mật khẩu mới (25 trang): vẫn 0 lỗi.

Hiệu năng (390 px, 4G chậm, CPU × 4; ngưỡng "tốt": LCP ≤ 2,5 s, CLS ≤ 0,1, TBT ≤ 200 ms):

Cột "gzip" là lần đo sau khi máy chủ Node tự nén phản hồi (`server/src/middleware/compression.js`).

| Trang | LCP trước → sau → gzip | CLS trước → sau → gzip | TBT | Dung lượng trước → sau → gzip |
|---|---|---|---|---|
| Trang chủ | 4,24 s → 1,13 s → 0,83 s | 0,159 → 0,041 → 0,043 | 0 ms | 641 → 377 → 161 KB |
| Thực đơn | 5,02 s → 3,66 s → 2,46 s | 0,171 → 0,065 → 0,001 | 0 ms | 507 → 440 → 212 KB |
| Thực đơn, lọc Pate | 4,68 s → 3,28 s → 2,19 s | 0,146 → 0,065 → 0,001 | 0 ms | 507 → 440 → 212 KB |
| Chi tiết sản phẩm | 4,30 s → 2,76 s → 2,30 s | 0,731 → 0,026 → 0,026 | 0 ms | 377 → 380 → 146 KB |
| Khẩu phần | 0,72 s → 0,73 s | 0,124 → 0,015 | 1 ms | 621 → 341 KB |
| Hướng dẫn | 0,80 s → 0,82 s | 0,106 → 0 | 16 ms | 270 → 272 KB |
| Giới thiệu, Góc dinh dưỡng, Liên hệ | ≈ 1,0–1,3 s | ≤ 0,008 | ≤ 92 ms | 135–319 KB |

Còn lại:
- Sau khi Node tự nén gzip, `/api/products` còn 19,8 KB (chưa nén 172,6 KB), mọi trang đều đạt LCP ≤ 2,5 s và CLS ≤ 0,1. Trang Thực đơn sát ngưỡng (2,46 s). Ảnh sản phẩm lấy từ Unsplash nên tốc độ còn phụ thuộc máy chủ ngoài; khi có ảnh thật của cửa hàng nên lưu tại máy chủ.
- Khi bật gzip, dữ liệu về sớm hơn phông chữ, làm lộ lỗi 20 (CLS trang Thực đơn tăng lên 0,414). Đã sửa, xem mục 6.
- Giữ chỗ cho thanh đầu trang dùng chiều cao đo được (154 / 198 / 109 / 97 px theo khổ). Nếu thêm danh mục làm thanh danh mục dài ra, cần đo lại trong `layout.css`.

### 4.2. Đo lại ngày 25/12/2026, sau khi đổi sang hàng thật

Trang "Thực đơn" ở bảng trên nay là trang **Danh mục sản phẩm** (`collections.html`). Khi đổi sang 50 sản phẩm thật với ảnh chụp của cửa hàng (800 px), lần chạy đầu có 1 lỗi giao diện (lỗi 25) và 4 trang chậm hơn ngưỡng. Sau khi sửa (lỗi 25–28): **0 lỗi** trên 25 trang × 3 khổ, không có lỗi console hay lỗi mạng. Cùng cấu hình đo như trên.

| Trang | LCP trước → sau | CLS trước → sau | Dung lượng trước → sau |
|---|---|---|---|
| Trang chủ | 0,72 s → 0,72 s | 0,016 → 0,016 | 468 → 216 KB |
| Danh mục sản phẩm | 3,73 s → 2,61 s | 0,097 → 0,003 | 789 → 321 KB |
| Danh mục, lọc Pate | 3,58 s → 2,59 s | 0,097 → 0,004 | 443 → 204 KB |
| Chi tiết sản phẩm (pate) | 2,20 s → 0,69 s | 0,121 → 0,018 | 139 → 99 KB |
| Chi tiết sản phẩm (đồ dùng) | 3,19 s → 1,27 s | 0,102 → 0,013 | 347 → 163 KB |
| Giới thiệu | 2,75 s → 0,78 s | 0,037 → 0,037 | 94 → 95 KB |

Còn lại: trang Danh mục vượt ngưỡng LCP khoảng 0,1 s vì ảnh chỉ bắt đầu tải sau khi trang lấy xong danh sách sản phẩm từ `/api/products`. Muốn giảm thêm phải để máy chủ điền sẵn thẻ sản phẩm vào HTML; chưa làm vì đổi nhiều mà lợi ít.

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
| 10 | Chữ chú thích (vd "Đang cập nhật" ở chân trang) chỉ đạt tương phản 4,1:1 trên nền phụ | Màu `--c-ink-faint` `#6B746E` chỉ được kiểm trên nền chính | Đổi sang `#626B65` (≥ 4,68:1 trên mọi nền) | `test:audit` |
| 11 | Nhãn trạng thái ở trang theo dõi đơn: chữ cam trên nền cam nhạt 3,46:1, mọi trạng thái cùng một màu, bị xuống 2 dòng trên điện thoại | CSS cũ trước Phase 3 | Dùng màu theo docs/08 mục 3.5 cho từng trạng thái, giữ một dòng | `test:audit`, ảnh 390 px |
| 12 | Ô tìm kiếm, ô lọc danh mục, các ô trong bảng quy cách / kho / tài khoản ở trang quản trị không có tên cho trình đọc màn hình | Chỉ có placeholder | Thêm `aria-label` | `test:audit` |
| 13 | Mọi trang bị đẩy xuống 97–154 px khi tải chậm (CLS 0,106) | Thanh đầu trang do JS dựng sau khi nội dung đã hiện | Giữ sẵn chiều cao cho `#app-header` khi còn trống | CLS đo lại |
| 14 | Trang chi tiết: CLS 0,731, LCP 4,3 s | Ảnh và tên chỉ hiện sau khi tải xong cả danh mục | Máy chủ điền sẵn ảnh, tên, danh mục, SKU, mô tả vào HTML | TC-70, TC-71, đo lại |
| 15 | Trang chủ tải ảnh nền 1920 px cả trên điện thoại; thẻ sản phẩm luôn tải ảnh 720 px | Chưa có `srcset` | `srcset` theo tham số `w=` của Unsplash, `preconnect`; ảnh lỗi vẫn về ảnh dự phòng | LCP trang chủ 4,2 s → 1,1 s |
| 16 | Ở khổ 961–1180 px không bấm được mục "Đồ chơi & phụ kiện" bằng chuột | Thanh danh mục cuộn ngang nhưng ẩn thanh cuộn | Cho xuống hàng ở khổ này; script rà soát thêm quy tắc phát hiện lỗi loại này | Đo 961–1440 px: mục cuối luôn thấy |
| 17 | Trang thực đơn có bộ lọc trên URL: lưới bị đẩy xuống 52 px | Hàng "đang lọc" hiện sau khi dữ liệu về | Giữ chỗ cho hàng này ngay khi URL có bộ lọc | CLS 0,146 → 0,065 |
| 18 | Tiêu đề nhảy cấp (h1 → h3/h4) ở Góc dinh dưỡng, theo dõi đơn, thực đơn, quản trị | Chọn thẻ theo cỡ chữ | Đổi cấp thẻ, giữ nguyên cỡ chữ bằng CSS | `test:audit` |
| 19 | Ảnh ở trang Giới thiệu thiếu `width`/`height` | | Thêm kích thước | `test:audit` |
| 20 | Trang thực đơn trên điện thoại: lưới bị đẩy xuống 34 px rồi kéo lên lại (CLS 0,414), lộ ra sau khi bật gzip | Khi phông dự phòng còn hiện, tiêu đề rộng 251 px thay vì 227 px; số "106" về làm dòng "106 sản phẩm" xuống hàng, phông chính tải xong lại lên | Dưới 640 px, số sản phẩm luôn nằm dưới tiêu đề; chiều cao bằng nhau với cả hai phông (65,6 px) | CLS 0,414 → 0,001 |
| 21 | Mục Khách hàng ở trang quản trị không tải được khi MariaDB bật `ONLY_FULL_GROUP_BY` | `GROUP BY u.id` nhưng lấy thêm tên, email, số điện thoại | Liệt kê đủ các cột trong `GROUP BY` (TiDB thật không báo lỗi vì nhận ra khóa chính) | `npm test`, `test:e2e` ở chế độ chặt |
| 22 | Trang sản phẩm trên điện thoại: cuộn nhảy một lần qua nút "Thêm vào giỏ" thì thanh mua cố định không hiện | IntersectionObserver chỉ báo khi phần tử đổi trạng thái giao với màn hình; đi thẳng từ dưới màn hình lên trên màn hình thì không lần nào "giao" | Đo vị trí nút mỗi lần cuộn (gộp theo khung hình) | `test:e2e` bước điện thoại |
| 23 | `npm run db:seed` trên CSDL đã có từ trước báo `Unknown column 'group_name'` | Cột mới chỉ được thêm khi máy chủ khởi động (`migrate.js`), lệnh nạp dữ liệu chạy riêng nên chưa có cột | Lệnh nạp dữ liệu gọi `migrate` trước khi ghi | Chạy lại `db:seed` trên CSDL cũ: 126 sản phẩm |
| 24 | Trên bản demo Render, gửi kèm `X-Forwarded-For` giả (mỗi lần một giá trị) là né được mọi giới hạn tần suất: 33 lần thử mã giảm giá không lần nào bị chặn | `trust proxy` đặt cứng là 1 nên Express lấy IP cuối danh sách. Render đặt IP thật ở đầu và giữ nguyên phần khách tự gửi, nên IP cuối do khách đặt. Chạy trên máy cũng tin header dù không có proxy | Biến `TRUST_PROXY`: trống trên máy thì không tin header, sau Nginx đặt `1`. Lần sửa đầu dùng IP đầu danh sách trên Render nhưng thử lại trên link vẫn né được: khách tự gửi header thì Render chuyển nguyên giá trị, không thêm IP thật. Lần sửa hai: trên Render (biến `RENDER=true`) đếm theo `CF-Connecting-IP` do Cloudflare đặt (biến `CLIENT_IP_HEADER`) | security.test.js; trên máy: 12 lần đăng nhập sai với header giả thì lần 11, 12 bị 429; giả lập Render: `X-Forwarded-For` giả đổi 32 lần thì lần 31, 32 bị 429 |
| 25 | Trang Báo cáo ở trang quản trị, khổ 1024 px: tràn ngang 37 px | Lưới hai cột `2fr 1fr` không co nhỏ hơn bảng "Theo danh mục" bên trong | Đổi thành `minmax(0, 2fr) minmax(0, 1fr)`, bảng cuộn ngang trong khung riêng | `test:audit` |
| 26 | Trang Danh mục trên điện thoại chậm (LCP 3,7 s, tải 789 KB) | Thẻ sản phẩm rộng khoảng 200 px nhưng tải ảnh gốc 800 px | Tạo thêm bản 400 px (`public/assets/products/400/`), thẻ sản phẩm và ảnh chính trang chi tiết dùng `srcset` để trình duyệt chọn bản vừa khung; 2 thẻ đầu có `fetchpriority="high"` | `test:audit`, TC-70 |
| 27 | Trang Danh mục và Chi tiết bị đẩy xuống 10 px khi vừa tải (CLS 0,10–0,12) | Nút "Quay lại" được chèn bằng JS vào dòng đường dẫn, nút cao 32 px trong dòng chữ 22 px | Đặt sẵn chiều cao dòng đường dẫn bằng chiều cao nút (`.crumbs[data-back-fallback]`) | `test:audit` |
| 28 | Trang Giới thiệu: tiêu đề chính hiện chậm (LCP 2,75 s) | Hiệu ứng mở trang làm tiêu đề mờ từ 0, trình duyệt chỉ tính là đã hiện khi hết hiệu ứng | Tiêu đề chính chỉ trượt lên, không mờ dần | `test:audit` |
| 29 | iPhone, mở liên kết từ Zalo: banner video ở trang chủ tự bật ra toàn màn hình mỗi lần lướt hoặc chạm, lặp lại liên tục | Trình duyệt có sẵn trong Zalo trên iPhone không cho phát video ngay trong trang dù đã có `playsinline`; chạm lên video, hoặc lệnh phát lại khi banner quay vào màn hình, mở trình phát toàn màn hình của iOS | Video không nhận chạm (`pointer-events: none`), thêm `webkit-playsinline`, `disablepictureinpicture`, `disableremoteplayback`; gặp `webkitbeginfullscreen` thì thoát ra, dừng hẳn và giữ ảnh tĩnh; trình duyệt có sẵn của Zalo, Facebook, Instagram trên iPhone/iPad chỉ hiện ảnh tĩnh (`hero-video.js`) | Giả lập trình duyệt Zalo trên iPhone và sự kiện toàn màn hình, trên máy và trên bản Render; thử lại trên iPhone thật qua Zalo: hết lỗi |
| 30 | Khách hủy đúng lúc nhân viên xác nhận thì cả hai cùng thành công | `routes/orders.js` kiểm tra "Chờ xác nhận" trước khi `changeStatus` khóa dòng đơn | `changeStatus` nhận `onlyFrom` và kiểm tra sau `SELECT ... FOR UPDATE`; nhân viên vẫn hủy được đơn đã xác nhận | TC-98 (với mã cũ: cả hai 200) |
| 31 | Gửi thẳng `subscription: true` cho phụ kiện thì được giảm 10% | Máy chủ không kiểm tra nhóm hàng như giao diện | Chỉ nhận giao định kỳ khi `categories.is_food = 1`, sai thì 400 | TC-99 |
| 32 | Đặt bằng +84908... rồi tra bằng 0908... báo không tìm thấy | Số lưu đúng như khách nhập | `normalizePhone` đổi +84 thành 0; khi tra cứu chuẩn hóa cả số đã lưu, nên đơn cũ còn +84 vẫn tra được | TC-100, validate.test.js |
| 33 | Lỗi CSDL khi đọc phiên đăng nhập làm khách bị đăng xuất | `middleware/auth.js` bắt chung mọi lỗi rồi xóa cookie | Tách bước kiểm tra token; lỗi CSDL chuyển cho bộ xử lý lỗi (500), chỉ xóa cookie khi token sai, hết hạn hoặc tài khoản không hợp lệ | TC-101 |
| 34 | Đơn chuyển khoản chưa nhận tiền chuyển sang Đang giao không có cảnh báo | Chưa có bước kiểm tra | API đổi trạng thái (từng đơn và hàng loạt) trả 409 `UNPAID_TRANSFER`, trang quản trị hỏi lại rồi gửi `confirmUnpaid`; không chặn hẳn vì giao trước khi nhận tiền là quyết định của cửa hàng | TC-102, bước trình duyệt |
| 35 | Bấm đặt hàng hai lần tạo hai đơn | Không có khóa chống gửi trùng | Trình duyệt sinh `requestKey` cho mỗi lần đặt (giữ nguyên khi gửi lại), cột `orders.request_key` duy nhất (schema.sql, migrate.js); gửi trùng trả lại đơn đã có, không gửi thư lần nữa | TC-103 |
| 36 | Địa chỉ ghép dài quá 255 ký tự và dữ liệu gửi lên quá 100 KB trả 500 | Cột `address` VARCHAR(255) trong khi ba ô cộng lại có thể dài hơn; lỗi `entity.too.large` không được xử lý riêng | Kiểm tra độ dài địa chỉ ghép (400); trả 413 cho dữ liệu quá lớn | TC-104 |
| 37 | Giá đổi sau khi khách mở trang thì đơn tạo theo giá mới mà khách không biết | Máy chủ không biết khách đang thấy giá nào | Trình duyệt gửi `expectedUnitPrice`; khác giá hiện tại thì 409 `PRICE_CHANGED` kèm giá mới, giỏ cập nhật giá, khách bấm đặt lần nữa; tiền vẫn do máy chủ tính | TC-105, bước trình duyệt |
| 38 | Gửi lại cùng `requestKey` sau khi khách đã sửa địa chỉ hoặc thêm món (đơn trước đã tạo nhưng phản hồi bị mất): máy chủ trả 200 kèm đơn cũ, trình duyệt xóa giỏ, khách tưởng thay đổi đã được nhận | Bản sửa lỗi 35 chỉ so khóa, không so nội dung | Lưu `orders.request_hash` (SHA-256 của người nhận, SĐT, email, địa chỉ, ghi chú, cách giao, cách thanh toán, mã giảm giá, các dòng hàng). Cùng khóa, cùng nội dung: 200 như trước. Cùng khóa, khác nội dung: 409 `ORDER_ALREADY_PLACED` chỉ kèm mã đơn trước; trang thanh toán giữ giỏ, bỏ khóa cũ, báo mã đơn kèm liên kết trang theo dõi (xem chi tiết vẫn cần SĐT) | TC-106, bước trình duyệt |
| 39 | Hai yêu cầu giống hệt cùng khóa gửi cùng lúc khi kho còn 1 (hoặc mã giảm giá còn 1 lượt): một 201, một 409 "chỉ còn 0 sản phẩm" dù đơn đã tạo | Yêu cầu sau qua bước tìm theo khóa trước khi đơn đầu commit, rồi chờ khóa kho và gặp hết hàng nên không tới lỗi trùng khóa | Ghi dòng đơn kèm khóa ngay đầu giao dịch (tiền cập nhật sau khi tính); yêu cầu sau chờ ở khóa duy nhất, lần đầu commit thì nhận `ER_DUP_ENTRY` rồi trả lại đúng đơn đó. Cùng đợt: đọc `categories.is_food` bằng câu riêng không khóa, để các đơn cùng danh mục không chờ nhau | TC-107, TC-108 (với mã trước khi sửa: 409 hết hàng, 400 "hết lượt") |
| 40 | Kho: nhập kho xong bấm ngay sang tab "Lô & hạn dùng" thì đôi khi tab Lô hiện bảng tồn kho, bảng lô không bao giờ hiện (làm hỏng hai bước kiểm thử Kho ở một lần chạy) | Chỉ khi chuyển mục mới bỏ qua kết quả tải cũ; chuyển tab, đổi bộ lọc hay mở hộp thoại khác trong cùng mục thì phản hồi tải trước về sau vẫn ghi vào vùng hiển thị | `admin.js` thêm `latest(slot, promise)`: mỗi vùng (nội dung chính, danh sách đơn, bảng lãi gộp, hộp thoại) chỉ nhận kết quả của lần tải gần nhất; đóng hộp thoại thì nội dung đang tải cho nó bị bỏ | Bước trình duyệt giữ phản hồi `/api/admin/inventory` (trượt với mã cũ) |
| 41 | Lưu về muộn sau khi người dùng đã chuyển chỗ: nhập kho xong đóng hộp thoại, sang tab Lô thì bảng tồn kho vẽ đè; lưu sản phẩm A, mở sản phẩm B gõ dở thì biểu mẫu B bị thay bằng A | Phần xử lý sau khi lưu luôn đóng hộp thoại và vẽ lại một màn hình cố định, không biết người dùng đã chuyển đi | Hàm dùng chung `here()` ghi lại mục và phiên hộp thoại lúc bấm lưu; `afterSave()` chỉ đóng hộp thoại / vẽ lại khi còn ở đúng chỗ, thông báo kết quả lưu vẫn hiện. Áp dụng cho mọi chỗ lưu ở trang quản trị (đối soát, đơn, sản phẩm, quy cách, kho, giá vốn, ghi hủy, danh mục, mã giảm giá, tài khoản, liên hệ, đại lý); kho tải lại đúng tab đang mở | Hai bước trình duyệt giữ POST nhập kho và PUT sản phẩm (trượt với mã cũ) |
| 42 | `test:audit` thỉnh thoảng thoát mã 1 vì hai request 401 (`/api/orders/me`, `/api/account/addresses`) lúc chuyển sang đăng nhập quản trị | Lỗi của script kiểm thử: mở trang đăng nhập khi còn phiên khách thì trang tự chuyển sang trang tài khoản, script đăng xuất giữa lúc trang đó đang tải | Đăng xuất trước rồi mới mở trang đăng nhập (`audit.js`) | `test:audit` hai lần liên tiếp: 0 lỗi |
| 43 | Ghi hoàn tiền được cho đơn chưa thu tiền: đối soát và lãi gộp bị trừ khoản không có thật; giao xong đơn thành Đã thanh toán mà vẫn còn số tiền hoàn | API không kiểm tra tình trạng thanh toán hiện tại; bước giao xong đơn COD luôn ghi Đã thanh toán | Chỉ ghi hoàn khi đơn Đã thanh toán (hoặc sửa lần hoàn đã ghi), kiểm tra và ghi trong một giao dịch có khóa dòng; giao xong chỉ chuyển đơn đang Chưa thanh toán; trang quản trị ẩn lựa chọn hoàn tiền và ghi rõ lý do | TC-109 |
| 44 | Quản trị sửa mã giảm giá khi khách đang ở trang thanh toán thì đơn tạo với tổng khác số khách thấy (187.000đ thành 196.000đ), không báo | Máy chủ chỉ so giá từng món, không so tổng | Trình duyệt gửi `expectedTotal`; khác tổng máy chủ tính thì 409 `TOTAL_CHANGED`, trang cập nhật tổng, khách bấm đặt lần nữa; tiền vẫn do máy chủ tính | TC-110, bước trình duyệt |
| 45 | Nhân viên suy ra được giá vốn từ Kho hàng › Hàng hủy | API trả giá trị hủy theo giá vốn cho mọi vai trò | Nhân viên nhận giá trị theo giá bán, quản trị viên vẫn theo giá vốn | TC-111 |
| 46 | Hủy lô trả 500 (`ER_LOCK_DEADLOCK`) khi có đơn mua cùng món đúng lúc đó; kho không sai | Hủy lô khóa lô trước, quy cách sau; đặt hàng khóa ngược lại | `disposeBatch` khóa quy cách trước, lô sau | TC-112 |
| 47 | Món thuộc danh mục đã ẩn vẫn đặt được | Lúc tạo đơn chỉ xét quy cách và sản phẩm | Xét thêm `categories.is_active` | TC-113 |
| 48 | Thanh đầu trang trôi mất khi cuộn | Thanh `sticky` nằm trong `#app-header` chỉ cao bằng chính nó | `#app-header { display: contents; }`; đo chiều cao thanh vào `--header-h` để đích của link `#`, ảnh sản phẩm và khung khẩu phần không bị thanh che | Bước trình duyệt |
| 49 | Tìm "ca hoi" trong Súp thưởng cho mèo không ra món có vị cá hồi | Chuỗi được tìm không có tên quy cách | Thêm tên các quy cách vào chuỗi tìm | Bước trình duyệt |
| 50 | Tắt CSDL: trang sản phẩm chỉ hiện một dòng JSON; quản trị, tài khoản nhảy sang trang đăng nhập, không nói lý do | Lỗi máy chủ luôn trả JSON; lỗi khi hỏi phiên đăng nhập bị coi là chưa đăng nhập | Mở trang thì trả `500.html`; `auth.js` ghi lại lỗi, trang báo lý do và nút tải lại | TC-116, bước trình duyệt |
| 51 | Trang chi tiết đồ dùng có tiêu đề "Cách dùng và bảo quản" đứng một mình | Chỉ ẩn danh sách, không ẩn tiêu đề | Ẩn cả khối khi không có nội dung | Bước trình duyệt |
| 52 | Trang chủ và Giới thiệu ghi có chuyển khoản khi chưa có tài khoản nhận tiền | Câu chữ cố định trong HTML | Phần "hoặc chuyển khoản" chỉ hiện khi có `BANK_*` | Bước trình duyệt |
| 53 | Quản trị ở 390px, trang ít dòng thì thanh đầu trang cao 316px | Lưới chia đều chiều cao thừa cho hai hàng | `grid-template-rows: auto 1fr` (còn 97px) | Bước trình duyệt |
| 54 | Đơn COD đã hủy vẫn đánh dấu "Đã thanh toán" được | API không xét trạng thái đơn | Từ chối 409; trang quản trị bỏ lựa chọn này. Đơn chuyển khoản đã hủy vẫn ghi được để hoàn tiền | TC-115, bước trình duyệt |
| 55 | Gửi đơn VietQR qua API khi cửa hàng chưa có tài khoản nhận tiền thì vẫn tạo đơn, khách không có mã QR để trả | Máy chủ chỉ xét tên cách thanh toán | Từ chối 400 khi thiếu `BANK_ID` hoặc `BANK_ACCOUNT_NO` | TC-117 |
| 56 | Một số request hỏng trả 500 thay vì 4xx | Lỗi 4xx của Express và body-parser bị gộp vào lỗi máy chủ; chưa kiểm kiểu dữ liệu của dòng hàng, quy cách, danh mục | Trả 415 hoặc 400 | TC-118 |
| 57 | Đổi vai trò qua API mà không gửi `isActive` thì tài khoản bị khóa | Thiếu giá trị bị hiểu là khóa | Thiếu thì giữ nguyên | TC-119 |
| 58 | Cập nhật tin nhắn không tồn tại vẫn báo thành công | Không xét số dòng bị ảnh hưởng | Trả 404 | TC-119 |
| 59 | Tìm đơn với `%` hoặc `_` ra tất cả đơn | Hai ký tự này là ký tự đại diện của `LIKE` | Thoát ký tự trước khi tìm | TC-120 |
| 60 | Gửi object vào ô chữ qua API thì lưu thành "[object Object]" | Mọi giá trị bị đổi thẳng sang chuỗi | Chỉ nhận chuỗi hoặc số | TC-121, validate.test.js |
| 61 | Chuyển trang bằng link thì Console có `InvalidStateError: … ViewTransition opt-in disabled`, nhiều lần mất hiệu ứng | `@view-transition` nằm trong `motion.css`; Chrome vẽ trang mới lần đầu khi chưa áp dụng xong file này. Đo 20 lần chuyển trang: 19 lỗi | Đặt khai báo trong `<head>` từng trang; đo lại 20 lần: 0 lỗi | Bước trình duyệt, view-transition.test.js |
| [ ] | | | | |

## 7. Đối chiếu yêu cầu chức năng với kiểm thử

Bảng dưới đối chiếu từng yêu cầu chức năng (F01–F17, xem báo cáo Bảng 2.2 hoặc docs/01) với các kiểm thử tự động đang có, cập nhật ngày 01/01/2027. Mã TC là kiểm thử API trong `server/tests/api/api.test.js` (mục 3); tên tệp `.test.js` là kiểm thử đơn vị trong `server/tests/unit` (mục 2); cột cuối là các bước trong kịch bản trình duyệt `server/tests/e2e/scenarios.js` (mục 4). Bảng này trước đây là Bảng 3.8 của báo cáo thực tập, được chuyển sang đây ngày 27/12/2026 để báo cáo gọn hơn.

| Mã | Kiểm thử API và kiểm thử đơn vị | Kịch bản trình duyệt |
|---|---|---|
| F01 | TC-01 | Tìm không dấu từ ô tìm kiếm; bộ lọc đọc từ URL; lọc khoảng giá; xem thêm 24 món |
| F02 | TC-02, TC-70, TC-71; delivery.test.js | Trang chi tiết: ngày nhận dự kiến, chọn quy cách, mã sai báo không tìm thấy |
| F03 | TC-30, TC-31; pricing.test.js | Thêm vào giỏ, áp mã DOCA10, mã không tồn tại; ngăn kéo giỏ hàng |
| F04 | TC-20, TC-21, TC-21b, TC-22, TC-97, TC-99, TC-103 đến TC-108, TC-110, TC-113, TC-117, TC-121; pricing.test.js, validate.test.js | Đặt hàng COD; cách giao, VietQR, hỏa tốc chỉ trong TP.HCM; báo lỗi số điện thoại, email; giá hoặc mã giảm giá đổi sau khi mở trang thì báo số tiền mới; lần bấm trước đã tạo đơn mà khách đã sửa thông tin thì báo mã đơn cũ, giữ giỏ |
| F05 | TC-40, TC-41, TC-98, TC-100 | Tra cứu với số điện thoại sai; khách tự hủy đơn |
| F06 | TC-96; customer-mail.test.js | Chưa có |
| F07 | TC-10, TC-11, TC-12, TC-82, TC-83, TC-84, TC-101, TC-114; validate.test.js | Đăng ký; quên mật khẩu, đặt mật khẩu mới, link đã dùng; quản trị viên tạo link cho khách |
| F08 | TC-42, TC-43, TC-44, TC-45 | Sổ địa chỉ; điền sẵn địa chỉ khi thanh toán; đơn vừa đặt có trong tài khoản |
| F09 | TC-61, TC-85, TC-121 | Gửi liên hệ; đăng ký đại lý |
| F10 | TC-51, TC-60, TC-81, TC-87, TC-88, TC-89, TC-102, TC-115, TC-120; notify.test.js | Xác nhận đơn; báo đơn mới; xác nhận hàng loạt; in phiếu giao; hỏi lại khi chuyển đơn chuyển khoản chưa nhận tiền sang Đang giao |
| F11 | TC-53, TC-54, TC-58, TC-118 | Sửa giá một quy cách; nhập giá gốc; lưu sản phẩm về muộn không thay biểu mẫu sản phẩm khác đang mở |
| F12 | TC-52, TC-90, TC-91, TC-92, TC-112; stock.test.js | Nhập lô có hạn dùng; ghi hủy theo lô; nhật ký kho; tải hoặc lưu về muộn không vẽ đè tab đang mở |
| F13 | TC-86, TC-119 (cập nhật tin nhắn liên hệ). Chưa có kiểm thử API cho danh sách Khách hàng | Mở mục Khách hàng, Liên hệ, Đăng ký đại lý có dữ liệu; cập nhật trạng thái đơn đại lý |
| F14 | TC-57, TC-75, TC-76, TC-77, TC-78; reports.test.js | Báo cáo doanh thu khớp API; chọn sai khoảng ngày; tải CSV |
| F15 | TC-93, TC-94, TC-95, TC-109, TC-111; stock.test.js | Đặt giá vốn; đối soát tiền COD; ghi hoàn tiền; báo cáo lãi gộp |
| F16 | TC-54b, TC-55 | Mở mục Danh mục, Mã giảm giá có dữ liệu |
| F17 | TC-50, TC-55, TC-56, TC-119 | Khách hàng vào trang quản trị bị chặn; mở mục Tài khoản có dữ liệu |
