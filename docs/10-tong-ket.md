# Tổng kết đợt cải tiến website DOCA PET

Ngày 16/12/2026. Làm trên nhánh `cai-tien-website`, đã gộp vào `main`.

> **Ghi chú 25/12/2026:** tài liệu này lập lúc website còn theo định hướng thức ăn tươi nấu sẵn (100 món, trang "Thực đơn", nhãn "Gợi ý của bếp", bước "Bếp đang chuẩn bị"), được giữ nguyên để ghi lại quá trình làm. Website hiện bán lẻ 55 sản phẩm thật của cửa hàng: trang "Thực đơn" nay là **Danh mục sản phẩm**, nhãn là "Gợi ý của cửa hàng", bước đơn là "Đang chuẩn bị hàng". Hiện trạng mới nhất xem `README.md`, `docs/04`, `docs/06`.

Tài liệu này dành cho người hướng dẫn và chủ cửa hàng. Nội dung: những gì đã thay đổi, kết quả kiểm thử, những gì còn tồn tại, và những gì cửa hàng cần cung cấp trước khi chạy thật.

## 1. Các giai đoạn

| Giai đoạn | Nội dung | Kết quả |
|---|---|---|
| Phase 1 | Đánh giá hiện trạng | `docs/07-danh-gia-hien-trang-va-ke-hoach.md` |
| Phase 2 | Kế hoạch giao diện | `docs/08-ke-hoach-thiet-ke-giao-dien.md`. Đã duyệt 4 quyết định: logo bát SVG, nút chính màu xanh rêu, cách ghi giao định kỳ, video đầu trang tối đa 480 px |
| Phase 3 | Làm theo kế hoạch, 11 bước, mỗi bước một commit; thêm báo cáo doanh thu | 12 commit |
| Phase 4 | Rà soát toàn site ở 3 khổ màn hình, sửa lỗi truy cập và hiệu năng | `docs/04` mục 4.1 |
| Phase 5 | Rà soát cuối: đọc lại mã, đối chiếu quy tắc, kiểm tra liên kết và thư viện | Tài liệu này |

## 2. Những gì đã thay đổi

**Khách mua hàng**
- Trang chủ chỉ còn vai trò giới thiệu. Công cụ tính khẩu phần (`khau-phan.html`) và hướng dẫn đổi bữa (`huong-dan.html`) tách thành trang riêng. Đường dẫn cũ như `/#khau-phan` vẫn tự chuyển tới trang mới.
- Mọi trang dùng chung thanh đầu trang (có ô tìm kiếm), chân trang và ngăn kéo giỏ hàng.
- Mọi trang chỉ dùng bộ CSS mới (`tokens.css`, `base.css`, `layout.css` và file riêng của trang). Hai file cũ `style.css` (35,8 KB) và `collections.css` (6,6 KB) đã xóa sau khi chuyển nốt 7 trang phụ.
- Trang thực đơn:
  - lọc theo loài, danh mục, nhu cầu, khoảng giá, còn hàng;
  - nút "Xem thêm" (24 món mỗi lần);
  - bộ lọc lưu trên đường dẫn nên chia sẻ được;
  - trên điện thoại, bộ lọc mở thành bảng trượt.
- Trang chi tiết:
  - hiện mã SKU và giá gốc gạch ngang (khi cửa hàng nhập);
  - thanh mua cố định trên điện thoại;
  - khẩu phần tính cùng công thức với công cụ khẩu phần.
- Trang thanh toán:
  - cách giao và phí lấy từ cấu hình máy chủ;
  - báo lỗi ngay tại từng ô;
  - chọn địa chỉ đã lưu;
  - nút đặt hàng cố định ở đáy màn hình điện thoại.
- Trang tài khoản mới: đơn hàng (có nút Mua lại), sổ địa chỉ (tối đa 10 địa chỉ), thông tin cá nhân, đổi mật khẩu.

**Trang quản trị**
- Dùng chung màu và chữ với trang bán hàng. Nhãn trạng thái đơn theo một bảng màu thống nhất.
- Nhập được giá gốc khi sửa quy cách.
- Mục **Báo cáo** mới:
  - doanh thu theo khoảng ngày (giờ Việt Nam);
  - tải CSV theo ngày hoặc từng đơn, mở đúng tiếng Việt trong Excel.

**Tìm kiếm Google và chia sẻ mạng xã hội**
- Trang sản phẩm có tiêu đề, mô tả, ảnh chia sẻ và dữ liệu sản phẩm (tên, giá, còn hàng) ngay trong HTML. Không có điểm đánh giá giả.
- Có `sitemap.xml` và `robots.txt` tạo từ dữ liệu thật. Trang riêng tư và hàng mẫu không cho lập chỉ mục.

**Nội dung**
- Bỏ các câu và số liệu không có căn cứ: đánh giá "4.9 sao", nhận xét minh họa, huy hiệu "chuẩn FEDIAF", cam kết giờ giao, hotline mẫu…
- Danh sách đầy đủ ở `docs/09-noi-dung-can-xac-nhan.md`, mục 1.
- Thông tin liên hệ, tài khoản ngân hàng lấy từ `.env`. Chưa điền thì trang ghi "Đang cập nhật".

## 3. Kết quả kiểm thử (lần chạy cuối, 16/12/2026)

| Bộ kiểm thử | Lệnh | Kết quả |
|---|---|---|
| Đơn vị và API (CSDL kiểm thử riêng) | `npm test` | 78 / 78 đạt (34 đơn vị, 44 API) |
| Trình duyệt Chrome, thao tác như người dùng | `npm run test:e2e` | 67 / 67 đạt, không có lỗi JavaScript hay lỗi mạng |
| Rà soát 25 trang × 3 khổ (1440, 1024, 390 px) | `npm run test:audit` | 0 lỗi về tương phản, tên cho trình đọc màn hình, tiêu đề, vùng bấm, SEO, tràn ngang |
| Liên kết nội bộ | (Phase 5, chạy một lần) | 87 địa chỉ trên 17 trang, không có liên kết hỏng |
| Lỗ hổng thư viện | `npm audit --omit=dev` | 0 |
| Bàn phím | (Phase 5, chạy một lần) | 25 lần Tab trên 7 trang chính, lần nào cũng thấy viền focus |

Hiệu năng trên điện thoại, mạng 4G chậm, CPU chậm 4 lần. Ngưỡng "tốt": thời gian hiện nội dung chính (LCP) ≤ 2,5 s; độ xê dịch bố cục (CLS) ≤ 0,1.

Cột "sau" đo sau khi máy chủ Node tự nén gzip (làm sau Phase 5).

| Trang | LCP trước → sau | CLS trước → sau |
|---|---|---|
| Trang chủ | 4,2 s → 0,8 s | 0,159 → 0,043 |
| Chi tiết sản phẩm | 4,3 s → 2,3 s | 0,731 → 0,026 |
| Thực đơn | 5,0 s → 2,5 s | 0,171 → 0,001 |

Chi tiết từng test case và các lỗi đã sửa nằm ở `docs/04-kiem-thu.md`.

## 4. Đối chiếu quy tắc của dự án

| Quy tắc | Cách thực hiện |
|---|---|
| Không thay API thật bằng dữ liệu giả | Sản phẩm, giá, tồn kho, danh mục, phí giao đều lấy từ máy chủ. Báo cáo doanh thu tính từ bảng đơn hàng. Bài viết ở Góc dinh dưỡng là nội dung tĩnh có sẵn từ trước và đang chờ xác nhận (`docs/09` mục 2, dòng 16) |
| Không đổi màu thương hiệu, logo khi không có lý do | Logo bát SVG và màu nút chính được duyệt ở Phase 2. Màu chữ chú thích làm đậm thêm một chút (`#6B746E` → `#626B65`) để đạt chuẩn tương phản; ghi lý do ở `docs/08` mục 2.1 |
| Không thêm thư viện khi không cần | Thư viện giữ nguyên như trước đợt cải tiến. Kiểm thử trình duyệt và rà soát dùng Chrome qua giao thức DevTools, không cần gói mới |
| Không xóa tính năng đang chạy | Mọi tính năng cũ còn, một số chuyển chỗ: hộp xem nhanh thành trang chi tiết; khẩu phần, đổi bữa, đơn trên máy thành trang riêng; đường dẫn cũ tự chuyển. Dải "mèo lười uống nước" trên trang chủ cũ thay bằng bộ lọc nhu cầu ở trang thực đơn |
| Dùng Git trước thay đổi lớn | Mỗi bước một commit trên nhánh riêng; `main` chưa bị đụng |
| Chỉ báo "xong" khi đã kiểm thử | Sau mỗi bước chạy lại toàn bộ kiểm thử; kết quả ghi trong từng commit và `docs/04` |
| Tránh giao diện kiểu mẫu AI | Icon SVG nét đều thay emoji (Phase 5 bỏ nốt emoji ở trang 404, Góc dinh dưỡng, thông báo đặt hàng). Không dùng gradient tím, huy hiệu, số liệu trang trí |
| Thông tin dinh dưỡng, cách dùng phải có căn cứ | Không tự đặt ra số liệu. Bảng dinh dưỡng có dòng "đang được cửa hàng cập nhật và xác nhận". Mọi câu chưa xác nhận liệt kê ở `docs/09` mục 2 để cửa hàng duyệt |

## 5. Phase 5 phát hiện và sửa

| Vấn đề | Cách sửa |
|---|---|
| Khi chạy thật mà quên khai báo `SITE_URL`, sitemap và thẻ chia sẻ lấy tên miền từ header `Host` của yêu cầu (người gửi tự đặt được) | Máy chủ in cảnh báo lúc khởi động. Cần điền `SITE_URL` khi chạy thật |
| Hủy đơn thất bại ở trang theo dõi hiện hộp `alert` của trình duyệt | Đổi sang thông báo trong trang như các chỗ khác |
| Còn emoji ở trang 404, bộ lọc Góc dinh dưỡng, thông báo đặt hàng thành công | Thay bằng logo bát SVG hoặc bỏ |
| `docs/01` ghi đánh giá sản phẩm "đang là nội dung minh họa" (đã bỏ từ Phase 3); thiếu 4 chức năng mới | Cập nhật bảng chức năng |

Các phần đọc lại không thấy lỗi:
- Mọi chỗ đưa dữ liệu vào HTML đều qua hàm escape.
- Mọi câu SQL đều có tham số.
- API sổ địa chỉ và báo cáo đều kiểm tra đăng nhập và quyền.

## 6. Còn tồn tại

| Vấn đề | Ảnh hưởng | Đề xuất |
|---|---|---|
| Ảnh sản phẩm lấy từ Unsplash | Tốc độ phụ thuộc máy chủ ngoài; ảnh không phải sản phẩm thật | Thay bằng ảnh chụp thật lưu trên máy chủ của cửa hàng |
| Phần giữ chỗ cho thanh đầu trang dùng chiều cao đo với 4 danh mục thức ăn + menu "Đồ dùng & chăm sóc" | Thêm danh mục có thể làm trang xê dịch nhẹ lúc tải | Đo lại trong `public/css/layout.css` khi đổi danh mục |
| Chưa có trang chính sách riêng | Chân trang dẫn tới mục chính sách ở trang Giới thiệu | Làm khi cửa hàng gửi nội dung |
| Giao định kỳ mới chỉ ghi nhận trên đơn | Cửa hàng phải gọi xác nhận và tự tạo đơn lần sau | Đúng như cách ghi trên website; làm tự động nếu cần |

## 7. Trước khi chạy thật, cửa hàng cần

1. Điền vào `.env` trên máy chủ:
   - `SITE_URL` (tên miền);
   - `SHOP_ADDRESS`, `SHOP_HOTLINE`, `SHOP_EMAIL`, `SHOP_HOURS`, `SHOP_ZALO_URL`, `SHOP_LEGAL_NAME`, `SHOP_TAX_CODE`;
   - `BANK_ID`, `BANK_ACCOUNT_NO`, `BANK_ACCOUNT_NAME` nếu nhận chuyển khoản.
2. Duyệt `docs/09-noi-dung-can-xac-nhan.md` mục 2. Đặc biệt:
   - phí giao hỏa tốc (25.000đ) đang rẻ hơn giao tiêu chuẩn (30.000đ);
   - số liệu dinh dưỡng từng món;
   - quy trình 4 bước và thời hạn bảo quản ở trang Giới thiệu.
3. Gửi ảnh sản phẩm thật, nội dung chính sách giao hàng, đổi trả, bảo mật.
4. Ẩn 26 sản phẩm mẫu `MAU-…` trong trang quản trị khi có hàng thật (phụ kiện & đồ dùng, vệ sinh, sức khỏe, đồ chơi), thay ảnh minh họa Unsplash bằng ảnh chụp hàng thật.
5. Đặt `ADMIN_EMAIL` và một mật khẩu mạnh cho `ADMIN_PASSWORD` trong `.env` trước lần chạy `npm run db:seed` đầu tiên. Nếu để trống, máy chủ tự tạo mật khẩu ngẫu nhiên và in ra một lần. Xóa các mã giảm giá mẫu (`DOCA10`, `CHAO10`, `BEPMOI`) nếu không dùng.
