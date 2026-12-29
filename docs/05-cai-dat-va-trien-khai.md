# 05. Cài đặt và triển khai

## 1. Ba môi trường

| | Phát triển (development) | Kiểm thử (test) | Vận hành (production) |
|---|---|---|---|
| Ai dùng | Lập trình viên, trên máy cá nhân | Lệnh `npm test` | Khách hàng thật |
| CSDL | `doca_pet` | `doca_pet_test` (bị xóa mỗi lần chạy) | CSDL riêng trên máy chủ |
| Dữ liệu | Dữ liệu mẫu từ `npm run db:seed` | Dữ liệu mẫu, tạo lại mỗi lần | Dữ liệu thật |
| `NODE_ENV` | `development` | `test` (tự đặt khi chạy kiểm thử) | `production` |
| Cookie `secure` | Không | Không | Có (bắt buộc HTTPS) |

Quy tắc:
- Không chép dữ liệu khách hàng thật (tên, SĐT, địa chỉ) về máy phát triển hay CSDL kiểm thử.
- Không đưa thông tin tài khoản ngân hàng thật vào môi trường phát triển; để trống `BANK_*` thì trang web không hiện mã QR.
- File `.env` chứa mật khẩu, không đưa lên GitHub (đã có trong `.gitignore`).

## 2. Cài đặt trên máy cá nhân

Cần có: Node.js 20 trở lên, MySQL 8 trở lên (hoặc MariaDB 10.4 trở lên, ví dụ bản đi kèm XAMPP).

**Bước 1. Tạo tài khoản MySQL riêng cho ứng dụng** (không dùng `root`). Mở MySQL Workbench hoặc `mysql -u root -p` rồi chạy:

```sql
CREATE USER 'doca_pet_app'@'localhost' IDENTIFIED BY 'đặt-mật-khẩu-ở-đây';
GRANT ALL PRIVILEGES ON doca_pet.* TO 'doca_pet_app'@'localhost';
GRANT ALL PRIVILEGES ON doca_pet_test.* TO 'doca_pet_app'@'localhost';
FLUSH PRIVILEGES;
```

**Bước 2. Tạo file `.env`**

```bash
cp .env.example .env
```

Mở `.env`, điền `DB_PASSWORD` (mật khẩu vừa đặt ở bước 1), `JWT_SECRET` (tạo bằng lệnh ghi trong file), `ADMIN_PASSWORD` (mật khẩu tài khoản quản trị đầu tiên).

**Bước 3. Cài thư viện, tạo CSDL, nạp dữ liệu mẫu**

```bash
npm install
npm run db:reset     # tạo bảng + nạp sản phẩm (55 đang bán: 50 món theo ảnh cửa hàng + 5 hạt khô Freshtrino; 126 món cũ được ẩn), 3 mã giảm giá, tài khoản admin
```

**Bước 4. Chạy**

```bash
npm run dev          # tự khởi động lại khi sửa mã
```

Mở http://localhost:3000. Trang quản trị: http://localhost:3000/admin/ (đăng nhập bằng `ADMIN_EMAIL` / `ADMIN_PASSWORD`).

Lưu ý: từ khi có máy chủ, **không mở file HTML trực tiếp** hay dùng Live Server nữa, vì trang cần gọi `/api`.

**Các lệnh khác**

| Lệnh | Tác dụng |
|---|---|
| `npm run db:init` | Tạo bảng nếu chưa có (không xóa dữ liệu) |
| `npm run db:seed` | Nạp / cập nhật dữ liệu mẫu (chạy lại nhiều lần được, không nhân đôi) |
| `npm run db:reset` | Xóa sạch CSDL phát triển rồi tạo lại |
| `npm test` | Chạy kiểm thử đơn vị và kiểm thử API |
| `npm run test:e2e` | Kiểm thử trên trình duyệt Chrome (cần MySQL và Chrome) |
| `npm run test:audit` | Rà soát giao diện, truy cập, hiệu năng |
| `npm run demo:prepare` | Tạo lại CSDL demo riêng, có sẵn 5 đơn mẫu; chỉ chạy với CSDL trên máy cá nhân |
| `npm run demo:start` | Mở website trên CSDL demo |
| `npm run demo:wake` | Đánh thức bản chạy thử trên Render |
| `npm run admin:password` | Đặt lại mật khẩu quản trị theo `ADMIN_EMAIL` / `ADMIN_PASSWORD` trong `.env` |
| `npm run mail:test` | Gửi một thư thử tới `ORDER_NOTIFY_EMAILS` để kiểm tra cấu hình email |

**Lỗi thường gặp**

| Thông báo | Cách xử lý |
|---|---|
| `Thiếu biến môi trường JWT_SECRET` | Chưa tạo `.env` hoặc chưa điền `JWT_SECRET` |
| `Access denied for user` | Sai `DB_USER` / `DB_PASSWORD`, hoặc chưa cấp quyền ở bước 1 |
| `ECONNREFUSED 127.0.0.1:3306` | MySQL chưa chạy. Windows: mở Services, khởi động dịch vụ MySQL; XAMPP: bấm Start ở MySQL |
| `EADDRINUSE :3000` | Cổng 3000 đang bị chương trình khác dùng; đổi `PORT` trong `.env` |
| Trang chủ báo "Không kết nối được máy chủ" | Đang mở file bằng `file://` hoặc Live Server; hãy mở http://localhost:3000 |

**Email báo đơn mới (không bắt buộc)**

Khi khách đặt hàng xong, máy chủ gửi một email tới cửa hàng. Thư có mã đơn, giờ đặt, tên, số điện thoại, địa chỉ, từng món, tiền hàng, giảm giá, phí giao, tổng tiền, và nút mở thẳng đơn đó trong trang quản trị. Bỏ trống cấu hình thì web vẫn chạy như cũ, chỉ không có email.

1. Điền vào `.env` (mẫu và chú thích có sẵn trong `.env.example`):

   | Biến | Ví dụ với Gmail |
   |---|---|
   | `SMTP_HOST` | `smtp.gmail.com` |
   | `SMTP_PORT` | `465` (cổng 587 cũng được, khi đó máy chủ dùng STARTTLS) |
   | `SMTP_USER` | địa chỉ Gmail dùng để gửi |
   | `SMTP_PASS` | mật khẩu ứng dụng 16 ký tự, **không phải** mật khẩu Gmail thường |
   | `MAIL_FROM` | bỏ trống thì lấy `SMTP_USER`; có thể ghi `DOCA PET <địa chỉ gửi>` |
   | `ORDER_NOTIFY_EMAILS` | địa chỉ nhận báo đơn, nhiều địa chỉ cách nhau bằng dấu phẩy |

   Tạo mật khẩu ứng dụng Gmail: Tài khoản Google → Bảo mật → bật Xác minh 2 bước → Mật khẩu ứng dụng. Nên dùng một Gmail riêng của cửa hàng để gửi, không dùng Gmail cá nhân.
2. Chạy `npm run mail:test`. Lệnh này kết nối máy chủ thư rồi gửi một thư mẫu có chữ `[THƯ THỬ]`. Nếu báo lỗi đăng nhập, kiểm tra lại `SMTP_USER` / `SMTP_PASS`.
3. Khởi động lại máy chủ. Dòng đầu trong cửa sổ lệnh cho biết email báo đơn đã bật hay chưa. Nếu không đăng nhập được máy chủ thư, cũng có cảnh báo ngay lúc khởi động.

Cách hoạt động:
- Thư chỉ gửi **sau khi** đơn đã lưu xong vào CSDL, và chạy nền. Khách không phải chờ thư gửi xong mới thấy trang đặt hàng thành công.
- Gửi thư lỗi (mất mạng, sai mật khẩu) **không** làm hỏng đơn. Lỗi được ghi ra log của máy chủ, có kèm mã đơn. Đơn vẫn hiện trong trang quản trị như bình thường.
- Mọi chữ khách nhập (tên, địa chỉ, ghi chú) đều được mã hóa trước khi đưa vào thư. Ký tự xuống dòng bị bỏ khỏi tiêu đề, nên khách không chèn được thêm người nhận.
- Khi chạy kiểm thử (`NODE_ENV=test`), máy chủ không gửi thư thật. Thư được giữ trong bộ nhớ để bài kiểm thử đọc lại (TC-81 và kiểm thử giao diện).

**Thư báo trạng thái đơn cho khách**

Ở trang thanh toán có ô **Email (không bắt buộc)**. Khách đã đăng nhập thì ô này tự điền email tài khoản, khách sửa hoặc xóa được. Khách có nhập email thì máy chủ gửi thư khi đơn **được nhận**, **được xác nhận**, **đang giao**, **đã giao** và **bị hủy** (kể cả khi khách tự hủy hoặc nhân viên đổi trạng thái hàng loạt). Bước "Bếp đang chuẩn bị" không gửi thư để khách không nhận quá nhiều thư cho một đơn.

- Chỉ cần `SMTP_*`, không cần `ORDER_NOTIFY_EMAILS`. Muốn tắt riêng thư cho khách thì đặt `CUSTOMER_ORDER_EMAILS=false`.
- Thư có mã đơn, trạng thái, cách giao, cách thanh toán, từng món, tổng tiền và nút **Xem đơn hàng** mở trang tra cứu (khách nhập số điện thoại để mở đơn). Thư **không** ghi địa chỉ và số điện thoại, để nếu khách gõ nhầm email thì người nhận nhầm không biết nhà khách ở đâu.
- Phải đặt `SITE_URL` thì thư mới có nút Xem đơn hàng. Chưa đặt thì thư chỉ hướng dẫn khách vào trang Tra cứu đơn, không gửi link `localhost`.
- Điền `SHOP_EMAIL` thì khách bấm Trả lời sẽ gửi về địa chỉ này; điền `SHOP_HOTLINE` thì thư ghi số hotline để khách liên hệ.
- Giống email báo đơn mới: thư gửi nền sau khi đơn đã lưu, gửi lỗi chỉ ghi log kèm mã đơn, không làm hỏng việc đổi trạng thái.
- Trên bản demo Render (gói Free chặn SMTP) thư không gửi được; xem thử trên máy cá nhân.

Cấu hình `SMTP_*` này cũng dùng cho chức năng **quên mật khẩu** của khách (thư có link đặt lại mật khẩu). Chức năng đó chỉ cần `SMTP_*`, không cần `ORDER_NOTIFY_EMAILS`. Chưa cấu hình thì trang Quên mật khẩu báo khách liên hệ cửa hàng. Khi chạy thật, nhớ đặt `SITE_URL` để link trong thư trỏ đúng tên miền.

Thư viện thêm vào: `nodemailer` (bản 10, không kéo thêm thư viện con, `npm audit` báo 0 lỗ hổng). Tự viết giao thức SMTP và TLS thì dễ sai, nên dùng thư viện này.

## 3. Bản demo trên mạng (Render + TiDB Cloud, miễn phí)

Dùng khi cần một link để thầy cô hoặc doanh nghiệp mở xem, chưa phải cửa hàng chạy thật. Website chạy trên **Render** (gói Free), CSDL trên **TiDB Cloud Starter** (gói miễn phí, tương thích MySQL). Cả hai chọn vùng **Singapore** cho gần Việt Nam. Link có dạng `https://ten-dich-vu.onrender.com`.

Giới hạn của gói miễn phí (thông tin tháng 12/2026, nên xem lại trang giá của Render và TiDB trước khi dùng):
- Render Free **ngủ sau 15 phút không có ai truy cập**. Lần mở tiếp theo mất khoảng một phút để thức dậy. Trước buổi demo, mở link trước vài phút.
- Render Free **chặn gửi thư qua SMTP** (cổng 465, 587). Trên bản demo, email báo đơn mới và quên mật khẩu không gửi được: trang Quên mật khẩu báo "chưa bật". Hai chức năng này demo trên máy cá nhân. Khách quên mật khẩu trên bản demo thì quản trị viên tạo link ở mục Khách hàng rồi gửi cho khách (xem `docs/06`).
- TiDB Cloud Starter miễn phí 5 GiB dữ liệu mỗi CSDL, dư cho bản demo.
- Aiven không còn gói MySQL miễn phí (tắt từ 21/12/2026), PlanetScale cũng không có gói miễn phí, nên dùng TiDB.

Mã đã sẵn sàng cho cách này: kết nối mã hóa bằng `DB_SSL=true`, chặn công cụ tìm kiếm bằng `SITE_NOINDEX=true`. Toàn bộ kiểm thử đã chạy đạt ở chế độ SQL chặt giống TiDB (`ONLY_FULL_GROUP_BY`, `STRICT_TRANS_TABLES`). Đã thử trên TiDB thật (20/12/2026): `cloud:reset` tạo đủ 12 bảng và dữ liệu mẫu, kết nối TLS 1.3, máy chủ chạy trên máy nối vào TiDB trả về đúng trang chủ và API sản phẩm.

Nếu `cloud:reset` báo `Access denied`: bấm **Reset Password** trong hộp thoại **Connect** của TiDB, chép mật khẩu và user bằng nút sao chép (không gõ tay), dán vào `.env.cloud`, lưu file rồi chạy lại.

**Bước 1. Tạo CSDL trên TiDB Cloud**
1. Đăng ký tại https://tidbcloud.com, tạo cluster loại **Starter**, vùng **AWS Singapore (ap-southeast-1)**.
2. Bấm **Connect**. Ghi lại host (dạng `gateway01.ap-southeast-1.prod.aws.tidbcloud.com`), cổng `4000`, user (dạng `xxxxxxxx.root`). Bấm tạo mật khẩu, tự chép mật khẩu vào file ở bước 2, không gửi qua tin nhắn.

**Bước 2. Tạo bảng và dữ liệu mẫu từ máy cá nhân**

Tạo file `.env.cloud` ở thư mục dự án (file này không lên GitHub vì `.gitignore` đã chặn `.env.*`):

```
DB_HOST=gateway01.ap-southeast-1.prod.aws.tidbcloud.com
DB_PORT=4000
DB_USER=xxxxxxxx.root
DB_PASSWORD=mật-khẩu-TiDB
DB_NAME=doca_pet
DB_SSL=true
ADMIN_EMAIL=admin@docapet.local
ADMIN_PASSWORD=mật-khẩu-quản-trị-mạnh
```

Rồi chạy:

```bash
npm run cloud:reset      # XÓA CSDL doca_pet trên TiDB rồi tạo bảng, nạp 181 sản phẩm, tài khoản quản trị
npm run cloud:password   # (khi cần) đặt lại mật khẩu quản trị theo ADMIN_PASSWORD trong .env.cloud
npm run cloud:init       # (sau khi cập nhật mã) thêm bảng, cột mới; không xóa dữ liệu
```

Bản demo trên mạng là nơi người khác vào được, nên mật khẩu quản trị phải mạnh và khác mật khẩu trên máy cá nhân.

**Bước 3. Tạo dịch vụ trên Render**
1. Đăng ký https://render.com bằng tài khoản GitHub. Chọn **New → Web Service**, chọn kho `doca-pet`, nhánh `main`.
2. Điền: Region **Singapore**, Runtime **Node**, Build Command `npm ci --omit=dev`, Start Command `npm start`, Instance Type **Free**. Tên dịch vụ quyết định link, ví dụ `doca-pet` → `https://doca-pet.onrender.com` (nếu tên đã có người dùng, Render thêm vài ký tự).
3. Mục **Environment Variables**, thêm:

| Biến | Giá trị |
|---|---|
| `NODE_ENV` | `production` |
| `JWT_SECRET` | chuỗi ngẫu nhiên mới, tạo bằng lệnh trong `.env.example` (không dùng lại của máy cá nhân) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | giống `.env.cloud` |
| `DB_SSL` | `true` |
| `SITE_URL` | link Render của dịch vụ, ví dụ `https://doca-pet.onrender.com` |
| `SITE_NOINDEX` | `true` |

4. Bấm **Create Web Service**. Mục **Logs** hiện `DOCA PET đang chạy tại ...` là xong. Render tự triển khai lại mỗi khi có commit mới trên nhánh `main`.

**Bước 4. Kiểm tra**
- Mở link, xem trang chủ có sản phẩm. Đăng nhập `ADMIN_EMAIL` ở `/login.html`, vào trang quản trị.
- Đặt thử một đơn, xác nhận trong trang quản trị, rồi hủy.
- Dán link vào Zalo hoặc Messenger: bản xem trước hiện "DOCA PET — Thức ăn và phụ kiện cho chó mèo" và dòng mô tả.
- Mở `https://.../robots.txt`: phải là `Disallow: /`.

## 4. Triển khai lên máy chủ thật (VPS Ubuntu)

Đây là hướng dẫn cho VPS Ubuntu 22.04. Nhà cung cấp, tên miền: [ ] (doanh nghiệp quyết định).

```bash
# 1. Cài phần mềm
sudo apt update
sudo apt install -y nginx mysql-server
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2

# 2. Lấy mã nguồn
git clone [địa chỉ repo] /var/www/doca-pet
cd /var/www/doca-pet
npm ci --omit=dev

# 3. Tạo CSDL và user MySQL như mục 2 bước 1 (chỉ cấp quyền cho doca_pet)
# 4. Tạo .env với NODE_ENV=production, mật khẩu mạnh, JWT_SECRET mới (không dùng lại của máy dev),
#    SITE_URL=https://[tên miền] để sitemap.xml và link chia sẻ đúng tên miền
npm run db:init
npm run db:seed      # chỉ lần đầu; sau đó sửa sản phẩm qua trang quản trị

# 5. Chạy nền và tự khởi động lại khi máy chủ reboot
pm2 start server/src/server.js --name doca-pet
pm2 save
pm2 startup
```

**Nginx làm reverse proxy** (`/etc/nginx/sites-available/doca-pet`):

```nginx
server {
    server_name [tên miền];
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/doca-pet /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d [tên miền]     # cấp HTTPS miễn phí, tự gia hạn
```

Máy chủ Node đã tự nén gzip cho HTML, CSS, JS, JSON, SVG, CSV (`server/src/middleware/compression.js`, dùng `zlib` có sẵn, không thêm thư viện), nên chạy không qua Nginx vẫn được nén. Nếu muốn để Nginx nén thì có thể bật thêm `gzip on;`; Nginx thấy phản hồi đã có `Content-Encoding` thì không nén lại.

Khi chạy sau Nginx, Express cần biết địa chỉ IP thật của khách để giới hạn tần suất đúng người. Khai báo `TRUST_PROXY=1` trong `.env` (Nginx thêm IP thật vào cuối header `X-Forwarded-For`), và Nginx phải gửi header này như cấu hình trên. Để trống `TRUST_PROXY` khi chạy trên máy: máy chủ không tin header này. Trên Render không cần khai báo gì: Render luôn đặt biến `RENDER=true`, và máy chủ đếm giới hạn theo header `CF-Connecting-IP` (Cloudflare đặt bằng IP thật của khách). Không dùng `X-Forwarded-For` trên Render vì khách tự gửi header này thì Render chuyển nguyên giá trị vào máy chủ (đã thử ngày 22/12/2026). Biến `CLIENT_IP_HEADER` cho phép đổi tên header này khi chạy sau một proxy khác; chỉ đặt khi mọi request chắc chắn đi qua proxy đó. Không để cổng 3000 mở ra Internet (chỉ Nginx được gọi vào), nếu không người ngoài có thể tự gửi header giả để né giới hạn.

**Sao lưu CSDL hằng ngày** (crontab của user có quyền đọc CSDL):

```bash
0 2 * * * mysqldump -u doca_pet_app -p'[mật khẩu]' doca_pet | gzip > /var/backups/doca_pet_$(date +\%F).sql.gz
```

**Cập nhật phiên bản mới**

```bash
cd /var/www/doca-pet
git pull
npm ci --omit=dev
npm run db:init      # tạo bảng mới nếu có, không xóa dữ liệu
pm2 restart doca-pet
```

## 5. Kiểm tra sau khi triển khai

- [ ] Trang chủ mở được qua `https://`, không cảnh báo chứng chỉ
- [ ] `https://[tên miền]/api/health` trả `{"ok":true}`
- [ ] Đăng nhập admin, đổi mật khẩu admin mặc định
- [ ] Đặt thử một đơn COD, hủy đơn đó, kiểm tra tồn kho trở về như cũ
- [ ] Thử quên mật khẩu với một tài khoản khách: thư tới, link mở đúng tên miền `https://`, đặt mật khẩu mới được
- [ ] Nếu dùng email báo đơn: điền `SMTP_*`, `ORDER_NOTIFY_EMAILS`, chạy `npm run mail:test`; đặt thử một đơn và xem thư tới, nút trong thư mở đúng đơn. Nhớ đặt `SITE_URL` để link trong thư trỏ đúng tên miền
- [ ] Nếu dùng VietQR: điền `BANK_*` trong `.env`, đặt thử đơn nhỏ, quét QR kiểm tra đúng tài khoản và số tiền
- [ ] Ẩn hoặc xóa 26 sản phẩm mẫu (mã `MAU-...`), thay bằng hàng thật và ảnh chụp hàng thật của cửa hàng
