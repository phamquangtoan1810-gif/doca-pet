/**
 * THỨC ĂN HẠT KHÔ FRESHTRINO: hàng cửa hàng DOCA PET PLUS đang bán (cửa hàng xác nhận ngày 24/12/2026).
 *
 * Nguồn thông tin:
 * - Tên, quy cách 450g, đối tượng dùng: tin tuyển đại lý của Công ty CP Xuất nhập khẩu DOCA
 *   (timnhaphanphoi.vn, mã tin 47901), nhóm "Thức ăn hạt chó mèo (Freshtrino)".
 * - Nơi sản xuất (KCN Châu Đức, Bà Rịa - Vũng Tàu): tin tuyển đại lý trên và trang bán Alphatrino Puppy trên Tiki.
 * - Giá 55.000đ: GIÁ TẠM theo giá tham khảo trên thị trường (Tiki), chờ cửa hàng gửi giá bán thật (docs/09).
 *
 * Chưa có: thành phần, chỉ số dinh dưỡng, khẩu phần, ảnh sản phẩm thật. Không tự điền.
 * Ảnh: ảnh vẽ minh họa trong assets/fallback, thay khi có ảnh bao bì do cửa hàng cung cấp.
 */
'use strict';

const PRICE = 55000; // giá tạm, xem chú thích ở trên
const MADE_IN = 'Sản xuất tại Việt Nam (Khu công nghiệp Châu Đức, Bà Rịa - Vũng Tàu).';
const STORAGE = 'Sau khi mở, gấp kín miệng túi hoặc cho vào hộp kín, để nơi khô ráo, thoáng mát, tránh ánh nắng.';
const SWITCH_FOOD = 'Đổi từ thức ăn cũ sang dần trong vài ngày, trộn tăng dần phần hạt mới. Lượng cho ăn mỗi ngày theo bảng in trên bao bì.';

function item(code, sku, species, name, forWhom, fallback) {
  return {
    code, sku, category: 'hat-kho', species, name,
    shortDesc: `Thức ăn hạt khô ${forWhom}, thương hiệu Freshtrino, gói 450g. ${MADE_IN}`,
    mainIngredients: null,
    storageBadge: 'Để nơi khô mát',
    storageDetail: STORAGE,
    firstFeeding: SWITCH_FOOD,
    image: `assets/fallback/${fallback}.svg`,
    fallbackImage: `assets/fallback/${fallback}.svg`,
    variants: [{ label: 'Gói 450g', grams: 450, price: PRICE }]
  };
}

module.exports = [
  item('dp-127', 'FT-ALPHA-450', 'cho', 'Hạt Freshtrino Alphatrino Puppy Cho Chó Con', 'cho chó con', 'hat-kho'),
  item('dp-128', 'FT-RD7-450', 'cho', 'Hạt Freshtrino Regular Dog 7 Cho Chó Trưởng Thành', 'cho chó trưởng thành', 'hat-kho'),
  item('dp-129', 'FT-DOCADOG-450', 'cho', 'Hạt Freshtrino Doca Dog Cho Chó Mọi Lứa Tuổi', 'cho chó mọi lứa tuổi', 'hat-kho'),
  item('dp-130', 'FT-NEUTRINO-450', 'meo', 'Hạt Freshtrino Neutrino Cat Cho Mèo Con', 'cho mèo con', 'hat-kho'),
  item('dp-131', 'FT-BRUTRINO-450', 'meo', 'Hạt Freshtrino Brutrino Cat Cho Mèo Trưởng Thành', 'cho mèo trưởng thành', 'hat-kho')
];
