# Đánh giá hiện trạng và kế hoạch cải tiến website DOCA PET

Phase 1 – Project Audit theo `PROJECT.md`. Ngày rà soát: 15/12/2026.
Giai đoạn này chỉ đọc và đánh giá, chưa sửa mã.

> **Ghi chú 25/12/2026:** tài liệu này lập lúc website còn theo định hướng thức ăn tươi nấu sẵn (100 món, trang "Thực đơn", nhãn "Gợi ý của bếp", bước "Bếp đang chuẩn bị"), được giữ nguyên để ghi lại quá trình làm. Website hiện bán lẻ 55 sản phẩm thật của cửa hàng: trang "Thực đơn" nay là **Danh mục sản phẩm**, nhãn là "Gợi ý của cửa hàng", bước đơn là "Đang chuẩn bị hàng". Hiện trạng mới nhất xem `README.md`, `docs/04`, `docs/06`.

---

## 1. Tóm tắt

Phần lõi bán hàng đã chạy thật và tương đối chắc chắn:
- Máy chủ tự tính giá, trừ kho trong giao dịch, phân quyền, chống SQL injection.
- Có 42 kiểm thử tự động.

Những điểm yếu lớn nhất nằm ở ba chỗ:

1. **Niềm tin và nội dung.** Trang chi tiết có các thông tin chưa được xác thực: "4.9 (128 đánh giá thực tế)", "Chuẩn FEDIAF". Hotline và địa chỉ trông như số mẫu. Ảnh sản phẩm là ảnh stock nguyên liệu, không phải ảnh sản phẩm thật.
2. **Hai cửa hàng song song.** Trang chủ (`index.html` + `app.js`, 58 KB) tự có danh mục, bộ lọc, phân trang, giỏ hàng dạng ngăn kéo và header riêng. Các trang còn lại (`collections`, `product`, `checkout`) dùng header khác, bộ lọc khác, font khác. Cùng một việc được làm hai lần, hành vi không đồng nhất, khó bảo trì.
3. **Thiếu dữ liệu cho các tính năng thương mại.** Chưa có thương hiệu, giá gốc / giá khuyến mãi, độ tuổi thú cưng, trang chính sách. Cũng chưa có SEO cho từng sản phẩm.

Rủi ro trước mắt: **toàn bộ backend và các thay đổi gần đây chưa được commit vào Git.** Commit duy nhất (`e4c50da`) chỉ chứa giao diện cũ. Cần commit trước khi bắt đầu Phase 3.

---

## 2. Cấu trúc và công nghệ

| Thành phần | Hiện trạng |
|---|---|
| Frontend | HTML, CSS, JavaScript thuần, không framework, không bước build. Các module dùng biến toàn cục `DocaApi`, `DocaCatalog`, `DocaStore`, `DocaAuth`, `DocaComponents` |
| Backend | Node.js ≥ 20, Express 4. Tầng `routes/`, `services/`, `middleware/`, `utils/` |
| Cơ sở dữ liệu | MySQL / MariaDB, 10 bảng, InnoDB, utf8mb4 |
| Thư viện | `express`, `mysql2`, `jsonwebtoken`, `cookie-parser`, `dotenv`; kiểm thử: `supertest` |
| Đăng nhập | JWT trong cookie httpOnly, mật khẩu băm scrypt |
| Kiểm thử | `node:test`: 19 kiểm thử đơn vị, 23 kiểm thử API. Kịch bản kiểm thử trình duyệt (32 bước) **đang nằm ngoài repo**, trong thư mục tạm |
| Font | Fraunces (tiêu đề) + Plus Jakarta Sans (trang chủ) / Be Vietnam Pro (các trang khác) |

```
public/            12 trang bán hàng + admin/ (SPA quản trị)
  js/              api, products (catalog), store (giỏ hàng), auth, components (header/footer)
                   app.js = toàn bộ trang chủ dạng SPA
server/src/        app, routes (shop, orders, auth, admin), services (catalog, pricing, orders)
server/database/   schema.sql, init.js, seed/
server/tests/      unit/, api/
docs/              01–06 + báo cáo thực tập
```

API: 6 đường dẫn công khai, 4 cho đơn hàng, 5 cho tài khoản, 27 cho quản trị (chi tiết trong `docs/03-tai-lieu-api.md`).

---

## 3. Đối chiếu với yêu cầu trong PROJECT.md

Ký hiệu: ✅ có và dùng được · 🟡 có nhưng chưa đủ · ❌ chưa có · ⛔ chưa có dữ liệu để làm.

### 3.1. Trang chủ

| Yêu cầu | Trạng thái | Ghi chú |
|---|---|---|
| Header, logo, menu | 🟡 | Header trang chủ khác hẳn header trang phụ |
| Tìm kiếm | 🟡 | Chỉ trang chủ có ô tìm kiếm; header trang phụ không có |
| Giỏ hàng, tài khoản | ✅ | |
| Hero banner | ✅ | Video, có ảnh tĩnh thay thế khi bật giảm chuyển động |
| Danh mục sản phẩm | 🟡 | Chỉ có dạng chip lọc trong khối danh mục, chưa có khối "mua theo danh mục" |
| Sản phẩm bán chạy | 🟡 | Đang dựa vào cờ `is_featured` gắn tay, không phải số liệu bán. Nhãn "Bán chạy nhất" ở trang danh sách vì vậy không đúng sự thật |
| Sản phẩm mới | 🟡 | Có `created_at` nhưng toàn bộ dữ liệu seed cùng ngày |
| Sản phẩm khuyến mãi | ⛔ | Chưa có giá gốc / giá khuyến mãi |
| Thương hiệu | ⛔ | Chưa có trường thương hiệu |
| Tư vấn chăm sóc | 🟡 | `blog.html` tĩnh, một trang |
| Chính sách giao hàng, đổi trả | ❌ | Chưa có trang riêng; chỉ vài dòng trong `about.html` |
| Footer thông tin doanh nghiệp | 🟡 | Hotline `0909 123 456` và địa chỉ "Quận Tân Phú" cần doanh nghiệp xác nhận; chưa có tên pháp lý, mã số thuế |

Trang chủ hiện chứa cả công cụ tính khẩu phần, hướng dẫn đổi bữa, lịch sử đơn và toàn bộ danh mục có bộ lọc. Như vậy là quá nhiều cho một trang chủ, và lặp lại nội dung của `collections.html`, `account.html`.

### 3.2. Danh sách sản phẩm (`collections.html`)

| Yêu cầu | Trạng thái | Ghi chú |
|---|---|---|
| Ảnh, tên, giá, còn hàng | ✅ | |
| Giá khuyến mãi | ⛔ | |
| Lọc theo loài, danh mục, nhu cầu | ✅ | |
| Lọc theo thương hiệu, độ tuổi | ⛔ | Chưa có dữ liệu |
| Lọc theo khoảng giá | ❌ | Có dữ liệu giá, làm được ngay |
| Sắp xếp theo giá | ✅ | |
| Tìm kiếm | 🟡 | Chỉ ở trang chủ |
| Phân trang / tải thêm | ❌ | Vẽ cả 106 thẻ một lần. Trang chủ lại có "Xem thêm", tức hai nơi xử lý khác nhau |

### 3.3. Chi tiết sản phẩm (`product.html`)

| Yêu cầu | Trạng thái | Ghi chú |
|---|---|---|
| Ảnh, tên, giá, quy cách, tồn kho, số lượng, nút mua | ✅ | |
| Mã sản phẩm (SKU) | 🟡 | Có trong cơ sở dữ liệu, chưa hiển thị |
| Thương hiệu | ⛔ | |
| Thành phần, dinh dưỡng | 🟡 | Có, nhưng **số liệu dinh dưỡng lấy từ bản giao diện cũ, chưa được doanh nghiệp xác thực** |
| Hướng dẫn sử dụng | ✅ | Trường `first_feeding`, `storage_detail` |
| Sản phẩm liên quan | ✅ | |
| Đánh giá | ❌ | Tab đánh giá là nội dung minh họa, nhưng dòng tóm tắt lại ghi "⭐ 4.9 (128 đánh giá thực tế)" (`product.html:52`) |
| Huy hiệu "100% thịt thật", "Không chất bảo quản", "Chuẩn FEDIAF" | ❌ | Viết cứng trong HTML (`product.html:35-43`), hiện cho mọi sản phẩm, không lấy từ dữ liệu, chưa có căn cứ |
| Ảnh | ❌ | 27 ảnh stock Unsplash dùng chung cho 106 sản phẩm, liên kết trực tiếp tới máy chủ ngoài |

### 3.4. Giỏ hàng và đặt hàng

| Yêu cầu | Trạng thái | Ghi chú |
|---|---|---|
| Đơn giá, số lượng, thành tiền, xóa, cập nhật, tạm tính, phí ship, tổng | ✅ | Tổng tiền máy chủ tính lại, có kiểm thử |
| Tiếp tục mua / đặt hàng | ✅ | |
| Thông tin người nhận, ghi chú, phương thức giao và thanh toán | ✅ | |
| Chỉ báo thành công khi backend xác nhận | ✅ | |
| Phí giao hàng | 🟡 | **Giao hỏa tốc 25.000đ rẻ hơn giao tiêu chuẩn 30.000đ** (`services/pricing.js:11-12`), và trang thanh toán chọn sẵn hỏa tốc (`checkout.html:78`). Rất có thể sai nghiệp vụ, cần doanh nghiệp xác nhận |
| Thanh toán online | ❌ | COD và VietQR, xác nhận tiền thủ công |

Giỏ hàng có hai giao diện: ngăn kéo ở trang chủ và khối giỏ ở trang thanh toán. Hai giao diện dùng chung `DocaStore` nên số liệu khớp nhau, nhưng trang phụ không mở được ngăn kéo giỏ hàng.

### 3.5. Tài khoản khách hàng

| Yêu cầu | Trạng thái |
|---|---|
| Đăng ký, đăng nhập, đăng xuất, sửa hồ sơ, đổi mật khẩu | ✅ |
| Lịch sử đơn, theo dõi đơn, hủy đơn | ✅ |
| Sổ địa chỉ (nhiều địa chỉ) | ❌ Chỉ lưu một địa chỉ trong bảng `users` |
| Quên mật khẩu | ❌ Cần gửi email, chưa có |

### 3.6. Quản trị

| Yêu cầu | Trạng thái | Ghi chú |
|---|---|---|
| Tổng quan, đơn hàng, sản phẩm, danh mục, khách hàng, kho, mã giảm giá, tài khoản | ✅ | Phân quyền nhân viên / quản trị viên |
| Thương hiệu | ⛔ | |
| Báo cáo doanh thu | 🟡 | Biểu đồ theo ngày trên trang tổng quan; chưa chọn được khoảng thời gian, chưa xuất file |
| Tải ảnh sản phẩm | ❌ | Đang dán đường dẫn |

---

## 4. Lỗi và rủi ro, theo mức độ ưu tiên

### P0: cần xử lý trước khi chạy thật

| # | Vấn đề | Vị trí | Hướng xử lý |
|---|---|---|---|
| 1 | Toàn bộ backend, tài liệu và giao diện mới chưa commit; commit đầu tiên chỉ có giao diện cũ, Git đang báo hàng chục tệp bị xóa hoặc chưa được theo dõi | Git | Commit hiện trạng trước Phase 3 (`.env` đã có trong `.gitignore`) |
| 2 | Số đánh giá "4.9 (128 đánh giá thực tế)" là số bịa | `product.html:52` | Bỏ hẳn, cho tới khi có đánh giá thật |
| 3 | Các huy hiệu "Chuẩn FEDIAF", "100% thịt thật", "Không chất bảo quản" chưa có căn cứ và hiện cả trên phụ kiện | `product.html:35-43`, `about.html:68` | Bỏ, hoặc chuyển thành dữ liệu theo từng sản phẩm sau khi doanh nghiệp xác nhận |
| 4 | Phí hỏa tốc rẻ hơn phí tiêu chuẩn; trang thanh toán chọn sẵn hỏa tốc | `services/pricing.js:11`, `checkout.html:78` | Doanh nghiệp xác nhận mức phí; chọn sẵn phương thức mặc định của máy chủ |
| 5 | Hotline, địa chỉ ở footer và trang Liên hệ trông như dữ liệu mẫu | `components.js:114-116`, `contact.html:29-31` | Thay bằng thông tin thật, đưa vào một chỗ cấu hình duy nhất |
| 6 | Số liệu dinh dưỡng chưa xác thực | `seed/catalog-data.js` | Doanh nghiệp duyệt; tạm thời ghi "đang cập nhật" cho sản phẩm chưa duyệt |

### P1: ảnh hưởng trải nghiệm và bảo trì

| # | Vấn đề | Vị trí |
|---|---|---|
| 7 | Hai cửa hàng song song: trang chủ SPA và các trang phụ, mỗi bên một header, bộ lọc, cách phân trang | `index.html`, `app.js` so với `collections.js`, `components.js` |
| 8 | Font không thống nhất. Trang chủ dùng Plus Jakarta Sans (token `--font-sans` trong `style.css`); 11 trang phụ tải Be Vietnam Pro và ghi đè thẳng lên `body` trong `collections.css`, đi vòng qua token. Cùng một website nhưng hai font chữ thường | `style.css:25`, `collections.css:17` |
| 9 | Header trang phụ không có ô tìm kiếm | `components.js` |
| 10 | Trang danh sách vẽ cả 106 thẻ một lần, không phân trang | `collections.js` |
| 11 | Nhãn sắp xếp "Bán chạy nhất" thực chất sắp theo cờ gắn tay | `collections.html:41`, `collections.js:87` |
| 12 | Icon emoji (📍 📞 🌿 ⭐) trong footer, thanh thông báo, trang liên hệ; hiển thị khác nhau trên từng máy, trông thiếu chuyên nghiệp | `components.js`, `contact.html` |
| 13 | Ảnh sản phẩm là ảnh stock nguyên liệu, nhiều món dùng chung một ảnh | dữ liệu seed |
| 14 | Kịch bản kiểm thử trình duyệt nằm ngoài repo, người sau không chạy lại được | thư mục tạm |

### P2: SEO, hiệu năng, bảo mật bổ sung

| # | Vấn đề | Hướng xử lý |
|---|---|---|
| 15 | Chỉ `index.html` có meta description; không trang nào có Open Graph, canonical | Thêm cho mọi trang |
| 16 | Trang sản phẩm có tiêu đề cố định "Chi tiết món ăn", nội dung do JavaScript vẽ, URL dạng `product.html?id=` | Máy chủ chèn `<title>`, meta, JSON-LD `Product` vào `product.html` trước khi trả về (không cần thư viện mới) |
| 17 | Không có `robots.txt`, `sitemap.xml` | Tạo sitemap động từ cơ sở dữ liệu |
| 18 | `index.html` có 4 thẻ `<h1>` (mỗi view SPA một thẻ); `checkout.html` không có `<h1>` | Sửa khi tách trang chủ |
| 19 | File tĩnh không đặt thời gian cache; chưa nén gzip | Đặt `maxAge` cho `css/js/assets`; nén gzip ở Nginx khi triển khai |
| 20 | Google Fonts tải 2 họ font, chặn hiển thị trang | Dùng một họ font cho chữ thường, thêm `preconnect` |
| 21 | Chưa có Content-Security-Policy | Thêm CSP sau khi bỏ hết script/style nội tuyến |
| 22 | `/api/products` trả toàn bộ danh mục trong một lần (khoảng 106 sản phẩm, vẫn ổn). Sẽ chậm khi danh mục lên vài trăm sản phẩm | Thêm lọc và phân trang phía máy chủ khi cần, chưa phải làm ngay |

Phần bảo mật đã ổn, không cần sửa: mật khẩu băm scrypt, câu truy vấn có tham số, phân quyền kiểm tra ở máy chủ, giới hạn tần suất đăng nhập, khóa bí mật trong `.env`, frontend không chứa khóa hay thông tin cơ sở dữ liệu.

---

## 5. Đánh giá giao diện

**Điểm tốt nên giữ:**
- Bảng màu đã có bản sắc: nền kem `#F8F6F1`, chữ `#1E2420`, đất nung `#D95D39`, xanh lá xám `#3F6251`.
- Bo góc nhỏ (4–6 px), ít gradient, ít hiệu ứng.
- Tiêu đề dùng font có chân Fraunces, tạo khác biệt với các shop thú cưng dùng template.

Đây là hướng đúng với yêu cầu "không giống template AI".

**Điểm khiến website trông giống template hoặc thiếu tin cậy:**
- Các câu tiếp thị chung chung và huy hiệu không có căn cứ (mục 4, P0).
- Emoji làm icon.
- Ảnh stock nguyên liệu thay cho ảnh sản phẩm thật.
- Trang chủ quá dài, nhiều khối có vai trò trùng nhau.
- Hai kiểu header, hai font chữ thường, nên chuyển từ trang chủ sang trang phụ có cảm giác như sang một website khác.

---

## 6. Những thứ cần doanh nghiệp cung cấp

Không có những thông tin này thì không làm được, hoặc chỉ làm được bằng dữ liệu giả. `PROJECT.md` cấm tạo dữ liệu giả.

1. Thông tin pháp lý và liên hệ: tên đơn vị, địa chỉ, hotline, email, giờ mở cửa, mã số thuế (nếu có).
2. Chính sách giao hàng, đổi trả, bảo quản: nội dung chính thức.
3. Mức phí giao hàng đúng cho từng phương thức.
4. Ảnh sản phẩm thật, hoặc đồng ý tạm dùng ảnh minh họa có ghi chú rõ.
5. Số liệu dinh dưỡng và thành phần đã xác thực cho từng món.
6. Có bán sản phẩm của thương hiệu khác không. Nếu chỉ bán hàng DOCA PET thì bỏ chức năng thương hiệu.
7. Giá khuyến mãi (nếu có chương trình), và độ tuổi phù hợp của từng sản phẩm.

---

## 7. Kế hoạch triển khai

Nguyên tắc chung:
- Giữ công nghệ hiện tại, không thêm thư viện.
- Không xóa chức năng đang chạy.
- Mỗi bước có kiểm thử đi kèm và một commit riêng.

### Bước 0: chuẩn bị (trước mọi thay đổi)
- Commit hiện trạng vào Git.
- Chuyển kịch bản kiểm thử trình duyệt vào `server/tests/e2e/`, thêm lệnh `npm run test:e2e`.

### Bước 1: sửa P0 không cần chờ doanh nghiệp
- Bỏ số đánh giá giả. Bỏ huy hiệu không có căn cứ, hoặc chỉ hiện khi dữ liệu sản phẩm có.
- Đưa thông tin liên hệ vào một chỗ cấu hình (`/api/config`), footer và trang Liên hệ đọc từ đó.
- Đổi nhãn "Bán chạy nhất" thành "Gợi ý của bếp". Khi có dữ liệu đơn hàng thì tính bán chạy theo số lượng thật.
- Thanh toán chọn sẵn phương thức giao mặc định của máy chủ (phí thì chờ doanh nghiệp xác nhận).

### Bước 2: hệ thống giao diện chung (Phase 2 sẽ trình bày chi tiết)
- Một font chữ thường (đề xuất Be Vietnam Pro, vì dấu tiếng Việt hiển thị chuẩn) và Fraunces cho tiêu đề. Tải một lần, có `preconnect`.
- Chuẩn hóa token: khoảng cách, cỡ chữ, nút, ô nhập, thẻ sản phẩm, thông báo, trạng thái đang tải / trống / lỗi.
- Thay emoji bằng một bộ icon SVG nhỏ, nét đều.

### Bước 3: header và điều hướng dùng chung
- Mọi trang, kể cả trang chủ, dùng chung header từ `components.js`: logo, menu, ô tìm kiếm, tài khoản, giỏ hàng.
- Ngăn kéo giỏ hàng dùng được ở mọi trang.
- Tìm kiếm ở header chuyển sang `collections.html?q=`.

### Bước 4: tách lại trang chủ
- Trang chủ chỉ còn: hero, mua theo danh mục, gợi ý của bếp, món mới, cam kết giao lạnh và bảo quản (nội dung thật), bài tư vấn, chính sách.
- Danh mục đầy đủ và bộ lọc chỉ nằm ở `collections.html`. Công cụ khẩu phần và hướng dẫn đổi bữa thành trang riêng. Lịch sử đơn chuyển sang `account.html`.
- `app.js` (58 KB) sẽ nhỏ đi đáng kể, phần lặp với `collections.js` bị bỏ.

### Bước 5: danh sách và chi tiết sản phẩm
- Thêm phân trang hoặc nút "Xem thêm", lọc theo khoảng giá, giữ trạng thái lọc trên URL để chia sẻ được.
- Trang chi tiết: hiện SKU. Huy hiệu và dinh dưỡng chỉ hiện khi có dữ liệu.
- Thêm `compare_at_price` (giá gốc, có thể để trống) vào `product_variants`, sửa được trong trang quản trị. Hiển thị giá gốc gạch ngang rõ ràng, không gây nhầm với giá bán.

### Bước 6: SEO và hiệu năng
- Máy chủ chèn `<title>`, meta description, Open Graph, canonical, JSON-LD `Product` cho từng sản phẩm.
- Tạo `sitemap.xml`, `robots.txt`.
- Đặt thời gian cache cho file tĩnh. Thêm `width`/`height` cho ảnh để tránh trang bị giật khi ảnh tải xong.

### Bước 7: tài khoản và quản trị
- Sổ địa chỉ (bảng `user_addresses`), chọn địa chỉ khi thanh toán.
- Báo cáo doanh thu theo khoảng ngày, xuất CSV.
- Tải ảnh sản phẩm lên máy chủ (cần thêm một thư viện xử lý upload; sẽ hỏi trước khi thêm).

### Bước 8: kiểm thử và rà soát cuối (Phase 4, Phase 5)
- Chạy lại 42 kiểm thử tự động và kịch bản trình duyệt. Bổ sung kịch bản cho phần mới.
- Chụp ảnh từng trang ở 1440 px, 1024 px, 390 px và xem bằng mắt.
- Kiểm tra lỗi trong console và lỗi mạng, dùng Lighthouse đo hiệu năng, khả năng truy cập, SEO.

Phần thương hiệu, lọc độ tuổi, sản phẩm khuyến mãi và đánh giá thật chỉ làm khi doanh nghiệp xác nhận có dữ liệu (mục 6).

---

## 8. Cần quyết định trước khi sang Phase 2

1. Cho phép commit hiện trạng vào Git không?
2. Có đồng ý tách trang chủ thành trang giới thiệu, chuyển danh mục đầy đủ sang `collections.html` không? Đây là thay đổi lớn nhất về cấu trúc.
3. Trong lúc chờ doanh nghiệp (mục 6): bỏ hẳn các thông tin chưa xác thực, hay giữ lại kèm ghi chú "đang cập nhật"?
