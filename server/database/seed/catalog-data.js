/**
 * Dữ liệu gốc 100 món DOCA PET dùng để nạp vào MySQL (npm run db:seed).
 * Tách ra từ public/js/products.js bản trước khi có backend. Sau khi seed,
 * nguồn dữ liệu chính thức là cơ sở dữ liệu, sửa qua trang quản trị.
 */
'use strict';


// Kho ảnh Unsplash đã kiểm tra truy cập hợp lệ, phân nhóm theo chủ đề để gán sát nội dung món
var PHOTO_POOL = {
  dogMeal: [
    'https://images.unsplash.com/photo-1601758228006-964e41e5e8eb?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1714068691210-073dc52c6c1d?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1591946559594-8c6d3b7391eb?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1697422836692-043e0fee1fd5?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1676193866128-03a926df76ef?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1764249453891-84799ed79e9e?auto=format&fit=crop&w=720&q=80'
  ],
  dogLife: [
    'https://images.unsplash.com/photo-1560574544-70d9fb52e733?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1548708812-612ab9d26c9a?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1758920580922-642774db170c?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1589965716319-4a041b58fa8a?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1583512603805-3cc6b41f3edb?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1591769225440-811ad7d6eab3?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1568640347023-a616a30bc3bd?auto=format&fit=crop&w=720&q=80'
  ],
  catMeal: [
    'https://images.unsplash.com/photo-1571151596869-2663a84c1e41?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1787295145690-4ef1e08db667?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1765603732941-1a839b7f1d44?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1781497181976-6670e358172d?auto=format&fit=crop&w=720&q=80'
  ],
  catLife: [
    'https://images.unsplash.com/photo-1791779100700-8b10605f86b0?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1669829691054-4d472d535a6e?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1676339699732-64ac6da64b32?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1759564795768-4d6b43846406?auto=format&fit=crop&w=720&q=80'
  ],
  ingredients: [
    'https://images.unsplash.com/photo-1570894324072-eb0c7558ee6e?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1788096787023-6468b123642c?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1578424105824-3868be58dc8d?auto=format&fit=crop&w=720&q=80',
    'https://images.unsplash.com/photo-1601758177266-bc599de87707?auto=format&fit=crop&w=720&q=80'
  ]
};

// ===== Ảnh theo NGUYÊN LIỆU CHÍNH của từng món (đã xem từng ảnh để chắc đúng nội dung) =====
// Mỗi nhóm có 1–4 ảnh; các món cùng nguyên liệu sẽ xoay vòng giữa các ảnh trong nhóm.
var INGREDIENT_PHOTOS = {
  chicken: ['1633096013004-e2cb4023b560', '1759493321741-883fbf9f433c', '1587593810167-a84920ea0781', '1672787153652-b3b9d92f3e8c'],
  turkey: ['1763689454945-4b0f3b151969', '1732576232480-860a36c36d1d'],
  beef: ['1613454320437-0c228c8b1723', '1602470521006-59ab77068b0d', '1783632666647-8ef115891f69'],
  redmeat: ['1602470520998-f4a52199a3d6', '1600180786608-28d06391d25c', '1628543108325-1c27cd7246b3', '1602470521006-aaea8b2fcc36'],
  pork: ['1623047437095-27418540c288', '1628268909376-e8c44bb3153f', '1768528355780-a06f80911c1a'],
  duck: ['1580554530778-ca36943938b2'],
  quail: ['1641070260526-6b91c010b6d6', '1457301547464-91995555cd25'],
  broth: ['1625535608282-8f181a38f9e7'],
  salmon: ['1641898378335-246c542f01f9', '1499125562588-29fb8a56b5d5', '1756361946762-37ee4040f03d', '1763062550082-2c9f94096abb'],
  tuna: ['1772155657429-bf1f7d64934b'],
  mackerel: ['1567087978459-8a8eeac7bc75', '1554071407-1fb7259a9118'],
  scad: ['1547108509-6cac880a4d82'],
  sardine: ['1633442496335-af4d20202da3', '1560174122-cac0c0bdacc6'],
  anchovy: ['1762710526517-8393c1222a78'],
  whitefish: ['1773739685848-a46fb41ae4f0', '1633244092661-4519a1ffc67e'],
  driedfish: ['1572420963886-7850f1af053e', '1578428153977-6b309954a1e2'],
  shrimp: ['1565680018434-b513d5e5fd47', '1548587468-971ebe4c8c3b', '1578069744397-2f3942a02a7b'],
  crab: ['1511543865714-5a5a5ce51a94'],
  scallop: ['1767584949756-36f36d043a6c'],
  squid: ['1762508338570-bfbbac03bec4'],
  egg: ['1769509224524-fe7cd4b3be56', '1781677597125-99dea3432786'],
  pumpkin: ['1539191407435-ab0d5a3d0cb0', '1533924049770-7c32435557c5', '1548357211-246868ef6b26'],
  sweetpotato: ['1744659749700-c4213f840355', '1570723735746-c9bd51bd7c40'],
  purplepotato: ['1755636475526-4e5cbf65008e'],
  oats: ['1722882270575-f437c338a4de', '1510776478953-fa4dc5de04ca', '1790676725483-6226cb102a84'],
  dogbiscuit: ['1568640347023-a616a30bc3bd', '1691371388764-963a36574ad2'],
  bananapeanut: ['1756457144649-51b00c269554'],
  blueberry: ['1484119117138-9aa37d8eec2a'],
  carrot: ['1567137827022-fbe18eff7275']
};

// Từ khóa trong tên món → nhóm ảnh. Nguyên liệu xuất hiện SỚM NHẤT trong tên được chọn;
// nếu hai từ khóa bắt đầu cùng chỗ (vd "gà tây" và "gà") thì từ dài hơn thắng.
// Chưa có ảnh tốt cho gan, thỏ, táo: các món đó dùng nguyên liệu kế tiếp trong tên.
var NAME_KEYWORDS = [
  ['gà tây', 'turkey'], ['gà', 'chicken'],
  ['xương ống bò', 'broth'], ['nước dùng xương', 'broth'], ['bò', 'beef'],
  ['bê', 'redmeat'], ['cừu', 'redmeat'], ['thịt dê', 'redmeat'], ['thịt nai', 'redmeat'],
  ['heo', 'pork'], ['vịt', 'duck'], ['chim cút', 'quail'],
  ['cá hồi', 'salmon'], ['cá ngừ', 'tuna'], ['cá thu', 'mackerel'], ['cá nục', 'scad'],
  ['cá trích', 'sardine'], ['cá mòi', 'sardine'], ['cá cơm', 'anchovy'], ['cá bào', 'driedfish'],
  ['cá tuyết', 'whitefish'], ['cá trắng', 'whitefish'], ['cá basa', 'whitefish'],
  ['tôm', 'shrimp'], ['cua', 'crab'], ['sò điệp', 'scallop'], ['mực', 'squid'],
  ['lòng đỏ trứng', 'egg'],
  ['bí đỏ', 'pumpkin'], ['khoai lang tím', 'purplepotato'], ['khoai lang', 'sweetpotato'],
  ['yến mạch', 'oats'], ['lúa mạch', 'oats'],
  ['việt quất', 'blueberry'], ['chuối', 'bananapeanut'], ['cà rốt', 'carrot']
];

// Món cần chỉ định riêng vì nguyên liệu đầu tiên trong tên không tả đúng sản phẩm
var IMAGE_OVERRIDES = {
  'PAT-M15': 'purplepotato', // Thịt thỏ (chưa có ảnh) + khoai lang tím
  'HAT-U04': 'driedfish',    // Cá cơm sấy giòn nguyên con
  'BAN-C01': 'dogbiscuit'    // Bánh quy hình xương
};

var ingredientUseCount = {};

function unsplashUrl(photoId) {
  return 'https://images.unsplash.com/photo-' + photoId + '?auto=format&fit=crop&w=720&q=80';
}

function findIngredientKey(name, sku) {
  if (IMAGE_OVERRIDES[sku]) return IMAGE_OVERRIDES[sku];
  var lower = name.toLowerCase();
  var best = null;
  for (var i = 0; i < NAME_KEYWORDS.length; i += 1) {
    var word = NAME_KEYWORDS[i][0];
    var pos = lower.indexOf(word);
    if (pos === -1) continue;
    if (!best || pos < best.pos || (pos === best.pos && word.length > best.word.length)) {
      best = { pos: pos, word: word, key: NAME_KEYWORDS[i][1] };
    }
  }
  return best ? best.key : null;
}

// Trả về ảnh nguyên liệu, hoặc null để dùng ảnh chung theo dòng món
function pickIngredientImage(name, sku) {
  var key = findIngredientKey(name, sku);
  var list = key && INGREDIENT_PHOTOS[key];
  if (!list) return null;
  var n = ingredientUseCount[key] || 0;
  ingredientUseCount[key] = n + 1;
  return unsplashUrl(list[n % list.length]);
}

// Ảnh SVG dự phòng nội bộ theo dòng món trong thư mục assets/fallback/
var FALLBACK_BY_CATEGORY = {
  'pate': 'assets/fallback/pate.svg',
  'hat-say': 'assets/fallback/hat-say.svg',
  'sup-thuong': 'assets/fallback/sup-thuong.svg',
  'banh-thuong': 'assets/fallback/banh-thuong.svg'
};

var LABELS = {
  species: {
    cho: 'Cho Chó',
    meo: 'Cho Mèo',
    chung: 'Chó & Mèo'
  },
  category: {
    'pate': 'Pate nấu chậm',
    'hat-say': 'Hạt sấy lạnh',
    'sup-thuong': 'Súp thưởng',
    'banh-thuong': 'Bánh thưởng'
  },
  needs: {
    'ken-an': 'Bé kén ăn',
    'luoi-uong-nuoc': 'Mèo lười uống nước',
    'tieu-hoa': 'Tiêu hóa nhạy cảm',
    'long-da': 'Lông da xỉn màu'
  }
};

// Thông tin bảo quản thực tế theo từng dòng món sau khi mở bao bì
var STORAGE_TEMPLATES = {
  'pate': {
    badge: 'Ngăn mát 4 ngày · Đông 60 ngày',
    detail: 'Chưa mở nắp để ngăn mát 2–4°C được 14 ngày hoặc cấp đông -18°C trong 60 ngày. Sau khi mở hộp/túi, đậy nắp kín để ngăn mát và dùng hết trong 3–4 ngày; phần dư nên chia khay nhỏ cấp đông ngay từ ngày đầu.',
    firstFeeding: 'Ngày 1–2 trộn 25% pate mới với 75% đồ ăn cũ, tăng dần lên 50% và 75% trong 5–7 ngày để bụng bé không bị sốc. Có thể ngâm bát pate vào nước ấm 45°C khoảng 2 phút cho dậy mùi trước khi dọn ra đĩa.'
  },
  'hat-say': {
    badge: 'Túi zip kín 45 ngày · Không ẩm',
    detail: 'Miết kín miệng túi zip sau mỗi lần lấy hạt, đặt nơi khô thoáng tránh nắng trực tiếp và dùng hết trong 45 ngày. Không đổ lẫn hạt cũ còn dư với mẻ mới mở.',
    firstFeeding: 'Trộn dần từ 20–25% hạt mới vào khẩu phần cũ trong 5–7 ngày. Nếu bé răng yếu hoặc uống ít nước, ngâm hạt sấy lạnh với nước ấm 40°C trong 5 phút để hạt mềm và tơi thịt.'
  },
  'sup-thuong': {
    badge: 'Gói lẻ ăn trong ngày · Mát 48 giờ',
    detail: 'Gói nguyên chưa xé bảo quản nhiệt độ phòng mát mẻ. Một khi đã xé gói, phần chưa ăn hết cần kẹp kín để ngăn mát 2–4°C và dùng trong vòng 48 giờ, không để ngoài không khí quá 2 tiếng.',
    firstFeeding: 'Cho ăn trực tiếp từ thìa hoặc rưới lên mặt bữa chính. Với mèo ít uống nước, pha thêm 1–2 muỗng nước ấm vào súp để tăng lượng nước nạp mỗi ngày mà không gây ngán.'
  },
  'banh-thuong': {
    badge: 'Hũ/túi kín 60 ngày · Kèm gói hút ẩm',
    detail: 'Giữ nguyên gói hút ẩm thực phẩm trong túi, đậy kín ngay sau khi thưởng để bánh giữ độ giòn và không mốc trong 60 ngày (khí hậu ẩm nên cất ngăn mát nếu dùng chậm).',
    firstFeeding: 'Bánh thưởng chỉ nên chiếm tối đa 10% lượng calo trong ngày. Ngày đầu cho thử 1–2 miếng nhỏ vào buổi chiều để quan sát phân và độ hợp khẩu vị của bé trước khi dùng thường xuyên.'
  }
};

// Hàm tính giá 3 mức khối lượng rõ ràng (làm tròn về nghìn đồng)
function roundThousand(val) {
  return Math.round(val / 1000) * 1000;
}

function buildVariants(category, basePrice) {
  if (category === 'pate' || category === 'hat-say') {
    return [
      { label: '300g', grams: 300, price: roundThousand(basePrice) },
      { label: '1kg', grams: 1000, price: roundThousand(basePrice * 3.08) },
      { label: '3kg', grams: 3000, price: roundThousand(basePrice * 8.65) }
    ];
  }
  if (category === 'sup-thuong') {
    return [
      { label: '150g (3 gói)', grams: 150, price: roundThousand(basePrice) },
      { label: '300g (6 gói)', grams: 300, price: roundThousand(basePrice * 1.9) },
      { label: '1kg (20 gói)', grams: 1000, price: roundThousand(basePrice * 5.8) }
    ];
  }
  return [
    { label: '150g', grams: 150, price: roundThousand(basePrice) },
    { label: '300g', grams: 300, price: roundThousand(basePrice * 1.88) },
    { label: '1kg', grams: 1000, price: roundThousand(basePrice * 5.65) }
  ];
}

function pickImage(species, category, index, customPoolKey) {
  if (customPoolKey && PHOTO_POOL[customPoolKey]) {
    var customList = PHOTO_POOL[customPoolKey];
    return customList[index % customList.length];
  }
  if (category === 'pate') {
    if (species === 'meo') {
      return PHOTO_POOL.catMeal[index % PHOTO_POOL.catMeal.length];
    }
    if (species === 'cho') {
      return PHOTO_POOL.dogMeal[index % PHOTO_POOL.dogMeal.length];
    }
    return PHOTO_POOL.ingredients[index % PHOTO_POOL.ingredients.length];
  }
  if (category === 'hat-say') {
    var listHat = species === 'meo' ? PHOTO_POOL.catLife : PHOTO_POOL.dogMeal;
    return listHat[index % listHat.length];
  }
  if (category === 'sup-thuong') {
    var listSup = species === 'cho' ? PHOTO_POOL.dogLife : PHOTO_POOL.catMeal;
    return listSup[index % listSup.length];
  }
  // Bánh thưởng
  var listBanh = species === 'meo' ? PHOTO_POOL.catMeal : PHOTO_POOL.dogLife;
  return listBanh[index % listBanh.length];
}

/**
 * Danh sách rút gọn 100 món mẫu tiếng Việt:
 * [idNumber, sku, name, species, category, needs[], basePrice, mainIngredients, shortDesc, nutrition{p,f,fb,m,kcal}, options?]
 */
var RAW_CATALOG = [
  // ================= 1. PATE NẤU CHẬM (36 MÓN: 1–36) =================
  // 16 món cho Chó
  [1, 'PAT-C01', 'Pate Gà Tây Bí Đỏ Nấu Chậm', 'cho', 'pate', ['tieu-hoa', 'ken-an'], 58000,
    'Ức gà tây 64%, bí đỏ mật hấp 20%, gan gà 7%, yến mạch cán, dầu cá hồi, vỏ hạt mã đề',
    'Thịt gà tây ít mỡ dễ tiêu, quyện bí đỏ ngọt tự nhiên cho chó hay sôi bụng hoặc kén hạt.',
    { p: '13.2%', f: '4.6%', fb: '1.3%', m: '75%', kcal: 122 }, { featured: true, strip: true, pool: 'dogMeal' }],

  [2, 'PAT-C02', 'Pate Bò Bằm Khoai Lang Mật', 'cho', 'pate', ['ken-an'], 64000,
    'Thịt bò nạc bằm 62%, khoai lang mật 22%, tim bò 8%, cải bó xôi, dầu hạt lanh',
    'Mùi thơm thịt bò ninh kỹ, thích hợp trộn cơm hoặc rưới lên hạt cho chó lười ăn.',
    { p: '14.0%', f: '5.5%', fb: '1.4%', m: '74%', kcal: 132 }],

  [3, 'PAT-C03', 'Pate Cá Hồi Cải Bó Xôi Dưỡng Lông', 'cho', 'pate', ['long-da', 'ken-an'], 72000,
    'Phi lê cá hồi 58%, cá trắng biển 14%, cải bó xôi 12%, bí ngòi, dầu nhuyễn thể',
    'Giàu Omega-3 tự nhiên từ cá hồi giúp giảm rụng lông theo mùa và bớt khô da.',
    { p: '13.8%', f: '6.1%', fb: '1.1%', m: '75%', kcal: 135 }, { pool: 'ingredients' }],

  [4, 'PAT-C04', 'Pate Vịt Đồng Hạt Sen Mát Gan', 'cho', 'pate', ['tieu-hoa', 'long-da'], 62000,
    'Thịt ức vịt rút xương 62%, hạt sen tươi 12%, bí xanh 14%, gan vịt 5%, cỏ linh lăng',
    'Đạm thịt vịt mát tính cho chó hay nổi mẩn đỏ, liếm chân hoặc nóng trong người.',
    { p: '12.9%', f: '5.2%', fb: '1.2%', m: '76%', kcal: 125 }],

  [5, 'PAT-C05', 'Pate Heo Nạc Cà Rốt Yến Mạch', 'cho', 'pate', ['tieu-hoa'], 54000,
    'Thịt thăn heo sạch 63%, cà rốt Đà Lạt 16%, yến mạch nấu nhừ 12%, tim heo 5%, men bia',
    'Công thức quen vị, đạm vừa phải cho chó bụng yếu hoặc đang tập ăn dặm.',
    { p: '12.6%', f: '4.4%', fb: '1.5%', m: '76%', kcal: 118 }],

  [6, 'PAT-C06', 'Pate Cá Thu Nhật Rong Biển Sạch', 'cho', 'pate', ['long-da'], 60000,
    'Cá thu phi lê bỏ xương 66%, khoai môn 16%, rong biển wakame 3%, bí đỏ, dầu dừa ép lạnh',
    'Vị cá biển tự nhiên kèm khoáng chất từ rong biển giúp lông bóng và mượt tay khi vuốt.',
    { p: '13.5%', f: '5.4%', fb: '1.0%', m: '75%', kcal: 128 }],

  [7, 'PAT-C07', 'Pate Gà Ta Nghệ Tươi Ấm Bụng', 'cho', 'pate', ['tieu-hoa'], 59000,
    'Thịt đùi gà ta 64%, bí đỏ 18%, khoai lang trắng 10%, tinh bột nghệ liều nhẹ 0.4%, rau mùi',
    'Hỗ trợ niêm mạc ruột ổn định cho chó hay đi phân lỏng vào sáng sớm.',
    { p: '13.0%', f: '4.9%', fb: '1.2%', m: '76%', kcal: 120 }],

  [8, 'PAT-C08', 'Pate Bê Non Đậu Hà Lan Hấp Chậm', 'cho', 'pate', ['ken-an', 'long-da'], 68000,
    'Thịt bê non 62%, đậu Hà Lan nghiền 14%, bí ngô 14%, gan bê 5%, dầu ô liu',
    'Thớ thịt mềm mịn, mùi thanh không hăng, hợp chó con và chó già răng yếu.',
    { p: '14.2%', f: '4.7%', fb: '1.6%', m: '75%', kcal: 127 }],

  [9, 'PAT-C09', 'Pate Thỏ Hầm Táo Xanh Ít Dị Ứng', 'cho', 'pate', ['tieu-hoa', 'long-da'], 75000,
    'Thịt thỏ nạc 65%, táo xanh bỏ hạt 12%, bí ngòi 13%, hạt chia, canxi vỏ trứng nghiền mịn',
    'Nguồn đạm mới ít gặp cho chó từng dị ứng đạm gà hoặc bò.',
    { p: '13.9%', f: '3.9%', fb: '1.5%', m: '76%', kcal: 116 }],

  [10, 'PAT-C10', 'Pate Cừu Non Khoai Môn Hạt Kê', 'cho', 'pate', ['long-da', 'tieu-hoa'], 76000,
    'Thịt vai cừu 60%, khoai môn 18%, hạt kê nấu nhừ 10%, cà rốt, dầu hạt lanh',
    'Béo nhẹ từ thịt cừu non giúp chó gầy mau có da có thịt mà không nặng bụng.',
    { p: '13.4%', f: '5.8%', fb: '1.4%', m: '74%', kcal: 134 }],

  [11, 'PAT-C11', 'Pate Tim Bò Bông Cải Xanh', 'cho', 'pate', ['ken-an'], 61000,
    'Tim bò sạch 42%, nạc vai bò 24%, bông cải xanh hấp 16%, khoai tây bỏ vỏ, nghệ vàng',
    'Hương vị đậm thịt đỏ tự nhiên, chuyên trị các bé kén ăn lâu năm.',
    { p: '14.5%', f: '5.1%', fb: '1.3%', m: '75%', kcal: 130 }],

  [12, 'PAT-C12', 'Pate Cá Ngừ Đại Dương Bí Đỏ', 'cho', 'pate', ['long-da', 'ken-an'], 63000,
    'Thịt cá ngừ vây vàng 65%, bí đỏ 18%, đậu lăng đỏ nấu nhừ 9%, dầu cá mòi',
    'Nhiều đạm sạch, không độn bột mì, thích hợp xoay vòng bữa tối cho chó trưởng thành.',
    { p: '14.1%', f: '4.5%', fb: '1.2%', m: '76%', kcal: 121 }],

  [13, 'PAT-C13', 'Pate Gà Ác Kỷ Tử Hồi Sức', 'cho', 'pate', ['ken-an', 'tieu-hoa'], 69000,
    'Thịt gà ác rút xương 66%, cháo gạo lứt nấu nhừ 15%, bí đỏ 12%, kỷ tử ninh mềm, gừng lát',
    'Dành cho chó mới ốm dậy, chó mẹ sau sinh hoặc chó lớn tuổi ăn ít.',
    { p: '13.7%', f: '4.3%', fb: '1.1%', m: '77%', kcal: 119 }],

  [14, 'PAT-C14', 'Pate Thịt Dê Non Đậu Xanh Bóc Vỏ', 'cho', 'pate', ['tieu-hoa'], 78000,
    'Thịt dê lọc gân 62%, đậu xanh bỏ vỏ 15%, bí đao 14%, gan dê 4%, men tiêu hóa tự nhiên',
    'Nguồn đạm lạ dễ hấp thu, giảm nguy cơ ngứa tai và đổ ghèn mắt.',
    { p: '13.6%', f: '4.8%', fb: '1.5%', m: '75%', kcal: 124 }],

  [15, 'PAT-C15', 'Pate Cá Trích Dầu Lanh Khoai Tây', 'cho', 'pate', ['long-da'], 65000,
    'Cá trích phi lê 64%, khoai tây hấp 18%, cà rốt 10%, dầu hạt lanh ép lạnh, thì là',
    'Cung cấp axit béo thiết yếu cho giống chó lông dài như Poodle, Golden, Samoyed.',
    { p: '13.1%', f: '5.9%', fb: '1.2%', m: '75%', kcal: 131 }],

  [16, 'PAT-C16', 'Pate Ức Gà Bầu Non Thanh Đạm', 'cho', 'pate', ['tieu-hoa'], 52000,
    'Ức gà sạch bỏ da 68%, bầu non 16%, cà rốt 10%, lòng trắng trứng, cỏ lúa mì',
    'Ít béo nhất trong các vị pate cho chó, phù hợp chó cần giữ cân hoặc nhẹ bụng.',
    { p: '13.8%', f: '2.9%', fb: '1.3%', m: '78%', kcal: 102 }],

  // 16 món cho Mèo
  [17, 'PAT-M01', 'Pate Cá Hồi Na Uy & Nước Hầm Xương', 'meo', 'pate', ['luoi-uong-nuoc', 'long-da'], 68000,
    'Cá hồi Na Uy 54%, ức gà 18%, nước hầm xương gà 18%, bí đỏ, taurine, dầu nhuyễn thể',
    'Kết cấu mềm mọng nhiều nước dùng giúp mèo nạp ẩm tự nhiên ngay trong bữa ăn.',
    { p: '13.4%', f: '5.2%', fb: '0.8%', m: '78%', kcal: 122 }, { featured: true, strip: true, pool: 'catMeal' }],

  [18, 'PAT-M02', 'Pate Cá Ngừ Trắng Vảy Cá Bào', 'meo', 'pate', ['ken-an', 'luoi-uong-nuoc'], 58000,
    'Cá ngừ trắng thăn lưng 64%, nước cốt gà hầm 22%, vảy cá bào Katsuobushi 2%, bí ngòi, taurine',
    'Mùi thơm tự nhiên của cá bào kích thích mèo kén ăn chịu liếm sạch đĩa.',
    { p: '14.2%', f: '3.6%', fb: '0.6%', m: '79%', kcal: 112 }],

  [19, 'PAT-M03', 'Pate Ức Gà Xé Nước Dùng Bí Đỏ', 'meo', 'pate', ['tieu-hoa', 'luoi-uong-nuoc'], 54000,
    'Ức gà xé sợi nhỏ 62%, nước hầm gà 22%, bí đỏ nghiền 10%, gan gà 4%, taurine',
    'Bữa ăn lành bụng giúp đẩy búi lông tự nhiên nhờ chất xơ mịn từ bí đỏ.',
    { p: '13.8%', f: '3.4%', fb: '1.1%', m: '79%', kcal: 108 }],

  [20, 'PAT-M04', 'Pate Chim Cút Ninh Nhừ Mềm Xương', 'meo', 'pate', ['ken-an', 'long-da'], 66000,
    'Thịt chim cút 66%, gan cút 6%, nước dùng xương cút 20%, lòng đỏ trứng gà ta, taurine',
    'Giàu đạm động vật và khoáng chất tự nhiên cho mèo con, mèo gầy cần bồi bổ.',
    { p: '14.6%', f: '5.5%', fb: '0.5%', m: '77%', kcal: 132 }],

  [21, 'PAT-M05', 'Pate Cá Thu Nhật Thạch Mềm Cấp Nước', 'meo', 'pate', ['luoi-uong-nuoc'], 59000,
    'Cá thu phi lê 60%, nước hầm cá 26%, rau câu agar tự nhiên 0.8%, cà rốt hấp, taurine',
    'Độ ẩm cao tới 80%, mèo liếm được nhiều nước hơn hẳn so với ăn hạt khô.',
    { p: '12.9%', f: '4.5%', fb: '0.7%', m: '80%', kcal: 110 }, { strip: true }],

  [22, 'PAT-M06', 'Pate Tôm Sú Thịt Trắng Ức Gà', 'meo', 'pate', ['ken-an', 'long-da'], 65000,
    'Thịt ức gà 44%, tôm sú bóc vỏ bỏ chỉ 24%, nước dùng tôm gà 22%, bí ngòi, taurine',
    'Vị ngọt thanh từ tôm tươi giúp đổi gió cho mèo đã chán vị cá thông thường.',
    { p: '14.0%', f: '3.5%', fb: '0.6%', m: '79%', kcal: 110 }],

  [23, 'PAT-M07', 'Pate Cá Tuyết Hấp Cỏ Mèo Bạc Hà', 'meo', 'pate', ['tieu-hoa', 'ken-an'], 70000,
    'Cá tuyết trắng 65%, nước dùng rau củ 22%, bí đỏ 8%, cỏ mèo catnip khô 0.3%, taurine',
    'Thịt cá tuyết trắng ít béo, dễ tiêu cho mèo dạ dày yếu hay nôn khan.',
    { p: '13.5%', f: '2.8%', fb: '0.9%', m: '80%', kcal: 102 }],

  [24, 'PAT-M08', 'Pate Gan Gà Phối Ức Vịt Dưỡng Sức', 'meo', 'pate', ['ken-an'], 57000,
    'Ức vịt 52%, gan gà sạch 14%, nước dùng vịt 22%, bí ngô, taurine, vỏ hạt mã đề',
    'Vị béo ngậy tự nhiên từ gan gà sạch giúp mèo kén ăn dễ bắt mùi ngay.',
    { p: '13.6%', f: '5.4%', fb: '0.8%', m: '77%', kcal: 126 }],

  [25, 'PAT-M09', 'Pate Cá Trích Dầu Nhuyễn Thể', 'meo', 'pate', ['long-da', 'luoi-uong-nuoc'], 63000,
    'Cá trích bỏ xương 62%, nước hầm cá 22%, dầu nhuyễn thể Nam Cực 1.5%, bí ngòi, taurine',
    'Bổ sung EPA/DHA hỗ trợ giảm gàu vảy trên lưng mèo và giảm rụng lông.',
    { p: '13.3%', f: '5.6%', fb: '0.7%', m: '78%', kcal: 125 }],

  [26, 'PAT-M10', 'Pate Cá Mòi Nghiền Mềm Nguyên Bữa', 'meo', 'pate', ['long-da', 'ken-an'], 56000,
    'Cá mòi nguyên con hầm nhừ xương 64%, nước hầm xương gà 24%, bí đỏ 8%, taurine',
    'Nguồn canxi và phốt pho tự nhiên từ xương cá mòi hầm mềm nhừ tan.',
    { p: '13.9%', f: '4.9%', fb: '0.6%', m: '78%', kcal: 120 }],

  [27, 'PAT-M11', 'Pate Vịt Cỏ Nước Dừa Non Hấp Chậm', 'meo', 'pate', ['luoi-uong-nuoc', 'tieu-hoa'], 62000,
    'Thịt ức vịt 60%, nước hầm vịt pha chút nước dừa non 24%, bí đao 10%, taurine',
    'Thanh mát dịu vị, giúp mèo dễ đi ngoài và giữ nước tốt trong ngày nắng nóng.',
    { p: '13.1%', f: '4.8%', fb: '0.9%', m: '79%', kcal: 118 }],

  [28, 'PAT-M12', 'Pate Tim Gà Nấu Bí Ngòi Cho Mèo', 'meo', 'pate', ['ken-an', 'tieu-hoa'], 55000,
    'Tim gà 38%, ức gà 26%, bí ngòi 14%, nước dùng gà 18%, taurine, men tiêu hóa',
    'Giàu taurine tự nhiên từ tim gà, hỗ trợ thị lực và tim mạch mèo.',
    { p: '14.1%', f: '4.6%', fb: '0.8%', m: '78%', kcal: 119 }],

  [29, 'PAT-M13', 'Pate Cá Basa Phi Lê Hạt Chia', 'meo', 'pate', ['tieu-hoa', 'long-da'], 53000,
    'Cá basa phi lê bỏ mỡ bụng 64%, nước dùng cá 22%, bí đỏ 8%, hạt chia ngâm nở, taurine',
    'Mềm mượt dễ nuốt, chi phí nhẹ ví cho nhà nuôi nhiều mèo ăn mỗi ngày.',
    { p: '12.8%', f: '4.4%', fb: '1.1%', m: '79%', kcal: 114 }],

  [30, 'PAT-M14', 'Pate Mực Lá Hấp Thịt Gà Ta', 'meo', 'pate', ['ken-an'], 67000,
    'Thịt gà ta 48%, mực lá làm sạch hấp mềm 18%, nước dùng gà 22%, cà rốt, taurine',
    'Hương hải sản thoang thoảng giúp mèo chán ăn tìm lại hứng thú bên bát.',
    { p: '14.3%', f: '3.6%', fb: '0.6%', m: '79%', kcal: 113 }],

  [31, 'PAT-M15', 'Pate Thịt Thỏ Tím Khoai Lang Cho Mèo', 'meo', 'pate', ['tieu-hoa', 'long-da'], 74000,
    'Thịt thỏ nạc 64%, nước hầm thỏ 22%, khoai lang tím nghiền 8%, dầu cá hồi, taurine',
    'Dành riêng cho mèo bị dị ứng thịt gà/cá biển, giúp tiêu hóa êm hơn.',
    { p: '13.7%', f: '3.8%', fb: '1.0%', m: '78%', kcal: 115 }],

  [32, 'PAT-M16', 'Pate Cá Cơm Sông & Lòng Đỏ Trứng', 'meo', 'pate', ['long-da', 'luoi-uong-nuoc'], 60000,
    'Cá cơm tươi hấp 56%, lòng đỏ trứng gà ta 10%, nước hầm gà 22%, bí đỏ, taurine',
    'Lòng đỏ trứng giúp lông mèo dày mịn và giữ lớp bảo vệ da khỏe.',
    { p: '13.9%', f: '5.1%', fb: '0.6%', m: '78%', kcal: 123 }],

  // 4 món dùng chung Chó & Mèo
  [33, 'PAT-U01', 'Pate Dưỡng Bụng Ức Gà Bí Đỏ Thuần', 'chung', 'pate', ['tieu-hoa'], 52000,
    'Ức gà 66%, bí đỏ hấp 20%, nước hầm gà nhạt 12%, men vi sinh bất hoạt, taurine',
    'Công thức tối giản chỉ 4 nhóm nguyên liệu cho cả chó và mèo đang rối loạn tiêu hóa.',
    { p: '13.5%', f: '3.2%', fb: '1.2%', m: '79%', kcal: 105 }],

  [34, 'PAT-U02', 'Pate Phục Hồi Cá Hồi Cháo Yến Mạch', 'chung', 'pate', ['ken-an', 'tieu-hoa'], 66000,
    'Cá hồi 50%, ức gà 15%, yến mạch ninh nhừ 15%, nước dùng xương 18%, taurine',
    'Kết cấu sệt mịn dễ liếm bằng thìa cho chó mèo sau phẫu thuật hoặc suy nhược.',
    { p: '12.9%', f: '4.9%', fb: '1.1%', m: '78%', kcal: 120 }],

  [35, 'PAT-U03', 'Pate Ức Gà Thuần Không Ngũ Cốc', 'chung', 'pate', ['ken-an'], 56000,
    'Ức gà nguyên miếng 74%, nước luộc gà 22%, gan gà 3%, taurine',
    'Hợp dùng làm topping trộn hạt hoặc kiểm tra dị ứng thực phẩm ở cả chó và mèo.',
    { p: '15.1%', f: '3.4%', fb: '0.4%', m: '78%', kcal: 116 }],

  [36, 'PAT-U04', 'Pate Cá Trắng Hấp Thanh Đạm', 'chung', 'pate', ['luoi-uong-nuoc', 'tieu-hoa'], 58000,
    'Cá chẽm trắng phi lê 64%, bí ngòi 12%, nước hầm cá 22%, taurine',
    'Mùi nhẹ nhàng, không nồng tanh, dễ nạp nước và nhẹ bụng cho thú cưng lớn tuổi.',
    { p: '13.2%', f: '3.0%', fb: '0.8%', m: '80%', kcal: 102 }],

  // ================= 2. HẠT SẤY LẠNH (24 MÓN: 37–60) =================
  // 10 món cho Chó
  [37, 'HAT-C01', 'Hạt Sấy Lạnh Gà Thả Vườn & Bí Đỏ', 'cho', 'hat-say', ['ken-an', 'tieu-hoa'], 148000,
    'Thịt gà thả vườn 72%, tim gan gà 10%, bí đỏ sấy lạnh 10%, yến mạch, dầu cá hồi',
    'Sấy thăng hoa ở -35°C giữ trọn thớ thịt và mùi tự nhiên, cắn xốp dễ nhai.',
    { p: '44.5%', f: '18.2%', fb: '3.1%', m: '5%', kcal: 398 }, { pool: 'dogMeal' }],

  [38, 'HAT-C02', 'Hạt Sấy Lạnh Cá Hồi Khoai Lang Mật', 'cho', 'hat-say', ['long-da', 'ken-an'], 168000,
    'Cá hồi phi lê 66%, cá trắng 10%, khoai lang mật 14%, cải bó xôi, dầu hạt lanh',
    'Bữa khô giàu đạm cá hồi, không phun dầu tạo mùi bên ngoài nên tay cầm không bị nhớt.',
    { p: '43.0%', f: '19.5%', fb: '3.4%', m: '5%', kcal: 405 }],

  [39, 'HAT-C03', 'Hạt Sấy Lạnh Bò Úc Rau Bina', 'cho', 'hat-say', ['ken-an'], 175000,
    'Thịt bò nạc Úc 68%, tim bò 12%, cải bó xôi 8%, khoai tây, hạt chia',
    'Viên hạt vuông nhỏ vừa hàm chó con đến chó lớn, có thể bóp vụn rắc lên cơm.',
    { p: '46.2%', f: '17.8%', fb: '2.9%', m: '5%', kcal: 402 }],

  [40, 'HAT-C04', 'Hạt Sấy Lạnh Vịt Đồng Nam Việt Quất', 'cho', 'hat-say', ['long-da', 'tieu-hoa'], 162000,
    'Thịt ức vịt 68%, gan vịt 8%, bí xanh 12%, nam việt quất 4%, yến mạch',
    'Hỗ trợ giảm vệt ố nước mắt và làm dịu da nhạy cảm cho chó lông trắng.',
    { p: '42.4%', f: '18.6%', fb: '3.5%', m: '5%', kcal: 396 }],

  [41, 'HAT-C05', 'Hạt Sấy Lạnh Cừu Non Yến Mạch Nguyên Cám', 'cho', 'hat-say', ['tieu-hoa', 'long-da'], 185000,
    'Thịt cừu non 66%, gan cừu 8%, yến mạch 14%, cà rốt, vỏ hạt mã đề',
    'Viên sấy lạnh dễ tiêu cho chó dị ứng thịt gia cầm, không chứa đậu nành và bắp.',
    { p: '41.8%', f: '19.0%', fb: '3.8%', m: '5%', kcal: 399 }],

  [42, 'HAT-C06', 'Hạt Sấy Lạnh Cá Tuyết & Bí Đỏ Non', 'cho', 'hat-say', ['tieu-hoa'], 165000,
    'Cá tuyết phi lê 70%, bí đỏ 16%, táo xanh 6%, men tiêu hóa tự nhiên',
    'Ít chất béo hơn hạt bò/cừu, phù hợp chó ít vận động hoặc cần giữ vóc dáng.',
    { p: '45.0%', f: '12.4%', fb: '3.2%', m: '5%', kcal: 368 }],

  [43, 'HAT-C07', 'Hạt Sấy Lạnh Heo Sạch Đậu Xanh', 'cho', 'hat-say', ['tieu-hoa'], 142000,
    'Thăn heo sạch 70%, tim heo 8%, đậu xanh bỏ vỏ 12%, cà rốt, dầu dừa',
    'Giá hợp lý cho bữa khô hằng ngày nhưng vẫn giữ 78% thành phần từ thịt.',
    { p: '43.5%', f: '16.5%', fb: '3.6%', m: '5%', kcal: 388 }],

  [44, 'HAT-C08', 'Hạt Sấy Lạnh Gà Tây Cho Chó Con Tập Nhai', 'cho', 'hat-say', ['ken-an', 'tieu-hoa'], 155000,
    'Ức gà tây 68%, lòng đỏ trứng 10%, khoai lang 12%, sữa non tách lactose 2%',
    'Viên xốp nhỏ dễ ngâm nước ấm thành cháo thịt mềm cho chó từ 2–10 tháng tuổi.',
    { p: '45.4%', f: '17.2%', fb: '2.6%', m: '5%', kcal: 395 }],

  [45, 'HAT-C09', 'Hạt Sấy Lạnh Thịt Nai Hạt Lanh', 'cho', 'hat-say', ['long-da', 'tieu-hoa'], 192000,
    'Thịt nai nạc 68%, bí đỏ 14%, khoai lang tím 10%, hạt lanh nghiền, rong biển',
    'Protein hiếm giúp giảm phản ứng ngứa gãi ở chó cơ địa nhạy cảm.',
    { p: '46.0%', f: '14.5%', fb: '3.3%', m: '5%', kcal: 380 }],

  [46, 'HAT-C10', 'Hạt Sấy Lạnh Cá Ngừ Rong Biển Khô', 'cho', 'hat-say', ['long-da'], 154000,
    'Cá ngừ nạc 72%, khoai tây 14%, rong biển 4%, bí ngòi, dầu cá trích',
    'Mùi cá biển rõ rệt, giòn xốp, dễ trộn cùng pate để tăng kết cấu nhai.',
    { p: '47.2%', f: '13.8%', fb: '2.8%', m: '5%', kcal: 376 }],

  // 10 món cho Mèo
  [47, 'HAT-M01', 'Hạt Sấy Lạnh Ức Gà Nguyên Thớ Cho Mèo', 'meo', 'hat-say', ['ken-an'], 152000,
    'Ức gà ta 76%, tim gà 10%, gan gà 6%, bí đỏ sấy 6%, taurine',
    'Hơn 90% thịt và nội tạng gà tươi, giữ cấu trúc xốp nhẹ để mèo dễ cắn.',
    { p: '52.0%', f: '16.5%', fb: '1.8%', m: '4.5%', kcal: 404 }, { pool: 'catMeal' }],

  [48, 'HAT-M02', 'Hạt Sấy Lạnh Cá Hồi & Dầu Nhuyễn Thể', 'meo', 'hat-say', ['long-da', 'ken-an'], 172000,
    'Cá hồi phi lê 68%, ức gà 14%, bí đỏ 8%, dầu nhuyễn thể 3%, taurine',
    'Thay thế hạt công nghiệp nhiều tinh bột bằng viên thịt cá sấy lạnh dễ tiêu.',
    { p: '49.5%', f: '19.8%', fb: '1.9%', m: '4.5%', kcal: 418 }],

  [49, 'HAT-M03', 'Hạt Sấy Lạnh Cá Thu & Cỏ Mèo Bạc Hà', 'meo', 'hat-say', ['ken-an', 'tieu-hoa'], 158000,
    'Cá thu phi lê 72%, gan gà 8%, bí ngòi 10%, cỏ lúa mì & cỏ mèo 2%, taurine',
    'Thêm chất xơ tự nhiên giúp giảm nôn búi lông khi mèo liếm lông hằng ngày.',
    { p: '48.2%', f: '17.4%', fb: '2.5%', m: '4.5%', kcal: 398 }],

  [50, 'HAT-M04', 'Hạt Sấy Lạnh Chim Cút Nguyên Con Băm', 'meo', 'hat-say', ['ken-an', 'long-da'], 178000,
    'Chim cút tươi bỏ đầu chân băm nhuyễn 84%, bí đỏ 8%, lòng đỏ trứng 5%, taurine',
    'Mô phỏng tỷ lệ thịt – nội tạng – xương mềm tự nhiên cho mèo ăn thịt thuần.',
    { p: '51.4%', f: '18.9%', fb: '1.5%', m: '4.5%', kcal: 414 }],

  [51, 'HAT-M05', 'Hạt Sấy Lạnh Vịt & Bí Đỏ Tiêu Búi Lông', 'meo', 'hat-say', ['tieu-hoa'], 162000,
    'Ức vịt 72%, gan vịt 8%, bí đỏ 12%, vỏ hạt mã đề 2%, taurine',
    'Giúp phân thành khuôn mềm, giảm táo bón ở mèo ăn ít rau và ít vận động.',
    { p: '47.6%', f: '18.0%', fb: '2.9%', m: '4.5%', kcal: 400 }],

  [52, 'HAT-M06', 'Hạt Sấy Lạnh Tôm Biển & Ức Gà', 'meo', 'hat-say', ['ken-an'], 166000,
    'Ức gà 56%, tôm biển bóc vỏ 24%, bí ngòi 10%, dầu cá hồi, taurine',
    'Viên tròn cỡ nhỏ 6mm phù hợp cả mèo mặt tịt (Ba Tư, Anh lông ngắn).',
    { p: '50.2%', f: '15.4%', fb: '1.7%', m: '4.5%', kcal: 392 }],

  [53, 'HAT-M07', 'Hạt Sấy Lạnh Cá Tuyết Lòng Đỏ Trứng', 'meo', 'hat-say', ['long-da', 'tieu-hoa'], 169000,
    'Cá tuyết 70%, lòng đỏ trứng gà ta 14%, bí đỏ 10%, men bia, taurine',
    'Dễ tiêu hóa, thơm béo vị lòng đỏ trứng mà không gây ngấy.',
    { p: '48.8%', f: '16.8%', fb: '1.6%', m: '4.5%', kcal: 396 }],

  [54, 'HAT-M08', 'Hạt Sấy Lạnh Gà Ta Men Tiêu Hóa Tự Nhiên', 'meo', 'hat-say', ['tieu-hoa'], 149000,
    'Thịt đùi gà ta 76%, gan gà 6%, bí đỏ 10%, men vi sinh bất hoạt, taurine',
    'Ổn định đường ruột cho mèo mới chuyển từ hạt siêu thị sang khẩu phần nhiều thịt.',
    { p: '49.6%', f: '16.2%', fb: '2.1%', m: '4.5%', kcal: 395 }],

  [55, 'HAT-M09', 'Hạt Sấy Lạnh Cá Ngừ Vây Vàng Taurine', 'meo', 'hat-say', ['ken-an', 'long-da'], 156000,
    'Cá ngừ vây vàng 78%, bí xanh 10%, dầu cá mòi, rong biển, taurine',
    'Không độn ngô mì, hương cá ngừ thật giúp mèo chạy lại đĩa ngay khi mở túi.',
    { p: '52.5%', f: '13.9%', fb: '1.6%', m: '4.5%', kcal: 386 }],

  [56, 'HAT-M10', 'Hạt Sấy Lạnh Thịt Thỏ Gan Vịt', 'meo', 'hat-say', ['tieu-hoa', 'long-da'], 186000,
    'Thịt thỏ nạc 74%, gan vịt 10%, bí đỏ 10%, dầu lanh, taurine',
    'Đạm sạch ít kích ứng cho mèo hay gãi cổ hoặc nổi hạt đỏ quanh cằm.',
    { p: '50.1%', f: '14.8%', fb: '2.0%', m: '4.5%', kcal: 388 }],

  // 4 món dùng chung Chó & Mèo
  [57, 'HAT-U01', 'Topping Ức Gà Xé Sấy Lạnh 100%', 'chung', 'hat-say', ['ken-an'], 139000,
    'Ức gà tươi nguyên miếng 100% sấy thăng hoa không gia vị',
    'Xé tay rắc lên pate hoặc hạt để kích thích chó mèo kén ăn chịu ngửi và ăn.',
    { p: '78.0%', f: '6.5%', fb: '0.2%', m: '4.0%', kcal: 372 }],

  [58, 'HAT-U02', 'Topping Cá Hồi & Lòng Đỏ Trứng Sấy Lạnh', 'chung', 'hat-say', ['long-da', 'ken-an'], 158000,
    'Cá hồi 70%, lòng đỏ trứng gà ta 30%, sấy lạnh ở -35°C',
    'Dạng vụn viên nhỏ tiện rắc trộn mỗi bữa giúp lông da bớt khô xơ.',
    { p: '56.0%', f: '28.5%', fb: '0.3%', m: '4.0%', kcal: 482 }],

  [59, 'HAT-U03', 'Tim Gà Cắt Hạt Lựu Sấy Lạnh', 'chung', 'hat-say', ['ken-an'], 135000,
    'Tim gà làm sạch bỏ mỡ thừa 100% sấy thăng hoa',
    'Giàu taurine và vitamin B tự nhiên, vừa làm topping vừa làm thưởng huấn luyện.',
    { p: '68.0%', f: '14.0%', fb: '0.3%', m: '4.5%', kcal: 398 }],

  [60, 'HAT-U04', 'Cá Cơm Sữa Nguyên Con Sấy Giòn Lạnh', 'chung', 'hat-say', ['long-da', 'ken-an'], 129000,
    'Cá cơm sữa biển tươi rửa nhạt muối 100% sấy lạnh',
    'Cung cấp canxi tự nhiên từ xương cá nhỏ, giòn rụm cả chó lẫn mèo đều thích.',
    { p: '64.5%', f: '10.2%', fb: '0.2%', m: '5.0%', kcal: 350 }],

  // ================= 3. SÚP THƯỞNG (20 MÓN: 61–80) =================
  // 6 món cho Chó
  [61, 'SUP-C01', 'Súp Xương Ống Bò Ninh 8 Giờ', 'cho', 'sup-thuong', ['luoi-uong-nuoc', 'tieu-hoa'], 48000,
    'Nước hầm xương ống bò tách váng mỡ 76%, thịt bò bằm mịn 16%, cà rốt nghiền 8%',
    'Bổ sung collagen tự nhiên từ xương hầm và thêm nước ấm cho chó lười uống nước.',
    { p: '5.8%', f: '2.1%', fb: '0.4%', m: '88%', kcal: 46 }],

  [62, 'SUP-C02', 'Súp Ức Gà Bí Đỏ Ấm Bụng', 'cho', 'sup-thuong', ['tieu-hoa', 'ken-an'], 45000,
    'Nước dùng gà ta 72%, ức gà xay nhuyễn 18%, bí đỏ nghiền 10%',
    'Vị nhẹ êm dạ dày, dùng rưới lên hạt khô giúp chó nhai dễ và nuốt trơn tru.',
    { p: '6.2%', f: '1.6%', fb: '0.6%', m: '89%', kcal: 44 }],

  [63, 'SUP-C03', 'Súp Cá Hồi Khoai Lang Cấp Nước', 'cho', 'sup-thuong', ['long-da', 'luoi-uong-nuoc'], 55000,
    'Nước dùng cá 70%, cá hồi nghiền 20%, khoai lang mật 10%, dầu hạt lanh',
    'Giúp chó chịu uống hết nước trong bát sau buổi đi dạo nắng nóng.',
    { p: '6.4%', f: '2.6%', fb: '0.5%', m: '87%', kcal: 54 }],

  [64, 'SUP-C04', 'Súp Vịt Hạt Sen Dịu Mát', 'cho', 'sup-thuong', ['tieu-hoa', 'long-da'], 52000,
    'Nước hầm vịt tách mỡ 74%, thịt vịt xay 16%, hạt sen ninh nhừ 10%',
    'Thích hợp cho chó hay nóng trong, uống ít nước hoặc ăn hạt lâu ngày.',
    { p: '5.9%', f: '2.2%', fb: '0.5%', m: '88%', kcal: 48 }],

  [65, 'SUP-C05', 'Súp Thịt Bê Cà Rốt Nghiền Mịn', 'cho', 'sup-thuong', ['ken-an'], 54000,
    'Nước dùng xương bê 72%, thịt bê 20%, cà rốt hấp 8%',
    'Thơm thanh vị thịt bê non, giúp chó già mất vị giác ăn ngon miệng hơn.',
    { p: '6.5%', f: '1.9%', fb: '0.5%', m: '88%', kcal: 47 }],

  [66, 'SUP-C06', 'Súp Gan Gà Yến Mạch Kích Khứu Giác', 'cho', 'sup-thuong', ['ken-an'], 46000,
    'Nước hầm gà 74%, gan gà 12%, ức gà 8%, yến mạch nấu loãng 6%',
    'Mùi gan gà tự nhiên kích thích chó đang biếng ăn hoặc mới đổi chỗ ở.',
    { p: '6.3%', f: '2.4%', fb: '0.4%', m: '87%', kcal: 50 }],

  // 11 món cho Mèo
  [67, 'SUP-M01', 'Súp Cá Ngừ Cấp Ẩm Vị Thanh', 'meo', 'sup-thuong', ['luoi-uong-nuoc', 'ken-an'], 49000,
    'Nước hầm cá ngừ không muối 76%, thịt cá ngừ xé mịn 20%, bí ngòi 3%, taurine',
    'Giải pháp thực tế cho mèo gần như không bao giờ ghé bát nước lọc.',
    { p: '6.8%', f: '1.2%', fb: '0.3%', m: '89%', kcal: 42 }, { strip: true }],

  [68, 'SUP-M02', 'Súp Cá Hồi Nước Dùng Gà Ta', 'meo', 'sup-thuong', ['luoi-uong-nuoc', 'long-da'], 56000,
    'Nước hầm xương gà 74%, cá hồi xay mịn 18%, ức gà 6%, dầu nhuyễn thể, taurine',
    'Vừa tăng lượng nước hằng ngày vừa cung cấp chất béo tốt cho bộ lông mềm mượt.',
    { p: '6.6%', f: '2.4%', fb: '0.3%', m: '88%', kcal: 51 }, { strip: true }],

  [69, 'SUP-M03', 'Súp Tôm Sú & Ức Gà Bù Nước', 'meo', 'sup-thuong', ['luoi-uong-nuoc', 'ken-an'], 54000,
    'Nước hầm gà tôm 75%, ức gà 15%, thịt tôm sú nghiền 8%, bí đỏ 2%, taurine',
    'Sánh nhẹ dễ liếm từ tay hoặc trộn với nước ấm tỷ lệ 1:1.',
    { p: '6.7%', f: '1.4%', fb: '0.3%', m: '89%', kcal: 43 }],

  [70, 'SUP-M04', 'Súp Sò Điệp Nước Hầm Xương Cá', 'meo', 'sup-thuong', ['ken-an', 'luoi-uong-nuoc'], 59000,
    'Nước dùng cá biển 76%, thịt sò điệp hấp nghiền 14%, cá tuyết 8%, taurine',
    'Hương vị ngọt dịu từ sò điệp thật, hoàn toàn không dùng chất điều vị nhân tạo.',
    { p: '6.4%', f: '1.3%', fb: '0.2%', m: '89%', kcal: 41 }],

  [71, 'SUP-M05', 'Súp Thịt Vịt & Cỏ Mèo Tiêu Búi Lông', 'meo', 'sup-thuong', ['tieu-hoa', 'luoi-uong-nuoc'], 52000,
    'Nước hầm vịt 74%, thịt vịt xay 18%, bí đỏ 6%, chiết xuất cỏ lúa mì 1%, taurine',
    'Giúp đường ruột trơn tru và tăng độ ẩm phân cho mèo hay rặn.',
    { p: '6.1%', f: '2.1%', fb: '0.8%', m: '88%', kcal: 47 }],

  [72, 'SUP-M06', 'Súp Cá Tuyết Bí Ngòi Dễ Tiêu', 'meo', 'sup-thuong', ['tieu-hoa', 'luoi-uong-nuoc'], 55000,
    'Nước hầm cá tuyết 76%, cá tuyết phi lê 18%, bí ngòi nghiền 5%, taurine',
    'Ít đạm béo, không gây nặng bụng cho mèo bụng yếu hoặc mới hết tiêu chảy.',
    { p: '6.3%', f: '1.1%', fb: '0.4%', m: '90%', kcal: 39 }],

  [73, 'SUP-M07', 'Súp Lòng Đỏ Trứng & Gà Xé Mịn', 'meo', 'sup-thuong', ['long-da', 'ken-an'], 48000,
    'Nước hầm gà 74%, ức gà xé 16%, lòng đỏ trứng gà ta 8%, bí đỏ, taurine',
    'Béo thanh từ lòng đỏ trứng, giúp mèo ăn uống ngon miệng mà vẫn nạp thêm nước.',
    { p: '6.5%', f: '2.5%', fb: '0.3%', m: '88%', kcal: 52 }],

  [74, 'SUP-M08', 'Súp Cá Bào Nhật & Cá Thu Bù Khoáng', 'meo', 'sup-thuong', ['luoi-uong-nuoc', 'ken-an'], 52000,
    'Nước dùng cá thu 76%, cá thu nghiền 18%, vảy cá bào 2%, bí ngòi 3%, taurine',
    'Mùi thơm tự nhiên lan nhanh trong bát, rất hợp pha loãng cùng nước ấm.',
    { p: '6.7%', f: '1.8%', fb: '0.3%', m: '89%', kcal: 46 }],

  [75, 'SUP-M09', 'Súp Thịt Cua Lọc & Bí Đỏ Mịn', 'meo', 'sup-thuong', ['ken-an', 'luoi-uong-nuoc'], 58000,
    'Nước dùng gà 74%, thịt cua biển lọc sạch 14%, ức gà 8%, bí đỏ 4%, taurine',
    'Đổi vị cuối tuần cho mèo ngán các loại súp ống đóng sẵn vị giống nhau.',
    { p: '6.6%', f: '1.5%', fb: '0.3%', m: '89%', kcal: 44 }],

  [76, 'SUP-M10', 'Súp Sữa Dê Tách Lactose & Cá Hồi', 'meo', 'sup-thuong', ['luoi-uong-nuoc', 'tieu-hoa'], 54000,
    'Sữa dê không lactose pha loãng 50%, nước hầm cá 28%, cá hồi 18%, taurine',
    'Không gây tiêu chảy do lactose, hợp cho mèo con tập ăn và mèo lười uống nước.',
    { p: '5.9%', f: '2.7%', fb: '0.2%', m: '88%', kcal: 53 }, { strip: true }],

  [77, 'SUP-M11', 'Súp Cá Nục Hấp Chắt Nước Cốt', 'meo', 'sup-thuong', ['luoi-uong-nuoc'], 46000,
    'Nước cốt cá nục hấp 78%, thịt cá nục bỏ xương 19%, cà rốt nghiền 2%, taurine',
    'Hương vị gần gũi như nước cá kho nhạt ở nhà nhưng hoàn toàn không nêm muối.',
    { p: '6.4%', f: '1.7%', fb: '0.3%', m: '89%', kcal: 44 }],

  // 3 món dùng chung Chó & Mèo
  [78, 'SUP-U01', 'Nước Dùng Xương Gà Hầm Thuần Không Muối', 'chung', 'sup-thuong', ['luoi-uong-nuoc', 'tieu-hoa'], 44000,
    'Nước hầm xương gà ta 10 tiếng vớt sạch mỡ 96%, thịt ức gà xay 4%, taurine',
    'Dùng rưới lên mọi loại hạt hoặc pha thêm vào bát nước uống cho cả chó và mèo.',
    { p: '3.8%', f: '0.8%', fb: '0.1%', m: '94%', kcal: 24 }, { strip: true }],

  [79, 'SUP-U02', 'Súp Bí Đỏ Hạt Chia Làm Dịu Dạ Dày', 'chung', 'sup-thuong', ['tieu-hoa', 'luoi-uong-nuoc'], 42000,
    'Nước hầm gà nhạt 70%, bí đỏ hấp nghiền 24%, hạt chia ngâm nở 4%, ức gà 2%',
    'Bổ sung chất xơ hòa tan giúp ổn định phân khi bé mới đổi thời tiết hoặc đổi thức ăn.',
    { p: '3.5%', f: '1.1%', fb: '1.8%', m: '90%', kcal: 34 }],

  [80, 'SUP-U03', 'Nước Cốt Cá Hồi Bổ Sung Omega-3', 'chung', 'sup-thuong', ['long-da', 'luoi-uong-nuoc'], 57000,
    'Nước hầm cá hồi 76%, phi lê cá hồi nghiền 20%, dầu cá hồi nguyên chất 2%, taurine',
    'Tiện trộn cùng bữa cơm hoặc hạt để cải thiện tình trạng rụng lông từng mảng.',
    { p: '6.2%', f: '3.6%', fb: '0.2%', m: '87%', kcal: 60 }],

  // ================= 4. BÁNH THƯỞNG (20 MÓN: 81–100) =================
  // 10 món cho Chó
  [81, 'BAN-C01', 'Bánh Quy Yến Mạch Bí Đỏ Hình Xương', 'cho', 'banh-thuong', ['tieu-hoa'], 59000,
    'Yến mạch cán nghiền mịn 48%, bí đỏ hấp 32%, trứng gà ta 12%, dầu dừa ép lạnh',
    'Nướng chậm 135°C cho giòn xốp vừa phải, không đường kính và không bơ sữa.',
    { p: '12.4%', f: '7.8%', fb: '4.5%', m: '8%', kcal: 342 }, { pool: 'dogLife' }],

  [82, 'BAN-C02', 'Bánh Gà Tây Nướng Giòn Cỡ Nhỏ', 'cho', 'banh-thuong', ['ken-an'], 68000,
    'Ức gà tây xay 62%, bột gạo lứt 22%, cà rốt nghiền 12%, rau mùi tây',
    'Kích thước nhỏ bằng đầu ngón tay để thưởng liên tục khi tập lệnh ngồi/bắt tay.',
    { p: '26.5%', f: '6.2%', fb: '2.1%', m: '8%', kcal: 336 }],

  [83, 'BAN-C03', 'Bánh Gan Bò Sấy Dẻo Tập Lệnh', 'cho', 'banh-thuong', ['ken-an'], 72000,
    'Gan bò làm sạch 58%, khoai lang 26%, yến mạch 14%, lá hương thảo lượng nhỏ',
    'Mùi thơm rõ nét giúp chó tập trung cao hơn khi dắt ra công viên tập gọi tên.',
    { p: '28.0%', f: '7.4%', fb: '2.2%', m: '11%', kcal: 344 }],

  [84, 'BAN-C04', 'Thanh Khoai Lang Mật Bọc Ức Gà', 'cho', 'banh-thuong', ['ken-an', 'tieu-hoa'], 69000,
    'Ức gà ta xé dải 55%, khoai lang mật sấy dẻo 45%',
    'Dai nhẹ vừa phải để chó nhai chậm, giúp giảm buồn chán khi ở nhà một mình.',
    { p: '34.2%', f: '3.8%', fb: '3.2%', m: '14%', kcal: 318 }],

  [85, 'BAN-C05', 'Bánh Chuối Chín Bơ Đậu Phộng Sạch', 'cho', 'banh-thuong', ['ken-an'], 62000,
    'Chuối sứ chín 38%, yến mạch 40%, bơ đậu phộng 100% không muối không xylitol 14%, trứng',
    'Dùng bơ đậu phộng tự xay nguyên chất không chất tạo ngọt xylitol gây hại cho chó.',
    { p: '13.8%', f: '11.4%', fb: '4.1%', m: '9%', kcal: 372 }],

  [86, 'BAN-C06', 'Bánh Cá Hồi Rong Biển Dưỡng Da Lông', 'cho', 'banh-thuong', ['long-da'], 75000,
    'Cá hồi phi lê 52%, khoai tây 28%, yến mạch 14%, rong biển 3%, hạt lanh',
    'Món thưởng nhẹ bụng giúp bổ sung thêm Omega-3 xen kẽ giữa các bữa chính.',
    { p: '24.6%', f: '9.5%', fb: '2.6%', m: '8%', kcal: 362 }],

  [87, 'BAN-C07', 'Bánh Việt Quất Sữa Chua Tách Béo', 'cho', 'banh-thuong', ['tieu-hoa', 'long-da'], 67000,
    'Yến mạch 46%, sữa chua không đường tách lactose 22%, việt quất 18%, trứng gà',
    'Chua thanh dịu nhẹ, hợp chó thích vị mát lành vào buổi trưa.',
    { p: '12.9%', f: '6.8%', fb: '3.7%', m: '9%', kcal: 338 }],

  [88, 'BAN-C08', 'Bánh Thịt Vịt & Bạc Hà Thơm Miệng', 'cho', 'banh-thuong', ['tieu-hoa', 'long-da'], 71000,
    'Thịt ức vịt 56%, bột đậu gà 24%, rau mùi & lá bạc hà sấy 3%, bí ngòi',
    'Giúp hơi thở bớt mùi nồng sau bữa thịt, đồng thời giòn nhẹ giúp cọ bớt mảng bám.',
    { p: '25.2%', f: '8.1%', fb: '2.8%', m: '8%', kcal: 348 }],

  [89, 'BAN-C09', 'Bánh Cà Rốt Gừng Ấm Bụng', 'cho', 'banh-thuong', ['tieu-hoa'], 58000,
    'Cà rốt hấp 38%, yến mạch 42%, ức gà 14%, gừng tươi giã nhuyễn 0.5%, dầu dừa',
    'Nhẹ bụng cho chó hay bị say xe hoặc hơi yếu bụng vào mùa mưa.',
    { p: '13.1%', f: '6.4%', fb: '4.2%', m: '8%', kcal: 330 }],

  [90, 'BAN-C10', 'Sụn Ức Gà Sấy Giòn Ít Béo', 'cho', 'banh-thuong', ['ken-an'], 78000,
    'Sụn ức gà kèm thịt lọc sạch mỡ 100% sấy chậm ở 65°C',
    'Giòn sần sật tự nhiên, không tẩy trắng bằng hóa chất, phù hợp chó thích gặm.',
    { p: '62.0%', f: '7.5%', fb: '0.2%', m: '9%', kcal: 325 }],

  // 8 món cho Mèo
  [91, 'BAN-M01', 'Bánh Cá Thu Nướng Giòn Nhân Cá Bào', 'meo', 'banh-thuong', ['ken-an'], 64000,
    'Cá thu phi lê 64%, bột bí đỏ 20%, lòng đỏ trứng 10%, vảy cá bào 4%, taurine',
    'Viên tam giác siêu nhỏ 8mm vừa khuôn miệng mèo, giòn rụm dễ nhai.',
    { p: '31.5%', f: '8.2%', fb: '1.8%', m: '7%', kcal: 356 }, { pool: 'catLife' }],

  [92, 'BAN-M02', 'Viên Ức Gà Trộn Cỏ Mèo Sấy Nhẹ', 'meo', 'banh-thuong', ['tieu-hoa', 'ken-an'], 66000,
    'Ức gà ta 76%, bí đỏ nghiền 14%, cỏ mèo & cỏ lúa mì 4%, lòng trắng trứng, taurine',
    'Vừa làm món thưởng vừa hỗ trợ tống búi lông cho mèo ở phòng kín.',
    { p: '42.0%', f: '6.8%', fb: '2.9%', m: '8%', kcal: 340 }],

  [93, 'BAN-M03', 'Bánh Tôm Khô Bí Đỏ Cỡ Hạt Đậu', 'meo', 'banh-thuong', ['ken-an'], 69000,
    'Thịt tôm biển 50%, ức gà 20%, bí đỏ 22%, bột gạo lứt 6%, taurine',
    'Bóp nhẹ là vỡ tơi nên mèo con hay mèo lớn tuổi rụng răng vẫn ăn được.',
    { p: '33.8%', f: '5.6%', fb: '2.0%', m: '7%', kcal: 332 }],

  [94, 'BAN-M04', 'Bánh Lòng Đỏ Trứng Cá Hồi Mini', 'meo', 'banh-thuong', ['long-da', 'ken-an'], 72000,
    'Cá hồi 56%, lòng đỏ trứng gà ta 24%, bí đỏ 14%, dầu nhuyễn thể, taurine',
    'Thơm béo tự nhiên, dùng để tập cho mèo quen cắt móng hoặc chải lông.',
    { p: '32.4%', f: '13.5%', fb: '1.4%', m: '7%', kcal: 386 }],

  [95, 'BAN-M05', 'Thanh Mềm Cá Ngừ Chia Đốt Dễ Bẻ', 'meo', 'banh-thuong', ['ken-an'], 65000,
    'Cá ngừ nạc 74%, bí đỏ 14%, glycerin thực vật từ dừa 8%, taurine',
    'Chia sẵn 4 khấc nhỏ để chủ bẻ từng mẩu vừa miệng không sợ mèo ăn quá tay.',
    { p: '36.2%', f: '5.1%', fb: '1.6%', m: '16%', kcal: 312 }],

  [96, 'BAN-M06', 'Bánh Thịt Thỏ & Xơ Lúa Mạch', 'meo', 'banh-thuong', ['tieu-hoa'], 76000,
    'Thịt thỏ nạc 66%, mầm lúa mạch sấy 14%, bí ngòi 14%, lòng trắng trứng, taurine',
    'Dành cho mèo nhạy cảm với cá biển nhưng vẫn cần món thưởng tập thói quen.',
    { p: '34.5%', f: '5.8%', fb: '3.1%', m: '8%', kcal: 330 }],

  [97, 'BAN-M07', 'Bánh Gan Gà Nướng Thơm Cho Mèo Nhát', 'meo', 'banh-thuong', ['ken-an'], 61000,
    'Gan gà sạch 44%, ức gà 34%, bí đỏ 16%, yến mạch mịn, taurine',
    'Hương gan nướng nhẹ giúp mèo mới về nhà chịu lại gần làm quen.',
    { p: '35.0%', f: '7.9%', fb: '1.9%', m: '8%', kcal: 348 }],

  [98, 'BAN-M08', 'Viên Cá Tuyết & Tảo Xoắn Dưỡng Lông', 'meo', 'banh-thuong', ['long-da'], 74000,
    'Cá tuyết phi lê 70%, khoai lang 18%, tảo xoắn spirulina 2%, lòng đỏ trứng, taurine',
    'Ít chất béo, hỗ trợ màu lông tự nhiên và cung cấp khoáng vi lượng.',
    { p: '34.8%', f: '5.9%', fb: '2.1%', m: '7%', kcal: 335 }],

  // 2 món dùng chung Chó & Mèo
  [99, 'BAN-U01', 'Bánh Bí Đỏ Nghiền & Yến Mạch Hữu Cơ', 'chung', 'banh-thuong', ['tieu-hoa'], 54000,
    'Bí đỏ mật hấp 48%, yến mạch cán 38%, lòng đỏ trứng gà ta 10%, dầu dừa',
    'Món thưởng thuần lành nhẹ bụng, ăn được cho cả chó lẫn mèo nhạy cảm thịt.',
    { p: '11.2%', f: '6.9%', fb: '4.6%', m: '8%', kcal: 328 }],

  [100, 'BAN-U02', 'Khoai Lang Tím Sấy Dẻo Cắt Lát Mỏng', 'chung', 'banh-thuong', ['tieu-hoa', 'long-da'], 49000,
    'Khoai lang tím Đà Lạt 100% hấp chín rồi sấy chậm nhiệt thấp',
    'Không phụ gia tạo màu hay đường, giúp bổ sung chất xơ tự nhiên khi bé hơi táo bón.',
    { p: '4.6%', f: '0.6%', fb: '6.8%', m: '13%', kcal: 278 }]
];

// Chuẩn hóa thành mảng 100 sản phẩm hoàn chỉnh
var DOCA_PRODUCTS = RAW_CATALOG.map(function (row, idx) {
  var num = row[0];
  var id = 'dp-' + String(num).padStart(3, '0');
  var sku = row[1];
  var name = row[2];
  var species = row[3];
  var category = row[4];
  var needs = row[5];
  var basePrice = row[6];
  var mainIngredients = row[7];
  var shortDesc = row[8];
  var nutrition = row[9];
  var opts = row[10] || {};
  var storageTpl = STORAGE_TEMPLATES[category];

  return {
    id: id,
    sku: sku,
    name: name,
    species: species,
    speciesLabel: LABELS.species[species],
    category: category,
    categoryLabel: LABELS.category[category],
    needs: needs,
    needLabels: needs.map(function (n) { return LABELS.needs[n]; }),
    mainIngredients: mainIngredients,
    shortDesc: shortDesc,
    nutrition: {
      protein: nutrition.p,
      fat: nutrition.f,
      fiber: nutrition.fb,
      moisture: nutrition.m,
      kcalPer100g: nutrition.kcal
    },
    variants: buildVariants(category, basePrice),
    storageBadge: storageTpl.badge,
    storageDetail: storageTpl.detail,
    firstFeeding: storageTpl.firstFeeding,
    image: pickIngredientImage(name, sku) || pickImage(species, category, idx, opts.pool),
    fallbackImage: FALLBACK_BY_CATEGORY[category] || 'assets/fallback/pate.svg',
    featured: Boolean(opts.featured),
    inStrip: Boolean(opts.strip)
  };
});


module.exports = { products: DOCA_PRODUCTS, labels: LABELS };
