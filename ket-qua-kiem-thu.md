# Kết quả kiểm thử website DOCA PET

Ngày kiểm thử: 29/12/2026, từ sáng đến 11:03 (giờ Việt Nam)

**Cập nhật sau kiểm thử (29/12/2026):** L1, L2, L3, L4, L5, L7 đã sửa trên nhánh `sua-loi-con-lai`. Chạy lại sau khi sửa: đơn vị 56/56, API 75/75, E2E 102/102, audit 0 lỗi. Ngày 01/01/2027 sửa thêm L6, L13, L15, L16, L17 và chặn đánh dấu Đã thanh toán cho đơn COD đã hủy (nghi vấn 2); chạy lại: đơn vị 56/56, API 78/78, E2E 108/108, audit 0 lỗi. Cùng ngày sửa nốt L8, L9, L10, L11, L12, L14, L18; chạy lại: đơn vị 58/58, API 83/83, E2E 109/109, audit 0 lỗi. Cả 18 lỗi trong danh sách đều đã sửa. Phần còn lại của báo cáo giữ nguyên kết quả lúc kiểm thử, trước khi sửa.

## 1. Kết luận

Website demo và bảo vệ được: khách tìm món, đặt đơn, theo dõi, hủy đơn đều chạy đúng ở máy tính và điện thoại, và số tiền khớp giữa màn hình, CSDL và trang quản trị trong mọi tình huống thường gặp. Có 3 lỗi nên sửa trước: ghi hoàn tiền được cho đơn chưa thu tiền (L1), đơn được tạo với tổng tiền khác số khách thấy khi mã giảm giá vừa bị sửa (L2), nhân viên xem được giá vốn ở mục Hàng hủy (L3). Không có lỗi mức Cao; còn 4 lỗi Trung bình và 11 lỗi Thấp. Kho không lần nào sai, kể cả khi nhiều đơn vào cùng lúc. Bản được kiểm thử có các sửa đổi **chưa commit**, còn bản trên `main` (`785275a`) vẫn thiếu các sửa đổi đó, nên cần chọn bản dùng để demo.

## 2. Môi trường

| Mục | Giá trị |
|---|---|
| Mã nguồn chính | Nhánh `sua-loi-con-lai`, commit `f7ede40` cộng các thay đổi chưa commit trong thư mục làm việc |
| Mã nguồn đối chiếu | Commit `785275a` (đầu `origin/main`) |
| Hệ điều hành | Windows 10 Home 10.0.19045 |
| Node.js, npm | 25.1, 11.6.2 |
| CSDL | MariaDB 10.4.32 của XAMPP, cổng 3307 |
| Trình duyệt | Chrome 159.0.8154.113 (chạy ẩn, và chạy có cửa sổ cho các bước ở mục 3.2) |

Cách làm:

- Mọi lệnh chạy trên bản sao của dự án ở thư mục tạm, với CSDL riêng tên `doca_pet_kt*`. Không gửi request tới Render hay TiDB. Không gửi email: `SMTP_HOST` để trống.
- Khi thử chức năng, mỗi request được gán một địa chỉ IP giả qua `CLIENT_IP_HEADER` để không bị chặn vì gửi quá nhiều. Giới hạn số lần gửi được thử riêng trên máy chủ cấu hình mặc định.
- Thao tác giao diện do script điều khiển Chrome: chuột và phím là sự kiện thật của trình duyệt. Một số biểu mẫu quản trị được gửi bằng lệnh thay cho bấm nút Lưu.
- Ảnh chụp và log để ở thư mục tạm, không lưu vào dự án; số liệu cần thiết đã chép vào các bảng.
- Bước nào hỏng do script viết sai thì sửa script rồi chạy lại; bảng dưới ghi kết quả của lần chạy đúng.

## 3. Kết quả tự động

### 3.1. So với mốc

Mốc: commit `785275a`, Linux, Node 22, MariaDB 10.11.

| Bộ kiểm thử | Mốc | `785275a` trên máy này | Bản đang làm việc |
|---|---|---|---|
| Đơn vị + API | 114/114 | 114/114 (56 + 58) | 126/126 (56 + 70) |
| E2E | 91/94 | Lần 1: 93/94. Lần 2: 94/94 | 100/100 |
| Lỗi console khi chạy E2E | Không | Không | Không |
| Audit | 0 lỗi | Không chạy | 0 lỗi, không lỗi console |
| `npm audit --omit=dev` | – | Không chạy | 0 lỗ hổng |

Lần 1 của `785275a` trượt bước "Quay lại: mở thẳng trang món thì về danh mục của món" (nhận `/collections.html`, thiếu `?category=`). Lần đó chạy cùng lúc với bốn trình duyệt kiểm thử khác. Chạy lại một mình thì đạt, nên nhiều khả năng do máy tải nặng.

### 3.2. Ba bước E2E trượt ở mốc

Cả ba bước đều đạt khi chạy tự động, và đạt khi thử lại trong Chrome có cửa sổ, không giả lập "giảm chuyển động". Kết luận: **ba bước này không phải lỗi của website**.

| Bước | Kết quả trong Chrome có cửa sổ |
|---|---|
| Thanh tiến độ cuộn | Đạt. Lăn chuột tới 0, 1200, 2400, 3600px thì thanh dài 0%, 23%, 46%, 70% |
| Ảnh bay vào giỏ | Đạt. Ghi được 18 khung hình trong khoảng 0,6 giây, sau đó ngăn kéo mở với 1 dòng. Khi đã cuộn xuống thì ảnh bay ra ngoài màn hình, xem L7 |
| Menu "Đồ dùng & chăm sóc" bằng bàn phím | Đạt. Tab tới nút, Enter mở, Tab vào 7 mục, Esc đóng và trả focus về nút |

### 3.3. Tốc độ (audit, 390px, 4G chậm, CPU chậm 4 lần)

Ngưỡng tốt: LCP ≤ 2500ms, TBT ≤ 200ms. Ba trang vượt ngưỡng một chút: trang chủ TBT 322ms, danh sách sản phẩm LCP 2656ms, danh mục pate LCP 2556ms. Các trang còn lại đạt. Đây là số đo giả lập, không tính là lỗi.

## 4. Kết quả chức năng

### B1. Khách hàng (chạy ở cả 1440px và 390px, kết quả hai cỡ như nhau)

| Mã | Tình huống | Mong đợi | Thực tế và bằng chứng | Kết quả |
|---|---|---|---|---|
| B1-01 | Trang chủ, bấm một danh mục | Mở đúng danh mục | 7 danh mục, 8 món gợi ý; mở `?category=pate` có 5 món | Đạt |
| B1-02 | Video trang chủ | Dừng, phát lại, tự dừng khi cuộn đi | Đúng cả ba; máy bật "giảm chuyển động" thì video không tự phát | Đạt |
| B1-03 | Lọc chó, mèo, nhóm; sắp xếp giá | Khớp CSDL | Chó 30/30, mèo 42/42, hạt khô 15/15, bát và nệm 9/9; giá tăng, giảm đúng | Đạt |
| UI-02 | Cho mèo + Súp thưởng, tìm "ca hoi" | Ra món vị cá hồi | 0 món, dù "Xốt Thịt Thật Mumargin" có vị cá hồi | **Lỗi** L6 |
| B1-04 | Tìm không ra, bấm xóa lọc | Khung trống, rồi đủ món | Có câu báo; trở lại 55 món | Đạt |
| B1-05 | Tải lại trang, bấm Back | Giữ bộ lọc | Giữ `?category=pate`, 5 món | Đạt |
| B1-06 | Đổi quy cách | Giá đổi | 200.000đ → 240.000đ | Đạt |
| UI-03 | Quy cách hết hàng | Nút khóa | Nút khóa, ghi "Hết hàng" (tài liệu ghi chữ khác, xem mục 7) | Đạt |
| B1-07 | Mã sản phẩm sai | Trang báo không tìm thấy | HTTP 404, có thông báo | Đạt |
| UI-04 | Thêm quá số còn lại | Báo "Chỉ còn 2" | Báo đúng ở trang món và ngăn kéo; giỏ giữ 2 | Đạt |
| B1-08 | Giỏ: tăng, giảm, xóa, hoàn tác, tải lại | Đúng, giữ giỏ | Đúng | Đạt |
| B1-09 | Giao định kỳ | Đồ ăn có, đồ dùng không | 65.000đ → 59.000đ; đồ dùng không có lựa chọn | Đạt |
| B1-10 | Hai tab cùng mở | Số giỏ cập nhật | Tab 1 đổi theo tab 2 | Đạt |
| B1-11 | Thanh toán bỏ trống; SĐT, email sai | Báo từng ô, không tạo đơn | Đủ câu báo, 0 đơn mới, con trỏ về ô họ tên | Đạt |
| B1-12 | Chọn Hà Nội rồi về TP.HCM | Khóa, mở lại hỏa tốc | Đúng | Đạt |
| B1-13 | Bấm Đặt hàng hai lần liền | 1 đơn | 1 đơn trong CSDL | Đạt |
| UI-05 | BEPMOI khi giỏ 249.000đ | Từ chối | "Mã chỉ áp dụng cho đơn từ 250.000đ." | Đạt |
| UI-06 | Đặt COD | Sang trang theo dõi, có mã đơn | Có mã, giỏ về 0 | Đạt |
| UI-07 | VietQR khi chưa cấu hình ngân hàng | Không có lựa chọn | Chỉ có COD | Đạt |
| UI-08 | Tra cứu với SĐT sai | Không tìm thấy | Đúng câu báo | Đạt |
| UI-09 | Tra cứu bằng mã chữ thường, hủy đơn | Đã hủy, nút hủy mất | Có hỏi lại; trạng thái "Đã hủy" | Đạt |
| B1-14 | Đơn đã xác nhận | Không có nút hủy | Nút ẩn; gọi API trả 409 | Đạt |
| UI-10 | Đăng ký, sửa hồ sơ, đổi mật khẩu, đăng nhập lại | Báo rõ từng bước | Mật khẩu cũ bị từ chối, mật khẩu mới vào được | Đạt |
| B1-15 | Quên mật khẩu khi chưa có email | Báo rõ | HTTP 503, hướng dẫn liên hệ cửa hàng | Đạt |
| B1-16 | Mọi liên kết đầu trang, menu, chân trang | Không link hỏng | 104 link nội bộ, 0 hỏng, không tràn ngang | Đạt |
| B1-17 | Gửi Liên hệ và Đăng ký đại lý | Lưu CSDL | Có dòng trong CSDL, có câu xác nhận | Đạt |
| B1-35 | Sổ địa chỉ | Tối đa 10, luôn 1 mặc định | Thêm lần 11 bị 409; 6 lượt thêm cùng lúc vẫn dừng ở 10 | Đạt |
| UI-01 | Máy chủ web tắt | Có thông báo | "Không kết nối được máy chủ…", có nút tải lại | Đạt |
| UI-14 | Đường dẫn không có | Trang 404 có nút quay về | HTTP 404, hai nút đúng | Đạt |

### B2. Tiền

Các dòng "giao diện" so ba nơi: trang thanh toán, bảng `orders`, chi tiết đơn ở trang quản trị.

| Mã | Tình huống | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|
| B2-31 | 175.000đ, không mã (giao diện) | 205.000đ | Ba nơi 205.000đ | Đạt |
| B2-32 | 175.000đ, DOCA10 (giao diện) | 187.000đ | Ba nơi 187.000đ (giảm 18.000đ) | Đạt |
| B2-33 | Đúng 500.000đ (giao diện) | 500.000đ, miễn phí giao | Ba nơi 500.000đ | Đạt |
| B2-34 | 500.000đ, DOCA10 (giao diện) | 480.000đ | Ba nơi 480.000đ (giảm còn 450.000đ nên tính phí giao) | Đạt |
| B2-35 | 250.000đ, BEPMOI (giao diện) | 255.000đ | Ba nơi 255.000đ | Đạt |
| B2-36 | 65.000đ giao định kỳ (giao diện) | 89.000đ | Ba nơi 89.000đ | Đạt |
| B2-37 | Áp BEPMOI rồi bớt món xuống dưới 250.000đ | Bỏ giảm giá, báo | Còn 62.000đ, có câu báo | Đạt |
| B2-09 | 175.000đ, hỏa tốc TP.HCM (API) | 200.000đ | 200.000đ | Đạt |
| B2-12…17 | Mã hết hạn, chưa đến hạn, hết lượt, đã tắt, không có; mã có trần 30.000đ | Từ chối; giảm tối đa 30.000đ | Từ chối 400 ở cả bước kiểm mã và đặt hàng; giảm đúng 30.000đ | Đạt |
| B2-18 | Gửi giá, giảm giá, tổng giả qua API | Bỏ qua | Đơn tính theo CSDL | Đạt |
| B2-19 | Giá món đổi sau khi khách xem | Báo lại, không tạo đơn | 409 `PRICE_CHANGED` | Đạt |
| B2-20 | Hỏa tốc ra Hà Nội qua API | Từ chối | 400 | Đạt |
| B2-38 | Quản trị sửa DOCA10 từ 10% còn 5% sau khi khách áp mã | Báo lại trước khi tạo đơn | Nút ghi 187.000đ, đơn tạo 196.000đ, không báo | **Lỗi** L2 |

### B3. Đơn hàng, kho, đặt cùng lúc

| Mã | Tình huống | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|
| B3-01 | 28 cách chuyển trạng thái sai | Từ chối | 28 lần 409 | Đạt |
| B3-02 | Đơn COD giao xong | Tự thành Đã thanh toán | Đúng | Đạt |
| B3-03…06 | Hủy đơn ở 4 trạng thái (7 sản phẩm từ 2 lô, có mã) | Trả kho, lô, lượt mã | Số trong CSDL về như cũ | Đạt |
| B3-07, 08 | Bán theo hạn dùng | Lô gần hết hạn bán trước, lô quá hạn không bán | Đúng | Đạt |
| B3-09…11 | Hủy quá số lô, điều chỉnh kho âm, nhập lô sai | Từ chối | 400 hoặc 404 | Đạt |
| B3-13 | Còn 1 sản phẩm, 15 đơn cùng lúc, 10 vòng | Mỗi vòng 1 đơn | Mỗi vòng 1 lần 201, 14 lần 409 | Đạt |
| B3-14 | Mã còn 1 lượt, 12 đơn cùng lúc, 10 vòng | Mỗi vòng 1 đơn dùng được | Đúng | Đạt |
| B1-21 | Gửi cùng một yêu cầu 6 lần đồng thời | 1 đơn | 1 đơn | Đạt |
| B3-18 | Đặt và hủy đơn 3 món cùng lúc, 15 vòng | Không lỗi 500 | Không có 500 | Đạt |
| B3-20 | Khách hủy đúng lúc nhân viên xác nhận, 15 lần | Một bên thắng | 15/15 | Đạt |
| B3-16 | Hủy lô trong lúc có đơn mua đúng món đó | Cả hai thành công | Đơn luôn được; hủy lô hay bị 500 | **Lỗi** L4 |
| – | Kiểm tổng kho, lô, nhật ký sau mỗi nhóm trên | Khớp nhau | 0 dòng lệch ở mọi lần kiểm | Đạt |

### B4. Trang quản trị

| Mã | Tình huống | Thực tế và bằng chứng | Kết quả |
|---|---|---|---|
| B4-30 | Mở đủ 12 mục | Đều có dữ liệu, không lỗi JavaScript | Đạt |
| B4-33 | Đơn hàng: lọc, tìm, không có kết quả | 5 đơn; Đang giao 1; theo SĐT 1; "Không có đơn nào khớp." | Đạt |
| B4-10 | Tìm đơn với ký tự `%` | Ra tất cả đơn thay vì 0 | **Lỗi** L12 |
| B4-11, 34 | Đổi trạng thái hàng loạt có đơn không hợp lệ | Báo riêng từng đơn: 1 được, 1 không kèm lý do | Đạt |
| B4-03, 35 | Thêm sản phẩm: để trống, trùng SKU, giá 0, đúng | 400 hoặc 409 kèm câu báo; lưu đúng thì trang bán thấy ngay | Đạt |
| UI-13 | Đổi giá ở quản trị | Trang bán hiện 43.000đ | Đạt |
| B4-01, 39 | Danh mục: thêm, trùng, slug sai | Báo lỗi rồi lưu được | Đạt |
| B4-05 | Ẩn danh mục rồi đặt món thuộc danh mục đó | Trang bán không còn món, nhưng đặt vẫn được (201) | **Lỗi** L5 |
| B4-36 | Kho: 4 tab, nhập kho trống rồi đúng | Có dữ liệu; ô trống bị chặn; nhập 5, tồn mới 52 | Đạt |
| B4-07, 40 | Mã giảm giá: thêm, trùng, sai ngày | 400/409; giờ kết thúc 23:59 Việt Nam lưu đúng 16:59 UTC | Đạt |
| B4-06, 41 | Tài khoản: tạo, trùng email, mật khẩu yếu | Báo lỗi rồi tạo được | Đạt |
| B4-08, 37, 38 | Khách hàng, Liên hệ, Đại lý; trạng thái trống | Đủ dòng; đánh dấu đã xử lý được; có câu báo trống | Đạt |
| B4-50 | Báo đơn mới | Hiện sau 27 giây kèm mã, tên, số tiền; danh sách tự thêm dòng | Đạt |
| B4-51 | Phiếu giao hàng, 2 đơn | COD ghi "Thu hộ 175.000đ"; đơn chuyển khoản ghi "CHƯA NHẬN CHUYỂN KHOẢN" | Đạt |
| B4-12, 13 | Doanh thu, tổng quan so với SQL tự viết | 18 đơn, 3.196.000đ ở cả hai bên | Đạt |
| B4-14 | Đơn lúc 23:59:59 và 00:00:00 giờ Việt Nam | Vào đúng hai ngày 25/12 và 26/12 | Đạt |
| B4-15, 16 | Lãi gộp, giá vốn bình quân | Lãi 460.674đ, sau trừ 348.674đ; giá vốn 26.001đ; khớp số tự tính | Đạt |
| B4-17, 18 | Đối soát COD: ghi nhận, bỏ ghi nhận | 3 đơn, 1.041.000đ, khớp SQL | Đạt |
| B4-31 | Báo cáo khoảng ngày không có đơn | Hiện 0đ | Đạt |
| B4-19 | Mở CSV bằng Excel thật (máy en-US) | Dấu tiếng Việt đúng; `0908000111` giữ số 0; `=1+1` là chữ, không phải công thức | Đạt |

### B5. Phân quyền

| Mã | Tình huống | Thực tế | Kết quả |
|---|---|---|---|
| B5-02 | 43 API × 4 vai (chưa đăng nhập, khách, nhân viên, quản trị) | 43/43 đúng 401, 403 hoặc cho phép | Đạt |
| B5-07 | Khách A đụng địa chỉ, đơn của khách B | 6 lần 404 | Đạt |
| B5-08 | Hạ quyền, khóa tài khoản đang mở | Có hiệu lực ngay | Đạt |
| B5-06 | Nhân viên ghi hoặc bỏ hoàn tiền | 403 | Đạt |
| B5-05 | Nhân viên xem chi tiết đơn | Không có giá vốn, lãi | Đạt |
| UI-12 | Menu của nhân viên | Không có Đối soát, Danh mục, Mã giảm giá, Tài khoản; gõ thẳng địa chỉ thì về Tổng quan | Đạt |
| B5-04 | Nhân viên xem Hàng hủy | Thấy giá trị theo giá vốn | **Lỗi** L3 |
| B5-10, 11 | Sửa tài khoản, tin nhắn bằng request thiếu hoặc sai | Khóa nhầm tài khoản; báo thành công với mã không có | **Lỗi** L10, L11 |

### B6. An toàn và dữ liệu xấu

| Mã | Tình huống | Thực tế | Kết quả |
|---|---|---|---|
| B6-20, 21 | Chuỗi `<script>`, `<img onerror>` trong đơn, liên hệ, đại lý | Hiện thành chữ ở các mục quản trị có dữ liệu này, phiếu in và trang theo dõi; không chạy mã | Đạt |
| B6-06 | 30 chuỗi SQL injection | Không lấy hay sửa được dữ liệu | Đạt |
| B6-01, 02 | Cookie, header | Cookie `HttpOnly`, `SameSite=Lax`; có `nosniff`, `SAMEORIGIN`; không có CSP | Đạt |
| B6-03, 05 | Đổi mật khẩu; token bị sửa | Máy khác bị đăng xuất; token sửa bị 401 | Đạt |
| B6-12 | Sai mật khẩu nhiều lần, giả `X-Forwarded-For` | Bị chặn 429 từ lần 11 | Đạt |
| B6-13 | Giới hạn các biểu mẫu khác | Chặn ở lần: mã giảm giá 31, đặt hàng 21, liên hệ 6, đại lý 4, tra cứu 31 | Đạt |
| B6-08 | 79 request hỏng | 69 bị từ chối đúng, 10 trả 500 | **Lỗi** L9 |
| B6-30 | Tắt MySQL khi web đang chạy | API trả 500 trong khoảng 10ms, không lộ chi tiết, web không sập | Đạt |
| B6-31 | Giao diện khi MySQL tắt | Danh sách có câu báo; trang sản phẩm hiện chuỗi JSON | **Lỗi** L13 |
| B6-32 | Bật lại MySQL | Web tự chạy lại dưới 0,1 giây, đặt đơn được, không có đơn thừa | Đạt |

Ghi thêm: cookie đăng nhập bị chép ra ngoài vẫn dùng được sau khi bấm Đăng xuất, cho tới khi hết hạn hoặc đổi mật khẩu. Đây là đặc điểm của cách lưu phiên bằng token, không tính là lỗi.

### B7. Giao diện và bàn phím

| Mã | Tình huống | Thực tế | Kết quả |
|---|---|---|---|
| B7-00 | Xem 78 ảnh chụp của audit (26 trang × 3 cỡ) | Không thấy phần tử đè nhau hay tràn trang. Có vài điểm lệch: L7, L15, L17 | Đạt, trừ các lỗi đã ghi |
| B7-20 | Ảnh sản phẩm | 51/51 ảnh tải được. Các ô xám trong ảnh chụp là ảnh chỉ tải khi cuộn tới | Đạt |
| B7-01 | Chỉ dùng bàn phím, từ tìm món tới đặt xong | Đặt được đơn 62.000đ, có trong CSDL | Đạt |
| B7-02 | Viền focus | Mọi điểm dừng Tab trong lượt trên đều có viền | Đạt |
| B7-12 | Console khi bật hiệu ứng | Có lỗi khi từ danh sách sang chi tiết | **Lỗi** L14 |

## 5. Danh sách lỗi

Mọi lỗi dưới đây đều đã tái hiện khi chạy thật. Vị trí mã là chỗ nghi ngờ.

### Nghiêm trọng

**L1. Ghi hoàn tiền được cho đơn chưa thu tiền**

- Các bước: tạo đơn COD 110.000đ, để Chờ xác nhận và Chưa thanh toán. Đăng nhập quản trị viên, gửi `PATCH /api/admin/orders/:code/payment` với trạng thái hoàn tiền 110.000đ.
- Mong đợi: bị từ chối vì chưa thu đồng nào.
- Thực tế: trả 200. Đối soát ghi đã hoàn 110.000đ, báo cáo lãi gộp bị trừ 110.000đ. Đơn vẫn đi tiếp tới Đã giao và thành Đã thanh toán, trong khi `refund_amount` vẫn là 110.000đ.
- Bằng chứng: mã HTTP và số liệu CSDL ở bước NN-1, NN-1b. Bản `785275a` cũng trả 200.
- Vị trí: `server/src/routes/admin.js:692`, `server/src/services/orders.js:391`.
- Đề xuất: chỉ cho hoàn khi đơn đang ở trạng thái Đã thanh toán.
- **Đã sửa** ngày 29/12/2026: đơn chưa thanh toán trả 409, trang quản trị ẩn lựa chọn này (TC-109).

**L2. Mã giảm giá bị sửa thì đơn tạo với số tiền khác số khách thấy**

- Các bước: giỏ 175.000đ, áp DOCA10 (10%). Trong lúc khách ở trang thanh toán, quản trị đổi mã còn 5%. Khách bấm Đặt hàng.
- Mong đợi: báo số tiền đã đổi để khách xem lại, giống khi giá món đổi.
- Thực tế: nút ghi 187.000đ, đơn được tạo với 196.000đ, không có câu báo.
- Bằng chứng: tái hiện 2/2 lần ở mỗi cỡ màn hình. Bản `785275a` cũng tính lại mã và tạo đơn (201) mà không báo.
- Vị trí: `server/src/services/orders.js:246-258`, đoạn này chỉ so giá từng món, không so tổng tiền.
- Đề xuất: gửi kèm tổng tiền khách đang thấy; khác với tổng máy chủ tính thì trả 409.
- **Đã sửa** ngày 29/12/2026: chạy lại đúng các bước trên ở 1440 px và 390 px, trang báo "187.000đ → 196.000đ. Đơn chưa được tạo" (TC-110, một bước E2E).

**L3. Nhân viên xem được giá vốn ở mục Hàng hủy**

- Các bước: quản trị đặt giá vốn 23.457đ rồi ghi hủy 3 sản phẩm. Đăng nhập nhân viên, mở Kho hàng › Hàng hủy.
- Mong đợi: không thấy giá vốn, như ở các mục khác.
- Thực tế: thấy "Giá trị hàng hủy 70.371đ, Theo giá vốn lúc hủy". Chia 3 ra đúng 23.457đ.
- Bằng chứng: thấy trên màn hình và ở `GET /api/admin/disposals`. Có trên cả hai bản. Chỉ lộ giá vốn của món đã từng bị hủy, và chỉ lộ cho nhân viên.
- Vị trí: `server/src/routes/admin.js:388`, trường `value` và các tổng.
- Đề xuất: với nhân viên thì bỏ giá trị, hoặc tính theo giá bán.
- **Đã sửa** ngày 29/12/2026: nhân viên thấy theo giá bán, quản trị viên vẫn thấy theo giá vốn (TC-111).

### Cao

Không có.

### Trung bình

**L4. Hủy lô bị lỗi 500 khi có đơn mua cùng món đúng lúc đó**

- Các bước: gửi cùng lúc 1 đơn mua và 1 lượt hủy lô của cùng món, lặp 80 vòng.
- Mong đợi: cả hai đều xong.
- Thực tế: 80 đơn đều được; hủy lô chỉ được 21 lần, 59 lần trả 500. Khi không có đơn cùng lúc, 20/20 lần hủy lô thành công.
- Bằng chứng: log ghi `ER_LOCK_DEADLOCK`. Kho không sai. Bấm lại là được. Có trên cả hai bản.
- Vị trí: `server/src/services/stock.js:153-155` khóa lô trước rồi mới khóa quy cách, còn `server/src/services/orders.js:202` làm ngược lại.
- Đề xuất: khóa cùng một thứ tự (quy cách trước, lô sau), và thử lại khi gặp deadlock.
- **Đã sửa** ngày 29/12/2026: hủy lô khóa quy cách trước, lô sau; 40/40 vòng đều xong cả hai (TC-112). Chưa thêm bước thử lại.

**L5. Món thuộc danh mục đã ẩn vẫn đặt được**

- Các bước: bỏ món vào giỏ, quản trị ẩn danh mục của món, khách đặt hàng.
- Mong đợi: báo món đã ngừng bán, như khi ẩn từng sản phẩm.
- Thực tế: trang món trả 404 nhưng đặt hàng qua API trả 201. Có trên cả hai bản.
- Vị trí: `server/src/services/orders.js:219`, chỉ xét trạng thái của quy cách và sản phẩm.
- Đề xuất: xét thêm trạng thái của danh mục.
- **Đã sửa** ngày 29/12/2026: trả 409 "đã ngừng bán", kho không đổi (TC-113).

**L6. Tìm kiếm bỏ qua tên vị, quy cách**

- Các bước: mở danh sách, chọn Cho mèo và Súp thưởng, tìm "ca hoi".
- Mong đợi: ra "Xốt Thịt Thật Mumargin", món có quy cách "Cá hồi · túi 40 thanh".
- Thực tế: 0 món, ở cả hai cỡ màn hình. Cách khác: bỏ từ khóa, chỉ dùng bộ lọc.
- Vị trí: `public/js/collections.js:86`.
- Đề xuất: thêm tên các quy cách vào chuỗi được tìm.
- **Đã sửa** ngày 01/01/2027.

**L7. Thanh đầu trang không giữ lại khi cuộn**

- Các bước: mở trang chủ, cuộn xuống 1500px.
- Mong đợi: thanh logo và giỏ hàng ở lại đầu màn hình (CSS đặt `position: sticky`; `docs/08`, dòng 184 cũng ghi như vậy).
- Thực tế: thanh trôi mất, nằm cách mép trên 1464px, ở cả 1440, 1024 và 390. Vì vậy khi bấm Thêm vào giỏ ở giữa trang, ảnh bay lên khỏi màn hình (tọa độ y = −3541). Khách vẫn dùng được nút lên đầu trang.
- Vị trí: `public/js/components.js:140`, thanh nằm trong `#app-header` chỉ cao 97–198px nên không dính được; `public/css/layout.css:33`.
- Đề xuất: đặt `display: contents` cho `#app-header`, hoặc chuyển `sticky` sang thẻ này.
- **Đã sửa** ngày 29/12/2026: thanh ở lại đầu màn hình ở 1440, 1024, 390 px và không che đích của link `#` (một bước E2E).

### Thấp

| Mã | Lỗi và cách tái hiện | Thực tế | Vị trí | Đề xuất |
|---|---|---|---|---|
| L8 | Gửi đơn `paymentMethod: "vietqr"` qua API khi chưa cấu hình ngân hàng | 201. Khách thấy "Chuyển khoản VietQR, Chưa thanh toán" nhưng không có mã QR. Giao diện không cho chọn cách này | `server/src/services/orders.js:114` | Từ chối nếu chưa cấu hình ngân hàng. **Đã sửa** 01/01/2027 |
| L9 | 10 trong 79 request hỏng trả 500 thay vì 4xx: charset lạ, kiểu nén lạ, `%E0%A4%A` trong địa chỉ (2 API), `items: [null]`, quy cách không phải object (3 kiểu), danh mục không tồn tại khi sửa sản phẩm (2 giá trị) | 500 với câu chung, không lộ thông tin, không ghi dữ liệu | `server/src/app.js:69`; `server/src/services/orders.js:84`; `server/src/routes/admin.js:173, 207` | Trả 400 cho lỗi do request. **Đã sửa** 01/01/2027 |
| L10 | `PATCH /api/admin/users/:id` chỉ gửi `role` | 200 và tài khoản bị khóa. Giao diện luôn gửi đủ nên không gặp | `server/src/routes/admin.js:976` | Thiếu `isActive` thì giữ nguyên. **Đã sửa** 01/01/2027 |
| L11 | `PATCH /api/admin/contacts/99999` | 200 thay vì 404 | `server/src/routes/admin.js:1001` | Kiểm số dòng bị ảnh hưởng. **Đã sửa** 01/01/2027 |
| L12 | Tìm đơn với `%` | Ra tất cả đơn | `server/src/routes/admin.js:612` | Thoát ký tự `%` và `_`. **Đã sửa** 01/01/2027 |
| L13 | Tắt MySQL rồi mở trang sản phẩm; mở `/admin/` khi đang đăng nhập | Trang sản phẩm chỉ hiện `{"error":"Máy chủ gặp sự cố…"}`; `/admin/` chuyển sang trang đăng nhập, không nói lý do | `server/src/routes/pages.js:28`; `server/src/app.js:81` | Trả trang HTML báo lỗi. **Đã sửa** 01/01/2027 |
| L14 | Máy cho phép hiệu ứng, bấm từ danh sách sang chi tiết | Console có `InvalidStateError: … ViewTransition opt-in disabled`, 3/3 lần. Trang vẫn mở bình thường. E2E không thấy vì đa số bước bật "giảm chuyển động" | `public/css/motion.css:11` | Tìm lý do trang chi tiết không nhận khai báo này. **Đã sửa** 01/01/2027: lỗi xảy ra ở cả các trang khác, do Chrome vẽ trang khi chưa áp dụng xong `motion.css`; đã chuyển khai báo vào `<head>` |
| L15 | Mở chi tiết một món đồ dùng, ví dụ `dp-161` | Tiêu đề "Cách dùng và bảo quản" đứng một mình, bên dưới trống | `public/js/product.js:218` | Ẩn cả khối khi không có nội dung. **Đã sửa** 01/01/2027 |
| L16 | Trang chủ ở 390px và trang Giới thiệu, khi chỉ có COD | Vẫn ghi "thanh toán khi nhận hàng hoặc chuyển khoản" | `public/index.html:60`; `public/about.html:59` | Đổi câu theo cấu hình. **Đã sửa** 01/01/2027 |
| L17 | Quản trị ở 390px, mục Khách hàng ít dòng | Thanh đầu trang cao 316px, bình thường 97px, nhiều khoảng trắng | `public/admin/admin.css:255` | Thêm `grid-template-rows: auto 1fr`. **Đã sửa** 01/01/2027 |
| L18 | Gửi `name: {}`, `city: {}` hoặc `message: {}` qua API | 201, lưu thành chữ "[object Object]" | `server/src/utils/validate.js:32` | Chỉ nhận chuỗi hoặc số. **Đã sửa** 01/01/2027 |

## 6. Năm nghi vấn

| # | Nghi vấn | Kết luận | Căn cứ |
|---|---|---|---|
| 1 | Hoàn tiền cho đơn chưa thanh toán | **Là lỗi** | L1 |
| 2 | Đánh dấu Đã thanh toán cho đơn đã hủy | **Cần tôi quyết định** | Hệ thống cho phép (200), đơn hiện "Đã hủy" và "Đã thanh toán". Tổng quan và báo cáo doanh thu không đổi. Có trường hợp cần đến: khách chuyển khoản rồi mới hủy, phải ghi đã nhận tiền để ghi hoàn sau đó. Với đơn COD đã hủy thì vô lý. Gợi ý: chỉ chặn với COD. **Đã chặn** 01/01/2027 |
| 3 | JSON quá 100 KB trả 500 | **Là lỗi ở `785275a`, đã sửa ở bản đang làm việc** | Gửi khoảng 150 KB: `785275a` trả 500 ở đăng nhập, đặt hàng, liên hệ; bản đang làm việc trả 413 ở đăng nhập và đặt hàng. Phần sửa chưa commit |
| 4 | Đặt đơn VietQR qua API khi chưa cấu hình ngân hàng | **Là lỗi** (mức Thấp) | L8 |
| 5 | Hủy lô và đặt hàng cùng lúc bị khóa chéo | **Là lỗi** | L4. Kho vẫn đúng |

## 7. Tài liệu lệch với mã

| Tài liệu | Tài liệu ghi | Mã đang làm |
|---|---|---|
| `docs/01`, F22 | Chưa báo trạng thái đơn cho khách | Đã có `customer-mail.js` gửi thư trạng thái |
| `docs/02`, sơ đồ kiến trúc | MySQL 13 bảng | `schema.sql` có 15 bảng (README ghi đúng 15) |
| `docs/02`, sơ đồ dữ liệu | Không có `stock_batches`, `order_batch_items`; `reason` có 4 giá trị | Có hai bảng này; `reason` thêm `dispose` |
| `docs/02`, luồng đặt hàng | Khóa biến thể trước, `INSERT orders` sau | `INSERT orders` trước, rồi mới khóa biến thể |
| `docs/02`, cây thư mục | 3 service, 4 route | 11 service, 6 route |
| `docs/03` | Không có API lãi gộp, giá vốn, lô hàng, hàng hủy, báo đơn mới, in phiếu, đối soát | Đều đã có |
| `docs/03`, nhập kho | `reason: import\|adjust` | Thêm `dispose` và các trường của lô |
| `docs/03`, thanh toán | Không nhắc số tiền và lý do hoàn | Hoàn tiền bắt buộc có `refundAmount`, `refundReason`, chỉ quản trị viên |
| `docs/04`, UI-03 | Nút ghi "Tạm hết hàng" | Nút ghi "Hết hàng" |
| `docs/04`, UI-12 | Nhân viên không thấy 3 mục | Còn ẩn thêm Đối soát tiền |
| `docs/04` | Bảng đối chiếu nhắc TC-21b, TC-58, TC-87 đến TC-95 | Bảng kiểm thử không có dòng của các mã này; không có TC-03, TC-04 |
| `docs/04` | Phần kiểm thử đơn vị không mô tả `delivery.test.js`, `stock.test.js` | Hai tệp có trong `server/tests/unit` |
| `docs/09`, mục 1c | Giá trị hàng hủy tính theo giá bán | Tính theo giá vốn, chưa có giá vốn mới dùng giá bán |

## 8. Phần chưa kiểm được

| Phần | Lý do |
|---|---|
| Bản demo trên Render, CSDL TiDB | Không được phép gửi request kiểm thử tới đó |
| Gửi email thật | Không được phép. Các kiểm thử tự động về thư đều đạt, dùng hộp thư giả |
| Quét mã VietQR thật | Chưa có thông tin ngân hàng |
| iPhone, Safari, Firefox | Máy này chỉ thử được Chrome. Cỡ 390px là giả lập trong Chrome |
| In phiếu ra giấy | Không có máy in; chỉ xem trang phiếu trên màn hình |
| Tiếng chuông và thông báo trên màn hình khi có đơn mới | Chrome chạy ẩn không nghe được và chưa cấp quyền thông báo. Khung báo trong trang đã đạt |
| Mở CSV trên Windows đặt vùng Việt Nam | Máy này đặt vùng en-US, dùng dấu phẩy ngăn cột. Vùng Việt Nam thường dùng dấu chấm phẩy nên có thể dồn vào một cột; nên mở thử trên máy dùng để demo |
| Audit và kiểm thử giao diện chi tiết trên `785275a` | Chỉ chạy đơn vị, API, E2E và thử lại L1, L2, L3, L4, L5, L8 cùng nghi vấn 2, 3 |
| Node 22, MySQL 8 | Máy này dùng Node 25.1 và MariaDB 10.4 |
