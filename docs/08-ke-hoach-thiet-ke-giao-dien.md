# Kế hoạch thiết kế lại giao diện DOCA PET

Phase 2 – UI/UX Redesign Plan theo `PROJECT.md`. Dựa trên kết quả rà soát ở `docs/07-danh-gia-hien-trang-va-ke-hoach.md`.
Tài liệu này mô tả giải pháp cụ thể cho từng phần. Chưa sửa mã.

> **Ghi chú 25/12/2026:** tài liệu này lập lúc website còn theo định hướng thức ăn tươi nấu sẵn (100 món, trang "Thực đơn", nhãn "Gợi ý của bếp", bước "Bếp đang chuẩn bị"), được giữ nguyên để ghi lại quá trình làm. Website hiện bán lẻ 55 sản phẩm thật của cửa hàng: trang "Thực đơn" nay là **Danh mục sản phẩm**, nhãn là "Gợi ý của cửa hàng", bước đơn là "Đang chuẩn bị hàng". Hiện trạng mới nhất xem `README.md`, `docs/04`, `docs/06`.

---

## 1. Vấn đề gốc: website đang có hai bộ nhận diện

| | Trang chủ (`style.css`) | 11 trang còn lại (`collections.css`) |
|---|---|---|
| Logo | Biểu tượng bát SVG, dòng phụ "Bếp ăn chó mèo" | Emoji 🐾, dòng phụ "Bếp ăn tự nhiên" |
| Nền | `#F8F6F1` | `#FAF7F2` |
| Nút chính | Đất nung `#D95D39`, chữ trắng | Xanh rêu `#2D4A3E`, chữ trắng |
| Bo góc | 4–6 px | 12–18 px (ghi đè `--radius-md`) |
| Font chữ thường | Plus Jakarta Sans | Be Vietnam Pro |
| Header | Có ô tìm kiếm, giỏ hàng dạng ngăn kéo | Không tìm kiếm, menu cuộn ngang, chip "Cho Cún / Cho Mèo" |

`collections.css` khai báo lại `:root`, nên cùng tên biến nhưng mỗi trang ra một giá trị khác nhau. Khách chuyển từ trang chủ sang trang danh sách sẽ thấy như vào một website khác.

**Hướng xử lý:** một bộ token duy nhất trong `css/tokens.css`, mọi trang dùng chung. Bỏ khối `:root` thứ hai.

---

## 2. Hệ thống thiết kế

### 2.1. Màu sắc

> **Đã thay (21/12/2026):** bảng màu xanh rêu dưới đây là bản Phase 2–5. Giao diện hiện dùng tông trắng đen, xem mục 9.

Giữ nhận diện hiện có: nền kem, xanh rêu, đất nung. Chỉ chỉnh độ đậm những màu chưa đạt chuẩn tương phản WCAG AA (chữ thường cần ≥ 4,5:1; viền ô nhập cần ≥ 3:1).

| Token | Giá trị | Dùng cho | Tương phản |
|---|---|---|---|
| `--c-bg` | `#FAF7F2` | Nền trang | |
| `--c-surface` | `#FFFFFF` | Thẻ, ô nhập, ngăn kéo | |
| `--c-surface-alt` | `#F1ECE3` | Dải nền phân tách khu vực | |
| `--c-ink` | `#1F2421` | Chữ chính | 14,8 trên nền |
| `--c-ink-muted` | `#5C6660` | Chữ phụ | 5,6 trên nền |
| `--c-ink-faint` | `#626B65` | Chú thích nhỏ | 5,2 trên nền, 4,7 trên nền phụ `#F1ECE3` (Phase 4: `#6B746E` chỉ đạt 4,1 trên nền phụ, ví dụ chữ "Đang cập nhật" trong ngăn giỏ hàng) |
| `--c-brand` | `#2D4A3E` | Nút chính, liên kết, trạng thái đang chọn | 9,1 trên nền |
| `--c-brand-hover` | `#1F3A30` | Di chuột / nhấn nút chính | |
| `--c-brand-soft` | `#E9EFEA` | Nền chip đang chọn, nền thông báo thành công | |
| `--c-accent` | `#B4472A` | **Chỉ dùng cho** giá khuyến mãi, nhãn giảm giá, số trên giỏ hàng | 5,4 trên trắng |
| `--c-accent-soft` | `#FAEBE5` | Nền nhãn giảm giá | |
| `--c-border` | `#E6E0D6` | Đường kẻ phân cách, viền thẻ | |
| `--c-border-control` | `#8A8478` | Viền ô nhập, checkbox, radio | 3,7 trên trắng (viền hiện tại chỉ đạt 1,3) |
| `--c-danger` | `#B42318` | Lỗi, hủy đơn | 6,6 |
| `--c-warning` | `#8A5A00` trên `#FFF6E5` | Sắp hết hàng, chờ xác nhận | 5,5 |

**Thay đổi quan trọng nhất:** nút chính thống nhất màu xanh rêu. Hiện nút đất nung ở trang chủ (`#D95D39` chữ trắng) chỉ đạt **3,8:1, không đủ chuẩn đọc**. Màu đất nung chuyển sang làm màu nhấn cho giá khuyến mãi, để khách nhìn là nhận ra ngay đâu là giá được giảm. Không dùng gradient, không đổ bóng phát sáng.

### 2.2. Chữ

- **Tiêu đề:** Fraunces (giữ nguyên, đây là nét riêng của DOCA PET). Chỉ dùng cho H1, H2 và tên sản phẩm ở trang chi tiết.
- **Chữ thường:** Be Vietnam Pro, vì font này được thiết kế cho tiếng Việt và dấu hiển thị đúng vị trí. Bỏ Plus Jakarta Sans.
- Chỉ tải các độ đậm dùng thật (400, 500, 600 cho Be Vietnam Pro; 600 cho Fraunces), có `preconnect`. Giảm từ 2 lệnh tải với 9 kiểu chữ xuống 1 lệnh với 4 kiểu.

| Cấp | Cỡ (máy tính / điện thoại) | Font | Dùng cho |
|---|---|---|---|
| H1 | 40 / 30 px, dòng 1,15 | Fraunces 600 | Tiêu đề trang, tên sản phẩm |
| H2 | 28 / 24 px | Fraunces 600 | Tiêu đề khu vực |
| H3 | 18 px | Be Vietnam Pro 600 | Tiêu đề khối nhỏ, tên sản phẩm trên thẻ |
| Thân | 16 px, dòng 1,6 | Be Vietnam Pro 400 | Đoạn văn, ô nhập (16 px để iPhone không tự phóng to) |
| Nhỏ | 14 px | Be Vietnam Pro 400/500 | Nhãn, chú thích, bảng quản trị |
| Giá | 18 px (thẻ) / 28 px (chi tiết) | Be Vietnam Pro 600, số đều nhau | Giá bán |

Bỏ kiểu chữ in hoa giãn cách cho nhãn danh mục (đang dùng ở thẻ "PATE NẤU CHẬM"). Thay bằng chữ thường cỡ 14, màu phụ.

### 2.3. Khoảng cách, lưới, bo góc

- **Khoảng cách:** bước 4 px: 4, 8, 12, 16, 24, 32, 48, 64. Không dùng số lẻ ngoài thang này.
- **Khung nội dung:** rộng tối đa 1200 px, lề 24 px (máy tính) / 16 px (điện thoại).
- **Điểm ngắt:** 640, 960, 1200 px. Thiết kế từ điện thoại lên.
- **Bo góc:**
  - 6 px cho nút, ô nhập, thẻ, ảnh.
  - 999 px chỉ cho chip lọc và nhãn nhỏ.
  - Bỏ 12–18 px.
- **Đổ bóng:** chỉ dùng cho lớp nổi (ngăn kéo giỏ hàng, menu, hộp thoại). Thẻ sản phẩm chỉ có viền 1 px.

### 2.4. Icon

- Thay toàn bộ emoji (🐾 🐶 🐱 📍 📞 🌿 ⭐ ✨) bằng khoảng 14 icon SVG nét đều 1,75 px, cỡ 20 px.
- Các icon: tìm kiếm, giỏ hàng, tài khoản, menu, đóng, mũi tên, cộng, trừ, xóa, đã xong, cảnh báo, điện thoại, vị trí, xe giao hàng.
- Viết sẵn trong `components.js` dưới dạng hàm `icon(name)`, không thêm thư viện.
- Icon chỉ đi kèm chữ hoặc có `aria-label`, không dùng để trang trí.

### 2.5. Chuyển động

- Chỉ đổi màu và viền trong 150 ms.
- Ngăn kéo giỏ hàng trượt vào trong 200 ms.
- Không phóng to thẻ khi di chuột, không hiệu ứng nhấp nháy khi đang tải.
- Tôn trọng cài đặt `prefers-reduced-motion` của người dùng.

---

## 3. Thành phần dùng chung

### 3.1. Nút

| Loại | Kiểu | Dùng cho |
|---|---|---|
| Chính | Nền xanh rêu, chữ trắng | Một hành động chính mỗi màn hình: Thêm vào giỏ, Thanh toán, Đặt hàng |
| Phụ | Viền `--c-ink`, nền trong suốt | Tiếp tục mua, Áp dụng mã |
| Chữ | Chữ xanh rêu, gạch chân khi di chuột | Xem tất cả, Xóa bộ lọc |
| Nguy hiểm | Viền và chữ đỏ | Hủy đơn |

- Cao 44 px (đủ để chạm trên điện thoại), chữ 16 px đậm 600.
- Khi đang gửi: nút bị khóa, chữ đổi thành "Đang gửi đơn…", có vòng xoay nhỏ, không nhảy kích thước.
- Khi bị khóa: độ mờ 50 % kèm lý do hiển thị bên cạnh (ví dụ "Hết hàng").

### 3.2. Ô nhập và biểu mẫu

- Nhãn nằm trên ô, không dùng chữ gợi ý (placeholder) để thay nhãn.
- Ô cao 44 px, viền `--c-border-control`. Khi được chọn: viền xanh rêu kèm vòng sáng 3 px.
- Lỗi:
  - Viền đỏ, dòng lỗi ngay dưới ô (có icon cảnh báo), gắn `aria-invalid` và `aria-describedby`.
  - Kiểm tra khi rời ô và khi bấm gửi.
  - Lỗi từ máy chủ hiện ở đầu biểu mẫu, đồng thời đánh dấu đúng ô bị sai.
- Ô số điện thoại dùng `inputmode="tel"`, ô số lượng dùng nút − / + kèm ô số.

### 3.3. Thẻ sản phẩm

```
┌───────────────────────┐
│ [ảnh 1:1]       -10%  │  ← nhãn giảm giá chỉ khi có giá gốc
│                       │
├───────────────────────┤
│ Pate nấu chậm · Chó   │  14px, màu phụ
│ Pate Gà Tây Bí Đỏ     │  H3, tối đa 2 dòng
│ Nấu Chậm              │
│ 58.000đ  ~~64.000đ~~  │  giá bán đậm; giá gốc gạch ngang, nhỏ, màu phụ
│ 300g · còn 3 quy cách │
│ [ Thêm vào giỏ ]      │  hoặc [Chọn quy cách] nếu có nhiều quy cách
└───────────────────────┘
```

- **Ảnh:** khung vuông, `alt` là tên sản phẩm, có `width` / `height` để trang không bị giật khi ảnh tải. Hàng đầu tải ngay, các hàng sau tải lười (`loading="lazy"`).
- **Giá:**
  - Nhiều quy cách: ghi "Từ 58.000đ".
  - Có khuyến mãi: giá bán màu nhấn, giá gốc gạch ngang nhỏ hơn, kèm nhãn "-10%". Không bao giờ để giá gốc to hơn giá bán.
- **Tồn kho:**
  - Hết hàng: ảnh mờ, nhãn "Hết hàng", nút bị khóa.
  - Còn ≤ 5: dòng "Còn ít hàng" màu cảnh báo.
- Bỏ mô tả ngắn trên thẻ để lưới gọn hơn. Mô tả nằm ở trang chi tiết.
- Bỏ nhãn "Dành cho Cún / Mèo" đè lên ảnh, chuyển thành chữ ở dòng danh mục.

### 3.4. Thông báo và trạng thái

| Trạng thái | Cách hiển thị |
|---|---|
| Đang tải | Khung xám tĩnh đúng hình dạng nội dung (không hiệu ứng nhấp nháy) |
| Trống | Câu giải thích + một hành động, ví dụ "Không có sản phẩm phù hợp. [Xóa bộ lọc]" |
| Lỗi | Câu nói rõ chuyện gì xảy ra + nút "Thử lại" |
| Thành công | Thông báo nhỏ góc dưới, tự ẩn sau 4 giây, đọc được bằng trình đọc màn hình (`aria-live`) |

Thêm vào giỏ thành công thì mở ngăn kéo giỏ hàng, không chỉ hiện thông báo nhỏ, để khách thấy ngay món vừa thêm.

### 3.5. Nhãn trạng thái đơn hàng

Chữ kèm màu, không chỉ dựa vào màu:
- **Chờ xác nhận:** màu cảnh báo.
- **Đã xác nhận, Bếp đang chuẩn bị, Đang giao:** xanh rêu nhạt.
- **Đã giao:** xanh rêu đậm.
- **Đã hủy:** xám.

---

## 4. Header, điều hướng, footer

### 4.1. Header dùng chung cho mọi trang (bỏ header riêng của trang chủ)

**Máy tính:**
```
Đơn từ 500.000đ miễn phí giao · Hotline 0xxx xxx xxx            ← dải mảnh, số liệu lấy từ /api/config
[logo DOCA PET]  [ Tìm sản phẩm, nguyên liệu…        🔍 ]  Tài khoản  Giỏ hàng (2)
Tất cả sản phẩm · Cho chó · Cho mèo · Pate · Hạt sấy · Bánh thưởng · Chăm sóc · Hướng dẫn
```
- Hàng menu sinh từ danh mục trong cơ sở dữ liệu. Thêm danh mục trong trang quản trị thì menu tự cập nhật.
- Ô tìm kiếm chuyển sang `collections.html?q=…`.
- Nút giỏ hàng mở ngăn kéo ở **mọi trang**.
- Header dính trên cùng khi cuộn: chỉ hàng logo, hàng menu ẩn đi. Không có hiệu ứng.

**Điện thoại:**
```
[☰]  [logo]                      [🔍] [🛒 2]
```
- Nút ☰ mở menu toàn màn hình: danh mục, tài khoản, tra cứu đơn, liên hệ, hotline.
- Nút 🔍 mở ô tìm kiếm toàn chiều ngang ngay dưới header. Trang danh sách luôn hiện sẵn ô tìm kiếm.

### 4.2. Logo

Dùng biểu tượng bát SVG đang có ở trang chủ: đây là logo dạng vector duy nhất hiện có. Emoji 🐾 không phải logo và hiển thị khác nhau trên từng máy.

Dòng phụ thống nhất một câu. **Cần doanh nghiệp chọn** giữa "Bếp ăn chó mèo" và "Bếp ăn tự nhiên", hoặc gửi logo chính thức nếu có.

### 4.3. Footer

Bốn cột, xếp thành một cột trên điện thoại:
1. **DOCA PET:** địa chỉ, hotline, email, giờ mở cửa, lấy từ cấu hình. Chưa có số thật thì ghi "Đang cập nhật", không để số mẫu.
2. **Mua sắm:** các danh mục.
3. **Hỗ trợ:** tra cứu đơn, chính sách giao hàng, đổi trả, bảo quản, liên hệ.
4. **Tài khoản:** đăng nhập, đơn hàng của tôi.

Dòng cuối: tên pháp lý, mã số thuế (nếu có), năm.

---

## 5. Thiết kế từng trang

### 5.1. Trang chủ: chỉ còn vai trò giới thiệu và dẫn đường

Thứ tự khu vực, từ trên xuống:

| # | Khu vực | Nội dung | Ghi chú |
|---|---|---|---|
| 1 | Hero | Câu giới thiệu ngắn, 2 nút: "Xem thực đơn" (chính), "Tính khẩu phần" (phụ) | Hạ chiều cao từ gần hết màn hình xuống tối đa 480 px, để thấy sản phẩm ngay trên màn hình laptop. Giữ video cho tới khi có ảnh sản phẩm thật |
| 2 | Mua theo danh mục | Ô danh mục sinh từ cơ sở dữ liệu, kèm 2 lối tắt lớn "Cho chó" / "Cho mèo" | Thay cho khối danh mục có bộ lọc |
| 3 | Gợi ý của bếp | 8 sản phẩm `is_featured`, link "Xem tất cả" | Đổi tên từ "Bán chạy" cho đúng sự thật |
| 4 | Đang giảm giá | Sản phẩm có giá gốc | **Tự ẩn** khi chưa có sản phẩm nào giảm giá |
| 5 | Cách DOCA PET làm | 3 ý cụ thể: nấu mẻ nhỏ, giao lạnh, ghi hạn trên hộp | Chỉ giữ câu doanh nghiệp xác nhận |
| 6 | Hướng dẫn | 3 lối vào: tính khẩu phần, đổi bữa 5–7 ngày, bảo quản | Mỗi lối vào là một trang riêng |
| 7 | Chính sách tóm tắt | Giao hàng · Đổi trả · Thanh toán, mỗi mục một dòng kèm link | Số liệu lấy từ cấu hình |

**Chuyển khỏi trang chủ:**
- Danh mục đầy đủ có bộ lọc → `collections.html`.
- Công cụ tính khẩu phần → `khau-phan.html` (dùng lại `portions.js`).
- Hướng dẫn đổi bữa và bảo quản → `huong-dan.html`.
- Danh sách đơn đã đặt trên máy → `tracking.html` (khách vãng lai) và `account.html` (khách có tài khoản).

Trang chủ chỉ còn một thẻ `<h1>`. Sau khi tách, `app.js` (58 KB) sẽ nhỏ đi phần lớn.

### 5.2. Danh sách sản phẩm (`collections.html`)

**Máy tính:** cột lọc 240 px bên trái, lưới 3 cột bên phải.
**Điện thoại:** lưới 2 cột; nút "Lọc (2)" mở bảng lọc trượt từ dưới lên, có nút "Xem 24 kết quả".

- **Bộ lọc** (chỉ những gì có dữ liệu): loài, danh mục, nhu cầu, khoảng giá (ô từ – đến kèm vài mốc sẵn), chỉ còn hàng.
- **Bộ lọc đang áp dụng:** hiện thành hàng chip phía trên lưới, mỗi chip có nút ×, kèm "Xóa tất cả".
- **Sắp xếp:** Gợi ý của bếp · Giá tăng dần · Giá giảm dần · Mới nhất.
- **Phân trang:** 24 sản phẩm một lần, nút "Xem thêm 24 sản phẩm (còn 58)".
- Trạng thái lọc, sắp xếp, từ khóa và trang lưu trên URL, nên chia sẻ link hay bấm quay lại vẫn giữ nguyên.
- Tiêu đề trang đổi theo bộ lọc, ví dụ "Pate nấu chậm cho chó".

### 5.3. Chi tiết sản phẩm (`product.html`)

```
Trang chủ / Pate nấu chậm / Pate Gà Tây Bí Đỏ Nấu Chậm
┌──────────────┐  Pate nấu chậm · Dành cho chó
│              │  Pate Gà Tây Bí Đỏ Nấu Chậm            (H1)
│   ảnh 1:1    │  Mã: DP-001
│              │  58.000đ   ~~64.000đ~~ -10%            (giá theo quy cách đang chọn)
└──────────────┘  Quy cách: [300g] [1kg] [3kg – Hết]
                  Còn hàng
                  Số lượng [− 1 +]   [   Thêm vào giỏ   ]
                  ─────────────────────────────
                  Giao hàng: tiêu chuẩn 2–4 ngày · miễn phí từ 500.000đ
                  Bảo quản: ngăn mát 3–4 ngày, ngăn đông …
Mô tả · Thành phần · Dinh dưỡng · Cách cho ăn & bảo quản   (các khối xếp dọc, có mục lục nhảy nhanh)
Tính khẩu phần (chỉ với đồ ăn)
Sản phẩm cùng danh mục (4)
```

- **Bỏ:**
  - Dòng "⭐ 4.9 (128 đánh giá thực tế)".
  - 3 huy hiệu cố định ("100% thịt thật", "Không chất bảo quản", "Chuẩn FEDIAF").
  - Tab đánh giá minh họa.
- **Dinh dưỡng:** chỉ hiện khi có dữ liệu, kèm dòng "Số liệu đang được cửa hàng cập nhật" cho tới khi doanh nghiệp duyệt.
- **Quy cách hết hàng:** vẫn hiện, gạch ngang, không chọn được.
- **Điện thoại:** thanh dưới cùng dính cố định, gồm giá và nút "Thêm vào giỏ".
- **Lựa chọn "Giao định kỳ (Auto-ship) – Tự động giao mỗi 2 tuần":** hiện website **chưa tự giao định kỳ**, chỉ ghi nhận và giảm 10 %, nên câu này đang hứa điều hệ thống chưa làm được. Đề xuất đổi thành "Đăng ký giao định kỳ (giảm 10 %): cửa hàng sẽ gọi xác nhận lịch giao". Cần doanh nghiệp đồng ý (xem mục 7).

### 5.4. Giỏ hàng (ngăn kéo, dùng ở mọi trang)

- Mỗi dòng gồm:
  - ảnh nhỏ,
  - tên + quy cách,
  - đơn giá,
  - nút − / + (khóa nút + khi đạt số tồn kho, kèm câu "Chỉ còn 3"),
  - thành tiền,
  - nút xóa (có thể hoàn tác trong 5 giây).
- Cuối ngăn kéo:
  - tạm tính,
  - dòng "Mua thêm 120.000đ để được miễn phí giao" kèm thanh tiến độ mảnh,
  - nút "Thanh toán" (chính), "Tiếp tục mua" (phụ).
- Mã giảm giá chỉ nhập ở trang thanh toán, để chỉ có một chỗ tính tiền chính thức.
- Giỏ trống: một câu và nút "Xem thực đơn".

### 5.5. Thanh toán (`checkout.html`)

**Máy tính:** 2 cột. Biểu mẫu bên trái; tóm tắt đơn bên phải, dính khi cuộn.

1. **Thông tin nhận hàng:** họ tên, số điện thoại, tỉnh/thành và phường/xã (chọn từ danh mục hành chính hai cấp, hiệu lực từ 01/07/2025), số nhà và tên đường, ghi chú. Khách đã đăng nhập được chọn từ sổ địa chỉ.
2. **Giao hàng:** các lựa chọn dạng thẻ có phí và thời gian. **Chọn sẵn đúng phương thức mặc định của máy chủ** (hiện đang chọn sẵn hỏa tốc).
3. **Thanh toán:** COD hoặc chuyển khoản VietQR. Mã QR hiện sau khi đặt hàng, ở trang theo dõi đơn.

**Tóm tắt:**
- Danh sách món, ô mã giảm giá.
- Tạm tính, giảm giá, phí giao, tổng cộng.
- Nút "Đặt hàng" toàn chiều rộng.

**Điện thoại:**
- Tóm tắt thu gọn ở đầu trang ("3 sản phẩm · 520.000đ ▾").
- Nút "Đặt hàng · 520.000đ" dính ở cuối màn hình.

**Đặt hàng:**
- Nút bị khóa trong lúc gửi để không gửi đơn hai lần.
- Lỗi từ máy chủ (hết hàng, sai mã) hiện ngay trên nút đặt hàng, giỏ hàng giữ nguyên.
- Chỉ chuyển sang trang theo dõi khi máy chủ báo tạo đơn thành công. Hiện tại đã làm đúng, cần giữ.

### 5.6. Tài khoản (`account.html`)

- Menu bên (máy tính) hoặc tab ngang (điện thoại): **Đơn hàng · Sổ địa chỉ · Thông tin cá nhân · Đổi mật khẩu · Đăng xuất**.
- Đơn hàng: danh sách có nhãn trạng thái, bấm vào xem chi tiết và tiến trình giao; nút "Mua lại".
- Sổ địa chỉ: thêm, sửa, xóa, đặt mặc định. Cần thêm bảng `user_addresses`.

### 5.7. Trang mới

| Trang | Nội dung | Nguồn |
|---|---|---|
| `khau-phan.html` | Công cụ tính khẩu phần | Chuyển từ trang chủ |
| `huong-dan.html` | Đổi bữa 5–7 ngày, bảo quản sau khi mở gói | Chuyển từ trang chủ |
| `chinh-sach.html` | Giao hàng, đổi trả, thanh toán, bảo mật thông tin | **Doanh nghiệp cung cấp nội dung**; trước đó chỉ có khung trang và ghi "Đang cập nhật" |

### 5.8. Quản trị

Giữ cấu trúc hiện tại vì đang dùng tốt. Chỉ:
- dùng chung token màu và font,
- chữ 14 px, ô nhập 40 px cho gọn,
- nhãn trạng thái đơn theo mục 3.5,
- thêm ô giá gốc khi sửa quy cách.

Báo cáo doanh thu theo khoảng ngày và xuất CSV làm ở cuối Phase 3.

---

## 6. Giọng văn và nội dung

- **Câu cụ thể, kiểm chứng được.** Ví dụ minh họa cách viết (không phải số liệu thật): "Pate nấu ở 85°C trong 3 giờ" tốt hơn "nấu bằng cả trái tim". Câu nào doanh nghiệp chưa xác nhận thì bỏ.
- **Không dùng các cụm chung chung:** "100% tươi sạch", "chất lượng hàng đầu", "tận tâm", "Chuẩn FEDIAF" (khi chưa có giấy tờ).
- **Hạn chế dấu chấm than và emoji.** Gọi thú cưng là "bé" ở mức vừa phải, không ở mọi câu.
- **Nút bấm ghi đúng hành động:** "Thêm vào giỏ", "Đặt hàng", "Tra cứu đơn". Không dùng "Khám phá ngay", "Trải nghiệm".

---

## 7. Cần doanh nghiệp / bạn quyết định

| # | Câu hỏi | Đề xuất của nhóm |
|---|---|---|
| 1 | Logo chính thức và dòng phụ | Dùng biểu tượng bát SVG; dòng phụ "Bếp ăn chó mèo" |
| 2 | Màu nút chính | Xanh rêu `#2D4A3E`; đất nung dành cho giá khuyến mãi |
| 3 | Câu chữ lựa chọn "Giao định kỳ" | "Đăng ký giao định kỳ (giảm 10 %): cửa hàng gọi xác nhận lịch giao" |
| 4 | Hero: giữ video chó hay đổi sang ảnh sản phẩm | Giữ video, hạ chiều cao; đổi khi có ảnh sản phẩm thật |

Các mục còn lại (hotline, chính sách, phí giao hàng, dinh dưỡng, ảnh) đã liệt kê ở mục 6 của `docs/07`. Trong lúc chờ, website ghi "Đang cập nhật", không dùng số liệu mẫu.

---

## 8. Thứ tự làm ở Phase 3

Mỗi bước là một commit riêng. Sau mỗi bước đều chạy lại 42 kiểm thử và kịch bản trình duyệt.

1. **Chuẩn bị:** đưa kịch bản kiểm thử trình duyệt vào repo (`server/tests/e2e/`, lệnh `npm run test:e2e`).
2. **Token và nền tảng:** tạo `css/tokens.css`, thống nhất font, bỏ `:root` thứ hai, thêm bộ icon SVG.
3. **Sửa nội dung P0:** bỏ đánh giá giả và huy hiệu; thông tin liên hệ lấy từ cấu hình; đổi nhãn "Bán chạy"; chọn sẵn phương thức giao mặc định.
4. **Header, footer, ngăn kéo giỏ hàng dùng chung.**
5. **Trang chủ mới,** kèm `khau-phan.html` và `huong-dan.html`.
6. **Danh sách sản phẩm:** phân trang, khoảng giá, trạng thái trên URL, bảng lọc trên điện thoại.
7. **Chi tiết sản phẩm,** thêm cột giá gốc (`compare_at_price`) cho quy cách.
8. **Thanh toán.**
9. **Tài khoản và sổ địa chỉ.**
10. **Quản trị:** token, ô giá gốc.
11. **SEO:** meta cho từng sản phẩm, sitemap, robots, cache file tĩnh.

Ước lượng: bước 1–5 là phần thay đổi lớn nhất, làm trước để mọi trang sau dùng chung nền tảng.

## 9. Cập nhật 21/12/2026: tông trắng đen, nhóm đồ dùng, hiệu ứng

Yêu cầu: thêm đồ dùng cho thú cưng (đồ dùng, cát vệ sinh, thuốc, đồ chơi), tông trắng đen chủ đạo, bố cục đẹp hơn và nhiều hiệu ứng. Các lựa chọn đã chốt:

| Câu hỏi | Chọn |
|---|---|
| Dữ liệu cho nhóm mới | Làm đủ khung, mỗi nhóm có vài sản phẩm mẫu ghi "(mẫu)", `is_sample = 1`, xóa được một lần khi có hàng thật |
| Nhóm "Thuốc" | Đổi thành "Sức khỏe", chỉ hàng không kê đơn, không ghi liều dùng; trang sản phẩm luôn có lưu ý hỏi bác sĩ thú y |
| Màu | Trắng đen, giữ đất nung `#B4472A` làm màu nhấn duy nhất |
| Hiệu ứng | Mức nhiều; tắt hết khi máy bật "giảm chuyển động" |

### 9.1. Màu (`css/tokens.css`)

| Token | Mã | Dùng cho | Tương phản |
|---|---|---|---|
| `--c-bg`, `--c-surface` | `#FFFFFF` | Nền | |
| `--c-surface-alt` | `#F4F4F4` | Khu nền phụ | |
| `--c-ink`, `--c-brand` | `#111111` | Chữ, nút chính, khu nền đen, chân trang | 18,9:1 trên trắng |
| `--c-ink-muted` | `#555555` | Chữ phụ | 7,5:1 trên trắng; 6,8:1 trên `#F4F4F4` |
| `--c-ink-faint` | `#666666` | Chú thích | 5,7:1 trên trắng; 5,2:1 trên `#F4F4F4` |
| `--c-border-control` | `#8A8A8A` | Viền ô nhập | 3,45:1 |
| `--c-accent` | `#B4472A` | Giá giảm, số trên giỏ, thanh tiến độ, dấu ✦ | 5,4:1 trên trắng |
| `--c-success` | `#1F6B45` | Thông báo thành công | 6,5:1 trên trắng |
| Chữ trên nền đen | `#C8C8C8` / `#BDBDBD` / `#A8A8A8` | Link chân trang / chú thích khu đồ dùng / "Đang cập nhật" | 11,3 / 10,1 / 7,9:1 trên `#111111` |

Logo giữ nguyên màu. Ở chân trang nền đen, logo nằm trên nền tròn trắng để nét viền tối không chìm.

### 9.2. Danh mục và điều hướng

- 15 danh mục: 4 danh mục thức ăn và 11 danh mục con ngoài thức ăn, gom thành 4 nhóm bằng cột `categories.group_name` (sửa ở trang quản trị). Cách chia nhóm tham khảo cấu trúc chung của các cửa hàng thú cưng (phụ kiện, vệ sinh, sức khỏe, đồ chơi), không lấy tên hay ảnh sản phẩm của cửa hàng nào:

| Nhóm | Danh mục con |
|---|---|
| Phụ kiện & đồ dùng | Vòng cổ & dây dắt · Bát & bình nước · Nệm, nhà & chuồng · Balo & túi vận chuyển |
| Vệ sinh | Cát vệ sinh · Khay, tã & túi vệ sinh · Tắm & vệ sinh |
| Sức khỏe | Phòng ve rận · Vitamin & men tiêu hóa |
| Đồ chơi | Đồ chơi · Bàn cào móng |

- Hai danh mục cũ "Đồ dùng" và "Sức khỏe" (bản trước) được lệnh nạp dữ liệu ẩn đi khi không còn sản phẩm nào, không xóa để đơn hàng cũ vẫn đọc được.
- Mỗi danh mục có icon nét (`DOCA_CATEGORY_ICONS` trong `components.js`); mỗi nhóm mượn icon của chủ đề gần nhất; danh mục mới thêm ở trang quản trị dùng icon bàn chân.
- Thanh danh mục trên máy tính: thức ăn hiện thẳng, phần còn lại nằm trong menu thả xuống "Đồ dùng & chăm sóc" chia 4 cột theo nhóm (bấm tên nhóm để xem cả nhóm; mở bằng bấm, bàn phím, rê chuột; Esc đóng và trả focus). Menu điện thoại liệt kê đủ; chân trang chỉ ghi tên nhóm cho gọn.
- Trang danh sách: bộ lọc danh mục có tiêu đề nhóm; lọc đúng trọn một nhóm thì tiêu đề trang là tên nhóm.

### 9.3. Trang chủ

Hero (chữ lớn, nút trắng) → dải chữ chạy tên các nhóm hàng (có nút tạm dừng) → Cho chó / Cho mèo và 8 ô danh mục có icon (4 thức ăn + 4 nhóm) → Gợi ý của bếp → khu nền đen "Đồ dùng cho chó mèo" (nút lọc theo 4 nhóm, băng trượt ngang, ghi chú hàng mẫu) → Đang giảm giá → Cách DOCA PET làm → Hướng dẫn → Chính sách.

### 9.4. Hiệu ứng (`js/motion.js`, `css/motion.css`)

| Hiệu ứng | Ở đâu |
|---|---|
| Chuyển trang mờ dần (View Transitions, Chrome/Edge) | Mọi trang |
| Thanh tiến độ đọc màu đất nung, header đổ bóng khi cuộn, nút "Lên đầu trang" | Mọi trang |
| Hiện dần khi cuộn tới, lệch nhau theo thứ tự; ảnh sản phẩm mờ dần khi tải xong | Thẻ sản phẩm, ô danh mục, các khối nội dung |
| Thẻ sản phẩm nhấc lên, ảnh phóng nhẹ, nút đổi sang đen khi rê chuột | Mọi lưới sản phẩm |
| Ảnh bay vào giỏ, giỏ rung và số nảy lên, rồi mở ngăn kéo | Nút "Thêm vào giỏ" trên thẻ và trang sản phẩm |
| Gợn sóng khi bấm nút, nút lún nhẹ | Mọi `.btn` |
| Thị sai (parallax) ảnh và chữ hero, tiêu đề hiện từng dòng | Trang chủ |
| Nghiêng 3D, ánh đèn theo chuột | Ô Cho chó / Cho mèo, ô danh mục |
| Nút hút theo chuột | Hai nút hero |
| Đếm số | Số sản phẩm ở ô danh mục |
| Dải chữ chạy có nút tạm dừng (WCAG 2.2.2) | Trang chủ |

Nguyên tắc: chỉ animate `opacity` và `transform` (không đẩy bố cục, không tăng CLS); phần tử đã nằm trong màn hình lúc mở trang thì không bị ẩn đi; không có JS hoặc máy bật "giảm chuyển động" thì trang hiện đầy đủ và đứng yên. Hiệu ứng theo chuột chỉ bật trên máy có chuột.
