# 11. Nguồn ảnh của sản phẩm mẫu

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
| dp-101 | Sữa tắm (Tắm & vệ sinh) | `1672426638077-8f6ebba39fd8` | Ottr Dan | Người tắm cho chó |
| dp-102 | Sữa tắm cho mèo (Tắm & vệ sinh) | `1548444103-b012b060f07d` | PhilCreates | Mèo ngồi cạnh bồn tắm |
| dp-103 | Lược chải lông (Tắm & vệ sinh) | `1528846104175-4fd300ee59da` | Aleksandr Gross | Người chải lông cho chó |
| dp-104 | Đồ chơi gặm | `1748509401071-b4e7052f3ab3` | thibault henry | Chó bulldog với xương đồ chơi |
| dp-105 | Cần câu lông vũ | `1572513736580-4ed300379b05` | Amanda Yum | Mèo vờn đồ chơi lông vũ |
| dp-106 | Bát ăn chậm | `1679224106783-c21b1841412a` | Koa'link | Bát ăn cho chó |
| dp-107 | Bình nước | `1764741368227-38ac9fd670a2` | SMA Fatemi | Mèo uống nước ở vòi |
| dp-108 | Vòng cổ và dây dắt | `1683444066011-bb456c79d79d` | Victoria V | Chó labrador đeo yếm và dây dắt |
| dp-109 | Nệm tròn | `1541188495357-ad2dc89487f4` | Aleksandar Cvetanovic | Mèo nằm trên nệm |
| dp-110 | Túi vận chuyển mèo | `1763798709003-f1ac7af27e5c` | LISK OBE | Mèo trong balo đeo lưng |
| dp-114 | Tã lót cho chó | `1586671267731-da2cf3ceeb80` | Taylor Kopel | Chó con trong nhà |
| dp-115 | Túi nhặt phân | `1648304887391-a6c2cf2228e4` | Ethan Walsweer | Người dắt chó đi dạo |
| dp-117 | Gel dinh dưỡng cho mèo | `1550414485-9f22b971dbf0` | Miron Cristina | Mèo thè lưỡi |
| dp-120 | Trụ cào móng | `1636543459641-397d698d4257` | Ihnatsi Yfull | Mèo trên trụ cào móng |
| dp-121 | Bóng cao su giấu thưởng | `1599867685938-9d7701a2d1ab` | Jonas Jaeken | Chó với quả bóng đỏ |
| dp-122 | Yếm đai ngực | `1787561375245-efc541f1ee87` | Alvan Nee | Chó đeo yếm màu tím |
| dp-123 | Chuồng gỗ có mái | `1777383504078-8e0f773e8529` | Khanh Do | Chó trong chuồng gỗ |
| dp-124 | Túi địu trước ngực | `1765045952615-9e28d239f053` | Vanishing Point Images | Chó nhỏ trong túi |
| dp-125 | Vòng cổ phòng ve rận | `1769117327556-cb33587c5298` | Helena Lopes | Chó con gãi tai |
| dp-126 | Bàn cào móng carton | `1694777360371-ca6422c6cac8` | Pablo Arenas | Mèo nằm trên tấm cào |

## Món dùng ảnh vẽ

| Mã | Sản phẩm mẫu | Lý do |
|---|---|---|
| dp-111, dp-112 | Cát vệ sinh | Ảnh cát vệ sinh tìm được đều từ tài khoản của một hãng, có thể lộ bao bì |
| dp-113 | Khay vệ sinh | Như trên |
| dp-116 | Men vi sinh | Không có ảnh miễn phí phù hợp (chỉ có ảnh Unsplash+) |
| dp-118 | Bàn chải và gel đánh răng cho chó | Ảnh tìm được là lược chải lông, không phải bàn chải đánh răng |
| dp-119 | Nhỏ gáy ve rận cho mèo | Ảnh tìm được đều là chó, sản phẩm dành cho mèo |

## Giới hạn

- Thông tin giấy phép và tác giả lấy từ trang kết quả tìm kiếm của Unsplash ngày 21/12/2026; em đã mở từng ảnh để xem nội dung, nhưng chưa mở từng trang chi tiết ảnh. Nếu tác giả gỡ ảnh, ảnh không tải được thì trang tự chuyển sang ảnh vẽ (`fallback_image`).
- Ảnh tải trực tiếp từ máy chủ ảnh của Unsplash, giống ảnh các món ăn.
