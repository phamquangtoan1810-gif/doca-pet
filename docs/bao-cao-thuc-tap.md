<!--
Ghi chú cho người viết (xóa trước khi nộp):
- Thay mọi chỗ [ ] bằng thông tin thật. Không điền số liệu khảo sát nếu chưa thật sự phỏng vấn doanh nghiệp.
- Mục 7.3 ghi phần có AI hỗ trợ: sửa lại cho đúng với cách bạn đã làm, không xóa mục này.
- Ảnh minh họa lấy trong docs/images/. Khi chuyển sang Word, chèn ảnh vào đúng vị trí "Hình ...".
-->

**TRƯỜNG [ ]**
**KHOA [ ]**

# BÁO CÁO THỰC TẬP TỐT NGHIỆP

**Đề tài: Xây dựng website bán thức ăn và phụ kiện cho thú cưng tại DOCA PET**

| | |
|---|---|
| Sinh viên thực hiện | [ ] |
| Mã số sinh viên | [ ] |
| Lớp | [ ] |
| Ngành | Kỹ thuật Công nghệ thông tin |
| Đơn vị thực tập | DOCA PET |
| Người hướng dẫn tại doanh nghiệp | [ ] |
| Giảng viên hướng dẫn | [ ] |
| Thời gian thực tập | từ [ ] đến [ ] |

[Thành phố], tháng [ ] năm [ ]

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
| Tên đơn vị | DOCA PET |
| Địa chỉ | [ ] |
| Lĩnh vực | Chế biến và bán thức ăn tươi cho chó mèo (pate nấu chậm, hạt sấy lạnh, súp thưởng, bánh thưởng); có định hướng bán thêm sản phẩm chăm sóc và phụ kiện |
| Quy mô | [ ] nhân viên |
| Kênh bán hiện tại | [ ] |

[Giới thiệu ngắn về quá trình hình thành của cửa hàng, theo thông tin doanh nghiệp cung cấp.]

### 1.2. Lý do chọn đề tài

[Ghi theo vấn đề thật mà doanh nghiệp nêu khi khảo sát. Ví dụ dạng câu: "Hiện cửa hàng nhận đơn qua ..., nhân viên ghi lại vào ..., nên ..."]

Khi em bắt đầu, cửa hàng đã có một bản giao diện website viết bằng HTML, CSS và JavaScript. Bản này chạy hoàn toàn trên trình duyệt: danh sách món viết cứng trong mã, giỏ hàng và đơn hàng lưu trong `localStorage` của máy khách. Như vậy khách bấm "Đặt hàng" xong thì đơn chỉ nằm trên máy của khách, cửa hàng không nhận được gì. Đây là lý do chính để làm tiếp phần máy chủ, cơ sở dữ liệu và trang quản trị.

### 1.3. Mục tiêu

- Website bán hàng chạy được thật: khách đặt hàng thì cửa hàng nhận được đơn.
- Trang quản trị để nhân viên xử lý đơn, sửa giá, quản lý kho, mã giảm giá, xem doanh thu.
- Có tài liệu cài đặt, hướng dẫn sử dụng và bộ kiểm thử để người sau tiếp tục được.

### 1.4. Phạm vi

Trong phạm vi kỳ thực tập, em làm các chức năng bán hàng và quản trị cơ bản. Thanh toán online qua cổng (VNPay, MoMo), gửi email / Zalo thông báo, tải ảnh lên máy chủ và tự tạo đơn giao định kỳ chưa nằm trong phạm vi (xem mục 8.2).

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
| Nhân viên | Xử lý đơn, sửa sản phẩm và giá, nhập kho, xem khách hàng, tin nhắn, thống kê |
| Quản trị viên | Toàn bộ quyền của nhân viên, thêm quản lý danh mục, mã giảm giá, tài khoản và phân quyền |

Em cho phép đặt hàng không cần tài khoản vì [lý do theo khảo sát, ví dụ: phần lớn khách mua lần đầu qua Facebook / Zalo, bắt đăng ký sẽ làm khách bỏ giữa chừng].

### 2.5. Yêu cầu chức năng

Danh sách đầy đủ 23 chức năng (mã F01–F23) cùng mức ưu tiên nằm trong `docs/01-khao-sat-va-yeu-cau.md`. 17 chức năng bắt buộc đã hoàn thành; trong 6 chức năng mở rộng, có 1 làm xong, 1 làm một phần, 4 chưa làm.

### 2.6. Yêu cầu phi chức năng

| Yêu cầu | Cách đáp ứng |
|---|---|
| Hiển thị tốt trên điện thoại | CSS responsive, đã kiểm tra ở khổ 390px |
| Không lộ mật khẩu | Băm bằng scrypt kèm salt |
| Khách không tự sửa được giá | Máy chủ lấy giá từ cơ sở dữ liệu |
| Không bán quá số hàng còn | Giao dịch và khóa dòng khi trừ kho |
| Chống SQL Injection | Chỉ dùng câu truy vấn có tham số |
| Chống dò mật khẩu | Giới hạn 10 lần đăng nhập trong 15 phút cho mỗi địa chỉ IP |
| Tách dữ liệu thử và dữ liệu thật | Cơ sở dữ liệu kiểm thử riêng, cấu hình qua file `.env` |

---

## Chương 3. Công nghệ sử dụng

| Thành phần | Công nghệ | Lý do chọn |
|---|---|---|
| Giao diện | HTML, CSS, JavaScript thuần | Bản giao diện có sẵn đã viết bằng các công nghệ này. Viết lại bằng React sẽ mất thời gian mà không giải quyết vấn đề chính (cửa hàng không nhận được đơn) |
| Máy chủ | Node.js 25, Express 4 | Cùng ngôn ngữ JavaScript với giao diện. Express ít quy ước ngầm, đọc mã là thấy request đi qua những bước nào |
| Cơ sở dữ liệu | MySQL (chạy bằng MariaDB 10.4 của XAMPP) | Dữ liệu bán hàng có quan hệ rõ ràng: đơn, dòng đơn, sản phẩm, quy cách. Cần giao dịch để trừ kho đúng |
| Thư viện | `mysql2`, `jsonwebtoken`, `cookie-parser`, `dotenv` | Mỗi thư viện làm một việc: kết nối MySQL, tạo phiên đăng nhập, đọc cookie, đọc file cấu hình |
| Kiểm thử | `node:test` (có sẵn trong Node), `supertest` | Không cần cài thêm khung kiểm thử lớn. `supertest` gửi request thẳng vào ứng dụng mà không cần mở cổng |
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
3. **MySQL:** 10 bảng.

Mã máy chủ chia theo tầng:

- `routes/`: nhận request và trả response.
- `services/`: chứa quy tắc nghiệp vụ như tính tiền, tạo đơn, đổi trạng thái.
- `middleware/`: các bước chạy trước mọi request (header bảo mật, đọc phiên đăng nhập, giới hạn tần suất).
- `utils/`: hàm dùng chung (kiểm tra dữ liệu, băm mật khẩu).

Cách chia này giúp em kiểm thử riêng phần tính tiền mà không cần cơ sở dữ liệu.

[Hình 4.1: Sơ đồ kiến trúc]

### 4.2. Use Case

Bốn tác nhân: khách vãng lai, khách hàng, nhân viên, quản trị viên. Khách hàng kế thừa mọi việc khách vãng lai làm được; quản trị viên kế thừa mọi việc nhân viên làm được.

[Hình 4.2: Sơ đồ Use Case]

### 4.3. Activity Diagram

Em vẽ hai quy trình quan trọng nhất:

- **Khách đặt hàng:** từ chọn món đến khi có mã đơn. Mọi nhánh lỗi (hết hàng, mã giảm giá sai, thiếu thông tin) đều quay về để khách sửa, giỏ hàng không bị mất.
- **Nhân viên xử lý đơn:** chờ xác nhận → đã xác nhận → bếp chuẩn bị → đang giao → đã giao. Ở bất kỳ bước nào trước khi giao xong đều có thể hủy.

[Hình 4.3, 4.4: Activity đặt hàng và xử lý đơn]

### 4.4. Trạng thái đơn hàng

Máy chủ giữ một bảng "từ trạng thái này được sang trạng thái nào" (`NEXT_STATUSES` trong `server/src/services/orders.js`). Mọi yêu cầu đổi trạng thái đều phải qua bảng này, nên không thể nhảy từ "Chờ xác nhận" sang "Đã giao".

Khi đơn bị hủy:
- Số lượng được cộng lại vào kho.
- Lượt dùng mã giảm giá được trả lại.

Khi đơn COD chuyển sang "Đã giao", trạng thái thanh toán tự đổi thành "Đã thanh toán".

### 4.5. Cơ sở dữ liệu

10 bảng: `users`, `categories`, `products`, `product_variants`, `vouchers`, `orders`, `order_items`, `order_status_history`, `inventory_logs`, `contact_messages`.

[Hình 4.5: ERD]

Các quyết định em cân nhắc lâu nhất:

1. **Tách sản phẩm và quy cách.** Một món pate bán ba khối lượng 300g, 1kg, 3kg, mỗi khối lượng có giá và tồn kho riêng. Nếu để chung một bảng thì phải lặp lại tên, mô tả, thành phần ba lần.
2. **Dòng đơn lưu lại tên và đơn giá lúc mua.** Nếu chỉ lưu mã quy cách rồi tra giá khi cần, thì đổi giá hôm nay sẽ làm thay đổi cả đơn tháng trước. Kiểm thử TC-53 kiểm tra đúng điều này.
3. **Không xóa sản phẩm, chỉ ẩn.** Xóa thì đơn cũ mất liên kết đến sản phẩm.
4. **Tiền lưu bằng số nguyên** (đơn vị đồng), không dùng số thực, để không bị sai số làm tròn kiểu 0,1 + 0,2.
5. **Nhật ký kho** (`inventory_logs`) ghi mọi lần kho thay đổi, kèm lý do, người làm, đơn liên quan. Tồn kho không sửa trực tiếp được ở trang sản phẩm mà phải qua phiếu nhập hoặc điều chỉnh, để lần nào thay đổi cũng có dấu vết.
6. **Giờ lưu theo UTC**, khi hiển thị và thống kê mới đổi sang giờ Việt Nam.

### 4.6. Giao diện

Giữ nguyên phong cách của bản có sẵn: nền màu kem, chữ tiêu đề kiểu có chân (Fraunces), nút chính màu đất nung, màu xanh lá xám cho trạng thái tốt. Trang quản trị dùng giao diện đơn giản hơn, ưu tiên bảng dữ liệu dễ đọc.

Bản vẽ Figma: [ ] (em chưa làm, giao diện được dựng thẳng bằng HTML/CSS).

---

## Chương 5. Xây dựng hệ thống

Phần này trình bày theo các giai đoạn trong kế hoạch thực tập. Thời gian từng giai đoạn em ghi ở Phụ lục A.

### 5.1. Sửa bản giao diện có sẵn

**Mục tiêu:** để các trang dùng chung một dữ liệu và một giỏ hàng trước khi nối với máy chủ.

**Công việc:**
- Đổi tên `component.js` thành `components.js` cho khớp với các trang.
- Gom danh sách món về một chỗ (`products.js`), gom giỏ hàng và quy tắc giá về `store.js`. Các trang khác chỉ gọi qua `DocaCatalog` và `DocaStore`, không tự đọc `localStorage`.
- Thêm banner video ở trang chủ. Video tạm lấy từ Pexels, có ghi nguồn, đã cắt ngắn, bỏ tiếng và nén dưới 1 MB. Banner tự hiện ảnh tĩnh khi người xem bật chế độ giảm chuyển động hoặc tiết kiệm dữ liệu.
- Đổi ảnh minh họa từng món cho khớp với nguyên liệu chính trong tên món (ảnh miễn phí từ Unsplash). Trước đó món cá hồi lại hiện ảnh thịt gà. Sau khi sửa, 99/100 món có ảnh đúng nguyên liệu; riêng món thỏ chưa tìm được ảnh phù hợp.

**Kết quả:** thêm món ở trang nào thì giỏ ở mọi trang đều thấy, phí giao hàng và mã giảm giá tính giống nhau ở mọi nơi.

### 5.2. Cơ sở dữ liệu và dữ liệu mẫu

- `server/database/schema.sql`: tạo 10 bảng.
- `server/database/init.js`: chạy file trên. Khi có tham số `--reset` thì xóa và tạo lại cơ sở dữ liệu.
- `server/database/seed/`: nạp 100 món từ dữ liệu cũ, 6 phụ kiện mẫu, 3 mã giảm giá và tài khoản quản trị.

Lệnh nạp dữ liệu chạy lại nhiều lần không bị nhân đôi vì dùng `INSERT ... ON DUPLICATE KEY UPDATE`. Tồn kho chỉ đặt cho quy cách mới, để chạy lại lệnh không làm mất số liệu kho đã nhập.

6 phụ kiện mã `MAU-...` em thêm để thử chức năng nhiều danh mục: một danh mục không phải đồ ăn thì trang chi tiết phải ẩn bảng dinh dưỡng. Tên các sản phẩm này có chữ "(mẫu)" để không bị nhầm với hàng thật.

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

Địa chỉ `/admin/`, gồm 9 mục:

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

---

## Chương 6. Kiểm thử và triển khai

Chi tiết trong `docs/04-kiem-thu.md` và `docs/05-cai-dat-va-trien-khai.md`.

### 6.1. Kiểm thử tự động

| Loại | Số lượng | Kết quả (15/12/2026) |
|---|---|---|
| Kiểm thử đơn vị (tính tiền, kiểm tra dữ liệu, bảo mật) | 19 | 19 đạt |
| Kiểm thử API (TC-01 đến TC-61) | 23 | 23 đạt |
| Kiểm thử trên trình duyệt (Chrome headless) | 32 | 32 đạt, không có lỗi JavaScript |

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

Kiểm thử trên trình duyệt dùng một script điều khiển Chrome. Script bấm nút và điền form như người dùng thật: đặt hàng từ đầu đến cuối, hủy đơn, đăng ký, vào từng mục quản trị, và mở bốn trang ở khổ điện thoại 390px để kiểm tra không bị tràn ngang.

### 6.2. Kiểm thử thủ công

[Điền kết quả bảng UI-01 đến UI-14 trong docs/04-kiem-thu.md sau khi tự kiểm tra trên điện thoại thật.]

### 6.3. Lỗi phát hiện và cách sửa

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

Lỗi 6, 7, 8 không làm kiểm thử tự động thất bại. Em chỉ thấy khi mở ảnh chụp màn hình ra xem. Từ đó em hiểu rằng kiểm thử tự động đạt hết chưa có nghĩa là giao diện dùng được.

### 6.4. Môi trường và triển khai

| | Phát triển | Kiểm thử | Vận hành |
|---|---|---|---|
| Cơ sở dữ liệu | `doca_pet` | `doca_pet_test` | Riêng trên máy chủ |
| Dữ liệu | Dữ liệu mẫu | Dữ liệu mẫu, tạo lại mỗi lần chạy | Dữ liệu thật |

- Mật khẩu và khóa bí mật nằm trong file `.env`, không đưa lên GitHub.
- Thông tin tài khoản ngân hàng nhận chuyển khoản cũng để trong `.env`. Để trống thì trang web không hiện mã QR, tránh khách chuyển tiền vào một tài khoản mẫu.

Trong kỳ thực tập, website mới chạy trên máy cá nhân. Hướng dẫn triển khai lên VPS (Nginx, PM2, HTTPS bằng Let's Encrypt, sao lưu cơ sở dữ liệu hằng ngày) em đã viết trong `docs/05-cai-dat-va-trien-khai.md`. Tên miền và máy chủ: [ ] (chờ doanh nghiệp quyết định).

Khi cài trên máy, em gặp tình huống cổng 3306 đã bị một bản MySQL khác cài sẵn chiếm, nên MySQL của XAMPP không khởi động được. Em đổi XAMPP sang cổng 3307 và khai báo `DB_PORT=3307` trong `.env`.

---

## Chương 7. Kết quả và tự đánh giá

### 7.1. Kết quả

- Website chạy được: khách đặt hàng thì đơn vào cơ sở dữ liệu, nhân viên thấy và xử lý trong trang quản trị.
- 12 trang bán hàng, 1 trang quản trị 9 mục, khoảng 40 đường dẫn API, 10 bảng dữ liệu.
- 42 kiểm thử tự động và 32 kịch bản kiểm thử trên trình duyệt.
- Tài liệu: khảo sát và yêu cầu, thiết kế, API, kiểm thử, cài đặt và triển khai, hướng dẫn sử dụng cho khách và cho quản trị viên.

### 7.2. Chưa hoàn thành

| Nội dung | Lý do / ghi chú |
|---|---|
| Thanh toán online qua cổng (VNPay, MoMo) | Cần doanh nghiệp đăng ký tài khoản cổng thanh toán. Hiện có COD và mã VietQR, cửa hàng xác nhận tiền thủ công |
| Gửi email / Zalo thông báo đơn | Chưa làm |
| Tải ảnh sản phẩm lên máy chủ | Đang nhập đường dẫn ảnh |
| Giao định kỳ tự động | Mới ghi nhận "giao định kỳ" và giảm 10% trên đơn, chưa tự tạo đơn lặp lại |
| Đánh giá sản phẩm của khách | Nội dung đánh giá trên trang chi tiết là minh họa, đã ghi rõ trên trang |
| Bản vẽ Figma | Chưa làm |
| Triển khai lên máy chủ thật | Chờ doanh nghiệp chọn nhà cung cấp và tên miền |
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

Cách em kiểm soát việc dùng AI: [ví dụ: không chấp nhận mã khi chưa chạy kiểm thử; tự tay làm lại luồng đặt hàng trên trình duyệt; đọc và ghi chú lại các tệp quan trọng như `services/orders.js`, `services/pricing.js`, `middleware/auth.js`; với những đoạn chưa hiểu thì hỏi lại hoặc tra tài liệu ...]

Một số lần AI đề xuất chưa đúng và em phải sửa: [ ]

### 7.4. Kiến thức học được

- Không được tin dữ liệu từ trình duyệt. Kiểm tra ở giao diện chỉ để báo lỗi cho nhanh; kiểm tra thật phải nằm ở máy chủ.
- Trừ kho cần giao dịch và khóa dòng, nếu không thì hai người cùng mua món cuối cùng đều đặt được.
- Đơn hàng phải lưu lại giá lúc mua.
- Giờ lưu trong cơ sở dữ liệu và giờ hiển thị cho người dùng là hai việc khác nhau.
- Kiểm thử tự động bắt được lỗi logic, còn lỗi giao diện phải mở ra xem bằng mắt.
- Mật khẩu, khóa bí mật và dữ liệu khách thật không được nằm trong mã nguồn hay trong môi trường thử nghiệm.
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
- Mức phí giao hàng (30.000đ / 25.000đ), ngưỡng miễn phí (500.000đ), mức giảm giao định kỳ (10%) đang là số tạm, cần doanh nghiệp xác nhận.
- Phân quyền giữa nhân viên và quản trị viên đã hợp lý chưa.
- Có nên bắt buộc khách đăng nhập khi đặt hàng không.

---

## Chương 8. Kết luận và hướng phát triển

### 8.1. Kết luận

Sau kỳ thực tập, website của DOCA PET đã chuyển từ một bản giao diện tĩnh, đơn chỉ nằm trên máy khách, sang một hệ thống có máy chủ và cơ sở dữ liệu. Cửa hàng nhận được đơn, quản lý được giá, kho và mã giảm giá. Các phần quan trọng như tính tiền, trừ kho và phân quyền đều có kiểm thử tự động đi kèm. Website chưa được đưa lên máy chủ thật và còn thiếu thanh toán online, thông báo đơn qua email / Zalo.

### 8.2. Hướng phát triển

1. Triển khai lên VPS có HTTPS, sao lưu cơ sở dữ liệu hằng ngày.
2. Gửi thông báo đơn mới cho nhân viên và cập nhật trạng thái cho khách qua email hoặc Zalo OA.
3. Tích hợp cổng thanh toán (VNPay hoặc MoMo), dùng môi trường thử nghiệm (sandbox) trước.
4. Tải ảnh sản phẩm lên máy chủ thay cho việc dán đường dẫn.
5. Tự tạo đơn cho khách đăng ký giao định kỳ.
6. Cho khách đã mua đánh giá sản phẩm, thay phần đánh giá minh họa.
7. Thêm báo cáo xuất Excel cho doanh thu và tồn kho.

---

## Tài liệu tham khảo

1. Express.js. *Express 4.x API Reference*. https://expressjs.com/en/4x/api.html
2. Oracle. *MySQL 8.0 Reference Manual — InnoDB Locking Reads*. https://dev.mysql.com/doc/refman/8.0/en/innodb-locking-reads.html
3. Node.js. *Test runner (node:test)*. https://nodejs.org/api/test.html
4. OWASP. *Password Storage Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
5. OWASP. *SQL Injection Prevention Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html
6. MDN Web Docs. *Using HTTP cookies*. https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies
7. Mermaid. *Diagram Syntax*. https://mermaid.js.org
8. [ ]

---

## Phụ lục

### Phụ lục A. Tiến độ thực hiện

Kế hoạch 8 tuần theo người hướng dẫn. Cột thời gian và trạng thái ghi theo thực tế.

| Tuần | Giai đoạn | Kết quả đầu ra | Thời gian thực tế | Trạng thái | Nhận xét của người hướng dẫn |
|---|---|---|---|---|---|
| 1 | Khảo sát và phân tích yêu cầu | `docs/01-khao-sat-va-yeu-cau.md` | [ ] | [ ] | [ ] |
| 2 | Phân tích nghiệp vụ, thiết kế hệ thống | `docs/02-thiet-ke-he-thong.md` | [ ] | [ ] | [ ] |
| 3 | Giao diện Frontend | Các trang bán hàng | [ ] | [ ] | [ ] |
| 4 | Backend và cơ sở dữ liệu | `server/`, `schema.sql` | [ ] | [ ] | [ ] |
| 5 | Trang quản trị | `public/admin/` | [ ] | [ ] | [ ] |
| 6 | Tích hợp và hoàn thiện | Giao diện gọi API | [ ] | [ ] | [ ] |
| 7 | Kiểm thử và triển khai | `docs/04`, `docs/05`, bộ kiểm thử | [ ] | [ ] | [ ] |
| 8 | Nghiệm thu, bàn giao | Báo cáo, slide, demo | [ ] | [ ] | [ ] |

### Phụ lục B. Cài đặt nhanh

```bash
npm install
cp .env.example .env      # điền thông tin cơ sở dữ liệu, JWT_SECRET, ADMIN_PASSWORD
npm run db:reset
npm start                 # mở http://localhost:3000, quản trị ở /admin/
npm test
```

### Phụ lục C. Mã nguồn

- Kho mã nguồn: [địa chỉ GitHub]
- Cấu trúc thư mục: xem `README.md`

### Phụ lục D. Ảnh chụp màn hình

Thư mục `docs/images/`:
- trang chủ, giỏ hàng, thanh toán, theo dõi đơn, đơn đã hủy, thực đơn, chi tiết món, tài khoản;
- trang quản trị: tổng quan, chi tiết đơn, sản phẩm, sửa giá, kho, mã giảm giá, tài khoản;
- bốn trang ở khổ điện thoại.
