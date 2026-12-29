# 11. Nguồn ảnh của sản phẩm mẫu

## Ảnh hàng thật của cửa hàng (dp-132 – dp-181)

Ảnh gốc do chủ cửa hàng gửi ngày 25/12/2026, lấy từ trang Facebook DOCA PET PLUS, lưu ở `docs/anh-san-pham-goc/` (73 ảnh). 50 ảnh được cắt quanh món hàng, đưa về khung vuông 800×800 (phần thừa lấp bằng nền mờ của chính ảnh), nén JPEG, lưu ở `public/assets/products/` (khoảng 3,9 MB). Với ảnh quảng cáo "12.12 Siêu Sale", chỉ giữ phần ảnh chụp món hàng, bỏ dòng chữ khuyến mãi bên dưới. Danh sách ảnh nào ứng với món nào nằm trong `server/database/seed/shop-products.js` (hàm `IMG`). Các ảnh chưa dùng và lý do: xem docs/09 mục 2a.

## Ảnh cửa hàng trong báo cáo thực tập

Hai ảnh dưới đây chỉ dùng trong báo cáo thực tập (Hình 1.1, Hình 1.2), không đưa lên website.

| Ảnh trong báo cáo | Tệp | Ảnh gốc | Xử lý |
|---|---|---|---|
| Hình 1.1. Mặt tiền cửa hàng tại 281 Lê Văn Khương, Quận 12 | `docs/images/70-cua-hang-mat-tien.jpg` | `docs/anh-san-pham-goc/ảnh_cửa_hàng.jpg`, ảnh quảng bá của DOCA PET PLUS | Cắt vùng (360, 270)–(1690, 1115) quanh biển hiệu, thu về 1200×762; bỏ băng chữ quảng cáo phía dưới, logo hãng khác và chữ nhỏ trên kính. Ảnh gốc giữ nguyên |
| Hình 1.2. Quầy kệ bên trong cửa hàng | `docs/images/71-cua-hang-ke-hang.jpg` | `docs/anh-san-pham-goc/475116399_618826030656544_1736270189959133318_n.jpg`, ảnh trên trang Facebook DOCA PET PLUS do cửa hàng gửi ngày 25/12/2026 | Không cắt, chỉ thu về 700×936 |

Biển quảng cáo phía trên mặt tiền trong Hình 1.1 có logo các hãng nhưng ảnh mờ, không đọc rõ tên.

## Ảnh minh họa của sản phẩm mẫu

Ảnh của 26 sản phẩm mẫu (mã `MAU-...`) là **ảnh minh họa**, không phải ảnh chụp hàng thật. Trang sản phẩm ghi "Ảnh minh họa" trên ảnh và ghi chú "Sản phẩm mẫu". Trước khi bán thật, thay bằng ảnh chụp hàng thật của cửa hàng.

## Nguyên tắc

- Chỉ dùng ảnh theo [giấy phép Unsplash](https://unsplash.com/license): dùng miễn phí, kể cả mục đích thương mại, không bắt buộc ghi nguồn (ở đây vẫn ghi để dễ kiểm tra). Không dùng ảnh Unsplash+ (ảnh trả phí).
- Giấy phép Unsplash không cho phép gom ảnh để dựng một dịch vụ ảnh cạnh tranh, cũng không cho bán lại ảnh nguyên bản. Web chỉ dùng ảnh làm minh họa, nên không vướng hai điều này.
- Bỏ ảnh có logo, tên hãng hoặc chữ quảng cáo (vd ảnh yếm có tag hãng, ảnh có biển quán), vì người xem có thể nghĩ đó là hàng của hãng đó.
- Không lấy ảnh, tên, giá, mô tả từ trang của cửa hàng khác: ảnh trên các trang đó do cửa hàng hoặc hãng chụp, không có giấy phép cho người khác dùng.
- Món không tìm được ảnh khớp với sản phẩm thì giữ ảnh vẽ trong `public/assets/fallback/` (ảnh vẽ theo nhóm).

## Danh sách ảnh

Đường dẫn ảnh trong CSDL có dạng `https://images.unsplash.com/photo-<mã ảnh>?auto=format&fit=crop&w=720&q=80` (khai báo trong `server/database/seed/accessories.js`).

| Mã | Sản phẩm mẫu | Mã ảnh Unsplash | Tác giả | Nội dung ảnh |
|---|---|---|---|---|
| dp-101 | Sữa tắm yến mạch cho chó | `1597931752949-98c74b5b159f` | Sincerely Media | Chai nhựa trắng có vòi nhấn, không nhãn |
| dp-102 | Sữa tắm khô dạng bọt cho mèo | `1655892810227-c0cffe1d9717` | Andrzej Gdula | Chai trắng có vòi nhấn, không nhãn |
| dp-103 | Khăn ướt lau tai mắt | `1609840112990-4265448268d1` | Diana Polekhina | Hộp khăn giấy rút |
| dp-104 | Xương gặm cao su | `1748509401071-b4e7052f3ab3` | thibault henry | Chó bulldog với xương đồ chơi |
| dp-105 | Cần câu lông vũ | `1572513736580-4ed300379b05` | Amanda Yum | Mèo vờn đồ chơi lông vũ |
| dp-106 | Bát ăn chậm | `1679224106783-c21b1841412a` | Koa'link | Bát ăn cho chó, chụp cận |
| dp-107 | Bình nước tự động | `1765110278353-3ef4d7af67f6` | Quan Jing | Mèo uống nước ở máy cấp nước đặt sàn |
| dp-108 | Vòng cổ và dây dắt | `1708062270853-ee7c66b69f07` | Pozva | Dây dắt màu đỏ đặt trên sàn gỗ |
| dp-109 | Nệm tròn | `1541188495357-ad2dc89487f4` | Aleksandar Cvetanovic | Mèo nằm trên nệm |
| dp-110 | Túi vận chuyển mèo | `1763798709003-f1ac7af27e5c` | LISK OBE | Mèo trong balo đeo lưng |
| dp-120 | Trụ cào móng | `1636543459641-397d698d4257` | Ihnatsi Yfull | Mèo trên trụ cào móng |
| dp-121 | Bóng cao su giấu thưởng | `1599867685938-9d7701a2d1ab` | Jonas Jaeken | Chó với quả bóng đỏ |
| dp-122 | Yếm đai ngực | `1787561375245-efc541f1ee87` | Alvan Nee | Chó đeo yếm màu tím |
| dp-123 | Chuồng gỗ có mái | `1648999636820-cb6182e58fd5` | Albert Sukhanov | Chuồng gỗ nhỏ mái đỏ ngoài sân |
| dp-124 | Túi địu trước ngực | `1765045952615-9e28d239f053` | Vanishing Point Images | Chó nhỏ trong túi |
| dp-125 | Vòng cổ phòng ve rận | `1667716705760-233650f8f3fe` | Lepeto | Vòng cổ màu đỏ trên cổ chó, chụp cận |
| dp-126 | Bàn cào móng carton | `1694777360371-ca6422c6cac8` | Pablo Arenas | Mèo nằm trên tấm cào |

## Món dùng ảnh vẽ

Món nào không có ảnh khớp đúng tên thì dùng ảnh vẽ, vì ảnh không khớp dễ làm khách hiểu nhầm hơn.

| Mã | Sản phẩm mẫu | Lý do |
|---|---|---|
| dp-111, dp-112 | Cát vệ sinh | Ảnh cát vệ sinh tìm được đều từ tài khoản của một hãng; ảnh đống hạt thì nhìn giống thức ăn hạt |
| dp-113 | Khay vệ sinh | Ảnh có chữ "litter" thật ra là thùng rác công cộng |
| dp-114 | Tã lót huấn luyện | Chỉ có ảnh chó nằm trên vải, không thấy tấm tã |
| dp-115 | Túi nhặt phân | Ảnh tìm được là túi rác ngoài đường |
| dp-116 | Men vi sinh | Không có ảnh miễn phí phù hợp |
| dp-117 | Gel dinh dưỡng cho mèo | Không có ảnh tuýp gel; ảnh mèo thè lưỡi dùng trước đây không khớp tên |
| dp-118 | Bàn chải và gel đánh răng cho chó | Chỉ có ảnh răng chó hoặc lược chải lông, không thấy bàn chải |
| dp-119 | Nhỏ gáy ve rận cho mèo | Ảnh tìm được đều là chó, sản phẩm dành cho mèo |

Ảnh bị loại vì lộ tên hãng: xương gặm đỏ có chữ in nổi của hãng, chai dầu gội có nhãn hãng, yếm có tag tên hãng.

## Giới hạn

- Thông tin giấy phép và tác giả lấy từ trang kết quả tìm kiếm của Unsplash (bộ lọc ảnh miễn phí) ngày 21/12/2026; em đã mở từng ảnh để xem nội dung, nhưng chưa mở từng trang chi tiết ảnh. Nếu tác giả gỡ ảnh, ảnh không tải được thì trang tự chuyển sang ảnh vẽ (`fallback_image`).
- Ảnh tải trực tiếp từ máy chủ ảnh của Unsplash, giống ảnh các món ăn.
