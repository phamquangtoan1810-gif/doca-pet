/**
 * Nạp dữ liệu ban đầu: danh mục, 100 món + 21 sản phẩm mẫu, mã giảm giá, tài khoản quản trị.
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

const INITIAL_STOCK = 50;

const CATEGORIES = [
  { slug: 'pate', name: 'Pate nấu chậm', isFood: 1, sort: 1 },
  { slug: 'hat-say', name: 'Hạt sấy lạnh', isFood: 1, sort: 2 },
  { slug: 'sup-thuong', name: 'Súp thưởng', isFood: 1, sort: 3 },
  { slug: 'banh-thuong', name: 'Bánh thưởng', isFood: 1, sort: 4 },
  { slug: 'do-dung', name: 'Đồ dùng', isFood: 0, sort: 5, description: 'Nhóm có sản phẩm mẫu để thử nghiệm' },
  { slug: 'cat-ve-sinh', name: 'Cát & vệ sinh', isFood: 0, sort: 6, description: 'Nhóm có sản phẩm mẫu để thử nghiệm' },
  { slug: 'suc-khoe', name: 'Sức khỏe', isFood: 0, sort: 7,
    description: 'Chỉ bán sản phẩm không kê đơn. Đọc kỹ hướng dẫn trên bao bì và hỏi bác sĩ thú y trước khi dùng.' },
  { slug: 'cham-soc', name: 'Tắm & chăm sóc', isFood: 0, sort: 8, description: 'Nhóm có sản phẩm mẫu để thử nghiệm' },
  { slug: 'do-choi', name: 'Đồ chơi', isFood: 0, sort: 9, description: 'Nhóm có sản phẩm mẫu để thử nghiệm' }
];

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
  // 1. Danh mục
  for (const c of CATEGORIES) {
    await db.query(
      `INSERT INTO categories (slug, name, description, is_food, sort_order) VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name), is_food = VALUES(is_food), sort_order = VALUES(sort_order)`,
      [c.slug, c.name, c.description || null, c.isFood, c.sort]
    );
  }
  const categoryIds = {};
  for (const row of await db.query('SELECT id, slug FROM categories')) categoryIds[row.slug] = row.id;

  // 2. 100 món thức ăn (dữ liệu gốc) + 21 sản phẩm mẫu (đồ dùng, cát, sức khỏe, chăm sóc, đồ chơi)
  for (const p of catalog.products) {
    await upsertProduct(categoryIds, {
      ...p,
      code: p.id
    });
  }
  for (const a of accessories) {
    await upsertProduct(categoryIds, {
      ...a,
      isSample: true,
      fallbackImage: `assets/fallback/${a.category}.svg`,
      image: `assets/fallback/${a.category}.svg`,
      variants: a.variants
    });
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
