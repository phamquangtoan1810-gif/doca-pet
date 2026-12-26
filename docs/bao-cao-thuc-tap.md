<!--
Ghi chú cho người viết (xóa trước khi nộp):
- Thay mọi chỗ [ ] bằng thông tin thật. Không điền số liệu khảo sát nếu chưa thật sự phỏng vấn doanh nghiệp.
- Mục 7.3 ghi phần có AI hỗ trợ: sửa lại cho đúng với cách bạn đã làm, không xóa mục này.
- Ảnh minh họa lấy trong docs/images/. Khi chuyển sang Word, chèn ảnh vào đúng vị trí "Hình ...".
- Ảnh 01–23 chụp giao diện sau giai đoạn đầu (trước đợt cải tiến). Ảnh 30–37 chụp giao diện sau đợt cải tiến (Phase 1–5), lấy từ lần chạy npm run test:audit ngày 16/12/2026 trên cơ sở dữ liệu kiểm thử. Ảnh 60–67 chụp giao diện hiện tại, ngày 26/12/2026, dữ liệu kiểm thử.
- Bản Word docs/bao-cao-thuc-tap.docx có cùng nội dung. Sửa một bản thì sửa cả bản kia.
-->

**TRƯỜNG ĐẠI HỌC NGUYỄN TẤT THÀNH**
**KHOA CÔNG NGHỆ THÔNG TIN**

# BÁO CÁO THỰC TẬP TỐT NGHIỆP

**Đề tài: Xây dựng website bán thức ăn và phụ kiện cho thú cưng tại DOCA PET**

| | |
|---|---|
| Sinh viên thực hiện | [ ] |
| Mã số sinh viên | [ ] |
| Lớp | [ ] |
| Ngành | Kỹ thuật Công nghệ thông tin |
| Đơn vị thực tập | Công ty TNHH DOCA PET PLUS |
| Người hướng dẫn tại doanh nghiệp | [ ] |
| Giảng viên hướng dẫn | [ ] |
| Thời gian thực tập | từ 19/10/2026 đến 22/12/2026 |

TP. Hồ Chí Minh, tháng 12 năm 2026

---

## Lời cảm ơn

Em xin cảm ơn [anh/chị ...], người hướng dẫn tại DOCA PET, đã giao đề tài, góp ý cho em ở từng giai đoạn và dành thời gian trả lời các câu hỏi về cách cửa hàng bán hàng hằng ngày. Em cảm ơn [thầy/cô ...] đã hướng dẫn em cách trình bày báo cáo và theo dõi tiến độ trong suốt kỳ thực tập. Em cũng cảm ơn các anh chị nhân viên cửa hàng đã cho em xem cách ghi đơn và xử lý đơn thực tế.

Do thời gian và kinh nghiệm còn hạn chế, báo cáo chắc chắn còn thiếu sót. Em mong nhận được góp ý của thầy cô và anh chị.

---

## Nhận xét của đơn vị thực tập

[ ]

## Nhận xét của giảng viên hướng dẫn

[ ]

---

## Mục lục

1. Giới thiệu đơn vị thực tập và đề tài
2. Khảo sát và phân tích yêu cầu
3. Công nghệ sử dụng
4. Thiết kế hệ thống
5. Xây dựng hệ thống
6. Kiểm thử và triển khai
7. Kết quả và tự đánh giá
8. Kết luận và hướng phát triển
- Tài liệu tham khảo
- Phụ lục

---

## Chương 1. Giới thiệu đơn vị thực tập và đề tài

### 1.1. Đơn vị thực tập

| | |
|---|---|
| Tên đơn vị | Công ty TNHH DOCA PET PLUS, tên thương hiệu DOCA PET |
| Mã số thuế | 0319020113 |
| Địa chỉ cửa hàng | 281 Lê Văn Khương, phường Hiệp Thành, Quận 12, TP. Hồ Chí Minh [cửa hàng xác nhận lại số nhà] |
| Lĩnh vực | Bán lẻ thức ăn cho chó mèo của các hãng (hạt khô, pate, súp thưởng, bánh thưởng), đồ dùng, quần áo, đồ chơi, đồ vệ sinh; có định hướng cung cấp hàng cho đại lý (cửa hàng thú cưng, phòng khám, spa) |
| Quy mô | [ ] nhân viên |
| Kênh bán hiện tại | [ ] |

[Giới thiệu ngắn về quá trình hình thành của cửa hàng, theo thông tin doanh nghiệp cung cấp.]

Lúc em bắt đầu, website được dựng theo định hướng thức ăn tươi nấu sẵn, nên các mục 5.1 đến 5.11 còn nhắc tới "món", "thực đơn" và 100 món nấu sẵn. Ngày 24 và 25/12/2026, cửa hàng gửi thông tin công ty và ảnh hàng đang bán, nên em sửa website theo mô hình bán lẻ như bảng trên (mục 5.12).

### 1.2. Lý do chọn đề tài

[Ghi theo vấn đề thật mà doanh nghiệp nêu khi khảo sát. Ví dụ dạng câu: "Hiện cửa hàng nhận đơn qua ..., nhân viên ghi lại vào ..., nên ..."]

Khi em bắt đầu, cửa hàng đã có một bản giao diện website viết bằng HTML, CSS và JavaScript. Bản này chạy hoàn toàn trên trình duyệt: danh sách món viết cứng trong mã, giỏ hàng và đơn hàng lưu trong `localStorage` của máy khách. Như vậy khách bấm "Đặt hàng" xong thì đơn chỉ nằm trên máy của khách, cửa hàng không nhận được gì. Đây là lý do chính để làm tiếp phần máy chủ, cơ sở dữ liệu và trang quản trị.

### 1.3. Mục tiêu

- Website bán hàng chạy được thật: khách đặt hàng thì cửa hàng nhận được đơn.
- Trang quản trị để nhân viên xử lý đơn, sửa giá, quản lý kho, mã giảm giá, xem doanh thu.
- Có tài liệu cài đặt, hướng dẫn sử dụng và bộ kiểm thử để người sau tiếp tục được.
- Theo yêu cầu bổ sung ở cuối kỳ: website giới thiệu được doanh nghiệp và nhận đăng ký đại lý, nhưng vẫn giữ bán lẻ online (mục 5.11).

### 1.4. Phạm vi

Trong phạm vi kỳ thực tập, em làm các chức năng bán hàng và quản trị cơ bản. Thanh toán online qua cổng (VNPay, MoMo), thông báo đơn qua Zalo, tải ảnh lên máy chủ và tự tạo đơn giao định kỳ chưa nằm trong phạm vi (xem mục 8.2). Email báo đơn mới cho cửa hàng và email báo trạng thái đơn cho khách ban đầu cũng ngoài phạm vi, sau đó em làm thêm (mục 5.8 và 5.12). Chính sách đại lý (chiết khấu, điều kiện nhập hàng) do doanh nghiệp quyết định, em chỉ làm trang đăng ký và phần quản lý đơn đăng ký.

---

## Chương 2. Khảo sát và phân tích yêu cầu

Chi tiết nằm trong tài liệu `docs/01-khao-sat-va-yeu-cau.md`. Chương này tóm lại các điểm chính.

### 2.1. Cách khảo sát

| | |
|---|---|
| Thời gian | [ ] |
| Người được hỏi | [ ] |
| Hình thức | [ ] |

### 2.2. Quy trình bán hàng hiện tại

[Mô tả theo kết quả phỏng vấn: khách đặt qua đâu, ai xác nhận, bếp nhận danh sách thế nào, giao hàng và thanh toán ra sao, tồn kho theo dõi bằng gì.]

### 2.3. Vấn đề cần giải quyết

| # | Vấn đề doanh nghiệp nêu | Chức năng website giải quyết |
|---|---|---|
| 1 | [ ] | [ ] |
| 2 | [ ] | [ ] |
| 3 | [ ] | [ ] |

Ngoài các vấn đề doanh nghiệp nêu, khi đọc mã nguồn bản giao diện có sẵn, em thấy thêm mấy chỗ sai:

- Trang chủ và các trang phụ dùng hai danh sách món khác nhau, hai giỏ hàng khác nhau. Thêm món ở trang chủ thì sang trang thanh toán không thấy.
- Phí giao hàng, ngưỡng miễn phí giao hàng và mã giảm giá được viết ở nhiều chỗ với con số không khớp nhau.
- Một file tên `component.js` nhưng các trang lại gọi `components.js`, nên header và footer không hiện ở một số trang.
- Giá tính ở trình duyệt, khách biết mở DevTools là sửa được giá trong `localStorage`.

### 2.4. Đối tượng sử dụng

| Vai trò | Việc chính trên hệ thống |
|---|---|
| Khách vãng lai | Xem sản phẩm, đặt hàng, tra cứu và hủy đơn bằng mã đơn + số điện thoại |
| Khách hàng có tài khoản | Như trên, thêm xem lịch sử đơn và lưu sẵn địa chỉ |
| Cửa hàng muốn làm đại lý | Gửi form đăng ký đại lý, không cần tài khoản (thêm ở mục 5.11) |
| Nhân viên | Xử lý đơn, in phiếu giao, sửa sản phẩm và giá, nhập kho theo lô, ghi hủy hàng, xem khách hàng, tin nhắn, đơn đăng ký đại lý, thống kê |
| Quản trị viên | Toàn bộ quyền của nhân viên, thêm quản lý danh mục, mã giảm giá, tài khoản và phân quyền; xem giá vốn, lãi gộp, đối soát và hoàn tiền (mục 5.12) |

Em cho phép đặt hàng không cần tài khoản vì [lý do theo khảo sát, ví dụ: phần lớn khách mua lần đầu qua Facebook / Zalo, bắt đăng ký sẽ làm khách bỏ giữa chừng].

### 2.5. Yêu cầu chức năng

Danh sách đầy đủ 30 chức năng (mã F01–F30) cùng mức ưu tiên nằm trong `docs/01-khao-sat-va-yeu-cau.md`. Ban đầu có 23 chức năng; 4 chức năng F24–F27 (sổ địa chỉ, giá gốc, báo cáo doanh thu, SEO cho từng sản phẩm) được thêm trong đợt cải tiến ở mục 5.6, F28 (khách tự lấy lại mật khẩu qua email) được thêm sau đó (mục 5.9). Hai chức năng bắt buộc F29 (trang chủ giới thiệu doanh nghiệp) và F30 (đăng ký đại lý) được thêm khi doanh nghiệp đổi yêu cầu ở cuối kỳ (mục 5.11).

19 chức năng bắt buộc đã hoàn thành. Trong 11 chức năng mở rộng, có 6 làm xong, 2 làm một phần, 3 chưa làm. F22 (thông báo đơn qua email / Zalo) đã có email báo đơn mới cho cửa hàng (mục 5.8) và email báo trạng thái đơn cho khách (mục 5.12), chưa có Zalo. Các phần làm ở mục 5.12 như kho theo lô, giá vốn, đối soát tiền, in phiếu giao chưa được đánh mã F trong danh sách này.

### 2.6. Yêu cầu phi chức năng

| Yêu cầu | Cách đáp ứng |
|---|---|
| Hiển thị tốt trên điện thoại | CSS responsive, đã kiểm tra ở khổ 390px |
| Không lộ mật khẩu | Băm bằng scrypt kèm salt |
| Khách không tự sửa được giá | Máy chủ lấy giá từ cơ sở dữ liệu |
| Không bán quá số hàng còn | Giao dịch và khóa dòng khi trừ kho |
| Chống SQL Injection | Chỉ dùng câu truy vấn có tham số |
| Chống dò mật khẩu | Giới hạn 10 lần đăng nhập trong 15 phút cho mỗi địa chỉ IP; gửi header giả không né được giới hạn (lỗi 28 ở mục 6.5) |
| Không bán hàng quá hạn | Kho theo dõi hạn dùng theo lô, lô quá hạn tự ngừng bán (mục 5.12) |
| Mất mật khẩu hoặc bị lộ mật khẩu | Khách tự đặt lại qua link gửi email; đổi mật khẩu thì các máy khác bị đăng xuất (mục 5.9) |
| Tách dữ liệu thử và dữ liệu thật | Cơ sở dữ liệu kiểm thử riêng, cấu hình qua file `.env` |

---

## Chương 3. Công nghệ sử dụng

| Thành phần | Công nghệ | Lý do chọn |
|---|---|---|
| Giao diện | HTML, CSS, JavaScript thuần | Bản giao diện có sẵn đã viết bằng các công nghệ này. Viết lại bằng React sẽ mất thời gian mà không giải quyết vấn đề chính (cửa hàng không nhận được đơn) |
| Máy chủ | Node.js 25, Express 4 | Cùng ngôn ngữ JavaScript với giao diện. Express ít quy ước ngầm, đọc mã là thấy request đi qua những bước nào |
| Cơ sở dữ liệu | MySQL (chạy bằng MariaDB 10.4 của XAMPP) | Dữ liệu bán hàng có quan hệ rõ ràng: đơn, dòng đơn, sản phẩm, quy cách. Cần giao dịch để trừ kho đúng |
| Thư viện | `mysql2`, `jsonwebtoken`, `cookie-parser`, `dotenv`, `nodemailer` | Mỗi thư viện làm một việc: kết nối MySQL, tạo phiên đăng nhập, đọc cookie, đọc file cấu hình, gửi email qua SMTP. `nodemailer` thêm sau cùng, khi làm email báo đơn mới (mục 5.8) |
| Kiểm thử | `node:test` (có sẵn trong Node), `supertest` | Không cần cài thêm khung kiểm thử lớn. `supertest` gửi request thẳng vào ứng dụng mà không cần mở cổng |
| Kiểm thử trên trình duyệt | Chrome điều khiển qua Chrome DevTools Protocol | Dùng Chrome có sẵn trên máy, gửi lệnh qua WebSocket. Không phải cài Puppeteer hay Playwright |
| Bản demo trên mạng | Render (gói Free), TiDB Cloud Starter (gói miễn phí, tương thích MySQL) | Có link cho thầy cô và doanh nghiệp xem mà không tốn tiền. Máy chủ Node chạy liên tục nên chọn Render thay vì các nền tảng chạy theo từng request như Vercel (mục 6.6) |
| Công cụ | Visual Studio Code, Git, XAMPP, Chrome DevTools | |

Một số khái niệm em phải tìm hiểu trong quá trình làm:

- **REST API:** trình duyệt và máy chủ trao đổi dữ liệu JSON qua các đường dẫn như `GET /api/products`, `POST /api/orders`. Phương thức HTTP (GET, POST, PUT, PATCH) cho biết hành động, mã trạng thái (200, 400, 401, 403, 404, 409) cho biết kết quả.
- **Cookie httpOnly:** phiên đăng nhập (JWT) được lưu trong cookie mà JavaScript trên trang không đọc được. Nếu trang bị chèn mã độc thì mã đó cũng không lấy được phiên đăng nhập.
- **Giao dịch (transaction) và `SELECT ... FOR UPDATE`:** khi hai khách cùng đặt món cuối cùng, câu lệnh này khóa dòng tồn kho để người thứ hai phải chờ người thứ nhất xong, rồi mới thấy kho đã hết.
- **Băm mật khẩu:** mật khẩu được biến đổi một chiều bằng scrypt kèm chuỗi ngẫu nhiên (salt), nên hai người cùng đặt mật khẩu `abc12345` vẫn có hai chuỗi lưu khác nhau.

---

## Chương 4. Thiết kế hệ thống

Các sơ đồ vẽ bằng Mermaid, nằm trong `docs/02-thiet-ke-he-thong.md`. Muốn xuất ra ảnh thì dán mã sơ đồ vào https://mermaid.live.

### 4.1. Kiến trúc

Hệ thống chia ba lớp:

1. **Trình duyệt:** trang bán hàng và trang quản trị. Trình duyệt chỉ hiển thị và gửi yêu cầu. Giỏ hàng để trong `localStorage` cho khách chưa đăng nhập vẫn chọn món được, nhưng số tiền trong giỏ chỉ dùng để hiển thị.
2. **Máy chủ Node.js + Express:** nhận yêu cầu, kiểm tra quyền, kiểm tra dữ liệu, tính tiền, đọc ghi cơ sở dữ liệu.
3. **MySQL:** 15 bảng.

Mã máy chủ chia theo tầng:

- `routes/`: nhận request và trả response.
- `services/`: chứa quy tắc nghiệp vụ như tính tiền, tạo đơn, đổi trạng thái.
- `middleware/`: các bước chạy trước mọi request (header bảo mật, đọc phiên đăng nhập, giới hạn tần suất).
- `utils/`: hàm dùng chung (kiểm tra dữ liệu, băm mật khẩu).

Cách chia này giúp em kiểm thử riêng phần tính tiền mà không cần cơ sở dữ liệu.

[Hình 4.1: Sơ đồ kiến trúc]

### 4.2. Use Case

Năm tác nhân: khách vãng lai, khách hàng, cửa hàng muốn làm đại lý, nhân viên, quản trị viên. Khách hàng kế thừa mọi việc khách vãng lai làm được; quản trị viên kế thừa mọi việc nhân viên làm được. Tác nhân "cửa hàng muốn làm đại lý" và việc "xử lý đơn đăng ký đại lý" của nhân viên được thêm ở mục 5.11.

[Hình 4.2: Sơ đồ Use Case]

### 4.3. Activity Diagram

Em vẽ hai quy trình quan trọng nhất:

- **Khách đặt hàng:** từ chọn món đến khi có mã đơn. Mọi nhánh lỗi (hết hàng, mã giảm giá sai, thiếu thông tin) đều quay về để khách sửa, giỏ hàng không bị mất.
- **Nhân viên xử lý đơn:** chờ xác nhận → đã xác nhận → đang chuẩn bị hàng → đang giao → đã giao. Ở bất kỳ bước nào trước khi giao xong đều có thể hủy.

[Hình 4.3, 4.4: Activity đặt hàng và xử lý đơn]

### 4.4. Trạng thái đơn hàng

Máy chủ giữ một bảng "từ trạng thái này được sang trạng thái nào" (`NEXT_STATUSES` trong `server/src/services/orders.js`). Mọi yêu cầu đổi trạng thái đều phải qua bảng này, nên không thể nhảy từ "Chờ xác nhận" sang "Đã giao".

Khi đơn bị hủy:
- Số lượng được cộng lại vào kho, trả về đúng lô đã lấy (mục 5.12).
- Lượt dùng mã giảm giá được trả lại.

Khi đơn COD chuyển sang "Đã giao", trạng thái thanh toán tự đổi thành "Đã thanh toán".

### 4.5. Cơ sở dữ liệu

15 bảng: `users`, `user_addresses`, `password_resets`, `categories`, `products`, `product_variants`, `vouchers`, `orders`, `order_items`, `order_status_history`, `stock_batches`, `order_batch_items`, `inventory_logs`, `contact_messages`, `dealer_applications`. Bảng `user_addresses` (sổ địa chỉ) và cột `compare_at_price` (giá gốc) của `product_variants` được thêm trong đợt cải tiến (mục 5.6). Bảng `password_resets` và cột `password_changed_at` của `users` được thêm khi làm chức năng quên mật khẩu (mục 5.9). Cột `group_name` của `categories` (nhóm danh mục) được thêm ở mục 5.10, bảng `dealer_applications` (đơn đăng ký đại lý) ở mục 5.11. Hai bảng mới nhất ở mục 5.12: `stock_batches` lưu từng lô hàng nhập kèm hạn dùng và giá nhập, `order_batch_items` ghi đơn nào đã lấy bao nhiêu hàng từ lô nào.

[Hình 4.5: ERD]

Các quyết định em cân nhắc lâu nhất:

1. **Tách sản phẩm và quy cách.** Ví dụ pate Ostech có ba vị, hạt Reflex Plus cho mèo có năm dòng, mỗi loại có giá và tồn kho riêng. Nếu để chung một bảng thì phải lặp lại tên, mô tả cho từng loại.
2. **Dòng đơn lưu lại tên và đơn giá lúc mua.** Nếu chỉ lưu mã quy cách rồi tra giá khi cần, thì đổi giá hôm nay sẽ làm thay đổi cả đơn tháng trước. Kiểm thử TC-53 kiểm tra đúng điều này.
3. **Không xóa sản phẩm, chỉ ẩn.** Xóa thì đơn cũ mất liên kết đến sản phẩm.
4. **Tiền lưu bằng số nguyên** (đơn vị đồng), không dùng số thực, để không bị sai số làm tròn kiểu 0,1 + 0,2.
5. **Nhật ký kho** (`inventory_logs`) ghi mọi lần kho thay đổi, kèm lý do, người làm, đơn liên quan. Tồn kho không sửa trực tiếp được ở trang sản phẩm mà phải qua phiếu nhập hoặc điều chỉnh, để lần nào thay đổi cũng có dấu vết.
6. **Giờ lưu theo UTC**, khi hiển thị và thống kê mới đổi sang giờ Việt Nam.
7. **Lô hàng nằm ở bảng riêng**, còn `product_variants.stock` vẫn là tổng số đang có. Nhờ vậy đồ dùng không có hạn dùng và hàng nhập trước khi có chức năng này vẫn bán bình thường, không bắt buộc phải gán lô.

### 4.6. Giao diện

Ở giai đoạn đầu, em giữ nguyên phong cách của bản có sẵn: nền màu kem, chữ tiêu đề kiểu có chân (Fraunces), nút chính màu đất nung. Trang quản trị dùng giao diện đơn giản hơn, ưu tiên bảng dữ liệu dễ đọc.

Trong đợt cải tiến, em viết lại phần thiết kế thành tài liệu `docs/08-ke-hoach-thiet-ke-giao-dien.md` và gom màu, chữ, khoảng cách về một file `public/css/tokens.css`. Một số thay đổi chính, đã được người hướng dẫn duyệt:

- Nút chính đổi sang màu xanh rêu `#2D4A3E`. Màu đất nung chỉ dùng cho giá khuyến mãi, để khách nhìn là biết chỗ nào đang giảm giá.
- Toàn site dùng một họ chữ thường là Be Vietnam Pro (trước đó trang chủ và trang phụ dùng hai font khác nhau). Tiêu đề vẫn dùng Fraunces.
- Logo là biểu tượng bát vẽ bằng SVG, dòng phụ "Bếp ăn chó mèo".
- Icon vẽ bằng SVG nét đều, thay cho emoji vì emoji hiện khác nhau trên mỗi máy.

Ngày 21/12, em đổi giao diện sang tông trắng đen (mục 5.10). Nền trắng, chữ và nút chính màu đen `#111111`, màu đất nung `#B4472A` giữ làm màu nhấn duy nhất (giá khuyến mãi, thanh tiến độ, dấu chấm ở dải chữ chạy). Màu xanh rêu của đợt cải tiến được bỏ. Logo giữ nguyên, ở chân trang nền đen thì logo nằm trên một nền tròn trắng.

Ngày 24 và 25/12, cửa hàng gửi logo chính thức (chó mèo trên nền vàng). Em thay biểu tượng bát bằng logo này và thêm màu vàng `#FFC90E` của logo làm màu nền nổi bật: nhãn giảm giá, số trên giỏ hàng, khung ảnh đầu trang chủ. Màu vàng trên nền trắng chỉ đạt tương phản 1,5:1 nên em không dùng làm màu chữ. Chữ đặt trên nền vàng luôn là chữ đen, đạt khoảng 12:1.

Bản vẽ Figma: [ ] (em chưa làm; thiết kế được mô tả bằng chữ và bảng trong `docs/08`, rồi dựng thẳng bằng HTML/CSS).

---

## Chương 5. Xây dựng hệ thống

Phần này trình bày theo các giai đoạn trong kế hoạch thực tập. Thời gian từng giai đoạn em ghi ở Phụ lục A.

Việc xây dựng chia làm hai đợt. Đợt đầu (mục 5.1 đến 5.5) đưa website từ bản giao diện tĩnh thành hệ thống có máy chủ, cơ sở dữ liệu và trang quản trị. Đợt sau (mục 5.6, 5.7) là đợt cải tiến: em đánh giá lại toàn bộ website, lập kế hoạch giao diện, rồi sửa theo từng bước. Các mục 5.8 đến 5.11 là phần làm thêm sau đợt cải tiến: email báo đơn mới, quên mật khẩu, giao diện trắng đen với nhóm đồ dùng, rồi giới thiệu doanh nghiệp, đăng ký đại lý. Mục 5.12 là phần hoàn thiện từ ngày 22 đến 26/12/2026, phần lớn làm sau ngày kết thúc thực tập ghi trong nhật ký (22/12): đưa hàng thật lên website, kho theo lô, đối soát tiền, email báo trạng thái đơn.

### 5.1. Sửa bản giao diện có sẵn

**Mục tiêu:** để các trang dùng chung một dữ liệu và một giỏ hàng trước khi nối với máy chủ.

**Công việc:**
- Đổi tên `component.js` thành `components.js` cho khớp với các trang.
- Gom danh sách món về một chỗ (`products.js`), gom giỏ hàng và quy tắc giá về `store.js`. Các trang khác chỉ gọi qua `DocaCatalog` và `DocaStore`, không tự đọc `localStorage`.
- Thêm banner video ở trang chủ. Video tạm lấy từ Pexels, có ghi nguồn, đã cắt ngắn, bỏ tiếng và nén dưới 1 MB. Banner tự hiện ảnh tĩnh khi người xem bật chế độ giảm chuyển động hoặc tiết kiệm dữ liệu.
- Đổi ảnh minh họa từng món cho khớp với nguyên liệu chính trong tên món (ảnh miễn phí từ Unsplash). Trước đó món cá hồi lại hiện ảnh thịt gà. Sau khi sửa, 99/100 món có ảnh đúng nguyên liệu; riêng món thỏ chưa tìm được ảnh phù hợp.

**Kết quả:** thêm món ở trang nào thì giỏ ở mọi trang đều thấy, phí giao hàng và mã giảm giá tính giống nhau ở mọi nơi.

### 5.2. Cơ sở dữ liệu và dữ liệu mẫu

- `server/database/schema.sql`: tạo các bảng (10 bảng ở giai đoạn này, thêm `user_addresses` ở mục 5.6).
- `server/database/init.js`: chạy file trên. Khi có tham số `--reset` thì xóa và tạo lại cơ sở dữ liệu.
- `server/database/seed/`: nạp 100 món từ dữ liệu cũ, 6 phụ kiện mẫu, 3 mã giảm giá và tài khoản quản trị.

Lệnh nạp dữ liệu chạy lại nhiều lần không bị nhân đôi vì dùng `INSERT ... ON DUPLICATE KEY UPDATE`. Tồn kho chỉ đặt cho quy cách mới, để chạy lại lệnh không làm mất số liệu kho đã nhập.

6 phụ kiện mã `MAU-...` em thêm để thử chức năng nhiều danh mục: một danh mục không phải đồ ăn thì trang chi tiết phải ẩn bảng dinh dưỡng. Tên các sản phẩm này có chữ "(mẫu)" để không bị nhầm với hàng thật. Ở mục 5.10, 6 món này được thay bằng 26 sản phẩm mẫu chia theo nhóm đồ dùng.

### 5.3. API và nghiệp vụ

Danh sách API nằm trong `docs/03-tai-lieu-api.md`. Dưới đây là ba phần em thấy quan trọng nhất.

**a) Tạo đơn hàng** (`createOrder` trong `server/src/services/orders.js`)

Trình duyệt chỉ gửi mã quy cách và số lượng, không gửi giá. Máy chủ làm các bước sau trong một giao dịch:

1. Kiểm tra họ tên, số điện thoại, địa chỉ; gộp các dòng trùng; giới hạn 50 dòng, mỗi dòng tối đa 99.
2. Đọc các quy cách bằng `SELECT ... FOR UPDATE` để khóa dòng.
3. Kiểm tra từng dòng còn đủ hàng không; không đủ thì trả lỗi 409 kèm tên món.
4. Lấy giá từ cơ sở dữ liệu, tính tiền món, giảm giá, phí giao hàng.
5. Ghi đơn, dòng đơn, lịch sử trạng thái; trừ kho; ghi nhật ký kho; tăng lượt dùng mã giảm giá.
6. Xác nhận giao dịch (COMMIT). Lỗi ở bất kỳ bước nào thì hủy toàn bộ (ROLLBACK).

**b) Tính tiền** (`server/src/services/pricing.js`)

Tách thành các hàm không đụng đến cơ sở dữ liệu nên kiểm thử đơn vị được. Một trường hợp dễ tính sai: ngưỡng miễn phí giao hàng phải xét **sau** khi trừ giảm giá. Ví dụ đơn 520.000đ dùng mã giảm 10% còn 468.000đ thì không còn được miễn phí giao hàng (ngưỡng 500.000đ). Trường hợp này có kiểm thử riêng trong `pricing.test.js`.

**c) Đăng nhập và phân quyền** (`server/src/middleware/auth.js`)

- Đăng nhập đúng thì máy chủ tạo JWT, đặt vào cookie `doca_token` (httpOnly, SameSite=Lax, có cờ `secure` khi chạy HTTPS).
- Ở mỗi request, `loadUser` đọc lại người dùng từ cơ sở dữ liệu chứ không tin hẳn vào nội dung token. Nhờ vậy tài khoản vừa bị khóa hoặc vừa bị hạ quyền thì mất quyền ngay, không phải chờ token hết hạn.
- `requireRole('staff', 'admin')` chặn trang quản trị; một số mục như mã giảm giá, tài khoản chỉ cho `admin`.
- Đăng nhập sai email hay sai mật khẩu đều báo cùng một câu, để người ngoài không dò được email nào đã đăng ký.

### 5.4. Nối giao diện với máy chủ

- `public/js/api.js`: một hàm gọi API dùng chung. Lỗi từ máy chủ được chuyển thành thông báo tiếng Việt để hiện cho người dùng.
- `products.js` không còn chứa danh sách món mà tải từ `/api/products`. Các trang phải chờ `DocaCatalog.ready` rồi mới vẽ. Nếu máy chủ không chạy, trang hiện thông báo kèm nút tải lại thay vì để trống.
- `store.js` vẫn giữ giỏ hàng trong trình duyệt, còn kiểm tra mã giảm giá, đặt hàng, tra cứu và hủy đơn đều gọi máy chủ.
- Nút "Thêm vào giỏ" bị khóa khi quy cách hết hàng, và không cho thêm nhiều hơn số còn trong kho.
- Trang tra cứu đơn đòi cả mã đơn và số điện thoại. Nếu chỉ cần mã đơn thì ai đoán được mã cũng xem được địa chỉ của người khác.
- Trang mới: đăng nhập, đăng ký, tài khoản, liên hệ, 404.

[Hình 5.1: Trang chủ — docs/images/01-trang-chu-1440.png]
[Hình 5.2: Giỏ hàng có mã giảm giá — docs/images/03-gio-hang-ma-giam.png]
[Hình 5.3: Trang thanh toán — docs/images/04-thanh-toan.png]
[Hình 5.4: Trang theo dõi đơn — docs/images/05-theo-doi-don.png]

### 5.5. Trang quản trị

Địa chỉ `/admin/`. Ở đợt đầu có 9 mục như bảng dưới; mục thứ 10 "Báo cáo" được thêm sau (mục 5.7), mục thứ 11 "Đăng ký đại lý" thêm ở mục 5.11, mục thứ 12 "Đối soát tiền" thêm ở mục 5.12.

| Mục | Nội dung | Quyền |
|---|---|---|
| Tổng quan | Doanh thu, số đơn, giá trị trung bình, đơn chờ xác nhận, hàng sắp hết, biểu đồ doanh thu theo ngày, món bán chạy | Nhân viên |
| Đơn hàng | Lọc theo trạng thái, tìm theo mã / SĐT / tên, xem chi tiết, chuyển trạng thái, cập nhật thanh toán | Nhân viên |
| Sản phẩm & giá | Thêm, sửa, ẩn sản phẩm; thêm và sửa giá từng quy cách | Nhân viên |
| Kho hàng | Nhập kho, điều chỉnh, nhật ký | Nhân viên |
| Khách hàng | Khách có tài khoản và khách vãng lai (gộp theo số điện thoại) | Nhân viên |
| Liên hệ | Tin nhắn từ trang Liên hệ | Nhân viên |
| Danh mục | Thêm, sửa, ẩn danh mục | Quản trị viên |
| Mã giảm giá | Tạo, sửa, đặt thời hạn và giới hạn lượt dùng | Quản trị viên |
| Tài khoản & quyền | Tạo tài khoản nhân viên, đổi vai trò, khóa tài khoản | Quản trị viên |

Trang quản trị chỉ hiện những nút chuyển trạng thái được phép. Dù vậy máy chủ vẫn kiểm tra lại, vì người dùng có thể gửi request bằng Postman mà không qua giao diện.

[Hình 5.5: Tổng quan — docs/images/11-admin-tong-quan.png]
[Hình 5.6: Chi tiết đơn — docs/images/12-admin-chi-tiet-don.png]
[Hình 5.7: Sửa sản phẩm và giá — docs/images/14-admin-sua-gia.png]

### 5.6. Đợt cải tiến giao diện và chức năng

Sau khi phần bán hàng chạy được, người hướng dẫn giao thêm một đợt cải tiến với yêu cầu ghi trong file `PROJECT.md`. Đợt này chia năm giai đoạn (Phase 1 đến Phase 5). Mục này trình bày Phase 1 đến Phase 3; Phase 4 và Phase 5 là phần kiểm thử, em ghi ở Chương 6.

Yêu cầu đi kèm đợt cải tiến, em dùng làm tiêu chí kiểm tra lại ở cuối đợt:

- Không thay dữ liệu thật từ API bằng dữ liệu giả.
- Không đổi màu thương hiệu, logo khi không có lý do.
- Không thêm thư viện khi không cần.
- Không xóa tính năng đang chạy.
- Commit Git trước mỗi thay đổi lớn.
- Chưa kiểm thử thì không báo là xong.
- Thông tin dinh dưỡng và cách dùng phải có căn cứ, không tự đặt ra.

**a) Phase 1: đánh giá hiện trạng** (`docs/07-danh-gia-hien-trang-va-ke-hoach.md`)

Em đọc lại mã nguồn và mở từng trang, rồi xếp các vấn đề theo ba mức. Những điểm chính:

- **Nội dung chưa có căn cứ.** Trang chi tiết ghi "4.9 (128 đánh giá thực tế)" trong khi website chưa có chức năng đánh giá. Huy hiệu "Chuẩn FEDIAF", "Không chất bảo quản" hiện cả trên sản phẩm phụ kiện. Hotline và địa chỉ ở chân trang trông như số mẫu.
- **Hai cửa hàng song song.** Trang chủ là một trang đơn (`app.js`, 58 KB) có header, bộ lọc, giỏ hàng riêng. Các trang còn lại dùng header khác, bộ lọc khác, font khác.
- **Chưa có SEO cho từng sản phẩm.** Trang chi tiết có tiêu đề cố định "Chi tiết món ăn", nội dung do JavaScript vẽ nên Google và Facebook không đọc được tên, giá.
- **Rủi ro Git.** Toàn bộ phần máy chủ lúc đó chưa được commit. Em commit hiện trạng trước khi sửa gì khác.

Các câu và số liệu bị bỏ vì chưa có căn cứ, em liệt kê trong `docs/09-noi-dung-can-xac-nhan.md` để cửa hàng duyệt lại.

**b) Phase 2: kế hoạch giao diện** (`docs/08-ke-hoach-thiet-ke-giao-dien.md`)

Tài liệu này mô tả hệ thống màu, chữ, khoảng cách, các thành phần dùng chung (nút, ô nhập, thẻ sản phẩm, nhãn trạng thái đơn) và bố cục từng trang. Có bốn điểm em không tự quyết mà hỏi người hướng dẫn, cả bốn đều được duyệt theo đề xuất:

| # | Câu hỏi | Quyết định |
|---|---|---|
| 1 | Logo và dòng phụ | Biểu tượng bát vẽ bằng SVG, dòng phụ "Bếp ăn chó mèo" |
| 2 | Màu nút chính | Xanh rêu `#2D4A3E`; đất nung dành cho giá khuyến mãi |
| 3 | Cách ghi lựa chọn giao định kỳ | "Đăng ký giao định kỳ (giảm 10%): cửa hàng gọi xác nhận lịch giao", vì website chưa tự tạo đơn lặp lại |
| 4 | Video đầu trang chủ | Giữ video, hạ chiều cao tối đa 480 px; đổi khi có ảnh sản phẩm thật |

**c) Phase 3: làm theo kế hoạch**

Em làm 11 bước, mỗi bước một commit. Sau mỗi bước em chạy lại toàn bộ kiểm thử rồi mới sang bước sau.

| Bước | Nội dung |
|---|---|
| 1 | Đưa kịch bản kiểm thử trên Chrome vào repo (`npm run test:e2e`). Trước đó script nằm trong thư mục tạm trên máy em, người khác không chạy lại được |
| 2 | Tạo `tokens.css`, thống nhất font, nút dùng chung |
| 3 | Bỏ nội dung không có căn cứ. Thông tin liên hệ, tài khoản ngân hàng lấy từ file `.env`; chưa điền thì trang ghi "Đang cập nhật" |
| 4 | Header, footer, ngăn kéo giỏ hàng dùng chung cho mọi trang; header có ô tìm kiếm |
| 5 | Trang chủ mới chỉ còn vai trò giới thiệu. Công cụ tính khẩu phần và hướng dẫn đổi bữa tách thành trang riêng; đường dẫn cũ như `/#khau-phan` vẫn tự chuyển tới trang mới |
| 6 | Trang thực đơn: lọc theo loài, danh mục, nhu cầu, khoảng giá, còn hàng; nút "Xem thêm" (24 món mỗi lần); bộ lọc lưu trên đường dẫn nên gửi link cho người khác vẫn giữ bộ lọc; trên điện thoại bộ lọc mở thành bảng trượt |
| 7 | Trang chi tiết: mã SKU, giá gốc gạch ngang (thêm cột `compare_at_price`), thanh mua cố định trên điện thoại |
| 8 | Trang thanh toán: cách giao và phí lấy từ máy chủ, báo lỗi ngay tại từng ô, nút đặt hàng cố định ở đáy màn hình điện thoại |
| 9 | Trang tài khoản mới: đơn hàng (có nút Mua lại), sổ địa chỉ (tối đa 10 địa chỉ), thông tin cá nhân, đổi mật khẩu |
| 10 | Trang quản trị dùng chung màu và chữ với trang bán hàng; ô nhập giá gốc |
| 11 | SEO: máy chủ chèn tiêu đề, mô tả, ảnh chia sẻ và dữ liệu cấu trúc (JSON-LD `Product`) vào HTML của từng trang sản phẩm; tạo `sitemap.xml`, `robots.txt` từ dữ liệu thật; đặt thời gian lưu đệm cho file tĩnh |

Ở bước 11, em không đưa điểm đánh giá vào dữ liệu cấu trúc, vì website chưa có đánh giá thật. Sản phẩm mẫu `MAU-...` và các trang riêng tư (tài khoản, thanh toán, theo dõi đơn) được đánh dấu không cho Google lập chỉ mục.

Một chỗ em phải cân nhắc: để làm phần SEO mà không viết lại trang chi tiết bằng framework, máy chủ đọc file `product.html`, thay các thẻ trong `<head>` rồi mới trả về. Cách này không cần thêm thư viện nào. Các giá trị chèn vào đều được escape để tên sản phẩm có ký tự đặc biệt không phá được HTML.

Sau Phase 5, em chuyển nốt 7 trang phụ (404, Giới thiệu, Góc dinh dưỡng, Liên hệ, Đăng nhập, Đăng ký, Theo dõi đơn) sang bộ CSS mới. Bảy trang này vẫn tải hai file cũ `style.css` (35,8 KB) và `collections.css` (6,6 KB). Để không xóa nhầm thứ đang dùng, em viết một script mở từng trang trên Chrome, kể cả các trạng thái như tra đơn có kết quả, đăng nhập sai, gửi form trống, rồi liệt kê những quy tắc CSS cũ thật sự khớp với phần tử trên trang. Chỉ có 37 quy tắc khớp. Phần lớn là header và giỏ hàng, vốn đã có trong `layout.css`. Phần còn lại em chuyển sang file mới, viết bằng token. Sau đó em xóa hai file cũ và so ảnh chụp trước, sau ở 3 khổ màn hình theo từng điểm ảnh. Bốn trang giống hệt. Góc dinh dưỡng và Liên hệ đổi khối đầu trang cho giống các trang khác. Trang theo dõi đơn chỉ khác ở nút "Hủy đơn này", giờ dùng nút đỏ chuẩn. Khi xem lại hộp đọc bài ở Góc dinh dưỡng, em thấy nút "Chọn món ngay" bị gãy hai dòng và sửa luôn.

[Hình 5.8: Trang chủ sau đợt cải tiến — docs/images/30-trang-chu-moi.png]
[Hình 5.9: Trang thực đơn có bộ lọc — docs/images/31-thuc-don-moi.png]
[Hình 5.10: Trang chi tiết sản phẩm — docs/images/32-chi-tiet-moi.png]
[Hình 5.11: Trang thanh toán — docs/images/33-thanh-toan-moi.png]
[Hình 5.12: Trang tài khoản, mục sổ địa chỉ — docs/images/34-tai-khoan-moi.png]

### 5.7. Báo cáo doanh thu và xuất CSV

Mục "Tổng quan" trong trang quản trị chỉ tính theo số ngày gần nhất (mặc định 30 ngày) và không xuất ra file được. Cửa hàng cần xem doanh thu theo khoảng ngày bất kỳ và mở được bằng Excel, nên em thêm mục "Báo cáo".

- Chọn nhanh: hôm nay, 7 ngày, 30 ngày, tháng này, tháng trước; hoặc tự chọn từ ngày đến ngày, tối đa 366 ngày.
- Số liệu: doanh thu, số đơn, đơn hủy, giá trị trung bình, tiền hàng, giảm giá, phí giao; bảng theo từng ngày, theo hình thức thanh toán, 10 món bán chạy.
- Tải hai loại file CSV: tổng hợp theo ngày, hoặc danh sách từng đơn.

Ba lỗi em gặp hoặc phải đề phòng khi làm phần này:

1. **Ngày lệch múi giờ.** Cơ sở dữ liệu lưu giờ UTC. Nếu lọc "từ 01/12" theo UTC thì đơn đặt lúc 6 giờ sáng ngày 01/12 (giờ Việt Nam) bị tính vào ngày 30/11. Em đổi khoảng ngày sang giờ Việt Nam trước khi truy vấn, và nhóm theo ngày bằng `CONVERT_TZ(..., '+07:00')`. Kiểm thử TC-75 có các đơn đặt lúc 23h59 và 0h00, 0h30 giờ Việt Nam để kiểm tra đúng ranh giới ngày.
2. **Excel đọc sai tiếng Việt và mất số 0 đầu.** File CSV không có BOM thì Excel mở ra bị lỗi dấu. Số điện thoại `0908...` bị Excel hiểu là số và bỏ số 0. Em thêm BOM ở đầu file và ghi số điện thoại dưới dạng chữ.
3. **Chèn công thức vào CSV.** Nếu khách đặt tên là `=HYPERLINK(...)` thì khi nhân viên mở file, Excel sẽ chạy như công thức. Ô nào bắt đầu bằng `=`, `+`, `-`, `@` đều được thêm dấu `'` phía trước.

[Hình 5.13: Trang quản trị, mục Báo cáo — docs/images/35-admin-bao-cao.png]

### 5.8. Email báo đơn mới cho cửa hàng

Trước đây đơn mới chỉ nằm trong trang quản trị. Nhân viên phải mở trang ra thì mới biết có đơn, nên nếu bận thì đơn có thể nằm ở "Chờ xác nhận" khá lâu. Em thêm chức năng gửi email cho cửa hàng mỗi khi có đơn mới.

- Thư gửi tới các địa chỉ khai báo trong `ORDER_NOTIFY_EMAILS` (file `.env`), được nhiều địa chỉ.
- Tiêu đề có dạng "Đơn mới DC… · tổng tiền · tên khách", nhìn hộp thư là biết đơn nào.
- Nội dung thư có giờ đặt (giờ Việt Nam), tên, số điện thoại, địa chỉ, cách giao, cách thanh toán, ghi chú của khách, từng món, tiền hàng, giảm giá, phí giao và tổng tiền.
- Nút "Mở đơn trong trang quản trị" dẫn tới `/admin/#orders?q=MÃ_ĐƠN`. Em sửa trang quản trị để đọc mã đơn trên đường dẫn và điền sẵn vào ô tìm kiếm, nên bấm từ thư là thấy ngay đơn đó.

Để gửi email em dùng thư viện `nodemailer`. Tự viết phần kết nối SMTP và mã hóa TLS thì dễ sai, nên em không tự làm. Lần đầu em cài bản 7. Chạy `npm audit` thì thấy bản này có lỗ hổng mức cao, nên em nâng lên bản 10. Bản 10 không kéo thêm thư viện con nào, và `npm audit` báo 0 lỗ hổng.

Ba chỗ em phải tính khi làm phần này:

1. **Gửi thư lúc nào.** Nếu gửi trong giao dịch tạo đơn, khách phải chờ máy chủ thư trả lời. Thư gửi lỗi thì cả đơn cũng bị hủy theo. Còn nếu gửi trước khi lưu đơn mà lưu thất bại, cửa hàng lại nhận thư của một đơn không có thật. Em cho máy chủ trả kết quả cho khách trước, sau đó mới gửi thư ở chế độ chạy nền. Thư lỗi thì chỉ ghi vào log kèm mã đơn, còn đơn vẫn hiện trong trang quản trị như bình thường.
2. **Chữ khách nhập đi vào thư.** Tên, địa chỉ, ghi chú đều do khách gõ. Em mã hóa HTML các giá trị này trước khi đưa vào thư. Ở tiêu đề, em bỏ ký tự xuống dòng, để khách không chèn được dòng như `Bcc:` thêm người nhận.
3. **Kiểm thử không được gửi thư thật.** Khi chạy kiểm thử, thư được giữ trong bộ nhớ thay vì gửi đi, để bài kiểm thử đọc lại. TC-81 kiểm tra ba trường hợp: đặt đơn thì có đúng một thư; đơn lỗi thì không có thư; máy chủ thư hỏng thì đơn vẫn tạo được. Kiểm thử trên trình duyệt thì mở link trong thư và kiểm tra trang quản trị lọc đúng đơn.

Phần cấu hình (máy chủ thư, tài khoản, mật khẩu) nằm trong `.env`. Với Gmail phải dùng mật khẩu ứng dụng chứ không dùng mật khẩu đăng nhập. Em thêm lệnh `npm run mail:test` để gửi một thư thử. Lúc bật máy chủ, cửa sổ lệnh cũng báo email đã bật hay chưa, và có cảnh báo nếu không đăng nhập được máy chủ thư. Để trống cấu hình thì website chạy như cũ, chỉ không có email.

Em đã thử gửi qua một máy chủ SMTP giả lập chạy trên máy: thư tới đủ người nhận, tiêu đề tiếng Việt không bị lỗi dấu. Gửi qua Gmail thật thì chưa thử, vì cửa hàng chưa có tài khoản email dùng để gửi. [Điền kết quả sau khi thử với email thật của cửa hàng.]

[Hình 5.14: Email báo đơn mới, dữ liệu kiểm thử — docs/images/38-email-bao-don-moi.png]

### 5.9. Quên mật khẩu

Trước đây khách quên mật khẩu thì không tự làm gì được, phải nhắn cửa hàng. Mà trang quản trị cũng không có chức năng đổi mật khẩu cho khách. Em làm chức năng để khách tự lấy lại mật khẩu qua email, dùng chung cấu hình gửi thư ở mục 5.8.

Cách dùng: ở trang Đăng nhập, khách bấm "Quên mật khẩu?", nhập email. Máy chủ gửi một thư có link. Khách mở link, nhập mật khẩu mới hai lần, lưu xong thì được đăng nhập luôn và chuyển vào trang tài khoản.

Phần này dễ làm sai về bảo mật, nên em liệt kê từng chỗ phải tính:

1. **Không để lộ email nào đã đăng ký.** Nếu trang báo "email này chưa có tài khoản", người khác có thể thử từng email để biết ai là khách của cửa hàng. Nên dù email có tài khoản hay không, trang đều trả cùng một câu: "Nếu email này đã đăng ký... bạn sẽ nhận được thư". Đây cũng là cách trang đăng nhập đang làm với thông báo sai email hoặc sai mật khẩu.
2. **Không lưu mã gốc trong cơ sở dữ liệu.** Link chứa một mã ngẫu nhiên 32 byte. Bảng `password_resets` chỉ lưu SHA-256 của mã đó. Nếu bản sao lưu cơ sở dữ liệu bị lộ, người đọc được cũng không dựng lại được link. Em dùng SHA-256 chứ không dùng scrypt như mật khẩu, vì mã đã là chuỗi ngẫu nhiên dài, không đoán được như mật khẩu người dùng tự đặt.
3. **Link có hạn và chỉ dùng một lần.** Link hết hạn sau 30 phút. Đặt mật khẩu xong thì link đó và mọi link khác của tài khoản đều hết hiệu lực. Khi đặt mật khẩu, máy chủ khóa dòng của link (`SELECT ... FOR UPDATE`, giống lúc trừ kho), để hai lần bấm cùng lúc không cùng đổi được mật khẩu.
4. **Mã không nằm trong log.** Mã được đặt sau dấu `#` của đường dẫn. Trình duyệt không gửi phần sau dấu `#` lên máy chủ, cũng không gửi sang trang khác qua header Referer. Mở trang xong, mã bị xóa khỏi thanh địa chỉ, để khách có chụp màn hình hay gửi link cho người khác thì cũng không lộ.
5. **Không cho gửi thư liên tục.** Mỗi tài khoản nhận tối đa 3 thư mỗi giờ, mỗi địa chỉ IP gửi tối đa 5 yêu cầu trong 15 phút. Nếu không giới hạn, người khác có thể dùng chức năng này để gửi thư rác tới hộp thư của khách.
6. **Chỉ áp dụng cho tài khoản khách hàng.** Tài khoản nhân viên và quản trị viên có quyền xem dữ liệu của mọi khách. Nếu ai chiếm được hộp thư của nhân viên thì sẽ vào được trang quản trị. Vì vậy nhân viên quên mật khẩu thì nhờ quản trị viên. Quản trị viên quên mật khẩu thì chạy lệnh `npm run admin:password` trên máy chủ.

Khi làm phần này em mới để ý một chỗ hở có từ trước. Phiên đăng nhập là JWT lưu trong cookie, máy chủ không giữ danh sách phiên. Vì thế đổi mật khẩu xong, máy nào đã đăng nhập vẫn dùng tiếp được tới khi phiên hết hạn (7 ngày). Nếu tài khoản bị người khác chiếm, khách đổi mật khẩu cũng không đuổi được họ ra. Em thêm cột `password_changed_at` vào bảng `users`. Mỗi request, máy chủ so thời điểm tạo phiên với cột này, và phiên nào tạo trước lần đổi mật khẩu gần nhất thì không còn hiệu lực. Máy khách đang dùng để đổi mật khẩu được cấp phiên mới nên không bị đăng xuất. Sau mỗi lần đổi mật khẩu, khách cũng nhận một thư báo, để biết nếu không phải mình đổi.

Kiểm thử TC-82 đến TC-84 kiểm tra các điểm trên: cùng một câu trả lời cho email có và không có tài khoản, cơ sở dữ liệu chỉ có mã băm, giới hạn 3 thư mỗi giờ, link dùng lại hoặc quá 30 phút bị từ chối, máy khác bị đăng xuất. Kiểm thử trên trình duyệt chạy đủ các bước như khách thật, từ bấm "Quên mật khẩu?" tới đăng nhập lại bằng mật khẩu mới. Vì chưa có tài khoản email của cửa hàng, thư mới được kiểm tra trong chế độ kiểm thử (thư giữ trong bộ nhớ), chưa gửi qua Gmail thật.

Khi xem ảnh chụp trang Quên mật khẩu, em thấy form vẫn hiện sau khi đã gửi xong, nằm chồng với thông báo (lỗi 20 ở mục 6.5). Kiểm thử trên trình duyệt vẫn đạt, vì nó chỉ kiểm tra thuộc tính `hidden` chứ không kiểm tra phần tử có thật sự ẩn trên màn hình hay không. Em sửa CSS và đổi bài kiểm thử sang đọc trạng thái hiển thị thật. Ngoài ra, lúc đầu bước kiểm thử này lúc đạt lúc không: script điền form khi JavaScript của trang chưa tải xong. Em sửa cho script chờ trang tải xong rồi mới thao tác, sau đó chạy lại ba lần liền đều đạt.

[Hình 5.15: Trang Quên mật khẩu sau khi gửi yêu cầu — docs/images/39-quen-mat-khau.png]
[Hình 5.16: Trang Đặt mật khẩu mới, báo lỗi khi hai lần nhập không khớp — docs/images/40-dat-mat-khau-moi.png]

### 5.10. Giao diện trắng đen, nhóm đồ dùng và hiệu ứng

Đến cuối kỳ, website chỉ bán đồ ăn, trong khi khách nuôi chó mèo còn cần cát vệ sinh, đồ dùng, đồ chơi. Đợt này có bốn yêu cầu: thêm các nhóm đồ dùng cho thú cưng, đổi sang tông trắng đen, làm bố cục đẹp hơn và thêm hiệu ứng khi dùng. Trước khi làm, em chốt bốn điểm:

| Câu hỏi | Phương án chọn |
|---|---|
| Hàng đồ dùng lấy từ đâu khi cửa hàng chưa có danh sách hàng thật | Làm sẵn danh mục và trang, kèm một số sản phẩm mẫu có chữ "(mẫu)" để thử. Cửa hàng ẩn đi khi nhập hàng thật |
| Nhóm "Thuốc" | Đổi thành "Sức khỏe", chỉ bán hàng không kê đơn, web không ghi liều dùng |
| Màu | Trắng đen, giữ một màu nhấn đất nung |
| Hiệu ứng | Nhiều hiệu ứng, nhưng tắt hết khi máy người dùng bật chế độ giảm chuyển động |

**Màu và chữ.** Em đổi các biến màu trong `tokens.css` và thay những màu viết cứng trong các file CSS khác (màu xanh, màu kem) sang đen, trắng và các mức xám. Từng cặp màu chữ và nền em đều đo lại độ tương phản: chữ chính `#111111` trên nền trắng đạt 18,9:1, chữ phụ `#555555` đạt 7,5:1, màu nhấn đạt 5,4:1. Chữ chú thích ở chân trang nền đen lúc đầu chưa đủ, em đổi sang `#A8A8A8` (7,9:1).

**Danh mục.** Bản đầu em làm 5 danh mục ngoài thức ăn: Đồ dùng, Cát & vệ sinh, Sức khỏe, Tắm & chăm sóc, Đồ chơi. Sau đó em tham khảo cách chia danh mục của các cửa hàng thú cưng đang bán trên mạng và tách thành 11 danh mục con, gom vào 4 nhóm:

| Nhóm | Danh mục con |
|---|---|
| Phụ kiện & đồ dùng | Vòng cổ & dây dắt · Bát & bình nước · Nệm, nhà & chuồng · Balo & túi vận chuyển |
| Vệ sinh | Cát vệ sinh · Khay, tã & túi vệ sinh · Tắm & vệ sinh |
| Sức khỏe | Phòng ve rận · Vitamin & men tiêu hóa |
| Đồ chơi | Đồ chơi · Bàn cào móng |

Nhóm lưu ở cột mới `categories.group_name`, quản trị viên sửa được trong mục Danh mục. Hai danh mục cũ "Đồ dùng" và "Sức khỏe" không xóa mà ẩn đi khi không còn sản phẩm, để đơn hàng cũ vẫn đọc được tên danh mục. Em chỉ tham khảo cách chia nhóm. Tên, giá, mô tả và ảnh sản phẩm của cửa hàng khác thì em không lấy, vì đó là nội dung của họ, và khách có thể tưởng DOCA PET đang bán đúng những món hàng đó.

Có 26 sản phẩm mẫu (mã `MAU-...`), mỗi danh mục con ít nhất 2 món. Giá và tồn kho là số giả định. Mọi món đều có nhãn "Hàng mẫu" trên thẻ sản phẩm và ghi chú trên trang chi tiết.

**Ảnh sản phẩm mẫu.** Lúc đầu các món mẫu chỉ có ảnh vẽ theo nhóm, nên trang nhìn khá trống. Em thay bằng ảnh từ Unsplash. Giấy phép của Unsplash cho dùng miễn phí, kể cả mục đích thương mại. Khi chọn ảnh, em bỏ những ảnh có logo hoặc chữ của một hãng (ví dụ yếm có tag tên hãng, ảnh có biển quán ăn), và những ảnh không khớp với sản phẩm (ảnh lược chải lông cho món bàn chải đánh răng, ảnh chó cho món dành cho mèo). Lần đầu em chọn được 20 ảnh, nhưng nhiều ảnh chỉ chụp con vật, không thấy món hàng: món tã lót là ảnh chó con, món túi nhặt phân là ảnh người dắt chó, món khăn ướt lại là ảnh chải lông. Em tìm lại, ưu tiên ảnh chụp cận đồ vật giống cách các trang bán hàng thú cưng trình bày (chai không nhãn, dây dắt, chuồng gỗ, vòng cổ). Món nào không có ảnh khớp tên thì em đổi về ảnh vẽ, vì ảnh không khớp dễ làm khách hiểu nhầm hơn. Kết quả là 17 món có ảnh, 9 món dùng ảnh vẽ. Trên trang chi tiết, ảnh của món mẫu có nhãn "Ảnh minh họa". Tác giả và mã từng ảnh em ghi trong `docs/11-nguon-anh.md`. Nếu ảnh trên Unsplash bị gỡ thì trang tự chuyển sang ảnh vẽ.

**Nhóm Sức khỏe.** Trang chi tiết của mọi món thuộc nhóm này luôn có khung lưu ý: sản phẩm không thay thế khám và điều trị, phải đọc hướng dẫn trên bao bì và hỏi bác sĩ thú y trước khi dùng cho thú đang mang thai, còn nhỏ hoặc đang điều trị. Thành phần ghi "lấy theo nhãn sản phẩm thật khi nhập hàng", vì em không có số liệu thật để điền.

**Bố cục.**
- Thanh danh mục trên máy tính không đủ chỗ cho 15 mục, nên 4 danh mục thức ăn hiện thẳng, phần còn lại nằm trong menu thả xuống "Đồ dùng & chăm sóc" chia 4 cột theo nhóm. Menu mở được bằng chuột, bàn phím, phím Esc thì đóng và trả con trỏ về nút.
- Trang chủ có 8 ô danh mục (4 loại thức ăn và 4 nhóm), và một khu nền đen "Đồ dùng cho chó mèo" có nút lọc theo nhóm và băng sản phẩm trượt ngang.
- Bộ lọc ở trang danh sách có tiêu đề theo nhóm. Khi lọc đúng một nhóm thì tiêu đề trang là tên nhóm, ví dụ "Vệ sinh".

**Hiệu ứng.** Em viết hai file riêng `js/motion.js` và `css/motion.css`:
- chuyển trang mờ dần;
- thanh tiến độ khi cuộn, header đổ bóng khi cuộn;
- các khối hiện dần khi cuộn tới;
- thẻ sản phẩm nhấc lên khi rê chuột;
- ảnh sản phẩm bay vào giỏ hàng khi bấm "Thêm vào giỏ";
- số sản phẩm đếm lên;
- dải chữ chạy có nút tạm dừng.

Em đặt ra ba nguyên tắc. Một, chỉ thay đổi độ mờ và vị trí (`opacity`, `transform`), không làm bố cục xê dịch. Hai, phần tử đã nằm trong màn hình lúc mở trang thì không bị ẩn đi để chờ hiệu ứng. Ba, nếu máy tắt JavaScript hoặc bật "giảm chuyển động" thì trang hiện đầy đủ và đứng yên. Dải chữ chạy có nút tạm dừng vì WCAG yêu cầu nội dung tự chuyển động quá 5 giây phải dừng được.

**Kiểm thử.** Bộ kiểm thử trên trình duyệt mặc định giả lập chế độ giảm chuyển động, để ảnh chụp không bị lệch do hiệu ứng đang chạy dở. Em thêm 6 bước riêng có bật hiệu ứng: khối hiện dần và thanh tiến độ, ảnh bay vào giỏ, nút dừng dải chữ, menu đồ dùng bằng bàn phím, khung lưu ý của nhóm Sức khỏe, và tắt hết hiệu ứng khi bật giảm chuyển động. Kiểm thử API thêm TC-54b cho phần nhóm danh mục ở trang quản trị.

Hai lỗi em gặp ở đợt này (lỗi 22, 23 ở mục 6.5):
- Thanh "Thêm vào giỏ" cố định ở cuối màn hình điện thoại không hiện khi khách cuộn một lần qua nút mua. Em dùng IntersectionObserver để biết nút mua đã ra khỏi màn hình, nhưng nó chỉ báo khi phần tử đổi trạng thái giao với màn hình. Cuộn nhảy thẳng từ dưới lên trên thì không có lần nào "giao", nên không có báo. Em đổi sang đo vị trí nút mỗi lần cuộn.
- Lệnh nạp dữ liệu báo thiếu cột `group_name` khi chạy trên cơ sở dữ liệu đã có từ trước. Cột mới vốn chỉ được thêm khi máy chủ khởi động, còn lệnh nạp dữ liệu chạy riêng. Em cho lệnh nạp dữ liệu tự thêm cột trước khi ghi, nên nạp lên TiDB cũng chạy được.

Ngoài ra, khi xem ảnh chụp em thấy chữ "Ồ" trong ảnh vẽ bị tách dấu ở font Georgia, nên đổi sang Arial. Băng sản phẩm thì lúc hiện 4 thẻ, lúc hiện 5 thẻ tùy độ rộng màn hình, em sửa cho cố định 4 thẻ trên máy tính.

[Hình 5.17: Trang chủ giao diện trắng đen — docs/images/41-trang-chu-trang-den.png]
[Hình 5.18: Menu "Đồ dùng & chăm sóc" chia 4 nhóm — docs/images/42-menu-do-dung.png]
[Hình 5.19: Khu "Đồ dùng cho chó mèo" ở trang chủ, ảnh minh họa từ Unsplash — docs/images/43-khu-do-dung.png]
[Hình 5.20: Lọc theo nhóm Vệ sinh, bộ lọc có tiêu đề nhóm — docs/images/44-loc-theo-nhom.png]
[Hình 5.21: Sản phẩm mẫu nhóm Sức khỏe, có nhãn ảnh minh họa và khung lưu ý — docs/images/45-san-pham-suc-khoe.png]

### 5.11. Giới thiệu doanh nghiệp và đăng ký đại lý

Cuối kỳ, doanh nghiệp đổi yêu cầu: website cần giới thiệu được công ty, gồm trang chủ (định vị doanh nghiệp, nhóm khách hàng, năng lực cung ứng), danh mục sản phẩm, giới thiệu doanh nghiệp, đăng ký đại lý và liên hệ. Em so với website đang có thì thấy danh mục sản phẩm và trang liên hệ đã có. Còn thiếu ba phần: trang chủ chưa nói DOCA PET là ai và bán cho ai, trang giới thiệu chủ yếu là câu quảng cáo, và chưa có chỗ cho cửa hàng khác đăng ký nhập hàng.

Trước khi làm, em hỏi lại doanh nghiệp bốn điều. Doanh nghiệp trả lời: vẫn giữ bán lẻ online, vẫn hiện giá, vẫn giữ nhóm đồ dùng. Cửa hàng chưa có văn bản chính sách đại lý, nên em đề xuất nội dung để cửa hàng duyệt, và tránh kiểu câu chữ nghe như máy viết.

**Tìm nội dung tham khảo.** Em tìm trang đại lý của các hãng thức ăn thú cưng trong nước nhưng không thấy hãng nào công bố chiết khấu hay điều kiện nhập hàng cụ thể. Em dùng hai nguồn:
- Luật Thương mại 2005, Điều 167: bên làm đại lý phải là thương nhân. Vì vậy form có hỏi tình trạng đăng ký kinh doanh, nhưng người chưa có vẫn gửi được, vì giấy tờ chỉ cần khi ký hợp đồng.
- Trang tuyển đại lý của Sapo: em tham khảo thứ tự các khối trên trang (ai đăng ký được, quyền lợi, các bước, câu hỏi thường gặp, form). Em không chép câu chữ.

Em đặt ra một nguyên tắc: con số nào chưa có căn cứ thì không ghi. Chiết khấu, số lượng nhập tối thiểu, khu vực bán, sản lượng mỗi tháng, thời gian gọi lại đều chưa có, nên trang chỉ ghi "thỏa thuận trong hợp đồng" hoặc "nhân viên sẽ gọi lại". Những số đang hiện trên trang thì có nguồn: số món và số danh mục đếm thẳng từ cơ sở dữ liệu lúc tải trang, hạn 60 ngày ở ngăn đông lấy từ bảng bảo quản đã có. Danh sách những gì cửa hàng cần chốt em ghi trong `docs/12-gioi-thieu-va-dai-ly.md`.

**Trang chủ.** Em thêm khu "Về DOCA PET" ngay dưới ảnh đầu trang: một đoạn nói DOCA PET nấu thức ăn gì và bán thêm đồ dùng gì, cùng ba nhóm khách (người nuôi chó mèo, cửa hàng và người bán online, phòng khám và spa), mỗi nhóm có link đến đúng trang cần xem. Khu "Cách DOCA PET làm" đổi thành "Năng lực cung ứng" với bốn con số (100 món ăn, 4 dòng thức ăn, 11 danh mục đồ dùng, hạn 60 ngày ở ngăn đông) và ba ý: nấu theo mẻ nhỏ, ghi hạn bảo quản trên hộp, bán lẻ và cung cấp cho đại lý. Cuối trang có một khối nền đen mời đăng ký đại lý.

**Trang giới thiệu.** Em viết lại cho gọn và bỏ những chữ như "tuyệt đối", "100%", "ngay lập tức", vì cửa hàng chưa chứng minh được những điều đó. Em thêm phần "DOCA PET bán gì, cho ai" và phần "Thông tin doanh nghiệp". Tên doanh nghiệp và mã số thuế lấy từ `.env`. Chưa điền thì trang ghi "Đang cập nhật", không để số mẫu.

**Trang đăng ký đại lý** (`dai-ly.html`) có sáu phần: ai có thể đăng ký, hàng có thể nhập (số món theo từng dòng thức ăn và nhóm đồ dùng), đại lý được hỗ trợ gì, bốn bước hợp tác, câu hỏi thường gặp và form. Form hỏi tên cửa hàng, người liên hệ, số điện thoại, email (không bắt buộc), tỉnh/thành, loại hình kinh doanh, nhóm hàng muốn nhập và tình trạng đăng ký kinh doanh. Khách đã đăng nhập thì tên, số điện thoại, email được điền sẵn.

**Máy chủ và trang quản trị.**
- Bảng mới `dealer_applications`. Nhóm hàng muốn nhập lưu thành chuỗi kiểu `thuc_an,do_dung`, vì chỉ có hai giá trị nên em không tách bảng riêng. Bảng được tạo tự động khi máy chủ khởi động, nên bản demo trên TiDB không cần nạp lại dữ liệu.
- `POST /api/dealers`: máy chủ kiểm tra lại mọi trường, chuẩn hóa số điện thoại, giới hạn 3 lần gửi trong 10 phút cho mỗi địa chỉ IP để tránh bị gửi rác.
- Nếu đã cấu hình email (mục 5.8), cửa hàng nhận một thư có tiêu đề "Đăng ký đại lý · tên cửa hàng · tỉnh". Tên cửa hàng do người ngoài nhập, nên em bỏ ký tự xuống dòng khỏi tiêu đề thư và mã hóa HTML trong nội dung thư. Thư gửi sau khi đã trả lời khách, nên lỗi gửi thư không làm mất đơn đăng ký.
- Trang quản trị có thêm mục "Đăng ký đại lý": lọc theo trạng thái (Mới, Đang liên hệ, Đã ký, Không hợp tác), ghi chú nội bộ, số đơn mới hiện ở menu và trang tổng quan.

**Kiểm thử.** Em thêm TC-85 (gửi đơn hợp lệ và 6 kiểu dữ liệu sai, kiểm tra tiêu đề thư) và TC-86 (nhân viên xem, lọc, đổi trạng thái; khách bị chặn). Kiểm thử trên trình duyệt thêm 4 bước: gửi form (bấm gửi khi form trống thì báo lỗi và đưa con trỏ về ô đầu tiên còn thiếu, gửi đủ thông tin thì báo đã nhận), mở mục "Đăng ký đại lý" trong trang quản trị, đổi trạng thái đơn vừa gửi, và kiểm tra trang đại lý không bị tràn ngang trên điện thoại. Trang đại lý cũng được thêm vào script rà soát.

Khi chạy kiểm thử trên trình duyệt lần đầu, bước gửi form thất bại vì báo "Vui lòng nhập số điện thoại". Tài khoản khách trong kiểm thử không lưu số điện thoại nên ô này không được điền sẵn. Form làm đúng, nên em sửa kịch bản kiểm thử cho điền thêm số điện thoại. Bốn lỗi khác em gặp ở đợt này là lỗi 24 đến 27 ở mục 6.5. Ba lỗi giao diện em chỉ thấy khi mở ảnh chụp ra xem, kiểm thử tự động vẫn đạt.

[Hình 5.22: Khu "Về DOCA PET" và ba nhóm khách hàng ở trang chủ — docs/images/47-trang-chu-gioi-thieu.png]
[Hình 5.23: Khu "Năng lực cung ứng" và khối mời đăng ký đại lý — docs/images/48-nang-luc-cung-ung.png]
[Hình 5.24: Thông tin doanh nghiệp ở trang giới thiệu, chưa điền thì ghi "Đang cập nhật" — docs/images/49-thong-tin-doanh-nghiep.png]
[Hình 5.25: Đầu trang đăng ký đại lý — docs/images/50-trang-dai-ly.png]
[Hình 5.26: Hàng có thể nhập (số món đếm từ cơ sở dữ liệu) và phần hỗ trợ đại lý — docs/images/51-dai-ly-hang-ho-tro.png]
[Hình 5.27: Form đăng ký đại lý sau khi gửi, dữ liệu kiểm thử — docs/images/52-gui-dang-ky-dai-ly.png]
[Hình 5.28: Mục "Đăng ký đại lý" trong trang quản trị, dữ liệu kiểm thử — docs/images/53-admin-dai-ly.png]

### 5.12. Hàng thật của cửa hàng, kho theo lô và đối soát tiền

Mục này ghi các việc em làm từ ngày 22 đến 26/12/2026 để website sát với cách cửa hàng bán hàng thật. Phần lớn nằm ngoài thời gian thực tập ghi trong nhật ký, em ghi riêng để không lẫn với các đợt trước.

**a) Xử lý đơn hằng ngày**

- **Báo đơn mới ngay trong trang quản trị.** Trang hỏi máy chủ mỗi 30 giây. Có đơn mới thì hiện khung báo, số trên tiêu đề tab và chuông (tắt được).
- **In phiếu giao khổ A5** cho một hoặc nhiều đơn: ô đánh dấu khi soạn hàng, ghi chú của khách, số tiền phải thu hộ, chỗ ký nhận.
- **Đổi trạng thái nhiều đơn cùng lúc**, tối đa 50 đơn. Đơn nào không đúng quy trình thì được báo lại, các đơn còn lại vẫn chuyển. Em không cho hủy hàng loạt, vì bấm nhầm thì khó sửa.
- **Ngày nhận dự kiến** hiện ở trang sản phẩm, trang thanh toán và trang tra cứu đơn. Giao hỏa tốc chỉ nhận địa chỉ ở TP.HCM, và máy chủ cũng kiểm tra lại chứ không chỉ khóa nút trên giao diện.
- **Ô chọn tỉnh/thành và phường/xã** theo danh mục hành chính hai cấp có hiệu lực từ 01/07/2025 (34 tỉnh/thành, 3.321 phường, xã, đặc khu). Địa chỉ cũ đã lưu vẫn hiện, có ghi chú "(địa chỉ cũ)". Nếu không tải được danh mục thì trang quay về ô nhập tay.

**b) Kho theo lô và hạn dùng**

Pate, hạt khô, bánh thưởng đều có hạn dùng, nhưng trước đây kho chỉ biết tổng số còn lại. Giờ mỗi lần nhập kho, nhân viên ghi thêm hạn dùng, ngày sản xuất và mã lô.

1. **Bán lô hạn gần nhất trước.** Khi khách đặt hàng, máy chủ lấy hàng từ lô còn hạn có ngày hết hạn sớm nhất, trong cùng giao dịch tạo đơn. Bảng `order_batch_items` ghi lại đơn đó đã lấy bao nhiêu từ lô nào.
2. **Hủy đơn thì trả về đúng lô.** Nhờ bảng trên, hàng không bị cộng nhầm sang lô khác. Nếu một lô bị lỗi, cửa hàng cũng tra được lô đó đã giao cho đơn nào.
3. **Hàng quá hạn tự ngừng bán.** Số khách thấy trên website là tồn kho trừ đi phần quá hạn. Lô còn 7 ngày trở xuống thì được báo "sắp hết hạn".
4. **Ghi hủy hàng** kèm lý do (hết hạn, hỏng bao bì, lỗi chất lượng, lý do khác), có báo cáo hàng hủy theo khoảng ngày.

Đồ dùng không có hạn dùng thì không cần nhập lô và vẫn bán như cũ.

**c) Giá vốn, lãi gộp và đối soát tiền**

Phần này chỉ quản trị viên xem được.

- Giá vốn tính bình quân gia quyền mỗi lần nhập hàng có ghi giá nhập. Ví dụ đang có 10 gói giá vốn 40.000đ, nhập thêm 10 gói giá 50.000đ thì giá vốn mới là 45.000đ.
- Đơn hàng lưu lại giá vốn lúc bán, nên lần nhập sau không làm thay đổi lãi của đơn cũ. Lãi gộp bằng tiền hàng sau giảm giá trừ giá vốn, chưa trừ phí giao và chi phí khác. Món chưa có giá vốn thì được đánh dấu và không tính vào lãi, để con số không bị sai.
- Mục "Đối soát tiền" liệt kê đơn COD đã giao mà cửa hàng chưa nhận tiền từ người giao, đơn chuyển khoản chờ quá 24 giờ, và các khoản đã hoàn. Hoàn tiền phải ghi số tiền và lý do.

**d) Email báo trạng thái đơn cho khách**

Trang thanh toán có thêm ô email, không bắt buộc. Khách nhập email thì nhận thư khi đơn được tiếp nhận, được xác nhận, đang giao, đã giao hoặc bị hủy. Bước "Đang chuẩn bị hàng" không gửi, để khách không nhận quá nhiều thư. Thư không ghi địa chỉ và số điện thoại, phòng khi khách gõ nhầm email của người khác. Cách gửi giống mục 5.8: gửi sau khi đơn đã lưu, thư lỗi không ảnh hưởng đến đơn. Phần này mới kiểm tra ở chế độ kiểm thử, chưa gửi qua hộp thư thật.

**e) Đưa hàng thật lên website**

- Cửa hàng cung cấp thông tin công ty và logo. Em đưa tên công ty, mã số thuế vào trang Giới thiệu và chân trang. Địa chỉ, hotline, giờ mở cửa lấy từ trang danh bạ công khai, đang chờ công ty xác nhận.
- Em nhập 50 sản phẩm theo ảnh hàng cửa hàng gửi và 5 loại hạt khô Freshtrino cửa hàng xác nhận có bán. Tên, vị, khối lượng đọc từ bao bì trong ảnh. Chỗ nào không đọc được thì em không ghi, và em không tự điền thành phần hay chỉ số dinh dưỡng.
- Chỉ ba món có nhãn giá của cửa hàng trong ảnh. Các món còn lại em đặt giá tạm theo giá tham khảo và ghi nguồn từng món trong `docs/09` mục 2a.
- 100 món nấu sẵn và 26 sản phẩm mẫu được ẩn chứ không xóa, để đơn cũ vẫn tra được. Danh mục chưa có hàng thì tự ẩn khỏi menu.
- Em viết lại chữ trên các trang theo cửa hàng bán lẻ. "Thực đơn" đổi thành "Danh mục sản phẩm", "Bếp đang chuẩn bị" đổi thành "Đang chuẩn bị hàng", danh mục pate đổi tên thành "Pate & thức ăn ướt". Các câu về bếp nấu, giao lạnh, bảo quản 60 ngày ở ngăn đông được bỏ.

**f) Giao diện theo logo cửa hàng**

Đầu trang chủ chia đôi: bên trái là video ngắn trên nền đen cùng hai nút chính, bên phải là bốn ảnh hàng thật trên nền vàng, bấm vào thì tới danh mục. Video vẫn là video tạm lấy từ Pexels, chờ cửa hàng quay video thật. Khu "Năng lực cung ứng" ở mục 5.11 đổi sang bốn con số đếm từ cơ sở dữ liệu: số loại thức ăn, số dòng thức ăn, số danh mục đồ dùng và số món đồ dùng đang bán.

**Kiểm thử.** Em thêm TC-87 đến TC-96 cho báo đơn mới, in phiếu, đổi trạng thái hàng loạt, lô hàng, giá vốn, đối soát, hoàn tiền và thư báo khách; TC-21b cho giao hỏa tốc ngoài TP.HCM. Các lỗi gặp ở phần này là lỗi 28 đến 33 ở mục 6.5.

[Hình 5.29: Trang chủ hiện tại, video và ảnh hàng thật — docs/images/60-trang-chu-hien-tai.png]
[Hình 5.30: Danh mục sản phẩm với hàng thật — docs/images/61-danh-muc-hang-that.png]
[Hình 5.31: Trang chi tiết sản phẩm — docs/images/62-chi-tiet-hang-that.png]
[Hình 5.32: Báo đơn mới trong trang quản trị, dữ liệu kiểm thử — docs/images/63-admin-bao-don-moi.png]
[Hình 5.33: Phiếu giao hàng in từ trang quản trị, dữ liệu kiểm thử — docs/images/64-phieu-giao-hang.png]
[Hình 5.34: Kho theo lô và hạn dùng, dữ liệu kiểm thử — docs/images/65-kho-theo-lo.png]
[Hình 5.35: Mục Đối soát tiền, dữ liệu kiểm thử — docs/images/66-doi-soat-tien.png]
[Hình 5.36: Trang chủ hiện tại trên điện thoại — docs/images/67-mobile-trang-chu-hien-tai.png]

---

## Chương 6. Kiểm thử và triển khai

Chi tiết trong `docs/04-kiem-thu.md` và `docs/05-cai-dat-va-trien-khai.md`.

### 6.1. Kiểm thử tự động

| Loại | Lệnh | Đợt đầu (15/12) | Cải tiến (16/12) | Email, mật khẩu, demo (20/12) | Trắng đen, đồ dùng (21/12) | Đại lý (21/12) |
|---|---|---|---|---|---|---|
| Kiểm thử đơn vị | `npm test` | 19 / 19 đạt | 26 / 26 đạt | 34 / 34 đạt | 34 / 34 đạt | 34 / 34 đạt |
| Kiểm thử API | `npm test` | 23 / 23 đạt (TC-01 đến TC-61) | 40 / 40 đạt (TC-01 đến TC-80) | 44 / 44 đạt (TC-01 đến TC-84) | 45 / 45 đạt (thêm TC-54b) | 47 / 47 đạt (thêm TC-85, TC-86) |
| Kiểm thử trên trình duyệt (Chrome headless) | `npm run test:e2e` | 32 / 32 đạt | 63 / 63 đạt | 67 / 67 đạt | 73 / 73 đạt | 77 / 77 đạt |
| Rà soát các trang ở 3 khổ màn hình | `npm run test:audit` | chưa có | 23 trang, 0 lỗi | 25 trang, 0 lỗi | 25 trang, 0 lỗi | 26 trang, 0 lỗi |

Các ngày trong bảng đều thuộc năm 2026. Kiểm thử đơn vị gồm tính tiền, kiểm tra dữ liệu, bảo mật, xuất CSV, nén gzip và nội dung email. Ở cả năm lần, kiểm thử trên trình duyệt không ghi nhận lỗi JavaScript hay request lỗi nào. Ở lần thứ ba, em còn bật chế độ SQL chặt cho MariaDB trên máy (cùng các chế độ mà TiDB, cơ sở dữ liệu của bản demo, bật sẵn, xem mục 6.6) rồi chạy lại toàn bộ kiểm thử, và cũng đạt hết.

Sau phần hoàn thiện ở mục 5.12, kết quả như sau:

| Loại | Kết quả | Ngày chạy |
|---|---|---|
| Kiểm thử đơn vị | 56 / 56 đạt | 26/12/2026 |
| Kiểm thử API | 58 / 58 đạt (thêm TC-21b, TC-87 đến TC-96) | 26/12/2026 |
| Rà soát 26 trang ở 3 khổ màn hình | 0 lỗi, không có lỗi JavaScript hay lỗi mạng | 26/12/2026 |
| Kiểm thử trên trình duyệt | 93 / 93 đạt | 25/12/2026 |

Lần chạy trình duyệt ngày 25/12 là trước khi thêm ô chọn phường/xã và banner video. Kịch bản hiện có 94 bước. [Chạy lại `npm run test:e2e` trên máy và điền kết quả của bản hiện tại.]

Kiểm thử API chạy trên một cơ sở dữ liệu riêng (`doca_pet_test`). Cơ sở dữ liệu này bị xóa và tạo lại mỗi lần chạy, nên không đụng đến dữ liệu đang dùng.

Một số test case em thấy có ý nghĩa nhất:

| Mã | Tình huống |
|---|---|
| TC-20 | Gửi kèm giá giả 1.000đ khi đặt hàng → máy chủ bỏ qua, tính theo giá trong cơ sở dữ liệu |
| TC-21 | Đặt nhiều hơn số còn trong kho → bị từ chối, kho không đổi |
| TC-41 | Khách tự hủy đơn → kho được cộng lại; hủy lần hai bị chặn |
| TC-50 | Gọi API quản trị khi chưa đăng nhập → 401; bằng tài khoản khách → 403 |
| TC-53 | Đổi giá → đơn mới theo giá mới, đơn cũ giữ giá cũ |
| TC-60 | Nhập `' OR 1=1 --` vào ô tìm đơn → không lỗi, không lộ toàn bộ đơn |
| TC-90 | Bán hàng có nhiều lô → lấy lô hạn gần nhất trước; hủy đơn thì trả đúng lô |
| TC-91 | Lô quá hạn → không bán được, có cảnh báo ở trang tổng quan |
| TC-93 | Nhập hàng hai lần với giá khác nhau → giá vốn tính bình quân, đơn giữ giá vốn lúc bán; nhân viên không xem được |

Kiểm thử trên trình duyệt dùng một script điều khiển Chrome. Script bấm nút và điền form như người dùng thật: đặt hàng từ đầu đến cuối, hủy đơn, đăng ký, vào từng mục quản trị, và mở các trang ở khổ điện thoại 390px để kiểm tra không bị tràn ngang (đợt đầu là bốn trang, đến cuối kỳ là tám trang, có cả trang đăng ký đại lý). Ở đợt cải tiến, script này được đưa vào repo (`server/tests/e2e/`) và thêm các bước cho trang mới: lọc thực đơn, sổ địa chỉ, mua lại đơn cũ, báo cáo doanh thu, tải file CSV. Sau đó em thêm một bước cho email báo đơn mới (mục 5.8), ba bước cho quên mật khẩu (mục 5.9), 6 bước cho hiệu ứng (mục 5.10) và 4 bước cho trang đăng ký đại lý (mục 5.11).

### 6.2. Rà soát giao diện, truy cập và hiệu năng (Phase 4)

Bộ kiểm thử ở mục 6.1 chỉ kiểm tra chức năng. Đợt đầu em đã gặp ba lỗi giao diện mà kiểm thử vẫn đạt (lỗi 6, 7, 8 ở mục 6.5), nên ở Phase 4 em viết thêm script `server/tests/e2e/audit.js` (lệnh `npm run test:audit`). Script mở 23 trang (sau này là 25 trang khi thêm hai trang quên mật khẩu, rồi 26 trang khi thêm trang đăng ký đại lý), mỗi trang ở ba khổ màn hình 1440, 1024 và 390 px, chụp ảnh toàn trang để em xem lại bằng mắt, và kiểm tra:

- trang có bị tràn ngang không;
- ảnh lỗi, ảnh thiếu chữ thay thế (`alt`), ảnh thiếu kích thước;
- nút và ô nhập có tên cho trình đọc màn hình không, có `id` nào trùng không;
- thứ tự tiêu đề (không nhảy từ `h1` xuống `h3`);
- độ tương phản chữ theo chuẩn WCAG AA (tối thiểu 4,5:1 với chữ thường);
- vùng bấm trên điện thoại không nhỏ hơn 24 px;
- thẻ SEO: tiêu đề, mô tả, ngôn ngữ; trang riêng tư phải có `noindex`.

Hiệu năng đo ở khổ điện thoại, giả lập mạng 4G chậm và CPU chậm 4 lần, giống cấu hình Lighthouse cho điện thoại. Hai chỉ số em theo dõi: LCP (thời gian hiện nội dung chính, tốt khi ≤ 2,5 s) và CLS (mức độ bố cục bị xê dịch khi tải, tốt khi ≤ 0,1).

| Trang | LCP: trước → sửa Phase 4 → thêm gzip | CLS: trước → sửa Phase 4 → thêm gzip |
|---|---|---|
| Trang chủ | 4,2 s → 1,1 s → 0,8 s | 0,159 → 0,041 → 0,043 |
| Chi tiết sản phẩm | 4,3 s → 2,8 s → 2,3 s | 0,731 → 0,026 → 0,026 |
| Thực đơn | 5,0 s → 3,7 s → 2,5 s | 0,171 → 0,065 → 0,001 |

Sau các sửa ở Phase 4, CLS của cả ba trang đã vào mức tốt nhưng LCP của trang chi tiết và trang thực đơn vẫn trên 2,5 s. Nguyên nhân chính em tìm được là danh sách sản phẩm `/api/products` nặng 173 KB và máy chủ Node chưa nén phản hồi.

Lúc đầu em định để Nginx nén khi triển khai. Sau đó em viết thêm một middleware nén gzip cho Node (`server/src/middleware/compression.js`), dùng thư viện `zlib` có sẵn nên không phải cài thêm gói nào. Middleware chỉ nén phản hồi dạng chữ từ 1 KB trở lên (HTML, CSS, JS, JSON, SVG, CSV). Ảnh, video, request HEAD và video tải từng đoạn (mã 206) được gửi nguyên. `/api/products` giảm từ 172,6 KB xuống 19,8 KB. Một chỗ em phải để ý là ETag: file đã nén phải dùng ETag yếu (`W/...`), nếu không thì trình duyệt có thể dùng nhầm bản đệm. Kiểm thử TC-80 kiểm tra trình duyệt gửi lại ETag này thì vẫn nhận 304.

Sau khi thêm gzip, LCP trang thực đơn còn 2,46 s, vừa dưới ngưỡng. Ảnh vẫn lấy từ máy chủ Unsplash bên ngoài nên tốc độ còn phụ thuộc vào đó.

Lần chạy cuối không còn lỗi nào. Các lỗi tìm được và cách sửa em ghi ở mục 6.5, từ dòng 9 trở đi.

Sau khi đổi giao diện trắng đen (mục 5.10), em chạy lại script này. Trang chủ có LCP khoảng 0,7 s, CLS 0,017. Trang thực đơn có LCP 2,4 s, vẫn dưới ngưỡng 2,5 s. Số đo này lấy ở chế độ giảm chuyển động, vì đây là chế độ mặc định của script. Ở một lần chạy, trang Liên hệ có CLS 0,071. Em chạy lại hai lần thì đều ra 0, nên đó là dao động giữa các lần đo chứ không phải lỗi.

Sau khi thêm trang đăng ký đại lý (mục 5.11), trang này có LCP 0,7 s, CLS 0. Ở lần chạy đó, trang thực đơn đo được LCP 2,54 s, vượt ngưỡng 2,5 s một chút. Phần tử chậm nhất là ảnh sản phẩm tải từ Unsplash, nên số đo dao động quanh ngưỡng giữa các lần chạy. Em ghi lại để theo dõi; khi cửa hàng có ảnh thật lưu trên máy chủ riêng thì đo lại.

Ngày 25/12/2026, sau khi đổi sang ảnh hàng thật lưu trên máy chủ của website (mục 5.12), em đo lại. Lần đầu có bốn trang chậm hơn ngưỡng, vì thẻ sản phẩm chỉ rộng khoảng 200 px mà tải ảnh 800 px. Em tạo thêm bản ảnh 400 px và sửa các lỗi 30 đến 32 ở mục 6.5. Trang "Thực đơn" trước đây nay là trang Danh mục sản phẩm.

| Trang | LCP: trước → sau khi sửa | CLS: trước → sau khi sửa | Dung lượng tải |
|---|---|---|---|
| Trang chủ | 0,72 s → 0,72 s | 0,016 → 0,016 | 468 → 216 KB |
| Danh mục sản phẩm | 3,73 s → 2,61 s | 0,097 → 0,003 | 789 → 321 KB |
| Chi tiết sản phẩm (pate) | 2,20 s → 0,69 s | 0,121 → 0,018 | 139 → 99 KB |
| Chi tiết sản phẩm (đồ dùng) | 3,19 s → 1,27 s | 0,102 → 0,013 | 347 → 163 KB |
| Giới thiệu | 2,75 s → 0,78 s | 0,037 → 0,037 | 94 → 95 KB |

Trang Danh mục vẫn vượt ngưỡng 2,5 s khoảng 0,1 s, vì ảnh chỉ bắt đầu tải sau khi trang lấy xong danh sách sản phẩm từ máy chủ. Muốn nhanh hơn thì máy chủ phải điền sẵn thẻ sản phẩm vào HTML. Em chưa làm vì phải sửa nhiều mà chỉ lợi khoảng 0,1 s.

### 6.3. Rà soát cuối (Phase 5)

Ở Phase 5, em đọc lại mã của đợt cải tiến và đối chiếu từng yêu cầu trong `PROJECT.md` (mục 5.6). Ngoài chạy lại toàn bộ kiểm thử, em làm thêm:

| Việc | Kết quả |
|---|---|
| Kiểm tra liên kết nội bộ trên 17 trang | 87 địa chỉ, không có liên kết hỏng |
| `npm audit --omit=dev` (lỗ hổng trong thư viện) | 0 lỗ hổng |
| Bấm Tab 25 lần trên 7 trang chính | Lần nào cũng thấy viền focus, người dùng bàn phím biết mình đang ở đâu |
| Đọc lại các chỗ đưa dữ liệu vào HTML và các câu SQL | Đều qua hàm escape; câu SQL đều có tham số |
| Kiểm tra quyền của API mới (sổ địa chỉ, báo cáo) | Đều yêu cầu đăng nhập và đúng vai trò |

Kết quả đối chiếu và danh sách việc cửa hàng cần làm trước khi chạy thật nằm trong `docs/10-tong-ket.md`.

### 6.4. Kiểm thử thủ công

[Điền kết quả bảng UI-01 đến UI-14 trong docs/04-kiem-thu.md sau khi tự kiểm tra trên điện thoại thật.]

### 6.5. Lỗi phát hiện và cách sửa

| # | Lỗi | Nguyên nhân | Cách sửa |
|---|---|---|---|
| 1 | Hai trang dùng hai giỏ hàng, hai cách tính phí giao hàng | Mỗi trang tự viết dữ liệu và quy tắc riêng | Gom về một chỗ, sau đó chuyển hẳn về máy chủ |
| 2 | Khách sửa được giá trong `localStorage` | Bản đầu tính tiền ở trình duyệt | Máy chủ tự tính lại từ cơ sở dữ liệu |
| 3 | Câu SQL viết chuỗi bằng nháy kép | Nháy kép không phải chuẩn SQL cho chuỗi | Đổi sang nháy đơn |
| 4 | Lệnh chạy kiểm thử báo không tìm thấy module trên Node 25 | Node bản mới không nhận thư mục làm tham số | Dùng mẫu đường dẫn `"server/tests/**/*.test.js"` |
| 5 | Kiểm thử API bị chặn 429 giữa chừng | Bộ giới hạn tần suất tính cả request kiểm thử | Tắt giới hạn khi chạy kiểm thử, kiểm thử riêng bộ giới hạn |
| 6 | Header các trang phụ bị đẩy xuống dòng, đè lên nội dung | Trang chủ và trang phụ dùng chung tên lớp CSS `.header-inner` | Viết quy tắc riêng cho header trang phụ |
| 7 | Biểu đồ doanh thu xếp đơn đặt lúc 0h–7h sáng vào ngày hôm trước | Nhóm theo ngày UTC | Nhóm theo giờ Việt Nam (UTC+7) |
| 8 | Nút "Tra cứu đơn" bị ép thành 3 dòng chữ | Thêm ô số điện thoại nhưng khung form không nới ra | Nới khung, giữ chữ trên một dòng |
| 9 | Chữ chú thích (ví dụ "Đang cập nhật" ở chân trang) chỉ đạt tương phản 4,1:1 trên nền phụ | Màu `#6B746E` chỉ được kiểm trên nền chính | Đổi sang `#626B65`, đạt từ 4,68:1 trên mọi nền |
| 10 | Nhãn trạng thái ở trang theo dõi đơn: chữ cam trên nền cam nhạt (3,46:1), mọi trạng thái cùng một màu, bị xuống hai dòng trên điện thoại | Trang này còn CSS cũ trước Phase 3 | Dùng bảng màu trạng thái trong `docs/08`, giữ chữ trên một dòng |
| 11 | Ô tìm kiếm, ô lọc và các ô trong bảng ở trang quản trị không có tên cho trình đọc màn hình | Chỉ có chữ gợi ý (placeholder) | Thêm `aria-label` |
| 12 | Mọi trang bị đẩy xuống 97–154 px khi tải chậm | Header do JavaScript dựng sau khi nội dung đã hiện | Giữ sẵn chiều cao cho vùng header khi còn trống |
| 13 | Trang chi tiết có CLS 0,731, LCP 4,3 s | Ảnh và tên sản phẩm chỉ hiện sau khi tải xong cả danh mục | Máy chủ điền sẵn ảnh, tên, danh mục, SKU, mô tả vào HTML |
| 14 | Trang chủ tải ảnh nền rộng 1920 px cả trên điện thoại | Ảnh chưa có `srcset` | Thêm `srcset` để trình duyệt chọn ảnh vừa khổ màn hình |
| 15 | Ở khổ 961–1180 px không bấm được mục "Đồ chơi & phụ kiện" bằng chuột | Thanh danh mục cuộn ngang nhưng ẩn thanh cuộn | Cho thanh danh mục xuống hàng ở khổ này; thêm quy tắc tìm vùng cuộn ẩn vào script rà soát |
| 16 | Tiêu đề nhảy cấp (`h1` xuống `h3`, `h4`) ở bốn trang | Chọn thẻ tiêu đề theo cỡ chữ | Đổi cấp thẻ, giữ cỡ chữ bằng CSS |
| 17 | Khi chạy thật mà quên khai báo `SITE_URL`, sitemap và thẻ chia sẻ lấy tên miền từ header `Host` của request, mà header này người gửi tự đặt được | Thiếu cấu hình | Máy chủ in cảnh báo lúc khởi động nếu thiếu `SITE_URL` |
| 18 | Hủy đơn thất bại ở trang theo dõi thì hiện hộp `alert` của trình duyệt | Mã cũ | Đổi sang thông báo trong trang như các chỗ khác |
| 19 | Sau khi bật gzip, CLS trang thực đơn trên điện thoại tăng từ 0,065 lên 0,414: dòng "106 sản phẩm" xuống hàng rồi lên lại | Dữ liệu về sớm hơn phông chữ. Lúc phông dự phòng còn hiện, tiêu đề rộng 251 px thay vì 227 px nên không còn chỗ cho số sản phẩm | Dưới 640 px, số sản phẩm luôn nằm dưới tiêu đề. CLS còn 0,001 |
| 20 | Trang Quên mật khẩu: form vẫn hiện sau khi gửi, nằm chồng với thông báo | Lớp `.form-stack` đặt `display: flex`, đè lên cách trình duyệt ẩn phần tử có thuộc tính `hidden` | Thêm `.form-stack[hidden] { display: none }`; kiểm thử trên trình duyệt đổi sang đọc trạng thái hiển thị thật |
| 21 | Mục Khách hàng trong trang quản trị không tải được khi MariaDB bật chế độ `ONLY_FULL_GROUP_BY` | Câu truy vấn `GROUP BY u.id` nhưng lấy thêm tên, email, số điện thoại. Cấu hình mặc định của MariaDB trên máy em không bật chế độ này nên không báo lỗi | Liệt kê đủ các cột trong `GROUP BY`. Chạy lại toàn bộ kiểm thử ở chế độ chặt |
| 22 | Trên điện thoại, cuộn nhảy một lần qua nút "Thêm vào giỏ" thì thanh mua cố định không hiện | IntersectionObserver chỉ báo khi phần tử đổi trạng thái giao với màn hình. Đi thẳng từ dưới màn hình lên trên màn hình thì không lần nào "giao" | Đo vị trí nút mỗi lần cuộn, gộp theo khung hình |
| 23 | Lệnh nạp dữ liệu trên cơ sở dữ liệu cũ báo `Unknown column 'group_name'` | Cột mới chỉ được thêm khi máy chủ khởi động, lệnh nạp dữ liệu chạy riêng | Lệnh nạp dữ liệu tự thêm cột còn thiếu trước khi ghi |
| 24 | Trang đăng ký đại lý báo lỗi JavaScript, không hiện phần "Hàng có thể nhập" | Em gọi `window.DocaComponents`, nhưng biến này khai báo bằng `const` nên không gắn vào `window` | Gọi thẳng tên biến như các trang khác |
| 25 | Bốn con số ở khu "Năng lực cung ứng" hiện bằng cỡ chữ nhỏ của dòng chú thích | Quy tắc CSS `.home-stats span` dành cho dòng chú thích áp luôn vào thẻ `span` chứa số đếm | Chỉ áp cho `span` con trực tiếp của mỗi ô |
| 26 | Các ô chọn nhóm hàng và đăng ký kinh doanh trong form đại lý xếp dọc, cách nhau xa | Lớp `.field` dùng chung cho mọi ô nhập đặt kiểu flex theo cột | Cho riêng nhóm ô chọn xếp theo hàng |
| 27 | Thông báo "Đã nhận đăng ký" không có nền, nằm sát nút Gửi | Màu của thông báo form nằm trong `account.css`, trang đại lý không nạp file này | Thêm kiểu cho thông báo trong `dealer.css` |
| 28 | Trên bản demo Render, gửi kèm header `X-Forwarded-For` giả là né được mọi giới hạn tần suất: 33 lần thử mã giảm giá không lần nào bị chặn | Máy chủ tin địa chỉ IP trong header này, mà trên Render phần đó do người gửi tự đặt được | Trên máy thì không tin header; trên Render đếm theo `CF-Connecting-IP` do Cloudflare đặt. Thêm kiểm thử với header giả |
| 29 | Trang Báo cáo trong trang quản trị tràn ngang 37 px ở khổ 1024 px | Lưới hai cột không co nhỏ hơn bảng bên trong | Cho cột co được, bảng cuộn ngang trong khung riêng |
| 30 | Trang Danh mục trên điện thoại chậm (LCP 3,7 s, tải 789 KB) | Thẻ rộng khoảng 200 px nhưng tải ảnh 800 px | Thêm bản ảnh 400 px, dùng `srcset` để trình duyệt chọn; ưu tiên tải hai thẻ đầu |
| 31 | Trang Danh mục và Chi tiết bị đẩy xuống 10 px khi vừa tải (CLS 0,10–0,12) | Nút "Quay lại" do JavaScript chèn vào dòng đường dẫn, cao hơn dòng chữ | Đặt sẵn chiều cao dòng đường dẫn bằng chiều cao nút |
| 32 | Tiêu đề trang Giới thiệu hiện chậm (LCP 2,75 s) | Hiệu ứng mở trang làm tiêu đề mờ từ 0, trình duyệt chỉ tính là đã hiện khi hết hiệu ứng | Tiêu đề chỉ trượt lên, không mờ dần |
| 33 | Mở website bằng trình duyệt có sẵn trong Zalo trên iPhone thì video đầu trang chủ bật toàn màn hình | Trình duyệt trong ứng dụng có thể không cho phát video ngay trong trang | Trên iPhone, trình duyệt của Zalo, Facebook, Instagram chỉ hiện ảnh tĩnh; nơi khác nếu video vẫn bật toàn màn hình thì thoát ra và dừng hẳn. Kết quả thử trên iPhone thật: [ ] |

Lỗi 6, 7, 8 không làm kiểm thử tự động thất bại. Em chỉ thấy khi mở ảnh chụp màn hình ra xem. Từ đó em hiểu rằng kiểm thử tự động đạt hết chưa có nghĩa là giao diện dùng được, và đó là lý do em viết script rà soát ở Phase 4. Lỗi 9 đến 16 do script đó tìm ra hoặc do em thấy khi xem ảnh nó chụp. Lỗi 19 có từ trước nhưng bị che: dữ liệu về chậm hơn phông chữ nên không thấy. Làm trang nhanh hơn thì nó mới lộ ra. Lỗi 15 là trường hợp kiểm tra tràn ngang không bắt được, vì trang không bị tràn mà chỉ có một vùng cuộn bị ẩn thanh cuộn. Quy tắc mới em thêm vào sau đó chưa được thử lại bằng cách cố ý tạo lại lỗi này. Lỗi 20 cũng không làm kiểm thử thất bại, vì bài kiểm thử chỉ đọc thuộc tính `hidden`. Em thấy lỗi khi xem ảnh chụp. Lỗi 21 có từ đầu nhưng không lộ ra, vì cấu hình mặc định của MariaDB trên máy em không bật chế độ chặt. Em tìm ra khi cố ý bật chế độ này để thử trước cho bản demo. Sau đó, khi chạy câu truy vấn cũ trên TiDB thật, em thấy TiDB không báo lỗi: TiDB nhận ra `u.id` là khóa chính nên các cột còn lại chỉ có một giá trị cho mỗi nhóm. Như vậy lỗi này không làm hỏng bản demo, nhưng sẽ làm hỏng trang quản trị nếu cửa hàng chạy trên một máy chủ MariaDB bật chế độ chặt. Em giữ bản sửa vì nó chạy đúng ở cả hai nơi. Em cũng rút ra là chế độ giả lập chỉ gần giống chứ không giống hệt cơ sở dữ liệu thật, nên vẫn phải thử trên nơi chạy thật. Lỗi 22 do kiểm thử trên trình duyệt tìm ra: bước kiểm tra thanh mua trên điện thoại thất bại khi em chạy lại bộ kiểm thử ở đợt này. Lỗi 23 em gặp ngay lần đầu chạy lệnh nạp dữ liệu sau khi thêm cột mới. Lỗi 24 do script chụp ảnh ghi lại lỗi trên console. Lỗi 25, 26, 27 em thấy khi xem ảnh chụp, lúc đó kiểm thử tự động vẫn đạt hết, giống như lỗi 6, 7, 8 ở đợt đầu. Lỗi 28 chỉ thấy khi thử trên bản demo thật, và phải sửa hai lần: lần đầu em lấy địa chỉ IP đầu danh sách, thử lại trên link thì vẫn né được, vì Render chuyển nguyên giá trị khách gửi. Lỗi 29 đến 32 do script rà soát tìm ra sau khi đổi sang hàng thật.

### 6.6. Môi trường và triển khai

| | Phát triển | Kiểm thử | Vận hành |
|---|---|---|---|
| Cơ sở dữ liệu | `doca_pet` | `doca_pet_test` | Riêng trên máy chủ |
| Dữ liệu | Dữ liệu mẫu | Dữ liệu mẫu, tạo lại mỗi lần chạy | Dữ liệu thật |

- Mật khẩu và khóa bí mật nằm trong file `.env`, không đưa lên GitHub.
- Thông tin tài khoản ngân hàng nhận chuyển khoản cũng để trong `.env`. Để trống thì trang web không hiện mã QR, tránh khách chuyển tiền vào một tài khoản mẫu.
- Cấu hình gửi email báo đơn mới (`SMTP_...`, `ORDER_NOTIFY_EMAILS`) cũng nằm trong `.env`. Mật khẩu email do cửa hàng tự điền vào máy chủ, không gửi qua tin nhắn hay để trong tài liệu.
- Từ đợt cải tiến, địa chỉ, hotline, email, giờ mở cửa, tên pháp lý của cửa hàng (`SHOP_...`) và tên miền (`SITE_URL`) cũng khai báo trong `.env`. Lúc đó chưa điền thì trang ghi "Đang cập nhật". Từ ngày 24/12, tên công ty, mã số thuế, địa chỉ, hotline và giờ mở cửa có giá trị mặc định trong `server/src/config.js`, đổi được bằng `.env`; mục nào chưa có thì vẫn ghi "Đang cập nhật".

Trong kỳ thực tập, website mới chạy trên máy cá nhân. Hướng dẫn triển khai lên VPS (Nginx, PM2, HTTPS bằng Let's Encrypt, sao lưu cơ sở dữ liệu hằng ngày) em đã viết trong `docs/05-cai-dat-va-trien-khai.md`. Tên miền và máy chủ: [ ] (chờ doanh nghiệp quyết định).

**Bản demo trên mạng.** Để thầy cô và doanh nghiệp mở xem được mà không cần máy em, em chuẩn bị một bản demo chạy miễn phí: website trên Render, cơ sở dữ liệu trên TiDB Cloud Starter, cả hai đặt ở Singapore cho gần Việt Nam. Bản này chỉ để xem thử, không phải cửa hàng chạy thật.

Khi chọn nơi đặt, em phải xem lại giá và điều kiện của từng dịch vụ vào đúng thời điểm làm, vì các gói miễn phí thay đổi nhiều:
- Aiven, nơi em định dùng làm cơ sở dữ liệu, đã bỏ gói MySQL miễn phí (ngừng hẳn ngày 21/12/2026). PlanetScale cũng không còn gói miễn phí. Em chọn TiDB Cloud vì vẫn miễn phí và tương thích với MySQL.
- Gói Free của Render ngủ sau 15 phút không có ai truy cập, lần mở sau mất khoảng một phút. Trước buổi demo phải mở link trước vài phút.
- Gói Free của Render chặn gửi thư qua SMTP. Vì vậy trên bản demo, email báo đơn mới (mục 5.8) và quên mật khẩu (mục 5.9) không gửi được, trang Quên mật khẩu báo "chưa bật". Hai chức năng này em demo trên máy cá nhân.

Phần mã em phải sửa để chạy được trên mạng:
- TiDB Cloud chỉ nhận kết nối mã hóa, nên em thêm tùy chọn `DB_SSL=true`. Máy chủ kiểm tra chứng chỉ của cơ sở dữ liệu trước khi gửi mật khẩu.
- Ba lệnh `npm run cloud:reset`, `cloud:init`, `cloud:password` để tạo bảng, nạp dữ liệu mẫu và đặt mật khẩu quản trị trên cơ sở dữ liệu ở xa, ngay từ máy em. Thông tin kết nối nằm trong file `.env.cloud`, không đưa lên GitHub.
- Tùy chọn `SITE_NOINDEX=true`, để Google không đưa bản demo mang tên DOCA PET vào kết quả tìm kiếm, tránh khách tưởng là cửa hàng thật và đặt hàng.
- Thẻ chia sẻ (Open Graph) cho trang chủ, để khi dán link vào Zalo hay Messenger thì hiện tên và mô tả của cửa hàng.

Trước khi đưa lên, em bật cho MariaDB trên máy các chế độ SQL chặt mà TiDB dùng, rồi chạy lại toàn bộ kiểm thử, và tìm ra lỗi 21 ở mục 6.5. Sau khi sửa, `npm test` (78 kiểm thử) và kiểm thử trên trình duyệt (67 bước) đều đạt. Các bước tạo tài khoản và cấu hình em ghi trong `docs/05`, mục 3.

Ngày 20/12/2026 em tạo cơ sở dữ liệu trên TiDB Cloud và nạp dữ liệu bằng `npm run cloud:reset`. Lần đầu bị từ chối đăng nhập (`Access denied`). Em kiểm tra file cấu hình thì định dạng vẫn đúng, nên tạo lại mật khẩu trên TiDB, chép bằng nút sao chép thay vì gõ tay, và lần sau chạy được. Kiểm tra trên TiDB: kết nối mã hóa TLS 1.3, chế độ SQL có `ONLY_FULL_GROUP_BY` và `STRICT_TRANS_TABLES`, đủ 12 bảng, 106 sản phẩm, 311 quy cách, 6 danh mục, 1 tài khoản quản trị. Em chạy máy chủ trên máy nối thẳng vào TiDB: trang chủ và các API danh mục, sản phẩm đều trả về đúng.

Ngày 20/12/2026 em tạo dịch vụ trên Render và bản demo chạy tại **https://doca-pet.onrender.com**. Lần đầu em điền nhầm cả đường link vào ô tên dịch vụ, nên Render tạo ra link `https-doca-pet-onrender-com.onrender.com`. Trang vẫn chạy, nhưng sitemap và thẻ chia sẻ của trang sản phẩm lại trỏ sang `doca-pet.onrender.com`, vì `SITE_URL` khai báo theo tên đúng. Em xóa dịch vụ đó, tạo lại với tên `doca-pet` để link gọn và khớp với `SITE_URL`.

Kết quả kiểm tra trên link (không đăng nhập, không đặt đơn):
- 13 trang công khai mở bằng Chrome ở khổ máy tính và điện thoại: không có lỗi JavaScript, không có request lỗi, không bị tràn ngang.
- API trả về đủ 106 sản phẩm và 6 danh mục từ TiDB. Mỗi trang mất khoảng 0,2 đến 0,4 giây khi máy chủ đang thức.
- `robots.txt` là `Disallow: /`, có tiêu đề `X-Robots-Tag: noindex, nofollow`. Thẻ canonical, `og:url` và sitemap đều trỏ đúng `https://doca-pet.onrender.com`.
- Trang Quên mật khẩu báo chưa bật, đúng như dự kiến vì Render chặn gửi thư.

Ngày 21/12/2026, sau khi đổi giao diện (mục 5.10), em nạp lại dữ liệu lên TiDB bằng lệnh nạp dữ liệu thường (không xóa cơ sở dữ liệu): 126 sản phẩm, 15 danh mục đang hiện. Render tự cập nhật sau khi mã lên nhánh `main`. Em mở lại 14 trang trên link, ở khổ máy tính và điện thoại, mỗi trang thử cả khi bật và khi tắt hiệu ứng. Không có lỗi JavaScript, không có request lỗi, không trang nào bị tràn ngang. Trên trang chủ có 8 ô danh mục, menu đồ dùng có 4 nhóm với 11 danh mục con, 20 ảnh minh họa tải được. Đây là bộ ảnh chọn lần đầu; sau đó em chọn lại, còn 17 món có ảnh (mục 5.10). Bấm "Thêm vào giỏ" thì ảnh bay vào giỏ và giỏ hàng mở ra.

Cũng ngày 21/12/2026, sau khi thêm trang đăng ký đại lý (mục 5.11), em đẩy mã lên `main` và đợi Render cập nhật. Bảng `dealer_applications` được tạo tự động khi máy chủ khởi động lại, không cần nạp lại dữ liệu. Em mở trang đăng ký đại lý, trang giới thiệu và trang chủ ở khổ máy tính và điện thoại: không có lỗi JavaScript, không bị tràn ngang, phần "Hàng có thể nhập" hiện đúng số món đọc từ TiDB (100 món ăn, 26 món đồ dùng). Bấm gửi khi form trống thì báo lỗi đúng. Gửi dữ liệu sai thẳng lên API thì bị từ chối (400), gọi API quản trị khi chưa đăng nhập bị chặn (401). Em không gửi đơn thật lên bản demo để không tạo dữ liệu giả.

Thời gian thức dậy sau khi máy chủ ngủ: 33 giây (đo ngày 25/12/2026). Trước buổi trình bày, em chạy `npm run demo:wake` để đánh thức máy chủ. Để không phụ thuộc vào mạng, em làm thêm hai lệnh `npm run demo:prepare` và `demo:start`: lệnh đầu tạo một cơ sở dữ liệu demo riêng trên máy, có sẵn 5 đơn ở 5 trạng thái, không đụng tới dữ liệu đang làm việc.

Đăng nhập trang quản trị trên bản demo: [ ]

Khi cài trên máy, em gặp tình huống cổng 3306 đã bị một bản MySQL khác cài sẵn chiếm, nên MySQL của XAMPP không khởi động được. Em đổi XAMPP sang cổng 3307 và khai báo `DB_PORT=3307` trong `.env`.

---

## Chương 7. Kết quả và tự đánh giá

### 7.1. Kết quả

- Website chạy được: khách đặt hàng thì đơn vào cơ sở dữ liệu, nhân viên thấy và xử lý trong trang quản trị.
- 17 trang bán hàng, 1 trang quản trị 12 mục, 68 đường dẫn API, 15 bảng dữ liệu.
- 55 sản phẩm thật của cửa hàng với 85 quy cách (mục 5.12). Phần lớn giá đang là giá tham khảo, chờ cửa hàng gửi bảng giá.
- 114 kiểm thử tự động (56 đơn vị, 58 API), 94 bước kiểm thử trên trình duyệt, 1 script rà soát 26 trang ở 3 khổ màn hình. Kết quả từng lần chạy ở mục 6.1.
- Bản demo trên mạng chạy tại https://doca-pet.onrender.com (Render và TiDB Cloud, mục 6.6).
- Khách quên mật khẩu tự đặt lại được qua link gửi email; đổi mật khẩu thì các máy khác bị đăng xuất.
- Cửa hàng nhận email mỗi khi có đơn mới, bấm từ thư là mở đúng đơn trong trang quản trị. Khách có nhập email thì nhận thư khi đơn đổi trạng thái (cả hai đều cần điền cấu hình email trong `.env`).
- Kho theo dõi hạn dùng theo lô, bán lô hạn gần nhất trước, tự ngừng bán hàng quá hạn. Quản trị viên xem được lãi gộp và đối soát tiền thu hộ, tiền chuyển khoản.
- Giao diện thống nhất một bộ màu, chữ, header, footer và giỏ hàng trên mọi trang; trang sản phẩm có dữ liệu cho Google và mạng xã hội.
- Giao diện trắng đen, lấy màu vàng của logo cửa hàng làm nền nổi bật; hiệu ứng khi cuộn và khi thêm vào giỏ (tắt khi máy bật giảm chuyển động). Có 17 danh mục, trong đó 11 danh mục đang có hàng bán và hiện trên menu; nhóm danh mục sửa được ở trang quản trị.
- Trang chủ nói rõ DOCA PET là ai, bán cho những nhóm khách nào và cung ứng được gì; trang giới thiệu có thông tin doanh nghiệp; cửa hàng, phòng khám, spa đăng ký làm đại lý được trên website và nhân viên theo dõi đơn trong trang quản trị (mục 5.11). Bán lẻ online và giá vẫn giữ nguyên.
- Nội dung chưa có căn cứ đã được bỏ và liệt kê lại để cửa hàng duyệt.
- Tài liệu: khảo sát và yêu cầu, thiết kế, API, kiểm thử, cài đặt và triển khai, hướng dẫn sử dụng cho khách và cho quản trị viên; đánh giá hiện trạng, kế hoạch giao diện, danh sách nội dung cần xác nhận, tổng kết đợt cải tiến (`docs/07` đến `docs/10`), nguồn ảnh minh họa (`docs/11`), nội dung trang giới thiệu và đại lý (`docs/12`).
- Mã nguồn đã được gộp vào nhánh `main` và đẩy lên GitHub.

### 7.2. Chưa hoàn thành

| Nội dung | Lý do / ghi chú |
|---|---|
| Thanh toán online qua cổng (VNPay, MoMo) | Cần doanh nghiệp đăng ký tài khoản cổng thanh toán. Hiện có COD và mã VietQR, cửa hàng xác nhận tiền thủ công |
| Thông báo đơn qua email / Zalo | Đã có email báo đơn mới cho cửa hàng (mục 5.8) và email báo trạng thái đơn cho khách (mục 5.12), chưa thử với Gmail thật. Chưa có thông báo qua Zalo |
| Tải ảnh sản phẩm lên máy chủ | Đang nhập đường dẫn ảnh |
| Giao định kỳ tự động | Mới ghi nhận "giao định kỳ" và giảm 10% trên đơn, chưa tự tạo đơn lặp lại |
| Đánh giá sản phẩm của khách | Chưa làm. Phần đánh giá minh họa đã bỏ ở đợt cải tiến |
| Bản vẽ Figma | Chưa làm. Thiết kế được mô tả bằng chữ trong `docs/08` |
| Bảng giá chính thức | Trong 50 món nhập theo ảnh cửa hàng, chỉ ba món có nhãn giá của cửa hàng. Các món còn lại là giá tham khảo; nguồn từng giá ở `docs/09` mục 2a |
| Ảnh và thông tin 5 món Freshtrino | Đang dùng ảnh vẽ minh họa và giá tạm 55.000đ. Chờ ảnh bao bì và giá bán |
| Bảng size quần áo | Chưa có. Mô tả đang nhắc khách ghi cân nặng và vòng ngực vào ghi chú |
| Giá nhập để tính lãi | Cửa hàng chưa gửi, nên báo cáo lãi gộp chưa có số thật |
| Trang chính sách giao hàng, đổi trả, bảo mật | Chờ cửa hàng gửi nội dung |
| Chính sách đại lý | Trang đại lý đang ghi "thỏa thuận trong hợp đồng". Chờ cửa hàng chốt chiết khấu, số lượng nhập tối thiểu, khu vực, sản lượng cung ứng; danh sách trong `docs/12` mục 4 |
| Địa chỉ, hotline, giờ mở cửa | Đang hiện theo trang danh bạ công khai, chờ công ty xác nhận (`docs/09` mục 1f) |
| Nội dung cần cửa hàng xác nhận | Số liệu dinh dưỡng từng món, mức phí giao, giờ chốt đơn, số ngày cảnh báo hết hạn, chính sách đổi trả; liệt kê trong `docs/09` |
| Triển khai lên máy chủ thật | Chờ doanh nghiệp chọn nhà cung cấp và tên miền. Đã có bản demo miễn phí tại https://doca-pet.onrender.com (Render và TiDB Cloud, mục 6.6), nhưng gói miễn phí có giới hạn, không dùng để bán hàng thật |
| Khảo sát có số liệu | [ ] |

### 7.3. Phần có sử dụng AI hỗ trợ

Theo yêu cầu của doanh nghiệp và nhà trường, em ghi lại các phần có dùng AI. Công cụ: [Claude Code (Anthropic) / công cụ khác ...].

| Phần việc | Mức độ dùng AI | Phần em tự làm / tự kiểm tra |
|---|---|---|
| Tìm lỗi trong bản giao diện có sẵn | AI đọc mã và chỉ ra các chỗ không khớp | [ ] |
| Thiết kế cơ sở dữ liệu | [ ] | [ ] |
| Mã máy chủ (API, tính tiền, đặt hàng, phân quyền) | AI viết phần lớn mã theo yêu cầu em đưa ra | [ví dụ: đọc lại từng tệp, chạy thử bằng Postman, giải thích được luồng tạo đơn ...] |
| Nối giao diện với API, trang quản trị | AI viết phần lớn mã | [ ] |
| Kiểm thử tự động | AI viết test case và script kiểm thử trên trình duyệt | [ ] |
| Tài liệu và báo cáo | AI viết bản nháp | [ ] |
| Chọn video, ảnh minh họa | AI tìm và đề xuất, em duyệt | [ ] |
| Đánh giá hiện trạng (Phase 1) | AI đọc mã, mở các trang và viết bản đánh giá `docs/07` | [ ] |
| Kế hoạch giao diện (Phase 2) | AI viết bản kế hoạch `docs/08` và đưa ra 4 câu hỏi cần quyết định | [ví dụ: em và người hướng dẫn chọn phương án cho 4 câu hỏi] |
| Làm theo kế hoạch, báo cáo doanh thu (Phase 3) | AI viết phần lớn mã, mỗi bước một commit | [ ] |
| Rà soát giao diện, hiệu năng (Phase 4) và rà soát cuối (Phase 5) | AI viết script rà soát, đo hiệu năng, sửa lỗi và viết `docs/10` | [ví dụ: em xem lại ảnh chụp ở 3 khổ màn hình ...] |
| Chuẩn bị bản demo trên mạng (mục 6.6) | AI tra cứu điều kiện các gói miễn phí, đề xuất Render và TiDB Cloud, sửa mã và viết hướng dẫn | [ví dụ: em tự tạo tài khoản Render, TiDB Cloud, điền cấu hình, mở link kiểm tra ...] |
| Email báo đơn mới (mục 5.8) | AI viết mã gửi thư, kiểm thử và tài liệu | [ví dụ: em tự tạo mật khẩu ứng dụng Gmail, chạy `npm run mail:test`, đặt thử một đơn và kiểm tra thư ...] |
| Quên mật khẩu (mục 5.9) | AI viết mã, kiểm thử và tài liệu; AI đề xuất thêm việc đăng xuất máy khác khi đổi mật khẩu | [ví dụ: em tự thử quên mật khẩu bằng email thật, mở link trên điện thoại ...] |
| Giao diện trắng đen, nhóm đồ dùng, hiệu ứng (mục 5.10) | AI đưa ra 4 câu hỏi cần chốt, viết mã, chọn ảnh Unsplash và lọc ảnh có logo, đo tương phản, viết kiểm thử | [ví dụ: em chọn phương án cho 4 câu hỏi, xem ảnh chụp từng trang, tự thử trên điện thoại ...] |
| Giới thiệu doanh nghiệp, đăng ký đại lý (mục 5.11) | AI so yêu cầu mới với website, đưa ra 4 câu hỏi, tìm nguồn tham khảo, viết nội dung đề xuất, mã, kiểm thử và `docs/12` | [ví dụ: em hỏi doanh nghiệp 4 câu hỏi, đọc lại nội dung trang đại lý, gửi thử form ...] |
| Hàng thật, kho theo lô, giá vốn và đối soát, thư báo khách, giao diện mới (mục 5.12) | AI viết phần lớn mã, kiểm thử và tài liệu; đọc tên, vị, khối lượng từ ảnh cửa hàng gửi; tra giá tham khảo | [ví dụ: em xin ảnh hàng từ cửa hàng, đối chiếu tên sản phẩm với bao bì, thử nhập kho một lô và bán thử ...] |

Cách em kiểm soát việc dùng AI: [ví dụ: không chấp nhận mã khi chưa chạy kiểm thử; tự tay làm lại luồng đặt hàng trên trình duyệt; đọc và ghi chú lại các tệp quan trọng như `services/orders.js`, `services/pricing.js`, `middleware/auth.js`; với những đoạn chưa hiểu thì hỏi lại hoặc tra tài liệu ...]

Một số lần AI đề xuất chưa đúng và em phải sửa: [ ]

### 7.4. Kiến thức học được

- Không được tin dữ liệu từ trình duyệt. Kiểm tra ở giao diện chỉ để báo lỗi cho nhanh; kiểm tra thật phải nằm ở máy chủ.
- Trừ kho cần giao dịch và khóa dòng, nếu không thì hai người cùng mua món cuối cùng đều đặt được.
- Đơn hàng phải lưu lại giá lúc mua.
- Giờ lưu trong cơ sở dữ liệu và giờ hiển thị cho người dùng là hai việc khác nhau.
- Kiểm thử tự động bắt được lỗi logic, còn lỗi giao diện phải mở ra xem bằng mắt.
- Mật khẩu, khóa bí mật và dữ liệu khách thật không được nằm trong mã nguồn hay trong môi trường thử nghiệm.
- Một câu như "4.9 sao, 128 đánh giá" trông vô hại nhưng là thông tin sai với khách. Câu nào trên website chưa có căn cứ thì bỏ hoặc ghi "đang cập nhật", rồi đưa vào danh sách để cửa hàng xác nhận.
- Màu chữ nhìn vẫn đọc được chưa chắc đã đạt chuẩn tương phản. Phải đo trên từng màu nền, vì cùng một màu chữ có thể đạt trên nền trắng mà không đạt trên nền kem.
- Trang tải nhanh hay chậm trên máy em không nói lên nhiều. Phải giả lập mạng và CPU yếu thì mới thấy trang chi tiết bị xê dịch bố cục rất mạnh (CLS 0,731).
- Trước khi xóa CSS cũ, em không đoán file nào còn dùng mà cho trình duyệt liệt kê, rồi so ảnh trước và sau theo từng điểm ảnh. Nhờ vậy em biết chắc chỗ nào thay đổi, và thay đổi đó có phải do mình chủ ý hay không.
- Sửa cho trang nhanh hơn có thể làm lộ lỗi khác, vì thứ tự các phần tải xong bị đổi. Sau mỗi lần sửa hiệu năng phải đo lại toàn bộ, không chỉ đo chỉ số mình đang nhắm tới.
- Đổi mật khẩu chưa chắc đã đuổi được người lạ ra khỏi tài khoản. Với phiên đăng nhập kiểu JWT, máy chủ phải tự ghi lại lúc đổi mật khẩu thì mới hủy được các phiên cũ.
- Kiểm thử trên trình duyệt phải kiểm tra phần tử có thật sự hiện trên màn hình hay không, chứ không chỉ đọc thuộc tính trong mã.
- Chạy được trên máy mình chưa chắc đã chạy được trên máy chủ. Cấu hình mặc định của cơ sở dữ liệu trên máy em che mất một lỗi SQL. Trước khi đưa lên, nên thử với cấu hình giống nơi sẽ chạy, rồi thử lại trên chính nơi đó, vì giả lập không giống hệt: câu SQL bị MariaDB chế độ chặt từ chối lại chạy được trên TiDB.
- Điều kiện của các dịch vụ miễn phí thay đổi liên tục. Trước khi chọn phải đọc lại trang giá vào đúng thời điểm, không dựa vào bài hướng dẫn cũ.
- Việc phụ như gửi email nên làm sau khi đơn đã lưu xong, và lỗi của nó không được làm hỏng việc chính. Máy chủ thư ở ngoài, mình không kiểm soát được nó chậm hay hỏng lúc nào.
- Thay đổi lớn nên chia thành nhiều bước nhỏ, mỗi bước một commit và chạy lại kiểm thử. Khi có lỗi thì biết ngay bước nào gây ra.
- Ảnh trên trang của cửa hàng khác không phải ảnh tự do. Muốn dùng ảnh minh họa thì lấy từ nguồn có giấy phép rõ ràng, ghi lại nguồn, và vẫn phải xem từng ảnh xem có logo hãng nào không.
- Hiệu ứng làm trang sinh động hơn, nhưng có người bị chóng mặt khi màn hình chuyển động. Phải tôn trọng cài đặt "giảm chuyển động" của máy, và trang phải dùng được đầy đủ khi không có hiệu ứng.
- Một API của trình duyệt chạy đúng như tài liệu viết vẫn có thể không hợp với tình huống của mình. IntersectionObserver chỉ báo khi trạng thái đổi, nên bỏ sót trường hợp khách cuộn nhảy.
- Khi doanh nghiệp đổi yêu cầu, nên hỏi lại trước khi làm. "Web giới thiệu công ty" có thể hiểu là bỏ bán lẻ, nhưng hỏi ra thì doanh nghiệp vẫn muốn giữ bán lẻ, giữ giá và nhóm đồ dùng.
- Viết nội dung thay doanh nghiệp thì không tự đặt ra con số. Một mức chiết khấu ghi trên website sẽ bị khách hiểu là cam kết, nên chỗ nào chưa có căn cứ thì ghi rõ là chờ thỏa thuận.
- Tổng tồn kho chưa đủ để quản lý hàng có hạn dùng. Phải biết từng lô còn bao nhiêu và đơn nào đã lấy từ lô nào thì mới bán đúng thứ tự và truy lại được khi có lô lỗi.
- Giá vốn phải lưu lại lúc bán, giống như giá bán. Nếu tính lãi bằng giá vốn hiện tại thì mỗi lần nhập hàng giá mới, lãi của các đơn cũ lại đổi theo.
- Không được tin mọi header của request. Một giới hạn tần suất chạy đúng trên máy vẫn né được trên bản demo, vì địa chỉ IP nằm trong header mà người gửi tự đặt.
- Nên xin dữ liệu thật của cửa hàng từ đầu kỳ. Em làm nhiều nội dung cho 100 món nấu sẵn, đến khi có ảnh hàng thật thì phải viết lại.
- [Thêm điều bạn tự rút ra]

### 7.5. Tự đánh giá theo tiêu chí của doanh nghiệp

| Tiêu chí | Điểm tối đa | Tự đánh giá | Ghi chú |
|---|---|---|---|
| Thái độ, kỷ luật, trách nhiệm | 10 | [ ] | |
| Nghiên cứu và phân tích yêu cầu | 10 | [ ] | Khảo sát còn thiếu số liệu |
| Thiết kế giao diện và trải nghiệm | 10 | [ ] | Chưa có bản Figma |
| Lập trình Frontend | 15 | [ ] | |
| Lập trình Backend và cơ sở dữ liệu | 20 | [ ] | |
| Kiểm thử và xử lý lỗi | 10 | [ ] | |
| Git và quản lý tiến độ | 5 | [ ] | |
| Chất lượng sản phẩm | 15 | [ ] | |
| Báo cáo, tài liệu, trình bày | 5 | [ ] | |

### 7.6. Đề xuất người hướng dẫn kiểm tra

- Quy trình đặt hàng và xử lý đơn có khớp với cách cửa hàng làm thực tế không.
- Mức phí giao hàng (tiêu chuẩn 30.000đ, hỏa tốc 25.000đ), ngưỡng miễn phí (500.000đ), mức giảm giao định kỳ (10%) đang là số tạm, cần doanh nghiệp xác nhận. Phí hỏa tốc hiện đang rẻ hơn phí tiêu chuẩn.
- Danh sách nội dung cần xác nhận trong `docs/09-noi-dung-can-xac-nhan.md`, nhất là số liệu dinh dưỡng từng món.
- Giá của 50 sản phẩm nhập theo ảnh (`docs/09` mục 2a) và thông tin liên hệ đang hiện trên website.
- Giao hỏa tốc đang nhận mọi địa chỉ thuộc TP.HCM sau sáp nhập, gồm cả Bình Dương và Bà Rịa – Vũng Tàu cũ. Cửa hàng có giao tới đó không.
- Hạn dùng: báo trước 7 ngày đã hợp với pate, hạt khô chưa. Giá vốn tính theo bình quân có đúng cách cửa hàng đang tính không.
- Phân quyền giữa nhân viên và quản trị viên đã hợp lý chưa, nhất là việc nhân viên không xem được giá vốn và lãi.
- Có nên bắt buộc khách đăng nhập khi đặt hàng không.
- Nội dung trang đăng ký đại lý (nhóm khách nhận làm đại lý, các ý hỗ trợ, các bước hợp tác) có đúng với cách cửa hàng muốn làm không; các mục cần chốt trong `docs/12` mục 4.

---

## Chương 8. Kết luận và hướng phát triển

### 8.1. Kết luận

Sau kỳ thực tập, website của DOCA PET đã chuyển từ một bản giao diện tĩnh, đơn chỉ nằm trên máy khách, sang một hệ thống có máy chủ và cơ sở dữ liệu. Cửa hàng nhận được đơn, quản lý được giá, kho và mã giảm giá. Các phần quan trọng như tính tiền, trừ kho và phân quyền đều có kiểm thử tự động đi kèm.

Đợt cải tiến sau đó làm cho các trang thống nhất một giao diện, bỏ những nội dung không có căn cứ, thêm sổ địa chỉ, giá gốc, báo cáo doanh thu, phần SEO cho từng sản phẩm, email báo đơn mới cho cửa hàng, và chức năng quên mật khẩu cho khách. Sau đó, website đổi sang giao diện trắng đen, có thêm các nhóm đồ dùng cho thú cưng và hiệu ứng khi dùng. Theo yêu cầu mới của doanh nghiệp, website vừa bán lẻ vừa giới thiệu được công ty, và có trang để cửa hàng khác đăng ký làm đại lý. Ở phần hoàn thiện, website chuyển sang bán 55 sản phẩm thật của cửa hàng, kho được theo dõi theo lô và hạn dùng, quản trị viên có báo cáo lãi gộp và đối soát tiền, khách nhận email khi đơn đổi trạng thái. Website được rà soát ở ba khổ màn hình về độ tương phản, khả năng dùng với trình đọc màn hình và bàn phím, tốc độ tải trên điện thoại.

Website chưa được đưa lên máy chủ thật. Em đã đưa một bản demo miễn phí lên mạng (https://doca-pet.onrender.com) để thầy cô và doanh nghiệp xem thử. Còn thiếu thanh toán online, thông báo qua Zalo, bảng giá chính thức, giá nhập, chính sách đại lý, và một số nội dung đang chờ cửa hàng xác nhận.

### 8.2. Hướng phát triển

1. Triển khai lên VPS có HTTPS, sao lưu cơ sở dữ liệu hằng ngày. Bản demo miễn phí trên Render chỉ dùng để xem thử: nó ngủ khi không có người truy cập và không gửi được email.
2. Thêm thông báo qua Zalo OA. Email cho cửa hàng và cho khách đã làm (mục 5.8 và 5.12), cần thử với hộp thư thật của cửa hàng.
3. Tích hợp cổng thanh toán (VNPay hoặc MoMo), dùng môi trường thử nghiệm (sandbox) trước.
4. Tải ảnh sản phẩm lên máy chủ thay cho việc dán đường dẫn.
5. Tự tạo đơn cho khách đăng ký giao định kỳ.
6. Cho khách đã mua đánh giá sản phẩm, thay phần đánh giá minh họa.
7. Xuất báo cáo tồn kho ra file (báo cáo doanh thu đã xuất được CSV, xem mục 5.7).
8. Cập nhật bảng giá chính thức, giá nhập, bảng size quần áo, ảnh các món Freshtrino; làm trang chính sách khi có nội dung.
9. Khi cửa hàng nhập hàng nhóm Sức khỏe, ghi thành phần và hướng dẫn theo nhãn sản phẩm thật.
10. Khi cửa hàng chốt chính sách đại lý: ghi điều kiện lên trang đại lý, sau đó có thể làm tài khoản đại lý để xem giá nhập và đặt hàng ngay trên website.

---

## Tài liệu tham khảo

1. Express.js. *Express 4.x API Reference*. https://expressjs.com/en/4x/api.html
2. Oracle. *MySQL 8.0 Reference Manual — InnoDB Locking Reads*. https://dev.mysql.com/doc/refman/8.0/en/innodb-locking-reads.html
3. Node.js. *Test runner (node:test)*. https://nodejs.org/api/test.html
4. OWASP. *Password Storage Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
5. OWASP. *SQL Injection Prevention Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html
6. MDN Web Docs. *Using HTTP cookies*. https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies
7. Mermaid. *Diagram Syntax*. https://mermaid.js.org
8. W3C. *Web Content Accessibility Guidelines (WCAG) 2.2*. https://www.w3.org/TR/WCAG22/
9. web.dev. *Largest Contentful Paint (LCP)* và *Cumulative Layout Shift (CLS)*. https://web.dev/articles/lcp, https://web.dev/articles/cls
10. Chrome DevTools Protocol. https://chromedevtools.github.io/devtools-protocol/
11. Google Search Central. *Product structured data*. https://developers.google.com/search/docs/appearance/structured-data/product
12. IETF. *RFC 4180: Common Format and MIME Type for Comma-Separated Values (CSV) Files*. https://www.rfc-editor.org/rfc/rfc4180
13. OWASP. *CSV Injection*. https://owasp.org/www-community/attacks/CSV_Injection
14. Render. *Deploy for Free*. https://render.com/docs/free
15. Render. *Can I send email over SMTP from Render?* https://render.com/articles/can-i-send-email-over-smtp-from-render
16. Aiven. *Aiven for MySQL free tier is being retired on 21 December 2026*. https://aiven.io/changelog/507f8b1b-dd8f-4841-ac4a-940ac492b688
17. PingCAP. *TiDB Cloud Starter Pricing Details*. https://www.pingcap.com/tidb-cloud-starter-pricing-details/
18. PingCAP. *MySQL Compatibility*. https://docs.pingcap.com/tidb/stable/mysql-compatibility
19. Unsplash. *Unsplash License*. https://unsplash.com/license
20. MDN Web Docs. *prefers-reduced-motion*. https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
21. MDN Web Docs. *Intersection Observer API*. https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API
22. Quốc hội. *Luật Thương mại số 36/2005/QH11*, Điều 167 (Bên giao đại lý, bên đại lý), trích qua: ACC Group. *Mở đại lý bán thức ăn cho mèo*. https://accgroup.vn/mo-dai-ly-ban-thuc-an-cho-meo
23. Sapo. *Đại lý Sapo*. https://www.sapo.vn/blog/dai-ly-sapo
24. Provinces Open API. *Danh mục tỉnh/thành, phường/xã Việt Nam* (tải ngày 25/12/2026). https://provinces.open-api.vn
25. [ ]

---

## Phụ lục

### Phụ lục A. Tiến độ thực hiện

Kế hoạch 8 giai đoạn theo người hướng dẫn. Cột thời gian lấy theo nhật ký thực tập (`docs/nhat-ky-thuc-tap.docx`, 19/10 đến 22/12/2026), nên có giai đoạn kéo dài hơn một tuần hoặc chồng lên nhau.

| TT | Giai đoạn | Kết quả đầu ra | Thời gian thực tế | Trạng thái | Nhận xét của người hướng dẫn |
|---|---|---|---|---|---|
| 1 | Khảo sát và phân tích yêu cầu | `docs/01-khao-sat-va-yeu-cau.md` | 19/10 – 01/11 | Xong phần yêu cầu, còn thiếu số liệu khảo sát | [ ] |
| 2 | Phân tích nghiệp vụ, thiết kế hệ thống | `docs/02-thiet-ke-he-thong.md` | 02/11 – 15/11 | Hoàn thành | [ ] |
| 3 | Giao diện Frontend | Các trang bán hàng | 09/11 – 15/11, làm lại 16/12 | Hoàn thành | [ ] |
| 4 | Backend và cơ sở dữ liệu | `server/`, `schema.sql` | 16/11 – 29/11 | Hoàn thành | [ ] |
| 5 | Trang quản trị | `public/admin/` | 30/11 – 06/12 | Hoàn thành | [ ] |
| 6 | Tích hợp và hoàn thiện | Giao diện gọi API | 07/12 – 13/12 | Hoàn thành | [ ] |
| 7 | Kiểm thử và triển khai | `docs/04`, `docs/05`, bộ kiểm thử | 07/12 – 20/12 | Có bản demo, chưa lên máy chủ thật | [ ] |
| 8 | Nghiệm thu, bàn giao | Báo cáo, slide, demo | 21/12 – 22/12 | [ ] | [ ] |

Đợt cải tiến (mục 5.6, 5.7 và Chương 6):

| Giai đoạn | Nội dung | Kết quả đầu ra | Thời gian thực tế | Nhận xét của người hướng dẫn |
|---|---|---|---|---|
| Phase 1 | Đánh giá hiện trạng | `docs/07` | 15/12 – 16/12/2026 | [ ] |
| Phase 2 | Kế hoạch giao diện | `docs/08`, 4 quyết định được duyệt | 16/12/2026 | [ ] |
| Phase 3 | Làm theo kế hoạch (11 bước), báo cáo doanh thu | 12 commit | 16/12/2026 | [ ] |
| Phase 4 | Rà soát 3 khổ màn hình, sửa lỗi truy cập và hiệu năng | `npm run test:audit`, `docs/04` mục 4.1 | 16/12/2026 | [ ] |
| Phase 5 | Rà soát cuối | `docs/10` | 16/12/2026 | [ ] |
| Sau Phase 5 | Nén gzip, chuyển 7 trang phụ sang CSS mới, email báo đơn mới, quên mật khẩu, chuẩn bị bản demo trên mạng | `npm test`, `docs/05` mục 2 | 16/12 và 20/12/2026 | [ ] |
| Cuối kỳ | Giao diện trắng đen, nhóm đồ dùng, ảnh minh họa, hiệu ứng (mục 5.10) | `docs/08` mục 9, `docs/11` | 21/12/2026 | [ ] |
| Cuối kỳ | Giới thiệu doanh nghiệp, đăng ký đại lý theo yêu cầu mới (mục 5.11) | `dai-ly.html`, `docs/12` | 21/12/2026 | [ ] |
| Hoàn thiện | Kho theo lô, đối soát tiền, email báo khách, 55 sản phẩm thật, giao diện theo logo cửa hàng (mục 5.12) | `docs/09`, `docs/04` mục 4.2 | 22/12 – 26/12/2026 | [ ] |

### Phụ lục B. Cài đặt nhanh

```bash
npm install
cp .env.example .env      # điền thông tin cơ sở dữ liệu, JWT_SECRET, ADMIN_PASSWORD
npm run db:reset
npm start                 # mở http://localhost:3000, quản trị ở /admin/
npm test
```

### Phụ lục C. Mã nguồn

- Kho mã nguồn: https://github.com/phamquangtoan1810-gif/doca-pet (nhánh `main`)
- Bản demo trên mạng: https://doca-pet.onrender.com (gói miễn phí, lần mở đầu tiên có thể mất khoảng một phút)
- Cấu trúc thư mục: xem `README.md`

### Phụ lục D. Ảnh chụp màn hình

Thư mục `docs/images/`:
- trang chủ, giỏ hàng, thanh toán, theo dõi đơn, đơn đã hủy, thực đơn, chi tiết món, tài khoản;
- trang quản trị: tổng quan, chi tiết đơn, sản phẩm, sửa giá, kho, mã giảm giá, tài khoản;
- bốn trang ở khổ điện thoại;
- ảnh 30–37: giao diện sau đợt cải tiến, gồm trang chủ, thực đơn, chi tiết, thanh toán, tài khoản, báo cáo doanh thu và hai trang ở khổ điện thoại;
- ảnh 38: email báo đơn mới, dựng từ dữ liệu kiểm thử;
- ảnh 39–40: trang Quên mật khẩu và trang Đặt mật khẩu mới;
- ảnh 41–46: giao diện trắng đen (mục 5.10), gồm trang chủ, menu đồ dùng, khu đồ dùng, lọc theo nhóm, sản phẩm nhóm Sức khỏe và trang chủ trên điện thoại;
- ảnh 47–54: giới thiệu doanh nghiệp và đăng ký đại lý (mục 5.11), gồm hai khu mới ở trang chủ, thông tin doanh nghiệp, trang đại lý, form sau khi gửi, mục quản trị và trang đại lý trên điện thoại;
- ảnh 60–67: giao diện hiện tại (mục 5.12), gồm trang chủ, danh mục, chi tiết sản phẩm, đơn hàng và phiếu giao, kho theo lô, đối soát tiền.

Ảnh 01–23 chụp ở cuối đợt đầu, ảnh 30–40 chụp trước khi đổi sang trắng đen, nên vẫn là giao diện cũ. Ảnh 41–54 chụp từ ngày 21 đến 25/12, có ảnh còn hàng mẫu đã ẩn. Ảnh chụp đủ 26 trang ở 3 khổ màn hình được tạo lại mỗi lần chạy `npm run test:audit`, nằm trong `server/tests/e2e/shots/audit/`.
