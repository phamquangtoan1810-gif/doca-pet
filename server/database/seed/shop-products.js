/**
 * HÀNG THẬT CỬA HÀNG DOCA PET ĐANG BÁN, lấy theo ảnh cửa hàng đăng trên trang Facebook DOCA PET PLUS
 * (chủ cửa hàng gửi, lưu ở docs/anh-san-pham-goc; ảnh đã cắt và nén nằm ở public/assets/products).
 *
 * Nguồn thông tin:
 * - Tên, dòng, vị, khối lượng: đọc từ chữ in trên bao bì trong ảnh. Chỗ nào ảnh không đọc được thì không ghi.
 * - Đạm, béo của Pronature và Croque: số in trên ảnh giới thiệu sản phẩm cửa hàng đăng, chưa đối chiếu bao bì thật.
 * - Giá: ba món có nhãn giá của cửa hàng trong ảnh (sữa tắm Diva 180.000đ, hạt Harim 50.000đ, Cat's On 325.000đ).
 *   Các món còn lại là GIÁ TẠM theo giá bán lẻ tham khảo ở các shop thú cưng trong nước (12/2026),
 *   chờ cửa hàng gửi giá bán thật. Nguồn từng giá ghi ở docs/09.
 *
 * Không tự điền thành phần, chỉ số dinh dưỡng, khẩu phần. Giá vốn để trống.
 * inStrip: 8 món hiện ở mục gợi ý trang chủ (chọn đủ nhóm: hạt, pate, đồ thưởng, đồ dùng).
 */
'use strict';

const IMG = (name) => `assets/products/${name}.jpg`;

const DRY_STORAGE = 'Sau khi mở, gấp kín miệng túi hoặc cho vào hộp kín, để nơi khô ráo, thoáng mát, tránh ánh nắng.';
const DRY_SWITCH = 'Đổi từ thức ăn cũ sang dần trong vài ngày, trộn tăng dần phần hạt mới. Lượng cho ăn mỗi ngày theo bảng in trên bao bì.';
const WET_STORAGE = 'Chưa mở: để nơi khô mát. Đã mở: đậy kín, cất ngăn mát tủ lạnh và dùng trong ngày.';
const WET_FEED = 'Cho ăn riêng hoặc trộn cùng hạt. Lượng cho ăn theo hướng dẫn in trên bao bì.';
const TREAT_FEED = 'Dùng làm quà thưởng, không thay bữa chính. Lượng thưởng mỗi ngày theo hướng dẫn in trên bao bì.';
const TREAT_STORAGE = 'Đóng kín sau khi mở, để nơi khô mát.';
const ASK_SIZE = 'Ghi cân nặng và vòng ngực của bé ở ô ghi chú khi đặt hàng, cửa hàng sẽ gọi xác nhận size trước khi giao.';

function dry(p) {
  return { category: 'hat-kho', storageBadge: 'Để nơi khô mát', storageDetail: DRY_STORAGE, firstFeeding: DRY_SWITCH, ...p };
}
function wet(p) {
  return { category: 'pate', storageBadge: 'Mở rồi để tủ mát', storageDetail: WET_STORAGE, firstFeeding: WET_FEED, ...p };
}
function treat(category, p) {
  return { category, storageBadge: 'Để nơi khô mát', storageDetail: TREAT_STORAGE, firstFeeding: TREAT_FEED, ...p };
}
function gear(category, p) {
  return { category, ...p };
}
const flavours = (list, suffix, price) => list.map((f) => ({ label: `${f}${suffix}`, grams: null, price }));

module.exports = [
  // ---------- Thức ăn hạt khô ----------
  dry({
    code: 'dp-132', inStrip: true, sku: 'RFX-CAT-1500', species: 'meo', image: IMG('reflex-plus-meo'),
    name: 'Hạt Reflex Plus Cho Mèo Gói 1.5kg',
    shortDesc: 'Hạt khô cho mèo nhập từ Thổ Nhĩ Kỳ, có prebiotic XOS. Cửa hàng có 5 dòng: Kitten vị gà cho mèo con, Adult vị gà, Adult vị cá hồi, Urinary hỗ trợ đường tiết niệu và Hairball & Indoor cho mèo nuôi trong nhà.',
    variants: [
      { label: 'Kitten vị gà · 1.5kg', grams: 1500, price: 200000 },
      { label: 'Adult vị gà · 1.5kg', grams: 1500, price: 200000 },
      { label: 'Adult vị cá hồi · 1.5kg', grams: 1500, price: 240000 },
      { label: 'Adult Urinary · 1.5kg', grams: 1500, price: 230000 },
      { label: 'Adult Hairball & Indoor · 1.5kg', grams: 1500, price: 260000 }
    ]
  }),
  dry({
    code: 'dp-133', inStrip: true, sku: 'RFX-DOG-3000', species: 'cho', image: IMG('reflex-plus-cho'),
    name: 'Hạt Reflex Plus Cho Chó Gói 3kg',
    shortDesc: 'Hạt khô cho chó nhập từ Thổ Nhĩ Kỳ, có prebiotic XOS, omega 3 & 6. Có dòng cho chó con và chó trưởng thành giống nhỏ (Mini & Small), dòng cá hồi cho chó giống vừa và lớn (Medium & Large).',
    variants: [
      { label: 'Mini & Small Junior vị gà · 3kg', grams: 3000, price: 330000 },
      { label: 'Mini & Small Adult vị gà · 3kg', grams: 3000, price: 320000 },
      { label: 'Mini & Small Adult vị cá hồi · 3kg', grams: 3000, price: 330000 },
      { label: 'Medium & Large Adult vị cá hồi · 3kg', grams: 3000, price: 340000 }
    ]
  }),
  dry({
    code: 'dp-134', sku: 'PRN-WC-1500', species: 'meo', image: IMG('pronature-weight-control'),
    name: 'Hạt Pronature Weight Control Cho Mèo Vị Gà & Gạo 1.5kg',
    shortDesc: 'Hạt khô kiểm soát cân nặng cho mèo trưởng thành, vị gà và gạo, sản xuất tại Thổ Nhĩ Kỳ. Theo ảnh giới thiệu sản phẩm: 37% đạm (30% đạm từ thịt), 11% béo, không màu nhân tạo.',
    variants: [{ label: 'Gói 1.5kg', grams: 1500, price: 260000 }]
  }),
  dry({
    code: 'dp-135', sku: 'PRN-ADULT-1500', species: 'meo', image: IMG('pronature-adult'),
    name: 'Hạt Pronature Adult Daily Protect Cho Mèo Vị Gà & Gạo 1.5kg',
    shortDesc: 'Hạt khô cho mèo trưởng thành, vị gà và gạo, sản xuất tại Thổ Nhĩ Kỳ. Theo ảnh giới thiệu sản phẩm: 35% đạm (32% đạm từ thịt), 14% béo, không màu nhân tạo.',
    variants: [{ label: 'Gói 1.5kg', grams: 1500, price: 250000 }]
  }),
  dry({
    code: 'dp-136', sku: 'CRQ-CAT-600', species: 'meo', image: IMG('croque-adult-cat'),
    name: 'Hạt Croque Adult Cat Cho Mèo Gói 500g + 100g',
    shortDesc: 'Hạt khô cho mèo trưởng thành, sản xuất tại Thổ Nhĩ Kỳ, gói 500g tặng thêm 100g. Hai vị: cá & gạo, gà & gạo. Theo ảnh giới thiệu sản phẩm: 30% đạm, 14% béo.',
    variants: [
      { label: 'Vị cá & gạo · 600g', grams: 600, price: 120000 },
      { label: 'Vị gà & gạo · 600g', grams: 600, price: 120000 }
    ]
  }),
  dry({
    code: 'dp-137', sku: 'WHK-ADULT-400', species: 'meo', image: IMG('whiskas-adult-ca-bien'),
    name: 'Hạt Whiskas Adult 1+ Vị Cá Biển 400g',
    shortDesc: 'Hạt khô cho mèo trưởng thành từ 1 tuổi, vị cá biển, gói 400g.',
    variants: [{ label: 'Gói 400g', grams: 400, price: 40000 }]
  }),
  dry({
    code: 'dp-138', inStrip: true, sku: 'RC-INDOOR27-400', species: 'meo', image: IMG('royal-canin-indoor-27'),
    name: 'Hạt Royal Canin Indoor 27 Cho Mèo Trưởng Thành 400g',
    shortDesc: 'Hạt khô cho mèo trưởng thành sống trong nhà, ít vận động. Hãng ghi hỗ trợ giảm mùi phân, cỡ hạt phù hợp mèo trưởng thành.',
    variants: [{ label: 'Gói 400g', grams: 400, price: 140000 }]
  }),
  dry({
    code: 'dp-139', sku: 'RC-FIT32-400', species: 'meo', image: IMG('royal-canin-fit-32'),
    name: 'Hạt Royal Canin Regular Fit 32 Cho Mèo Trưởng Thành 400g',
    shortDesc: 'Hạt khô cho mèo trưởng thành có ra ngoài, vận động vừa phải. Hãng ghi dinh dưỡng cân đối, cỡ hạt phù hợp mèo trưởng thành.',
    variants: [{ label: 'Gói 400g', grams: 400, price: 135000 }]
  }),
  dry({
    code: 'dp-140', sku: 'CATSON-5000', species: 'meo', image: IMG('cats-on-1004'),
    name: "Hạt Cat's On Cho Mèo Mọi Lứa Tuổi Bao 5kg",
    shortDesc: "Hạt khô Cat's On của Hàn Quốc cho mèo mọi lứa tuổi, bao lớn có quai xách.",
    variants: [{ label: 'Bao 5kg', grams: 5000, price: 325000 }]
  }),
  dry({
    code: 'dp-141', sku: 'HARIM-CAT-450', species: 'meo', image: IMG('harim-hat-meo'),
    name: 'Hạt Harim Pet Food Cho Mèo Hũ 450g',
    shortDesc: 'Hạt khô cho mèo thương hiệu Harim (Hàn Quốc), đựng trong hũ nhựa có nắp vặn, 450g.',
    variants: [{ label: 'Hũ 450g', grams: 450, price: 50000 }]
  }),

  // ---------- Pate lon, túi, khay (xếp vào danh mục "Pate nấu chậm") ----------
  wet({
    code: 'dp-142', sku: 'MONGE-FRESH-100', species: 'cho', image: IMG('monge-fresh'),
    name: 'Pate Monge Fresh & Fruit Cho Chó Khay 100g',
    shortDesc: 'Pate miếng cho chó của Monge (Ý), khay 100g. Cửa hàng có dòng Fresh (vịt, cá ngừ, heo…) và dòng Fruit có thêm trái cây. Ghi vị muốn lấy ở ô ghi chú khi đặt hàng.',
    variants: [{ label: 'Khay 100g', grams: 100, price: 32000 }]
  }),
  wet({
    code: 'dp-143', sku: 'SNAPPY-CHICKEN', species: 'meo', image: IMG('snappy-tom'),
    name: 'Pate Snappy Tom Chicken Feast Cho Mèo Lon',
    shortDesc: 'Pate lon cho mèo vị gà, không ngũ cốc (grain free), có omega 3, bổ sung vitamin và khoáng chất.',
    variants: [{ label: 'Lon vị gà', grams: null, price: 35000 }]
  }),
  wet({
    code: 'dp-144', sku: 'OSTECH-400', species: 'meo', image: IMG('ostech-lon'),
    name: 'Pate Ostech Cho Mèo Lon 400g',
    shortDesc: 'Pate lon cho mèo của Ostech (Thái Lan), cá ngừ trong thạch. Cửa hàng có ba vị.',
    variants: flavours(['Cá ngừ & cá bào', 'Cá ngừ', 'Cá ngừ & tôm'], ' · 400g', 40000)
  }),
  wet({
    code: 'dp-145', inStrip: true, sku: 'GIMCAT-SHINY-70', species: 'meo', image: IMG('gimcat-shinycat'),
    name: 'Pate GimCat ShinyCat In Jelly Cho Mèo Lon 70g',
    shortDesc: 'Pate thạch cho mèo của GimCat (Đức), lon nhỏ 70g dùng hết trong một bữa.',
    variants: flavours(['Cá ngừ & tôm', 'Cá ngừ & cỏ mèo', 'Gà & cỏ mèo'], ' · 70g', 28000)
  }),
  wet({
    code: 'dp-146', sku: 'HUG-PREMIUM-120', species: 'cho', image: IMG('hug-premium'),
    name: 'Pate Hug Premium Cho Chó Túi 120g',
    shortDesc: 'Pate túi cho chó, có thịt thật, khẩu phần cân đối (complete & balance meal). Túi 120g.',
    variants: flavours(['Cừu & rau củ', 'Gà & bí đỏ', 'Gà & khoai lang', 'Cừu'], ' · 120g', 18000)
  }),

  // ---------- Bánh thưởng ----------
  treat('banh-thuong', {
    code: 'dp-147', inStrip: true, sku: 'BOWWOW-CHEESE-100', species: 'cho', image: IMG('bowwow-pho-mai-vien'),
    name: 'Phô Mai Viên Bowwow Cheddar Cho Chó 100g',
    shortDesc: 'Bánh thưởng phô mai cheddar viên nhỏ cho chó của Bowwow (Hàn Quốc), túi 100g.',
    variants: [{ label: 'Túi 100g', grams: 100, price: 75000 }]
  }),
  treat('banh-thuong', {
    code: 'dp-148', sku: 'BOWWOW-DUCK-70', species: 'cho', image: IMG('bowwow-vit-say'),
    name: 'Ức Vịt Sấy Kiểu Singapore Bowwow Cho Chó 70g',
    shortDesc: 'Thịt ức vịt sấy dạng miếng cho chó của Bowwow, túi 70g.',
    variants: [{ label: 'Túi 70g', grams: 70, price: 65000 }]
  }),
  treat('banh-thuong', {
    code: 'dp-149', sku: 'BOWWOW-PROTEIN-140', species: 'cho', image: IMG('bowwow-protein-ball'),
    name: 'Thịt Viên Đút Lò Bowwow Protein Ball Vị Cá Hồi 140g',
    shortDesc: 'Viên thịt nướng lò (oven baked) vị cá hồi cho chó của Bowwow, túi 140g.',
    variants: [{ label: 'Túi 140g', grams: 140, price: 85000 }]
  }),
  treat('banh-thuong', {
    code: 'dp-150', sku: 'MEOWOW-SAUSAGE-70', species: 'meo', image: IMG('meowow-xuc-xich'),
    name: 'Xúc Xích Phô Mai Mozzarella & Taurine Meowow Cho Mèo 70g',
    shortDesc: 'Xúc xích nhỏ cho mèo của Meowow (Hàn Quốc), có phô mai mozzarella và taurine, túi 70g.',
    variants: [{ label: 'Túi 70g', grams: 70, price: 65000 }]
  }),
  treat('banh-thuong', {
    code: 'dp-151', sku: 'YAHO-DOG-JAR', species: 'cho', image: IMG('yaho-banh-cho'),
    name: 'Bánh Thưởng Yaho Cho Chó Hũ',
    shortDesc: 'Bánh thưởng cho chó của Yaho, đựng trong hũ nhựa. Có loại bánh bao hấp nhỏ vị bò (Small Steamed-Bun) và loại snack thịt bò.',
    variants: [
      { label: 'Bánh bao hấp nhỏ vị bò · hũ', grams: null, price: 65000 },
      { label: 'Snack thịt bò · hũ', grams: null, price: 65000 }
    ]
  }),

  // ---------- Súp thưởng ----------
  treat('sup-thuong', {
    code: 'dp-152', inStrip: true, sku: 'MEOWOW-CHUPA-4', species: 'meo', image: IMG('meowow-chupa-creamy'),
    name: 'Súp Thưởng Meowow Chupa Creamy Cho Mèo',
    shortDesc: 'Súp thưởng dạng kem cho mèo của Meowow, thanh 14g, gói 4 thanh. Ghi vị muốn lấy ở ô ghi chú khi đặt hàng.',
    variants: [{ label: 'Gói 4 thanh × 14g', grams: 56, price: 40000 }]
  }),
  treat('sup-thuong', {
    code: 'dp-153', sku: 'MUMARGIN-40', species: 'meo', image: IMG('mumargin-xot'),
    name: 'Xốt Thịt Thật Mumargin Cho Mèo Túi 40 Thanh',
    shortDesc: 'Súp thưởng dạng xốt thịt thật cho mèo của Meowow Mumargin (Hàn Quốc), túi lớn 40 thanh.',
    variants: flavours(['Cá hồi', 'Thịt gà'], ' · túi 40 thanh', 250000)
  }),

  // ---------- Nệm, nhà & chuồng ----------
  gear('nem-nha', {
    code: 'dp-154', sku: 'NEM-SOFA', species: 'chung', image: IMG('nem-sofa'),
    name: 'Nệm Sofa Vải Bố Cho Chó Mèo',
    shortDesc: 'Nệm dáng sofa có thành tựa, vải bố màu xanh navy, có gối lót bên trong.',
    variants: [{ label: 'Xanh navy', grams: null, price: 250000 }]
  }),
  gear('nem-nha', {
    code: 'dp-155', sku: 'NEM-HOA', species: 'chung', image: IMG('nem-hoa'),
    name: 'Nệm Chữ Nhật Họa Tiết Hoa Cho Chó Mèo',
    shortDesc: 'Nệm chữ nhật viền hồng, vải họa tiết hoa nền xanh, đệm lót có thể lấy ra. Có cỡ nhỏ và cỡ lớn.',
    variants: [
      { label: 'Cỡ nhỏ', grams: null, price: 180000 },
      { label: 'Cỡ lớn', grams: null, price: 250000 }
    ]
  }),
  gear('nem-nha', {
    code: 'dp-156', sku: 'NEM-LUCGIAC', species: 'chung', image: IMG('nem-luc-giac'),
    name: 'Ổ Nệm Lục Giác Cho Chó Mèo',
    shortDesc: 'Ổ nệm hình lục giác thành cao, nằm cuộn tròn được. Có ba màu.',
    variants: [
      { label: 'Xanh navy', grams: null, price: 200000 },
      { label: 'Xám', grams: null, price: 200000 },
      { label: 'Đỏ', grams: null, price: 200000 }
    ]
  }),
  gear('nem-nha', {
    code: 'dp-157', sku: 'DEM-LOT', species: 'chung', image: IMG('dem-lot'),
    name: 'Đệm Lót Mỏng Họa Tiết Cho Chó Mèo',
    shortDesc: 'Đệm lót mỏng có viền, trải sàn hoặc lót chuồng. Có hai mẫu vải.',
    variants: [
      { label: 'Mẫu hoa văn xanh', grams: null, price: 120000 },
      { label: 'Mẫu hoa hồng trắng', grams: null, price: 120000 }
    ]
  }),

  // ---------- Bàn cào móng ----------
  gear('cao-mong', {
    code: 'dp-158', inStrip: true, sku: 'CAY-MEO-ONG', species: 'meo', image: IMG('cay-meo-ong'),
    name: 'Cây Cào Móng Hình Hoa Có Ống Ngủ Cho Mèo',
    shortDesc: 'Cây cho mèo nhiều tầng hình bông hoa, trụ cào móng bằng dây thừng, trên cùng có ống ngủ và chuột đồ chơi treo.',
    variants: [{ label: 'Như ảnh', grams: null, price: 650000 }]
  }),
  gear('cao-mong', {
    code: 'dp-159', sku: 'CAY-MEO-HOA', species: 'meo', image: IMG('cay-meo-hoa'),
    name: 'Trụ Cào Móng Hai Tầng Hình Hoa Kèm Bàn Cào',
    shortDesc: 'Trụ cào móng hai tầng hình bông hoa, đế là bàn cào móng, có banh treo và lò xo đồ chơi.',
    variants: [{ label: 'Như ảnh', grams: null, price: 450000 }]
  }),
  gear('cao-mong', {
    code: 'dp-160', sku: 'TRU-CAO-NAU', species: 'meo', image: IMG('tru-cao-nau'),
    name: 'Trụ Cào Móng Hai Tầng Lông Nâu Cho Mèo',
    shortDesc: 'Trụ cào móng nhỏ hai tầng, bọc lông nâu, trụ quấn dây thừng, có chuột đồ chơi treo.',
    variants: [{ label: 'Như ảnh', grams: null, price: 280000 }]
  }),

  // ---------- Bát & bình nước ----------
  gear('bat-binh', {
    code: 'dp-161', sku: 'BAT-INOX-ECH', species: 'chung', image: IMG('bat-inox-ech'),
    name: 'Bát Inox Đế Nhựa Hình Ếch Cho Chó Mèo',
    shortDesc: 'Bát inox lắp trong đế nhựa hình chú ếch, tháo ra rửa được. Có bốn màu đế.',
    variants: [
      { label: 'Vàng', grams: null, price: 45000 },
      { label: 'Xanh ngọc', grams: null, price: 45000 },
      { label: 'Xanh dương', grams: null, price: 45000 },
      { label: 'Tím', grams: null, price: 45000 }
    ]
  }),
  gear('bat-binh', {
    code: 'dp-162', sku: 'BAT-DOI-XUONG', species: 'chung', image: IMG('bat-doi-xuong'),
    name: 'Bát Đôi Hình Khúc Xương Kèm Chỗ Gắn Bình Nước',
    shortDesc: 'Bát nhựa hai ngăn hình khúc xương, một ngăn đựng thức ăn, một ngăn gắn bình nước úp ngược để tự chảy. Có bốn màu.',
    variants: [
      { label: 'Vàng', grams: null, price: 60000 },
      { label: 'Xanh dương', grams: null, price: 60000 },
      { label: 'Tím', grams: null, price: 60000 },
      { label: 'Xanh ngọc', grams: null, price: 60000 }
    ]
  }),
  gear('bat-binh', {
    code: 'dp-163', inStrip: true, sku: 'BAT-BINH-TD1', species: 'chung', image: IMG('bat-binh-tu-dong-1'),
    name: 'Bộ Bát Ăn Kèm Bình Nước Tự Động Đế Xanh',
    shortDesc: 'Bộ đế xanh gồm một bát ăn và một khay nước có bình úp ngược tự châm nước, khay có lưới lọc.',
    variants: [{ label: 'Như ảnh', grams: null, price: 160000 }]
  }),
  gear('bat-binh', {
    code: 'dp-164', sku: 'BAT-BINH-TD2', species: 'chung', image: IMG('bat-binh-tu-dong-2'),
    name: 'Bộ Hai Bát Inox Kèm Bình Nước Tự Động',
    shortDesc: 'Bộ gồm hai bát inox hai bên và khay nước ở giữa có bình cầu trong suốt tự châm nước.',
    variants: [{ label: 'Như ảnh', grams: null, price: 220000 }]
  }),
  gear('bat-binh', {
    code: 'dp-165', sku: 'THUNG-THUC-AN', species: 'chung', image: IMG('thung-thuc-an'),
    name: 'Thùng Đựng Thức Ăn Có Nắp Kèm Muỗng Xúc',
    shortDesc: 'Thùng nhựa có nắp đậy để đựng hạt cho chó mèo, kèm muỗng xúc.',
    variants: [{ label: 'Như ảnh', grams: null, price: 180000 }]
  }),

  // ---------- Khay, tã & túi vệ sinh ----------
  gear('khay-ta', {
    code: 'dp-166', sku: 'NVS-CUA-TREN', species: 'meo', image: IMG('nha-ve-sinh-cua-tren'),
    name: 'Nhà Vệ Sinh Cho Mèo Cửa Trên Và Cửa Hông',
    shortDesc: 'Nhà vệ sinh kín cho mèo, mèo vào từ lỗ trên nắp hoặc cửa hông, nắp có lỗ giúp rũ cát ở chân.',
    variants: [{ label: 'Vàng - xanh', grams: null, price: 350000 }]
  }),
  gear('khay-ta', {
    code: 'dp-167', sku: 'NVS-NGAN-KEO', species: 'meo', image: IMG('nha-ve-sinh-ngan-keo'),
    name: 'Nhà Vệ Sinh Cho Mèo Có Ngăn Kéo',
    shortDesc: 'Nhà vệ sinh kín cho mèo có cửa trước, lỗ trên nắp và ngăn kéo bên dưới để dọn cát, kèm xẻng.',
    variants: [{ label: 'Trắng - đen', grams: null, price: 450000 }]
  }),
  gear('khay-ta', {
    code: 'dp-168', sku: 'KHAY-TUAN-LOC', species: 'meo', image: IMG('khay-ve-sinh-tuan-loc'),
    name: 'Khay Vệ Sinh Mèo Tai Tuần Lộc Kèm Xẻng',
    shortDesc: 'Khay vệ sinh mở, thành cao, trang trí sừng tuần lộc, có tấm lưới rũ cát và xẻng cài bên hông. Có ba màu.',
    variants: [
      { label: 'Hồng', grams: null, price: 150000 },
      { label: 'Xanh dương', grams: null, price: 150000 },
      { label: 'Xanh lá', grams: null, price: 150000 }
    ]
  }),

  // ---------- Tắm & vệ sinh ----------
  gear('cham-soc', {
    code: 'dp-169', sku: 'DIVA-260', species: 'cho', image: IMG('sua-tam-diva'),
    name: 'Sữa Tắm Diva Cho Chó 260ml',
    shortDesc: 'Sữa tắm kèm dầu xả cho chó, công thức thú y, sản xuất tại Thái Lan. Diva Pink dùng cho mọi dòng chó; Diva vàng (Formula 4) là loại dưỡng ẩm.',
    firstFeeding: 'Làm ướt lông, thoa sữa tắm, xoa đều rồi xả sạch. Tránh để dính vào mắt.',
    variants: [
      { label: 'Diva Pink 260ml', grams: null, price: 180000 },
      { label: 'Diva vàng Formula 4 260ml', grams: null, price: 180000 }
    ]
  }),
  gear('cham-soc', {
    code: 'dp-170', sku: 'PKW-TONG-DO', species: 'chung', image: IMG('tong-do-pakeway'),
    name: 'Tông Đơ Cạo Lông Pakeway Giảm Tiếng Ồn',
    shortDesc: 'Tông đơ nhỏ để cạo lông chân, lông bàn chân cho chó mèo, lưỡi gốm và thép không gỉ, chạy êm, sạc qua cổng USB. Kèm cọ vệ sinh và lọ dầu.',
    variants: [{ label: 'Như ảnh', grams: null, price: 250000 }]
  }),
  gear('cham-soc', {
    code: 'dp-171', sku: 'PKW-T10', species: 'chung', image: IMG('luoc-pakeway-t10'),
    name: 'Lược Gỡ Rối Pakeway T10',
    shortDesc: 'Lược gỡ rối và lấy lông rụng cho chó mèo, răng hai mặt, tay cầm cam.',
    variants: [{ label: 'Như ảnh', grams: null, price: 95000 }]
  }),
  gear('cham-soc', {
    code: 'dp-172', sku: 'MAY-SAY-LONG', species: 'chung', image: IMG('may-say-long'),
    name: 'Máy Sấy Lông Chó Mèo Có Ống Thổi',
    shortDesc: 'Máy sấy lông đặt sàn có ống thổi mềm, màn hình hiển thị và núm chỉnh, dùng cho cả chó lông dày.',
    variants: [{ label: 'Như ảnh', grams: null, price: 1690000 }]
  }),

  // ---------- Đồ chơi ----------
  gear('do-choi', {
    code: 'dp-173', sku: 'PKW-CAN-CAU', species: 'meo', image: IMG('can-cau-pakeway'),
    name: 'Cần Câu Mèo Lông Vũ Pakeway Rút Gọn',
    shortDesc: 'Cần câu đồ chơi cho mèo, thân rút gọn được, đầu gắn lông vũ.',
    variants: [{ label: 'Như ảnh', grams: null, price: 99000 }]
  }),
  gear('do-choi', {
    code: 'dp-174', sku: 'YAHO-CATNIP', species: 'meo', image: IMG('co-meo-yaho'),
    name: 'Cỏ Mèo Catnip Yaho Hũ',
    shortDesc: 'Cỏ mèo (catnip) khô của Yaho, đựng trong hũ. Rắc lên đồ chơi hoặc bàn cào để mèo chú ý.',
    variants: [{ label: 'Hũ', grams: null, price: 45000 }]
  }),

  // ---------- Quần áo ----------
  gear('quan-ao', {
    code: 'dp-175', sku: 'AO-LIEN-QUAN-DO', species: 'cho', image: IMG('ao-lien-quan-do'),
    name: 'Áo Liền Quần Nỉ Đỏ Brany Dog',
    shortDesc: 'Bộ liền quần bốn chân bằng nỉ màu đỏ, in hình cún, bo tay và cổ.', firstFeeding: ASK_SIZE,
    variants: [{ label: 'Như ảnh', grams: null, price: 150000 }]
  }),
  gear('quan-ao', {
    code: 'dp-176', sku: 'AO-NGOI-SAO', species: 'chung', image: IMG('ao-ngoi-sao'),
    name: 'Áo Thun Ba Lỗ In Ngôi Sao Cho Chó Mèo',
    shortDesc: 'Áo thun không tay màu xám, viền xanh navy, in ngôi sao.', firstFeeding: ASK_SIZE,
    variants: [{ label: 'Như ảnh', grams: null, price: 90000 }]
  }),
  gear('quan-ao', {
    code: 'dp-177', sku: 'AO-HOODIE-64', species: 'chung', image: IMG('ao-hoodie-64'),
    name: 'Áo Hoodie Số 64 Lót Lông Cho Chó Mèo',
    shortDesc: 'Áo hoodie nỉ màu xám in số 64, mũ lót lông.', firstFeeding: ASK_SIZE,
    variants: [{ label: 'Như ảnh', grams: null, price: 140000 }]
  }),
  gear('quan-ao', {
    code: 'dp-178', sku: 'AO-HOODIE-CARO', species: 'cho', image: IMG('ao-hoodie-caro'),
    name: 'Áo Hoodie Mũ Caro Bow-Wow Cho Chó',
    shortDesc: 'Áo nỉ xám có mũ và quần sau vải caro cam, in chữ Bow-Wow.', firstFeeding: ASK_SIZE,
    variants: [{ label: 'Như ảnh', grams: null, price: 150000 }]
  }),
  gear('quan-ao', {
    code: 'dp-179', sku: 'AO-NI-CUN', species: 'chung', image: IMG('ao-ni-cun'),
    name: 'Áo Nỉ In Hình Cún Cầm Hoa',
    shortDesc: 'Áo nỉ tay ngắn màu xám, in hình chú cún cầm bông hồng.', firstFeeding: ASK_SIZE,
    variants: [{ label: 'Như ảnh', grams: null, price: 120000 }]
  }),
  gear('quan-ao', {
    code: 'dp-180', sku: 'AO-HOODIE-KHUNG-LONG', species: 'chung', image: IMG('ao-hoodie-khung-long'),
    name: 'Áo Hoodie Đỏ In Khủng Long Great Day',
    shortDesc: 'Áo hoodie thun màu đỏ, viền xanh ngọc, in khủng long đạp xe và chữ Great Day.', firstFeeding: ASK_SIZE,
    variants: [{ label: 'Như ảnh', grams: null, price: 120000 }]
  }),
  gear('quan-ao', {
    code: 'dp-181', sku: 'AO-LONG-KHOA-KEO', species: 'chung', image: IMG('ao-long-khoa-keo'),
    name: 'Áo Lông Khóa Kéo PiPi Dog',
    shortDesc: 'Áo lông mềm màu xanh xám, khóa kéo phía trước, có túi nhỏ.', firstFeeding: ASK_SIZE,
    variants: [{ label: 'Như ảnh', grams: null, price: 160000 }]
  })
];
