# 06. Hướng dẫn sử dụng

## Phần A. Dành cho khách hàng

### Tìm món
- **Trang chủ** (`/`): ô tìm kiếm ở đầu trang tìm theo tên món hoặc nguyên liệu, gõ không dấu vẫn được (vd: `ca hoi`). Bên dưới có các nút lọc theo loài, dòng món, nhu cầu, và ô sắp xếp theo giá.
- **Thực đơn** (`collections.html`): lọc bằng ô đánh dấu ở cột trái. Trên điện thoại bấm "Bộ lọc dinh dưỡng" để mở.
- **Tính khẩu phần**: chọn chó hoặc mèo, nhập cân nặng, thể trạng, mức vận động. Trang gợi ý số gram mỗi ngày và 4 món hợp nhất. Đây là con số tham khảo, bé có bệnh thì hỏi bác sĩ thú y.

### Mua hàng
1. Chọn khối lượng gói, bấm **Thêm vào giỏ**. Nút ghi "Tạm hết hàng" là quy cách đó đã hết.
2. Bấm biểu tượng giỏ hàng để xem lại, tăng giảm số lượng.
3. Nhập mã giảm giá (nếu có) rồi bấm **Áp dụng**.
4. Điền họ tên, số điện thoại, địa chỉ; chọn cách giao và cách thanh toán; bấm **Đặt hàng**.
5. Màn hình hiện **mã đơn** (dạng `DC260115-A1B2`). Hãy ghi lại mã này.

Số tiền cuối cùng do hệ thống tính lại theo giá hiện hành lúc nhận đơn.

### Thanh toán chuyển khoản
Chọn VietQR thì trang theo dõi đơn hiện mã QR có sẵn số tiền và nội dung chuyển khoản là mã đơn. Giữ nguyên nội dung để cửa hàng đối chiếu. Cửa hàng xác nhận thủ công nên trạng thái "Đã thanh toán" có thể cập nhật sau vài giờ.

### Theo dõi và hủy đơn
- Nếu nhập email ở trang thanh toán (không bắt buộc), bạn nhận thư khi cửa hàng nhận đơn, xác nhận đơn, bắt đầu giao, giao xong hoặc khi đơn bị hủy. Bấm **Xem đơn hàng** trong thư rồi nhập số điện thoại nhận hàng để xem đơn. Không thấy thư thì xem cả mục Spam.
- Vào **Tra cứu đơn** (`tracking.html`), nhập mã đơn và số điện thoại đã dùng khi đặt.
- Khi đơn còn "Chờ xác nhận", có nút **Hủy đơn này**. Đơn đã xác nhận thì liên hệ cửa hàng để hủy.

### Tài khoản
- Không bắt buộc có tài khoản để mua.
- Có tài khoản thì xem được toàn bộ đơn đã đặt (kể cả đặt từ máy khác) và không phải gõ lại địa chỉ.
- Đăng ký tại `register.html`. Mật khẩu ít nhất 8 ký tự, có cả chữ và số.
- Trang **Tài khoản**: xem đơn, sửa thông tin, đổi mật khẩu, đăng xuất. Đổi mật khẩu xong thì các máy khác đang đăng nhập tài khoản này bị đăng xuất.
- **Quên mật khẩu**: ở trang Đăng nhập, bấm **Quên mật khẩu?**, nhập email đã đăng ký rồi bấm gửi. Mở thư DOCA PET gửi tới (xem cả mục Spam), bấm **Đặt mật khẩu mới**, nhập mật khẩu mới hai lần rồi lưu. Link trong thư dùng được một lần, trong 30 phút. Quá hạn thì gửi yêu cầu lại. Chức năng này chỉ dùng được khi cửa hàng đã cấu hình email.

### Liên hệ
Trang **Liên hệ** gửi câu hỏi thẳng vào hệ thống, nhân viên xem ở trang quản trị. Cần để lại ít nhất số điện thoại hoặc email.

---

## Phần B. Dành cho nhân viên và quản trị viên

Địa chỉ: `/admin/`. Đăng nhập bằng tài khoản được cấp. Tài khoản khách hàng không vào được.

| Mục | Nhân viên | Quản trị viên |
|---|---|---|
| Tổng quan, Báo cáo, Đơn hàng, Sản phẩm & giá, Kho hàng, Khách hàng, Liên hệ | ✓ | ✓ |
| Danh mục, Mã giảm giá, Tài khoản & quyền | | ✓ |

### Tổng quan
Doanh thu (không tính đơn hủy), số đơn, giá trị trung bình, số đơn chờ xác nhận, số quy cách sắp hết hàng, tin nhắn chưa xử lý, biểu đồ doanh thu theo ngày, 5 món bán chạy. Đổi khoảng thời gian ở góc phải.

### Báo cáo doanh thu và xuất CSV
1. Vào **Báo cáo**. Mặc định hiện **Tháng này**; bấm **Hôm nay**, **7 ngày qua**, **30 ngày qua**, **Tháng trước**, hoặc chọn **Từ ngày** / **Đến ngày** rồi bấm **Xem** (tối đa 366 ngày).
2. Số liệu tính theo ngày đặt đơn, giờ Việt Nam. **Doanh thu** là tổng tiền khách phải trả của các đơn không bị hủy, kể cả đơn chưa giao xong. Thẻ **Đã giao xong** và **Đã ghi nhận thanh toán** cho biết phần nào đã chắc chắn.
3. **Tải CSV theo ngày**: mỗi ngày một dòng (cả ngày không có đơn) và dòng Tổng ở cuối, dùng để đối chiếu sổ sách.
4. **Tải CSV từng đơn**: mỗi đơn một dòng, gồm cả đơn đã hủy (xem cột Trạng thái), có tên và SĐT khách. File chứa thông tin cá nhân của khách, không gửi ra ngoài cửa hàng.
5. Mở file bằng Excel hoặc Google Sheets. Cột tiền là số thuần (không có dấu chấm) để cộng, lọc được.

### Xử lý đơn hàng
Nếu cửa hàng đã bật email báo đơn mới (xem `docs/05`, mục 2), mỗi đơn mới có một thư gửi tới hộp thư của cửa hàng, tiêu đề dạng *Đơn mới DC… · tổng tiền · tên khách*. Bấm **Mở đơn trong trang quản trị** trong thư: trang quản trị mở mục Đơn hàng và tìm sẵn mã đơn đó (cần đăng nhập nếu chưa đăng nhập). Email chỉ để báo. Nếu thư không tới, đơn vẫn có trong trang quản trị.

Khách có nhập email khi đặt hàng thì chi tiết đơn ghi email ở dòng **Email**. Mỗi lần bạn chuyển đơn sang Đã xác nhận, Đang giao, Đã giao hoặc Hủy, khách tự nhận thư báo; bước Bếp đang chuẩn bị không gửi thư. Vì vậy hãy đổi trạng thái đúng lúc thật sự làm việc đó.

1. Vào **Đơn hàng**, chọn tab **Chờ xác nhận**.
2. Bấm vào một đơn để xem chi tiết.
3. Gọi xác nhận với khách, rồi bấm **Đã xác nhận**. Có thể ghi chú (vd: "Khách hẹn giao sau 17h").
4. Tiếp tục bấm theo thứ tự: **Đang chuẩn bị hàng** → **Đang giao hàng** → **Đã giao thành công**.
5. Nếu cần hủy: bấm **Đã hủy**, nên ghi lý do. Hàng tự cộng lại vào kho.

Hệ thống chỉ hiện những nút được phép bấm, nên không thể nhảy cóc trạng thái.

**Thanh toán**: đơn COD tự chuyển "Đã thanh toán" khi giao xong. Đơn chuyển khoản thì kiểm tra tài khoản ngân hàng, thấy tiền với nội dung đúng mã đơn thì chọn "Đã thanh toán" và bấm **Lưu**.

Ô tìm kiếm tìm được theo mã đơn, số điện thoại hoặc tên khách.

### Sản phẩm và giá
- **+ Thêm sản phẩm**: điền SKU (mã nội bộ, không trùng), tên, danh mục, ít nhất một quy cách có giá. Hệ thống tự cấp mã công khai `dp-xxx`.
- **Sửa**: phần trên sửa thông tin; bảng "Quy cách & giá bán" bên dưới sửa giá từng quy cách, bấm **Lưu** ở dòng đó. Giá mới áp dụng cho đơn mới, đơn cũ giữ nguyên giá lúc đặt.
- **Ẩn**: sản phẩm biến mất khỏi trang bán nhưng vẫn còn trong đơn cũ. Bấm **Mở bán** để hiện lại. Hệ thống không cho xóa hẳn.
- Ảnh: dán đường dẫn ảnh (link ảnh trên mạng hoặc `assets/...`). Chưa có chức năng tải ảnh lên.

### Kho hàng
- Tab **Tồn kho**: danh sách sắp theo số lượng tăng dần, dòng đỏ là sắp hết (≤ 10).
- Nhập hàng: ở dòng cần nhập, gõ số dương (vd `50`), chọn "Nhập kho", bấm **Lưu**.
- Kiểm kê thấy thiếu: gõ số âm (vd `-3`), chọn "Điều chỉnh", ghi lý do (vd "Hỏng bao bì").
- Tab **Nhật ký**: mọi lần kho thay đổi, kể cả do bán hàng và hủy đơn, kèm người thực hiện.

Tồn kho chỉ sửa được ở đây, không sửa ở trang sản phẩm, để lần nào thay đổi cũng có nhật ký.

### Khách hàng
- **Có tài khoản**: số đơn, tổng đã chi, đơn gần nhất. Bấm để xem chi tiết và các đơn.
- **Khách vãng lai**: gộp theo số điện thoại. Bấm để mở danh sách đơn của số đó.

### Liên hệ
Tin chưa xử lý nằm trên. Trả lời khách qua điện thoại / email xong thì bấm **Đánh dấu đã xử lý**.

### Danh mục (quản trị viên)
- Slug là phần đường dẫn, chỉ gồm chữ thường không dấu, số và dấu gạch ngang (vd `do-choi`).
- Bỏ chọn "Là đồ ăn" với phụ kiện: trang sản phẩm sẽ ẩn bảng dinh dưỡng, công cụ khẩu phần không gợi ý món đó.
- Ẩn danh mục thì toàn bộ sản phẩm trong đó cũng ẩn.

### Mã giảm giá (quản trị viên)
- Loại "Theo phần trăm": mức giảm 1–100, nên đặt "Giảm tối đa" để tránh đơn lớn được giảm quá nhiều.
- Loại "Số tiền cố định": mức giảm tính bằng đồng.
- Đơn tối thiểu, tổng số lượt dùng, thời gian bắt đầu / kết thúc: bỏ trống là không giới hạn.
- Muốn dừng mã: bỏ chọn "Đang bật". Đơn bị hủy sẽ được trả lại lượt dùng.

### Tài khoản và phân quyền (quản trị viên)
- **+ Tạo tài khoản nhân viên**: đặt mật khẩu tạm, gửi riêng cho nhân viên, nhắc đổi sau lần đăng nhập đầu (trang Tài khoản → Đổi mật khẩu).
- Đổi vai trò hoặc khóa: chọn ở dòng tương ứng, bấm **Lưu**. Tài khoản bị khóa không đăng nhập được nữa.
- Chức năng **Quên mật khẩu** chỉ dành cho khách hàng. Nhân viên quên mật khẩu thì quản trị viên tạo lại tài khoản hoặc đổi giúp. Quản trị viên quên mật khẩu thì dùng lệnh `npm run admin:password` trên máy chủ (xem `docs/05`).
- Không tự khóa hoặc tự hạ quyền chính mình được, để hệ thống luôn còn ít nhất một quản trị viên.
