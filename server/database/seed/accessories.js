/**
 * SẢN PHẨM MẪU (dữ liệu thử nghiệm) cho nhóm chăm sóc và đồ chơi.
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
    code: 'dp-106', sku: 'MAU-DC03', category: 'do-choi', species: 'chung',
    name: 'Bát Ăn Chậm Chống Nuốt Vội (mẫu)',
    shortDesc: 'Sản phẩm mẫu. Bát có gờ giúp thú cưng ăn chậm, đỡ nôn trớ.',
    mainIngredients: 'Nhựa PP an toàn thực phẩm',
    variants: [{ label: 'Size S', price: 99000 }, { label: 'Size L', price: 139000 }]
  }
];
