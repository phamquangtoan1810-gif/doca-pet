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

Cần có: Node.js 18 trở lên, MySQL 8 trở lên (hoặc MariaDB 10.6+, ví dụ bản đi kèm XAMPP).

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
npm run db:reset     # tạo bảng + nạp 106 sản phẩm, 3 mã giảm giá, tài khoản admin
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
| `npm test` | Chạy toàn bộ kiểm thử |

**Lỗi thường gặp**

| Thông báo | Cách xử lý |
|---|---|
| `Thiếu biến môi trường JWT_SECRET` | Chưa tạo `.env` hoặc chưa điền `JWT_SECRET` |
| `Access denied for user` | Sai `DB_USER` / `DB_PASSWORD`, hoặc chưa cấp quyền ở bước 1 |
| `ECONNREFUSED 127.0.0.1:3306` | MySQL chưa chạy. Windows: mở Services, khởi động dịch vụ MySQL; XAMPP: bấm Start ở MySQL |
| `EADDRINUSE :3000` | Cổng 3000 đang bị chương trình khác dùng; đổi `PORT` trong `.env` |
| Trang chủ báo "Không kết nối được máy chủ" | Đang mở file bằng `file://` hoặc Live Server; hãy mở http://localhost:3000 |

## 3. Triển khai lên máy chủ (VPS Ubuntu)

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

Khi chạy sau Nginx, Express cần biết địa chỉ IP thật của khách để giới hạn tần suất đúng người. Việc này đã bật sẵn bằng `app.set('trust proxy', 1)` trong `server/src/app.js`, và Nginx phải gửi header `X-Forwarded-For` như cấu hình trên. Không để cổng 3000 mở ra Internet (chỉ Nginx được gọi vào), nếu không người ngoài có thể tự gửi header giả để né giới hạn.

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

## 4. Kiểm tra sau khi triển khai

- [ ] Trang chủ mở được qua `https://`, không cảnh báo chứng chỉ
- [ ] `https://[tên miền]/api/health` trả `{"ok":true}`
- [ ] Đăng nhập admin, đổi mật khẩu admin mặc định
- [ ] Đặt thử một đơn COD, hủy đơn đó, kiểm tra tồn kho trở về như cũ
- [ ] Nếu dùng VietQR: điền `BANK_*` trong `.env`, đặt thử đơn nhỏ, quét QR kiểm tra đúng tài khoản và số tiền
- [ ] Ẩn hoặc xóa 6 sản phẩm mẫu (mã `MAU-...`) nếu doanh nghiệp chưa bán phụ kiện
