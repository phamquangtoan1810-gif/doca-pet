/**
 * SẢN PHẨM MẪU (dữ liệu thử nghiệm) cho các nhóm ngoài thức ăn:
 * đồ dùng, cát & vệ sinh, sức khỏe, tắm & chăm sóc, đồ chơi.
 * Đây KHÔNG phải hàng thật của DOCA PET: tên, giá, tồn kho đều là giả định để
 * kiểm thử chức năng danh mục ngoài thức ăn. Cột is_sample = 1 để dễ lọc / xóa.
 */
'use strict';

module.exports = [
  {
    code: 'dp-101', sku: 'MAU-CS01', category: 'cham-soc', species: 'cho',
    name: 'Sữa Tắm Yến Mạch Dịu Da Cho Chó (mẫu)',
    shortDesc: 'Sản phẩm mẫu để thử nghiệm danh mục chăm sóc. Chiết xuất yến mạch, không mùi hắc.',
    mainIngredients: 'Nước, chiết xuất yến mạch, chất làm sạch gốc dừa, lô hội',
    variants: [{ label: 'Chai 300ml', price: 145000 }, { label: 'Chai 500ml', price: 215000 }]
  },
  {
    code: 'dp-102', sku: 'MAU-CS02', category: 'cham-soc', species: 'meo',
    name: 'Sữa Tắm Khô Dạng Bọt Cho Mèo (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Làm sạch lông không cần xả nước, hợp mèo sợ nước.',
    mainIngredients: 'Nước, chất làm sạch dịu nhẹ, chiết xuất hoa cúc',
    variants: [{ label: 'Chai 200ml', price: 129000 }]
  },
  {
    code: 'dp-103', sku: 'MAU-CS03', category: 'cham-soc', species: 'chung',
    name: 'Khăn Ướt Lau Tai Mắt Thú Cưng (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Khăn lau không cồn cho vùng mắt, tai và bàn chân.',
    mainIngredients: 'Vải không dệt, nước tinh khiết, chiết xuất trà xanh',
    variants: [{ label: 'Gói 50 tờ', price: 59000 }, { label: 'Combo 3 gói', price: 159000 }]
  },
  {
    code: 'dp-104', sku: 'MAU-DC01', category: 'do-choi', species: 'cho',
    name: 'Xương Gặm Cao Su Tự Nhiên (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Đồ gặm cao su cho chó hay cắn phá đồ đạc.',
    mainIngredients: 'Cao su tự nhiên',
    variants: [{ label: 'Size S', price: 89000 }, { label: 'Size M', price: 119000 }, { label: 'Size L', price: 149000 }]
  },
  {
    code: 'dp-105', sku: 'MAU-DC02', category: 'do-choi', species: 'meo',
    name: 'Cần Câu Lông Vũ Cho Mèo (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Cần câu đồ chơi giúp mèo vận động trong nhà.',
    mainIngredients: 'Cán gỗ, dây dù, lông vũ',
    variants: [{ label: 'Cái', price: 49000 }]
  },
  {
    code: 'dp-106', sku: 'MAU-DC03', category: 'do-dung', species: 'chung',
    name: 'Bát Ăn Chậm Chống Nuốt Vội (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Bát có gờ giúp thú cưng ăn chậm, đỡ nôn trớ.',
    mainIngredients: 'Nhựa PP an toàn thực phẩm',
    variants: [{ label: 'Size S', price: 99000 }, { label: 'Size L', price: 139000 }]
  },

  // ---- Đồ dùng ----
  {
    code: 'dp-107', sku: 'MAU-DD01', category: 'do-dung', species: 'chung',
    name: 'Bình Nước Tự Động 2 Lít (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Bình úp ngược tự chảy nước xuống khay khi nước cạn.',
    mainIngredients: 'Nhựa PP, khay rửa được',
    variants: [{ label: 'Bình 2 lít', price: 119000 }]
  },
  {
    code: 'dp-108', sku: 'MAU-DD02', category: 'do-dung', species: 'cho',
    name: 'Bộ Vòng Cổ Và Dây Dắt (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Vòng cổ chỉnh được cỡ, dây dắt dài 1,2 m có quai cầm.',
    mainIngredients: 'Dây dù, khóa nhựa, móc kim loại',
    variants: [{ label: 'Size S', price: 89000 }, { label: 'Size M', price: 109000 }, { label: 'Size L', price: 129000 }]
  },
  {
    code: 'dp-109', sku: 'MAU-DD03', category: 'do-dung', species: 'chung',
    name: 'Nệm Tròn Lông Mềm (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Nệm thành cao cho bé cuộn tròn, vỏ tháo ra giặt được.',
    mainIngredients: 'Vải lông nhung, bông gòn',
    variants: [{ label: 'Đường kính 50 cm', price: 189000 }, { label: 'Đường kính 70 cm', price: 259000 }]
  },
  {
    code: 'dp-110', sku: 'MAU-DD04', category: 'do-dung', species: 'meo',
    name: 'Túi Vận Chuyển Có Lưới Thoáng (mẫu)',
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
    code: 'dp-113', sku: 'MAU-CV03', category: 'cat-ve-sinh', species: 'meo',
    name: 'Khay Vệ Sinh Thành Cao Kèm Xẻng (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Thành cao hạn chế cát văng ra ngoài, kèm xẻng xúc.',
    mainIngredients: 'Nhựa PP',
    variants: [{ label: 'Cỡ vừa', price: 149000 }, { label: 'Cỡ lớn', price: 189000 }]
  },
  {
    code: 'dp-114', sku: 'MAU-CV04', category: 'cat-ve-sinh', species: 'cho',
    name: 'Tã Lót Huấn Luyện Đi Vệ Sinh (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Tấm lót thấm hút, dùng khi tập cho chó con đi vệ sinh đúng chỗ.',
    mainIngredients: 'Giấy thấm, lõi thấm hút, lớp đáy chống thấm',
    variants: [{ label: 'Gói 50 miếng 45×60 cm', price: 135000 }]
  },
  {
    code: 'dp-115', sku: 'MAU-CV05', category: 'cat-ve-sinh', species: 'cho',
    name: 'Túi Nhặt Phân Kèm Hộp Đựng (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Hộp nhỏ móc vào dây dắt, kèm cuộn túi khi dắt chó đi dạo.',
    mainIngredients: 'Túi nhựa, hộp nhựa có móc',
    variants: [{ label: 'Hộp + 4 cuộn', price: 59000 }, { label: '8 cuộn thay', price: 69000 }]
  },

  // ---- Sức khỏe: chỉ hàng không kê đơn, không ghi liều dùng ----
  {
    code: 'dp-116', sku: 'MAU-SK01', category: 'suc-khoe', species: 'chung',
    name: 'Men Vi Sinh Hỗ Trợ Tiêu Hóa (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Bột men vi sinh trộn vào bữa ăn.',
    mainIngredients: 'Thông tin thành phần lấy theo nhãn sản phẩm thật khi cửa hàng nhập hàng',
    firstFeeding: 'Chỉ dùng theo hướng dẫn trên bao bì. Hỏi bác sĩ thú y trước khi dùng cho thú đang mang thai, còn nhỏ hoặc đang điều trị bệnh.',
    variants: [{ label: 'Hộp 30 gói', price: 165000 }]
  },
  {
    code: 'dp-117', sku: 'MAU-SK02', category: 'suc-khoe', species: 'meo',
    name: 'Gel Dinh Dưỡng Cho Mèo (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Gel bổ sung dinh dưỡng dạng tuýp.',
    mainIngredients: 'Thông tin thành phần lấy theo nhãn sản phẩm thật khi cửa hàng nhập hàng',
    firstFeeding: 'Chỉ dùng theo hướng dẫn trên bao bì. Hỏi bác sĩ thú y trước khi dùng cho thú đang mang thai, còn nhỏ hoặc đang điều trị bệnh.',
    variants: [{ label: 'Tuýp 120 g', price: 185000 }]
  },
  {
    code: 'dp-118', sku: 'MAU-SK03', category: 'suc-khoe', species: 'cho',
    name: 'Bộ Bàn Chải Và Gel Đánh Răng (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Bàn chải xỏ ngón và gel đánh răng dành cho chó.',
    mainIngredients: 'Bàn chải silicon, gel đánh răng',
    firstFeeding: 'Chỉ dùng theo hướng dẫn trên bao bì. Hỏi bác sĩ thú y trước khi dùng cho thú đang mang thai, còn nhỏ hoặc đang điều trị bệnh.',
    variants: [{ label: 'Bộ', price: 99000 }]
  },
  {
    code: 'dp-119', sku: 'MAU-SK04', category: 'suc-khoe', species: 'meo',
    name: 'Nhỏ Gáy Phòng Ve Rận Cho Mèo (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Dung dịch nhỏ gáy phòng ve, rận, bọ chét.',
    mainIngredients: 'Thông tin hoạt chất lấy theo nhãn sản phẩm thật khi cửa hàng nhập hàng',
    firstFeeding: 'Chỉ dùng theo hướng dẫn trên bao bì. Hỏi bác sĩ thú y trước khi dùng cho thú đang mang thai, còn nhỏ hoặc đang điều trị bệnh.',
    variants: [{ label: 'Hộp 1 tuýp', price: 145000 }]
  },

  // ---- Đồ chơi ----
  {
    code: 'dp-120', sku: 'MAU-DC04', category: 'do-choi', species: 'meo',
    name: 'Trụ Cào Móng Dây Thừng (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Trụ quấn dây thừng cho mèo mài móng, có bóng treo.',
    mainIngredients: 'Gỗ ép, dây thừng sợi đay, vải nỉ',
    variants: [{ label: 'Cao 40 cm', price: 159000 }, { label: 'Cao 60 cm', price: 219000 }]
  },
  {
    code: 'dp-121', sku: 'MAU-DC05', category: 'do-choi', species: 'cho',
    name: 'Bóng Cao Su Giấu Đồ Thưởng (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Bóng rỗng nhét được đồ thưởng, giúp chó vận động và đỡ buồn chán.',
    mainIngredients: 'Cao su tự nhiên',
    variants: [{ label: 'Cái', price: 79000 }]
  }
];
