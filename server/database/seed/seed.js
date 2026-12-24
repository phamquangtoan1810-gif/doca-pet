/**
 * Nạp dữ liệu ban đầu: danh mục, 100 món + 26 sản phẩm mẫu, hàng thật của cửa hàng (Freshtrino và
 * 50 món theo ảnh cửa hàng, xem shop-products.js), mã giảm giá, tài khoản quản trị.
 * Chạy lại nhiều lần không sinh dữ liệu trùng (dùng INSERT ... ON DUPLICATE KEY UPDATE).
 * Tồn kho chỉ đặt khi tạo biến thể mới, chạy lại seed KHÔNG ghi đè tồn kho đang có.
 *
 *   npm run db:seed
 */
'use strict';

const crypto = require('crypto');
const config = require('../../src/config');
const db = require('../../src/db');
const { hashPassword } = require('../../src/utils/password');
const catalog = require('./catalog-data');
const accessories = require('./accessories');
const freshtrino = require('./freshtrino');
const shopProducts = require('./shop-products');
const { migrate } = require('../migrate');

const INITIAL_STOCK = 50;

// Từ 25/12/2026 web chỉ bán hàng thật của cửa hàng: 100 món bếp tự nấu (catalog-data.js) và 26 sản phẩm mẫu
// (accessories.js) vẫn nạp vào CSDL để đơn cũ và báo cáo còn tra được, nhưng để ẩn (is_active = 0).
// Muốn hiện lại một món: trang quản trị → Sản phẩm và giá → bật lại.
const HIDE_OLD_PRODUCTS = true;

const CATEGORIES = [
  { slug: 'pate', name: 'Pate & thức ăn ướt', isFood: 1, sort: 1 },
  { slug: 'hat-say', name: 'Hạt sấy lạnh', isFood: 1, sort: 2 },
  { slug: 'sup-thuong', name: 'Súp thưởng', isFood: 1, sort: 3 },
  { slug: 'banh-thuong', name: 'Bánh thưởng', isFood: 1, sort: 4 },
  { slug: 'hat-kho', name: 'Thức ăn hạt khô', isFood: 1, sort: 5 },
  { slug: 'vong-co-day-dat', name: 'Vòng cổ & dây dắt', isFood: 0, group: 'Phụ kiện & đồ dùng', sort: 10, description: 'Nhóm có sản phẩm mẫu để thử nghiệm' },
  { slug: 'bat-binh', name: 'Bát & bình nước', isFood: 0, group: 'Phụ kiện & đồ dùng', sort: 11, description: 'Nhóm có sản phẩm mẫu để thử nghiệm' },
  { slug: 'nem-nha', name: 'Nệm, nhà & chuồng', isFood: 0, group: 'Phụ kiện & đồ dùng', sort: 12, description: 'Nhóm có sản phẩm mẫu để thử nghiệm' },
  { slug: 'van-chuyen', name: 'Balo & túi vận chuyển', isFood: 0, group: 'Phụ kiện & đồ dùng', sort: 13, description: 'Nhóm có sản phẩm mẫu để thử nghiệm' },
  { slug: 'quan-ao', name: 'Quần áo', isFood: 0, group: 'Phụ kiện & đồ dùng', sort: 14 },
  { slug: 'cat-ve-sinh', name: 'Cát vệ sinh', isFood: 0, group: 'Vệ sinh', sort: 20, description: 'Nhóm có sản phẩm mẫu để thử nghiệm' },
  { slug: 'khay-ta', name: 'Khay, tã & túi vệ sinh', isFood: 0, group: 'Vệ sinh', sort: 21, description: 'Nhóm có sản phẩm mẫu để thử nghiệm' },
  { slug: 'cham-soc', name: 'Tắm & vệ sinh', isFood: 0, group: 'Vệ sinh', sort: 22, description: 'Nhóm có sản phẩm mẫu để thử nghiệm' },
  { slug: 'phong-ve-ran', name: 'Phòng ve rận', isFood: 0, group: 'Sức khỏe', sort: 30, description: 'Chỉ bán sản phẩm không kê đơn. Đọc kỹ hướng dẫn trên bao bì và hỏi bác sĩ thú y trước khi dùng.' },
  { slug: 'bo-sung', name: 'Vitamin & men tiêu hóa', isFood: 0, group: 'Sức khỏe', sort: 31, description: 'Chỉ bán sản phẩm không kê đơn. Đọc kỹ hướng dẫn trên bao bì và hỏi bác sĩ thú y trước khi dùng.' },
  { slug: 'do-choi', name: 'Đồ chơi', isFood: 0, group: 'Đồ chơi', sort: 40, description: 'Nhóm có sản phẩm mẫu để thử nghiệm' },
  { slug: 'cao-mong', name: 'Bàn cào móng', isFood: 0, group: 'Đồ chơi', sort: 41, description: 'Nhóm có sản phẩm mẫu để thử nghiệm' }
];

// Danh mục cũ (12/2026) đã tách thành các danh mục con ở trên: ẩn đi nếu không còn sản phẩm nào
const RETIRED_CATEGORIES = ['do-dung', 'suc-khoe'];

// Ảnh dự phòng theo nhóm cho sản phẩm mẫu chưa có ảnh (assets/fallback)
const FALLBACK_BY_GROUP = { 'Phụ kiện & đồ dùng': 'do-dung', 'Vệ sinh': 'cat-ve-sinh', 'Sức khỏe': 'suc-khoe', 'Đồ chơi': 'do-choi' };
const FALLBACK_BY_CATEGORY = { 'cham-soc': 'cham-soc' };

const VOUCHERS = [
  { code: 'DOCA10', description: 'Giảm 10% tiền món', type: 'percent', value: 10, min: 0 },
  { code: 'CHAO10', description: 'Mã chào khách mới: giảm 10%', type: 'percent', value: 10, min: 0 },
  { code: 'BEPMOI', description: 'Giảm 25.000đ cho đơn từ 250.000đ', type: 'fixed', value: 25000, min: 250000 }
];

async function upsertProduct(categoryIds, p) {
  await db.query(
    `INSERT INTO products
       (code, sku, name, category_id, species, needs, main_ingredients, short_desc, nutrition,
        storage_badge, storage_detail, first_feeding, image_url, fallback_image,
        is_featured, in_strip, is_sample)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), category_id = VALUES(category_id), species = VALUES(species),
       needs = VALUES(needs), main_ingredients = VALUES(main_ingredients), short_desc = VALUES(short_desc),
       nutrition = VALUES(nutrition), storage_badge = VALUES(storage_badge),
       storage_detail = VALUES(storage_detail), first_feeding = VALUES(first_feeding),
       image_url = VALUES(image_url), fallback_image = VALUES(fallback_image),
       is_featured = VALUES(is_featured), in_strip = VALUES(in_strip), is_sample = VALUES(is_sample)`,
    [
      p.code, p.sku, p.name, categoryIds[p.category], p.species,
      p.needs ? JSON.stringify(p.needs) : null,
      p.mainIngredients || null, p.shortDesc || null,
      p.nutrition ? JSON.stringify(p.nutrition) : null,
      p.storageBadge || null, p.storageDetail || null, p.firstFeeding || null,
      p.image || null, p.fallbackImage || null,
      p.featured ? 1 : 0, p.inStrip ? 1 : 0, p.isSample ? 1 : 0
    ]
  );
  const [row] = await db.query('SELECT id FROM products WHERE code = ?', [p.code]);

  for (let i = 0; i < p.variants.length; i += 1) {
    const v = p.variants[i];
    // Tồn kho chỉ đặt lúc tạo mới; giá và thứ tự thì cập nhật theo dữ liệu gốc
    await db.query(
      `INSERT INTO product_variants (product_id, label, grams, price, stock, sort_order)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE grams = VALUES(grams), price = VALUES(price), sort_order = VALUES(sort_order)`,
      [row.id, v.label, v.grams || null, v.price, INITIAL_STOCK, i]
    );
  }
}

async function seed() {
  // 0. Bổ sung cột mới cho CSDL cũ (vd categories.group_name) trước khi ghi
  await migrate(db.query);

  // 1. Danh mục
  for (const c of CATEGORIES) {
    await db.query(
      `INSERT INTO categories (slug, name, description, is_food, group_name, sort_order) VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name), is_food = VALUES(is_food), group_name = VALUES(group_name),
         sort_order = VALUES(sort_order)`,
      [c.slug, c.name, c.description || null, c.isFood, c.group || null, c.sort]
    );
  }
  const categoryIds = {};
  for (const row of await db.query('SELECT id, slug FROM categories')) categoryIds[row.slug] = row.id;

  // 2. 100 món thức ăn (dữ liệu gốc) + 26 sản phẩm mẫu (phụ kiện & đồ dùng, vệ sinh, sức khỏe, đồ chơi)
  for (const p of catalog.products) {
    await upsertProduct(categoryIds, {
      ...p,
      code: p.id
    });
  }
  // Thức ăn hạt khô Freshtrino: hàng thật cửa hàng đang bán (giá tạm, chưa có thành phần, xem freshtrino.js)
  for (const p of freshtrino) await upsertProduct(categoryIds, p);
  const groupOf = {};
  for (const c of CATEGORIES) groupOf[c.slug] = c.group;
  const fallbackOf = (slug) => `assets/fallback/${FALLBACK_BY_CATEGORY[slug] || FALLBACK_BY_GROUP[groupOf[slug]] || (groupOf[slug] ? 'do-dung' : slug)}.svg`;
  // Hàng thật theo ảnh cửa hàng (giá tạm theo thị trường, xem shop-products.js và docs/09)
  for (const p of shopProducts) await upsertProduct(categoryIds, { ...p, fallbackImage: fallbackOf(p.category) });
  for (const a of accessories) {
    const fallback = `assets/fallback/${FALLBACK_BY_CATEGORY[a.category] || FALLBACK_BY_GROUP[groupOf[a.category]] || 'do-dung'}.svg`;
    await upsertProduct(categoryIds, {
      ...a,
      isSample: true,
      fallbackImage: fallback,
      image: a.image || fallback,
      variants: a.variants
    });
  }

  if (HIDE_OLD_PRODUCTS) {
    const oldCodes = catalog.products.map((p) => p.id).concat(accessories.map((a) => a.code));
    await db.query('UPDATE products SET is_active = 0, is_featured = 0, in_strip = 0 WHERE code IN (?)', [oldCodes]);
  }

  // Sau khi sản phẩm đã chuyển sang danh mục con, ẩn danh mục cũ không còn món nào
  for (const slug of RETIRED_CATEGORIES) {
    await db.query(
      `UPDATE categories c SET c.is_active = 0
       WHERE c.slug = ? AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category_id = c.id)`,
      [slug]
    );
  }

  // 3. Mã giảm giá
  for (const v of VOUCHERS) {
    await db.query(
      `INSERT INTO vouchers (code, description, discount_type, discount_value, min_subtotal)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE description = VALUES(description)`,
      [v.code, v.description, v.type, v.value, v.min]
    );
  }

  // 4. Tài khoản quản trị (chỉ tạo nếu chưa có)
  let generatedPassword = null;
  const existing = await db.query('SELECT id FROM users WHERE email = ?', [config.admin.email]);
  if (!existing.length) {
    let password = config.admin.password;
    if (!password) {
      generatedPassword = crypto.randomBytes(9).toString('base64url');
      password = generatedPassword;
    }
    await db.query(
      `INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, 'admin')`,
      ['Quản trị viên DOCA PET', config.admin.email, await hashPassword(password)]
    );
  }

  const [counts] = await db.query(
    `SELECT (SELECT COUNT(*) FROM products) AS products,
            (SELECT COUNT(*) FROM product_variants) AS variants,
            (SELECT COUNT(*) FROM categories) AS categories,
            (SELECT COUNT(*) FROM vouchers) AS vouchers`
  );
  return { counts, adminEmail: config.admin.email, generatedPassword };
}

module.exports = { seed };

if (require.main === module) {
  seed()
    .then(({ counts, adminEmail, generatedPassword }) => {
      console.log('Đã nạp dữ liệu:', counts);
      if (generatedPassword) {
        console.log(`\nĐã tạo tài khoản quản trị ${adminEmail}`);
        console.log(`Mật khẩu tạm (chỉ hiện MỘT lần, hãy đổi sau khi đăng nhập): ${generatedPassword}\n`);
      }
    })
    .catch((err) => {
      console.error('Nạp dữ liệu thất bại:', err.message);
      process.exitCode = 1;
    })
    .finally(() => db.pool.end());
}
