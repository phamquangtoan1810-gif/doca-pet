/**
 * SẢN PHẨM MẪU (dữ liệu thử nghiệm) cho các nhóm ngoài thức ăn:
 * phụ kiện & đồ dùng, vệ sinh, sức khỏe, đồ chơi (xem CATEGORIES trong seed.js).
 * Ảnh: ảnh minh họa Unsplash (giấy phép Unsplash, dùng thương mại được, không phải ảnh sản phẩm thật);
 * món không có ảnh phù hợp thì dùng ảnh vẽ trong assets/fallback. Nguồn ảnh: docs/11-nguon-anh.md
 * Đây KHÔNG phải hàng thật của DOCA PET: tên, giá, tồn kho đều là giả định để
 * kiểm thử chức năng danh mục ngoài thức ăn. Cột is_sample = 1 để dễ lọc / xóa.
 */
'use strict';

module.exports = [
  {
    code: 'dp-101', sku: 'MAU-CS01', category: 'cham-soc', species: 'cho',
    name: 'Sữa Tắm Yến Mạch Dịu Da Cho Chó (mẫu)',
    image: 'https://images.unsplash.com/photo-1672426638077-8f6ebba39fd8?auto=format&fit=crop&w=720&q=80',
    shortDesc: 'Sản phẩm mẫu để thử nghiệm danh mục chăm sóc. Chiết xuất yến mạch, không mùi hắc.',
    mainIngredients: 'Nước, chiết xuất yến mạch, chất làm sạch gốc dừa, lô hội',
    variants: [{ label: 'Chai 300ml', price: 145000 }, { label: 'Chai 500ml', price: 215000 }]
  },
  {
    code: 'dp-102', sku: 'MAU-CS02', category: 'cham-soc', species: 'meo',
    name: 'Sữa Tắm Khô Dạng Bọt Cho Mèo (mẫu)',
    image: 'https://images.unsplash.com/photo-1548444103-b012b060f07d?auto=format&fit=crop&w=720&q=80',
    shortDesc: 'Sản phẩm mẫu. Làm sạch lông không cần xả nước, hợp mèo sợ nước.',
    mainIngredients: 'Nước, chất làm sạch dịu nhẹ, chiết xuất hoa cúc',
    variants: [{ label: 'Chai 200ml', price: 129000 }]
  },
  {
    code: 'dp-103', sku: 'MAU-CS03', category: 'cham-soc', species: 'chung',
    name: 'Khăn Ướt Lau Tai Mắt Thú Cưng (mẫu)',
    image: 'https://images.unsplash.com/photo-1528846104175-4fd300ee59da?auto=format&fit=crop&w=720&q=80',
    shortDesc: 'Sản phẩm mẫu. Khăn lau không cồn cho vùng mắt, tai và bàn chân.',
    mainIngredients: 'Vải không dệt, nước tinh khiết, chiết xuất trà xanh',
    variants: [{ label: 'Gói 50 tờ', price: 59000 }, { label: 'Combo 3 gói', price: 159000 }]
  },
  {
    code: 'dp-104', sku: 'MAU-DC01', category: 'do-choi', species: 'cho',
    name: 'Xương Gặm Cao Su Tự Nhiên (mẫu)',
    image: 'https://images.unsplash.com/photo-1748509401071-b4e7052f3ab3?auto=format&fit=crop&w=720&q=80',
    shortDesc: 'Sản phẩm mẫu. Đồ gặm cao su cho chó hay cắn phá đồ đạc.',
    mainIngredients: 'Cao su tự nhiên',
    variants: [{ label: 'Size S', price: 89000 }, { label: 'Size M', price: 119000 }, { label: 'Size L', price: 149000 }]
  },
  {
    code: 'dp-105', sku: 'MAU-DC02', category: 'do-choi', species: 'meo',
    name: 'Cần Câu Lông Vũ Cho Mèo (mẫu)',
    image: 'https://images.unsplash.com/photo-1572513736580-4ed300379b05?auto=format&fit=crop&w=720&q=80',
    shortDesc: 'Sản phẩm mẫu. Cần câu đồ chơi giúp mèo vận động trong nhà.',
    mainIngredients: 'Cán gỗ, dây dù, lông vũ',
    variants: [{ label: 'Cái', price: 49000 }]
  },
  {
    code: 'dp-106', sku: 'MAU-DC03', category: 'bat-binh', species: 'chung',
    name: 'Bát Ăn Chậm Chống Nuốt Vội (mẫu)',
    image: 'https://images.unsplash.com/photo-1679224106783-c21b1841412a?auto=format&fit=crop&w=720&q=80',
    shortDesc: 'Sản phẩm mẫu. Bát có gờ giúp thú cưng ăn chậm, đỡ nôn trớ.',
    mainIngredients: 'Nhựa PP an toàn thực phẩm',
    variants: [{ label: 'Size S', price: 99000 }, { label: 'Size L', price: 139000 }]
  },

  // ---- Đồ dùng ----
  {
    code: 'dp-107', sku: 'MAU-DD01', category: 'bat-binh', species: 'chung',
    name: 'Bình Nước Tự Động 2 Lít (mẫu)',
    image: 'https://images.unsplash.com/photo-1764741368227-38ac9fd670a2?auto=format&fit=crop&w=720&q=80',
    shortDesc: 'Sản phẩm mẫu. Bình úp ngược tự chảy nước xuống khay khi nước cạn.',
    mainIngredients: 'Nhựa PP, khay rửa được',
    variants: [{ label: 'Bình 2 lít', price: 119000 }]
  },
  {
    code: 'dp-108', sku: 'MAU-DD02', category: 'vong-co-day-dat', species: 'cho',
    name: 'Bộ Vòng Cổ Và Dây Dắt (mẫu)',
    image: 'https://images.unsplash.com/photo-1683444066011-bb456c79d79d?auto=format&fit=crop&w=720&q=80',
    shortDesc: 'Sản phẩm mẫu. Vòng cổ chỉnh được cỡ, dây dắt dài 1,2 m có quai cầm.',
    mainIngredients: 'Dây dù, khóa nhựa, móc kim loại',
    variants: [{ label: 'Size S', price: 89000 }, { label: 'Size M', price: 109000 }, { label: 'Size L', price: 129000 }]
  },
  {
    code: 'dp-109', sku: 'MAU-DD03', category: 'nem-nha', species: 'chung',
    name: 'Nệm Tròn Lông Mềm (mẫu)',
    image: 'https://images.unsplash.com/photo-1541188495357-ad2dc89487f4?auto=format&fit=crop&w=720&q=80',
    shortDesc: 'Sản phẩm mẫu. Nệm thành cao cho bé cuộn tròn, vỏ tháo ra giặt được.',
    mainIngredients: 'Vải lông nhung, bông gòn',
    variants: [{ label: 'Đường kính 50 cm', price: 189000 }, { label: 'Đường kính 70 cm', price: 259000 }]
  },
  {
    code: 'dp-110', sku: 'MAU-DD04', category: 'van-chuyen', species: 'meo',
    name: 'Túi Vận Chuyển Có Lưới Thoáng (mẫu)',
    image: 'https://images.unsplash.com/photo-1763798709003-f1ac7af27e5c?auto=format&fit=crop&w=720&q=80',
    shortDesc: 'Sản phẩm mẫu. Túi đeo vai có cửa lưới, dùng khi đưa bé đi khám hoặc đi xa.',
    mainIngredients: 'Vải oxford, lưới thoáng khí, đệm lót',
    variants: [{ label: 'Cái', price: 239000 }]
  },

  // ---- Cát & vệ sinh ----
  {
    code: 'dp-111', sku: 'MAU-CV01', category: 'cat-ve-sinh', species: 'meo',
    name: 'Cát Đậu Nành Vón Cục (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Cát hạt đậu nành, vón cục khi gặp nước, đổ được vào bồn cầu với lượng nhỏ.',
    mainIngredients: 'Bã đậu nành ép viên',
    variants: [{ label: 'Túi 6 lít', price: 115000 }, { label: 'Túi 12 lít', price: 209000 }]
  },
  {
    code: 'dp-112', sku: 'MAU-CV02', category: 'cat-ve-sinh', species: 'meo',
    name: 'Cát Đất Sét Khử Mùi (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Cát bentonite hạt nhỏ, vón cục chắc, dễ xúc.',
    mainIngredients: 'Đất sét bentonite',
    variants: [{ label: 'Túi 5 kg', price: 95000 }, { label: 'Túi 10 kg', price: 175000 }]
  },
  {
    code: 'dp-113', sku: 'MAU-CV03', category: 'khay-ta', species: 'meo',
    name: 'Khay Vệ Sinh Thành Cao Kèm Xẻng (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Thành cao hạn chế cát văng ra ngoài, kèm xẻng xúc.',
    mainIngredients: 'Nhựa PP',
    variants: [{ label: 'Cỡ vừa', price: 149000 }, { label: 'Cỡ lớn', price: 189000 }]
  },
  {
    code: 'dp-114', sku: 'MAU-CV04', category: 'khay-ta', species: 'cho',
    name: 'Tã Lót Huấn Luyện Đi Vệ Sinh (mẫu)',
    image: 'https://images.unsplash.com/photo-1586671267731-da2cf3ceeb80?auto=format&fit=crop&w=720&q=80',
    shortDesc: 'Sản phẩm mẫu. Tấm lót thấm hút, dùng khi tập cho chó con đi vệ sinh đúng chỗ.',
    mainIngredients: 'Giấy thấm, lõi thấm hút, lớp đáy chống thấm',
    variants: [{ label: 'Gói 50 miếng 45×60 cm', price: 135000 }]
  },
  {
    code: 'dp-115', sku: 'MAU-CV05', category: 'khay-ta', species: 'cho',
    name: 'Túi Nhặt Phân Kèm Hộp Đựng (mẫu)',
    image: 'https://images.unsplash.com/photo-1648304887391-a6c2cf2228e4?auto=format&fit=crop&w=720&q=80',
    shortDesc: 'Sản phẩm mẫu. Hộp nhỏ móc vào dây dắt, kèm cuộn túi khi dắt chó đi dạo.',
    mainIngredients: 'Túi nhựa, hộp nhựa có móc',
    variants: [{ label: 'Hộp + 4 cuộn', price: 59000 }, { label: '8 cuộn thay', price: 69000 }]
  },

  // ---- Sức khỏe: chỉ hàng không kê đơn, không ghi liều dùng ----
  {
    code: 'dp-116', sku: 'MAU-SK01', category: 'bo-sung', species: 'chung',
    name: 'Men Vi Sinh Hỗ Trợ Tiêu Hóa (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Bột men vi sinh trộn vào bữa ăn.',
    mainIngredients: 'Thông tin thành phần lấy theo nhãn sản phẩm thật khi cửa hàng nhập hàng',
    firstFeeding: 'Chỉ dùng theo hướng dẫn trên bao bì. Hỏi bác sĩ thú y trước khi dùng cho thú đang mang thai, còn nhỏ hoặc đang điều trị bệnh.',
    variants: [{ label: 'Hộp 30 gói', price: 165000 }]
  },
  {
    code: 'dp-117', sku: 'MAU-SK02', category: 'bo-sung', species: 'meo',
    name: 'Gel Dinh Dưỡng Cho Mèo (mẫu)',
    image: 'https://images.unsplash.com/photo-1550414485-9f22b971dbf0?auto=format&fit=crop&w=720&q=80',
    shortDesc: 'Sản phẩm mẫu. Gel bổ sung dinh dưỡng dạng tuýp.',
    mainIngredients: 'Thông tin thành phần lấy theo nhãn sản phẩm thật khi cửa hàng nhập hàng',
    firstFeeding: 'Chỉ dùng theo hướng dẫn trên bao bì. Hỏi bác sĩ thú y trước khi dùng cho thú đang mang thai, còn nhỏ hoặc đang điều trị bệnh.',
    variants: [{ label: 'Tuýp 120 g', price: 185000 }]
  },
  {
    code: 'dp-118', sku: 'MAU-SK03', category: 'cham-soc', species: 'cho',
    name: 'Bộ Bàn Chải Và Gel Đánh Răng (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Bàn chải xỏ ngón và gel đánh răng dành cho chó.',
    mainIngredients: 'Bàn chải silicon, gel đánh răng',
    firstFeeding: 'Chỉ dùng theo hướng dẫn trên bao bì. Hỏi bác sĩ thú y trước khi dùng cho thú đang mang thai, còn nhỏ hoặc đang điều trị bệnh.',
    variants: [{ label: 'Bộ', price: 99000 }]
  },
  {
    code: 'dp-119', sku: 'MAU-SK04', category: 'phong-ve-ran', species: 'meo',
    name: 'Nhỏ Gáy Phòng Ve Rận Cho Mèo (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Dung dịch nhỏ gáy phòng ve, rận, bọ chét.',
    mainIngredients: 'Thông tin hoạt chất lấy theo nhãn sản phẩm thật khi cửa hàng nhập hàng',
    firstFeeding: 'Chỉ dùng theo hướng dẫn trên bao bì. Hỏi bác sĩ thú y trước khi dùng cho thú đang mang thai, còn nhỏ hoặc đang điều trị bệnh.',
    variants: [{ label: 'Hộp 1 tuýp', price: 145000 }]
  },

  // ---- Đồ chơi ----
  {
    code: 'dp-120', sku: 'MAU-DC04', category: 'cao-mong', species: 'meo',
    name: 'Trụ Cào Móng Dây Thừng (mẫu)',
    image: 'https://images.unsplash.com/photo-1636543459641-397d698d4257?auto=format&fit=crop&w=720&q=80',
    shortDesc: 'Sản phẩm mẫu. Trụ quấn dây thừng cho mèo mài móng, có bóng treo.',
    mainIngredients: 'Gỗ ép, dây thừng sợi đay, vải nỉ',
    variants: [{ label: 'Cao 40 cm', price: 159000 }, { label: 'Cao 60 cm', price: 219000 }]
  },
  {
    code: 'dp-121', sku: 'MAU-DC05', category: 'do-choi', species: 'cho',
    name: 'Bóng Cao Su Giấu Đồ Thưởng (mẫu)',
    image: 'https://images.unsplash.com/photo-1599867685938-9d7701a2d1ab?auto=format&fit=crop&w=720&q=80',
    shortDesc: 'Sản phẩm mẫu. Bóng rỗng nhét được đồ thưởng, giúp chó vận động và đỡ buồn chán.',
    mainIngredients: 'Cao su tự nhiên',
    variants: [{ label: 'Cái', price: 79000 }]
  },

  // ---- Thêm 21/12/2026 để mỗi nhóm con có ít nhất 2 món ----
  {
    code: 'dp-122', sku: 'MAU-DD05', category: 'vong-co-day-dat', species: 'cho',
    name: 'Yếm Đai Ngực Có Phản Quang (mẫu)',
    image: 'https://images.unsplash.com/photo-1787561375245-efc541f1ee87?auto=format&fit=crop&w=720&q=80',
    shortDesc: 'Sản phẩm mẫu. Yếm đai ngực chia lực đều, có viền phản quang khi dắt chó đi tối.',
    mainIngredients: 'Vải lưới thoáng, dây dù, khóa nhựa',
    variants: [{ label: 'Size S', price: 129000 }, { label: 'Size M', price: 149000 }, { label: 'Size L', price: 169000 }]
  },
  {
    code: 'dp-123', sku: 'MAU-DD06', category: 'nem-nha', species: 'cho',
    name: 'Chuồng Gỗ Có Mái Cho Chó Nhỏ (mẫu)',
    image: 'https://images.unsplash.com/photo-1777383504078-8e0f773e8529?auto=format&fit=crop&w=720&q=80',
    shortDesc: 'Sản phẩm mẫu. Chuồng gỗ có mái che, lót nệm bên trong, đặt trong nhà hoặc hiên.',
    mainIngredients: 'Gỗ thông, nệm lót',
    variants: [{ label: 'Cỡ S', price: 690000 }, { label: 'Cỡ M', price: 890000 }]
  },
  {
    code: 'dp-124', sku: 'MAU-DD07', category: 'van-chuyen', species: 'cho',
    name: 'Túi Địu Trước Ngực Cho Chó Nhỏ (mẫu)',
    image: 'https://images.unsplash.com/photo-1765045952615-9e28d239f053?auto=format&fit=crop&w=720&q=80',
    shortDesc: 'Sản phẩm mẫu. Túi địu có lưới thoáng, chó nhỏ ló đầu ra ngoài khi đi dạo.',
    mainIngredients: 'Vải oxford, lưới thoáng khí, quai đệm',
    variants: [{ label: 'Dưới 5 kg', price: 259000 }]
  },
  {
    code: 'dp-125', sku: 'MAU-SK05', category: 'phong-ve-ran', species: 'cho',
    name: 'Vòng Cổ Phòng Ve Rận Cho Chó (mẫu)',
    image: 'https://images.unsplash.com/photo-1769117327556-cb33587c5298?auto=format&fit=crop&w=720&q=80',
    shortDesc: 'Sản phẩm mẫu. Vòng đeo cổ phòng ve, rận, bọ chét.',
    mainIngredients: 'Thông tin hoạt chất lấy theo nhãn sản phẩm thật khi cửa hàng nhập hàng',
    firstFeeding: 'Chỉ dùng theo hướng dẫn trên bao bì. Hỏi bác sĩ thú y trước khi dùng cho thú đang mang thai, còn nhỏ hoặc đang điều trị bệnh.',
    variants: [{ label: 'Chó dưới 10 kg', price: 155000 }, { label: 'Chó trên 10 kg', price: 185000 }]
  },
  {
    code: 'dp-126', sku: 'MAU-DC06', category: 'cao-mong', species: 'meo',
    name: 'Bàn Cào Móng Giấy Carton (mẫu)',
    image: 'https://images.unsplash.com/photo-1694777360371-ca6422c6cac8?auto=format&fit=crop&w=720&q=80',
    shortDesc: 'Sản phẩm mẫu. Tấm cào làm từ giấy carton nén, mèo cào và nằm được.',
    mainIngredients: 'Giấy carton nén',
    variants: [{ label: 'Tấm tròn 45 cm', price: 99000 }]
  }
];
