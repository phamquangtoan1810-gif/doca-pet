# 12. Trang giới thiệu doanh nghiệp và đăng ký đại lý

Cập nhật 21/12/2026. Yêu cầu mới của doanh nghiệp: website giới thiệu công ty gồm trang chủ (định vị doanh nghiệp, nhóm khách hàng, năng lực cung ứng), danh mục sản phẩm, giới thiệu doanh nghiệp, đăng ký đại lý, liên hệ. Cửa hàng muốn **giữ bán lẻ online, hiện giá và giữ nhóm đồ dùng**. Cửa hàng chưa có văn bản chính sách đại lý, nên phần nội dung dưới đây là đề xuất để cửa hàng duyệt.

## 1. Giữ nguyên và thay đổi

| Phần | Làm gì |
|---|---|
| Bán lẻ, giỏ hàng, thanh toán, giá, tài khoản, trang quản trị cũ | Giữ nguyên |
| Danh mục sản phẩm (`collections.html`, nhóm đồ dùng) | Giữ nguyên, dùng làm "danh mục sản phẩm" của yêu cầu |
| Liên hệ (`contact.html`) | Giữ nguyên |
| Trang chủ | Thêm khu "Về DOCA PET" (định vị, ba nhóm khách), đổi khu "Cách DOCA PET làm" thành "Năng lực cung ứng", thêm khối mời đăng ký đại lý |
| Giới thiệu (`about.html`) | Viết lại: bỏ câu quảng cáo ("tuyệt đối", "100%", "ngay lập tức"), thêm "DOCA PET bán gì, cho ai" và "Thông tin doanh nghiệp" |
| Đăng ký đại lý (`dai-ly.html`) | Trang mới, form lưu vào bảng `dealer_applications`, có mục quản trị riêng |

## 2. Nguồn tham khảo cho nội dung đại lý

Không tìm được trang đại lý công khai của hãng thức ăn thú cưng trong nước có nêu chính sách cụ thể. Bố cục trang đại lý tham khảo cách các trang tuyển đại lý phổ biến sắp xếp: đối tượng, hàng hóa, quyền lợi, các bước, câu hỏi thường gặp, form. Không chép câu chữ của trang nào.

| Nguồn | Dùng vào đâu |
|---|---|
| Luật Thương mại 2005, Điều 167 (qua bài của ACC Group: accgroup.vn/mo-dai-ly-ban-thuc-an-cho-meo) | Câu ghi chú: đại lý phải là thương nhân, nên form hỏi tình trạng đăng ký kinh doanh nhưng không bắt buộc phải có sẵn |
| Trang đại lý của Sapo (sapo.vn/blog/dai-ly-sapo) | Thứ tự các khối trên trang và các bước hợp tác |
| Dữ liệu thật của website | Số món, số dòng thức ăn, số danh mục đồ dùng (đếm từ CSDL khi tải trang), cách bảo quản từng dòng món |

## 3. Những gì trang đang nói và căn cứ

| Câu trên trang | Căn cứ |
|---|---|
| Nhóm khách: cửa hàng thú cưng, phòng khám thú y, spa, người bán online | Đề xuất; cửa hàng xác nhận có nhận nhóm nào |
| "Hàng có thể nhập": thức ăn theo dòng, đồ dùng theo nhóm, có số lượng | Đếm từ CSDL, tự đổi khi thêm hoặc ẩn sản phẩm |
| Pate để ngăn đông, súp ngăn mát, hạt và bánh thưởng để nơi khô | Bảng bảo quản đã có ở `huong-dan.html` (docs/09 mục 8, 12) |
| "60 ngày" ở khu Năng lực cung ứng | Hạn ngăn đông −18°C đang ghi trên trang (docs/09 mục 8) |
| Hỗ trợ đại lý: bảng giá riêng, ảnh và mô tả sản phẩm, hướng dẫn bảo quản cho nhân viên bán, đặt hàng qua nhân viên phụ trách | Đề xuất; trang có ghi rõ chính sách chưa chốt |
| Chiết khấu, đơn tối thiểu, khu vực, công nợ | **Không ghi số.** Trang nói các mục này "thỏa thuận trong hợp đồng" |

## 4. Cửa hàng cần xác nhận trước khi chạy thật

1. Có nhận cả bốn nhóm khách không (nhất là người bán online không có cửa hàng).
2. Mức chiết khấu hoặc bảng giá đại lý, đơn nhập tối thiểu, có độc quyền khu vực không.
3. Khu vực giao hàng cho đại lý, ai trả phí giao, giao bằng xe của cửa hàng hay qua đơn vị vận chuyển.
4. Sản lượng có thể cung cấp mỗi tuần hoặc mỗi tháng (trang hiện chưa ghi con số này).
5. Đổi trả với đại lý: hàng lỗi, hàng cận hạn xử lý thế nào.
6. Thời gian gọi lại sau khi nhận đơn đăng ký (trang chỉ ghi "nhân viên sẽ gọi lại", không hứa số giờ).
7. Tên doanh nghiệp, mã số thuế: đã có giá trị mặc định theo đăng ký doanh nghiệp (Công ty TNHH DOCA PET PLUS, MST 0319020113) trong `server/src/config.js`; đổi bằng `SHOP_LEGAL_NAME`, `SHOP_TAX_CODE` trong `.env` nếu cần.

## 5. Cách hoạt động

- Khách gửi form ở `dai-ly.html` → `POST /api/dealers` (tối đa 3 lần / 10 phút / IP). SĐT bắt buộc, email không bắt buộc, phải chọn ít nhất một nhóm hàng.
- Nếu đã cấu hình SMTP và `ORDER_NOTIFY_EMAILS`, cửa hàng nhận một thư có tiêu đề "Đăng ký đại lý · tên cửa hàng · tỉnh". Thư gửi nền, lỗi thư không làm hỏng đơn đăng ký.
- Trang quản trị → "Đăng ký đại lý": lọc theo trạng thái (Mới, Đang liên hệ, Đã ký, Không hợp tác), ghi chú nội bộ. Ô tổng quan có số đơn đăng ký mới.
- Bảng mới `dealer_applications` được tạo tự động khi máy chủ khởi động (`migrate.js`), không cần chạy lại seed.
