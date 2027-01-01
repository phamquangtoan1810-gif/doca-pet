# DOCA PET — Website bán thức ăn và phụ kiện cho chó mèo

Website bán hàng cho **DOCA PET**: trang bán hàng cho khách, trang quản trị cho nhân viên, máy chủ Node.js + Express và cơ sở dữ liệu MySQL.

- Khách xem và lọc 55 sản phẩm cửa hàng đang bán (thức ăn hạt, pate, súp và bánh thưởng, đồ dùng, vệ sinh, đồ chơi; 85 quy cách), tính khẩu phần, đặt hàng không cần tài khoản, áp mã giảm giá, tra cứu và hủy đơn, nhận email khi đơn đổi trạng thái.
- Nhân viên xử lý đơn theo trạng thái, sửa giá, nhập kho theo lô và hạn dùng, ghi hủy hàng, xem khách hàng, tin nhắn liên hệ, đăng ký đại lý, thống kê và báo cáo doanh thu, xuất CSV.
- Quản trị viên quản lý thêm giá vốn và báo cáo lãi gộp, đối soát tiền COD và chuyển khoản, danh mục, mã giảm giá, tài khoản và phân quyền.

## Chạy nhanh

Cần Node.js 20+ và MySQL 8+ (hoặc MariaDB của XAMPP).

```bash
npm install
cp .env.example .env        # rồi điền DB_PASSWORD, JWT_SECRET, ADMIN_PASSWORD
npm run db:reset            # tạo bảng + nạp sản phẩm, mã giảm giá, tài khoản quản trị
npm run dev                 # mở http://localhost:3000
```

Trang quản trị: http://localhost:3000/admin/ (đăng nhập bằng `ADMIN_EMAIL` / `ADMIN_PASSWORD` trong `.env`).

Từ khi có máy chủ, **không mở file HTML trực tiếp hay dùng Live Server** nữa: trang cần gọi `/api` để lấy sản phẩm và đặt hàng.

Hướng dẫn chi tiết (tạo user MySQL, lỗi thường gặp, triển khai lên VPS): [docs/05-cai-dat-va-trien-khai.md](docs/05-cai-dat-va-trien-khai.md).

## Lệnh

| Lệnh | Tác dụng |
|---|---|
| `npm start` | Chạy máy chủ |
| `npm run dev` | Chạy và tự khởi động lại khi sửa mã |
| `npm run db:init` | Tạo bảng nếu chưa có, thêm cột còn thiếu vào bảng cũ (máy chủ cũng tự làm việc này mỗi lần bật) |
| `npm run db:seed` | Nạp / cập nhật dữ liệu mẫu (chạy lại không bị nhân đôi) |
| `npm run db:reset` | Xóa CSDL phát triển và tạo lại từ đầu |
| `npm run demo:prepare` | Tạo lại CSDL demo riêng `doca_pet_demo` (không đụng CSDL phát triển) và đặt sẵn 5 đơn ở 5 trạng thái, in mã đơn để trình bày. Chỉ chạy với MySQL trên máy |
| `npm run demo:start` | Mở website trên CSDL demo |
| `npm run demo:wake` | Đánh thức bản demo trên Render (bản miễn phí ngủ khi không ai vào, lần mở đầu chờ khoảng 30–60 giây) |
| `npm run admin:password` | Đặt lại mật khẩu quản trị theo `ADMIN_EMAIL` / `ADMIN_PASSWORD` trong `.env` |
| `npm run mail:test` | Gửi thư thử tới `ORDER_NOTIFY_EMAILS` để kiểm tra cấu hình email |
| `npm run cloud:reset` / `cloud:init` / `cloud:password` | Như `db:reset` / `db:init` / `admin:password` nhưng dùng CSDL trên mạng khai báo trong `.env.cloud` (bản demo, xem `docs/05` mục 3) |
| `npm test` | Chạy kiểm thử (kiểm thử API dùng CSDL riêng `DB_NAME_TEST`, bị xóa mỗi lần chạy) |
| `npm run test:unit` | Chỉ kiểm thử đơn vị, không cần MySQL |
| `npm run test:e2e` | Kiểm thử trên Chrome thật (cần MySQL, Chrome) |
| `npm run test:audit` | Rà soát 26 trang ở 1440 / 1024 / 390 px: truy cập, tương phản, SEO, hiệu năng; ảnh và báo cáo trong `server/tests/e2e/shots/audit/` |

## Tài liệu

| Tệp | Nội dung |
|---|---|
| [docs/01-khao-sat-va-yeu-cau.md](docs/01-khao-sat-va-yeu-cau.md) | Khảo sát, đối tượng sử dụng, yêu cầu chức năng và phi chức năng |
| [docs/02-thiet-ke-he-thong.md](docs/02-thiet-ke-he-thong.md) | Kiến trúc, Use Case, Activity, trạng thái đơn, ERD |
| [docs/03-tai-lieu-api.md](docs/03-tai-lieu-api.md) | Danh sách API |
| [docs/04-kiem-thu.md](docs/04-kiem-thu.md) | Test case và kết quả |
| [docs/05-cai-dat-va-trien-khai.md](docs/05-cai-dat-va-trien-khai.md) | Cài đặt, ba môi trường, triển khai |
| [docs/06-huong-dan-su-dung.md](docs/06-huong-dan-su-dung.md) | Hướng dẫn cho khách hàng và cho quản trị viên |
| [docs/07-danh-gia-hien-trang-va-ke-hoach.md](docs/07-danh-gia-hien-trang-va-ke-hoach.md) | Phase 1: đánh giá hiện trạng |
| [docs/08-ke-hoach-thiet-ke-giao-dien.md](docs/08-ke-hoach-thiet-ke-giao-dien.md) | Phase 2: kế hoạch giao diện, token màu và chữ |
| [docs/09-noi-dung-can-xac-nhan.md](docs/09-noi-dung-can-xac-nhan.md) | Nội dung đã bỏ và nội dung cửa hàng cần xác nhận |
| [docs/10-tong-ket.md](docs/10-tong-ket.md) | Tổng kết đợt cải tiến, việc cần làm trước khi chạy thật |
| [docs/11-nguon-anh.md](docs/11-nguon-anh.md) | Nguồn và giấy phép ảnh minh họa của sản phẩm mẫu |
| [docs/12-gioi-thieu-va-dai-ly.md](docs/12-gioi-thieu-va-dai-ly.md) | Trang giới thiệu doanh nghiệp, đăng ký đại lý: nguồn nội dung, mục chờ cửa hàng xác nhận |

## Cấu trúc thư mục

```text
doca-pet/
├── public/                     # file trình duyệt tải về
│   ├── index.html              # trang chủ (giới thiệu, danh mục, gợi ý của cửa hàng)
│   ├── khau-phan.html, huong-dan.html  # tính khẩu phần; đổi bữa và bảo quản
│   ├── collections.html        # danh mục sản phẩm có bộ lọc (?pet=dog|cat, ?category=<slug>)
│   ├── product.html?id=dp-144  # chi tiết sản phẩm
│   ├── checkout.html           # thanh toán
│   ├── tracking.html           # tra cứu đơn (?code=...&phone=...)
│   ├── login.html, register.html, account.html, contact.html, dai-ly.html
│   ├── about.html, blog.html, 404.html, 500.html
│   ├── admin/                  # trang quản trị: index.html, admin.js, admin.css
│   ├── css/, assets/
│   └── js/
│       ├── api.js              # hàm gọi API dùng chung → DocaApi
│       ├── products.js         # tải sản phẩm từ /api/products → DocaCatalog (chờ DocaCatalog.ready)
│       ├── store.js            # giỏ hàng (localStorage), mã giảm giá, đặt / tra / hủy đơn → DocaStore
│       ├── auth.js             # trạng thái đăng nhập → DocaAuth
│       ├── components.js       # header, footer, ngăn kéo giỏ, thẻ sản phẩm dùng chung → DocaComponents
│       ├── home.js             # trang chủ (danh mục, gợi ý của cửa hàng, băng trượt đồ dùng, chính sách tóm tắt)
│       ├── motion.js           # hiệu ứng: hiện dần khi cuộn, ảnh bay vào giỏ, thị sai, nghiêng theo chuột
│       └── portions.js, khau-phan.js, collections.js, product.js, checkout.js,
│           tracking.js, account.js, auth-pages.js, contact.js, hero-video.js
├── server/
│   ├── src/
│   │   ├── server.js, app.js, config.js, db.js
│   │   ├── middleware/         # auth.js (đăng nhập, phân quyền), security.js, compression.js (nén gzip)
│   │   ├── routes/             # shop.js, auth.js, addresses.js, orders.js, admin.js, pages.js (SEO)
│   │   ├── services/           # pricing.js (tính tiền), catalog.js, orders.js, reports.js, seo.js,
│   │   │                       # mailer.js (gửi thư SMTP), notify.js (email báo đơn mới),
│   │   │                       # password-reset.js (quên mật khẩu), stock.js (kho theo lô, hạn dùng),
│   │   │                       # customer-mail.js (thư báo trạng thái đơn), dealers.js (đăng ký đại lý)
│   │   └── utils/              # password.js, validate.js, http-error.js
│   ├── database/
│   │   ├── schema.sql          # 15 bảng
│   │   ├── init.js, migrate.js # tạo bảng; thêm bảng/cột mới cho CSDL cũ
│   │   ├── reset-admin-password.js  # npm run admin:password
│   │   └── seed/               # shop-products.js (50 món theo ảnh cửa hàng), freshtrino.js (5 món),
│   │                           # catalog-data.js, accessories.js (món cũ, đã ẩn), seed.js
│   ├── scripts/                # mail-test.js (npm run mail:test), demo.js (npm run demo:*)
│   └── tests/                  # unit/, api/, e2e/ (Chrome: run.js kịch bản, audit.js rà soát)
├── docs/
├── .env.example
└── package.json
```

Thứ tự nạp script trên mỗi trang: `api.js` → `products.js` → (`portions.js`) → `store.js` → `auth.js` → `components.js` → script của trang.

## Quy tắc giá

Nằm ở `server/src/services/pricing.js`. Trình duyệt lấy cấu hình qua `/api/config` để hiển thị, còn số tiền của đơn luôn do máy chủ tính.

| Quy tắc | Giá trị |
|---|---|
| Miễn phí ship | Đơn sau giảm giá từ 500.000đ |
| Phí ship | Tiêu chuẩn 30.000đ, hỏa tốc 25.000đ; mặc định chọn giao tiêu chuẩn |
| Thanh toán | COD; VietQR chỉ hiện khi `.env` có `BANK_ID` và `BANK_ACCOUNT_NO` |
| Giao định kỳ | Giảm 10% đơn giá, làm tròn đến nghìn |

Mã giảm giá lưu trong bảng `vouchers`, sửa ở trang quản trị. Dữ liệu mẫu có `DOCA10`, `CHAO10` (giảm 10%) và `BEPMOI` (giảm 25.000đ cho đơn từ 250.000đ).

## Dữ liệu sản phẩm

- 50 sản phẩm thật theo ảnh cửa hàng gửi: `server/database/seed/shop-products.js`. Tên, vị, khối lượng đọc từ bao bì trong ảnh; ảnh gốc ở `docs/anh-san-pham-goc`, ảnh đã cắt và nén ở `public/assets/products` (bản 800px, thêm bản 400px trong `400/` cho thẻ sản phẩm và điện thoại). Ba món có nhãn giá của cửa hàng; các món còn lại là giá tham khảo, chờ cửa hàng gửi bảng giá (nguồn từng giá ở `docs/09`). Không tự điền thành phần, chỉ số dinh dưỡng; giá vốn để trống.
- 5 hạt khô Freshtrino: `server/database/seed/freshtrino.js`, đang dùng ảnh vẽ tạm trong `assets/fallback`.
- Món cũ (100 món đồ ăn nấu sẵn trong `catalog-data.js` và 26 sản phẩm mẫu `MAU-...` trong `accessories.js`) vẫn nằm trong CSDL nhưng bị ẩn (`HIDE_OLD_PRODUCTS` trong `seed.js`), để đơn cũ còn tra được. Nguồn ảnh minh họa của các món này: [docs/11-nguon-anh.md](docs/11-nguon-anh.md).
- Nhóm Sức khỏe (Phòng ve rận, Vitamin & men tiêu hóa) chỉ dành cho hàng không kê đơn. Trang sản phẩm của nhóm này luôn có lưu ý hỏi bác sĩ thú y; web không ghi liều dùng, thành phần lấy theo nhãn sản phẩm thật khi nhập hàng.
- Website chưa có chức năng đánh giá sản phẩm; phần đánh giá minh họa cũ đã được bỏ.
- Các câu tiếp thị và số liệu chưa được cửa hàng xác nhận được liệt kê trong `docs/09-noi-dung-can-xac-nhan.md`.
- Sau khi chạy `db:seed`, sản phẩm sửa ở trang quản trị. Chạy lại `db:seed` sẽ ghi đè thông tin các món mẫu (không đụng tồn kho).

## Thông tin cửa hàng

Địa chỉ, hotline, email, giờ mở cửa ở footer và trang Liên hệ lấy từ các biến `SHOP_*` trong `.env` (xem `.env.example`). Để trống mục nào thì trang ghi "Đang cập nhật", không hiện số mẫu.

## SEO và bộ nhớ đệm

- Trang sản phẩm (`/product.html?id=…`) do máy chủ chèn sẵn tiêu đề, mô tả, link chuẩn (canonical), Open Graph và JSON-LD `Product` (giá, còn hàng; không có điểm đánh giá). Mã sai trả 404; hàng mẫu có `noindex`.
- `/sitemap.xml` tạo từ CSDL (trang công khai, danh mục, sản phẩm đang bán, trừ hàng mẫu); `/robots.txt` chặn trang quản trị, tài khoản, thanh toán, tra cứu đơn.
- Khi chạy thật, điền `SITE_URL` trong `.env` (ví dụ `https://ten-mien.vn`) để link trong sitemap và Open Graph đúng tên miền.
- HTML, CSS, JS: `Cache-Control: no-cache` (trình duyệt hỏi lại, file không đổi thì nhận 304). Ảnh, video trong `public/assets/`: giữ 7 ngày; thay ảnh thì nên đổi tên file.

## Email báo đơn mới

Điền `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` và `ORDER_NOTIFY_EMAILS` trong `.env` (Gmail cần mật khẩu ứng dụng), chạy `npm run mail:test` để thử. Từ đó mỗi đơn mới có một thư gửi cửa hàng: thông tin khách, món, tiền, nút mở đúng đơn trong trang quản trị. Thư gửi nền sau khi đơn đã lưu, gửi lỗi không ảnh hưởng đơn. Để trống thì không gửi. Chi tiết: `docs/05-cai-dat-va-trien-khai.md`, mục 2.

## Bản demo trên mạng

Website chạy được trên Render (gói Free) với CSDL TiDB Cloud Starter (miễn phí, tương thích MySQL) để có link cho thầy cô, doanh nghiệp xem. Đặt `DB_SSL=true` để kết nối mã hóa và `SITE_NOINDEX=true` để Google không đưa bản demo vào kết quả tìm kiếm. Gói Free của Render ngủ sau 15 phút không có ai truy cập và chặn gửi thư qua SMTP. Các bước: `docs/05-cai-dat-va-trien-khai.md`, mục 3.

## Quên mật khẩu

Khách bấm **Quên mật khẩu?** ở trang đăng nhập, nhận link qua email (hiệu lực 30 phút, dùng một lần), đặt mật khẩu mới rồi được đăng nhập luôn. Cần các biến `SMTP_*` như mục trên (không cần `ORDER_NOTIFY_EMAILS`) và `SITE_URL` khi chạy thật để link trong thư đúng tên miền. CSDL chỉ lưu SHA-256 của mã trong link. Đổi hoặc đặt lại mật khẩu thì các máy khác bị đăng xuất. Chỉ áp dụng cho tài khoản khách hàng. Quản trị viên dùng `npm run admin:password`.

## Thanh toán VietQR

Điền `BANK_ID`, `BANK_ACCOUNT_NO`, `BANK_ACCOUNT_NAME` trong `.env` thì trang theo dõi đơn hiện mã QR (ảnh tạo bởi img.vietqr.io) với số tiền và nội dung là mã đơn. Để trống thì không hiện QR. Việc xác nhận đã nhận tiền làm thủ công ở trang quản trị.

## Video banner trang chủ

Video phát trong khung nền đen bên trái đầu trang chủ (chữ ở nửa trên, nửa dưới để lộ cảnh trong video; trên điện thoại video là dải riêng phía trên chữ). Video tạm lấy từ Pexels (giấy phép miễn phí của Pexels): [A Dog Eating at Home](https://www.pexels.com/video/a-dog-eating-at-home-4107000/) của Magda Ehlers, đã cắt giây 4–16, bỏ tiếng, nén 720p. Thay bằng video thật của cửa hàng bằng cách chép đè `public/assets/video/hero.mp4` (và `hero.webm` nếu có). Nên dài 8–20 giây, dưới 5 MB, chủ thể ở nửa dưới khung hình.

Ảnh tĩnh `hero-poster.jpg` (1280×720) và `hero-poster-640.jpg` là một khung cắt từ video (giây thứ 4), hiện trước khi video phát được. Thay video thì cắt lại hai ảnh này:

```bash
ffmpeg -ss 4 -i public/assets/video/hero.mp4 -frames:v 1 -q:v 4 public/assets/video/hero-poster.jpg
ffmpeg -i public/assets/video/hero-poster.jpg -vf scale=640:-2 -q:v 4 public/assets/video/hero-poster-640.jpg
```

```bash
ffmpeg -i video-goc.mov -an -vf "scale=1280:-2" -c:v libx264 -crf 26 -preset slow -movflags +faststart public/assets/video/hero.mp4
```

Video không tự phát khi người xem bật "giảm chuyển động" hoặc chế độ tiết kiệm dữ liệu; khi đó banner hiện ảnh tĩnh. Có nút "Tạm dừng video" ở góc khung (WCAG 2.2.2); video tự dừng khi cuộn khỏi màn hình (`public/js/hero-video.js`).
