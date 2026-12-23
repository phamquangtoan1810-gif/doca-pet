/**
 * Đọc sản phẩm từ CSDL và chuyển sang định dạng JSON mà frontend đang dùng
 * (giữ nguyên tên trường như bản tĩnh trước đây: id, variants, needLabels, nutrition...).
 */
'use strict';

const db = require('../db');
const { todayVN } = require('./stock');

const SPECIES_LABELS = { cho: 'Cho Chó', meo: 'Cho Mèo', chung: 'Chó & Mèo' };
const NEED_LABELS = {
  'ken-an': 'Bé kén ăn',
  'luoi-uong-nuoc': 'Mèo lười uống nước',
  'tieu-hoa': 'Tiêu hóa nhạy cảm',
  'long-da': 'Lông da xỉn màu'
};

function parseJson(value, fallback) {
  if (value == null) return fallback;
  if (typeof value === 'object') return value; // mysql2 đã tự chuyển cột JSON
  try { return JSON.parse(value); } catch (e) { return fallback; }
}

function toProductDto(row, variants) {
  const needs = parseJson(row.needs, []);
  const n = parseJson(row.nutrition, null);
  return {
    id: row.code,
    dbId: row.id,
    sku: row.sku,
    name: row.name,
    species: row.species,
    speciesLabel: SPECIES_LABELS[row.species],
    category: row.category_slug,
    categoryLabel: row.category_name,
    isFood: Boolean(row.category_is_food),
    needs,
    needLabels: needs.map((k) => NEED_LABELS[k]).filter(Boolean),
    mainIngredients: row.main_ingredients || '',
    shortDesc: row.short_desc || '',
    nutrition: n ? {
      protein: n.protein, fat: n.fat, fiber: n.fiber, moisture: n.moisture, kcalPer100g: n.kcalPer100g
    } : null,
    variants: variants.map((v) => ({
      id: v.id, label: v.label, grams: v.grams, price: v.price, stock: v.stock,
      // Chỉ trả giá so sánh khi thật sự cao hơn giá bán
      compareAtPrice: v.compare_at_price && v.compare_at_price > v.price ? v.compare_at_price : null,
      isActive: v.is_active === undefined ? true : Boolean(v.is_active)
    })),
    storageBadge: row.storage_badge || '',
    storageDetail: row.storage_detail || '',
    firstFeeding: row.first_feeding || '',
    image: row.image_url || row.fallback_image,
    fallbackImage: row.fallback_image || 'assets/fallback/pate.svg',
    featured: Boolean(row.is_featured),
    inStrip: Boolean(row.in_strip),
    isSample: Boolean(row.is_sample),
    isActive: Boolean(row.is_active)
  };
}

// Số khách mua được = tồn kho trừ phần đã quá hạn dùng chưa hủy (services/stock.js). Tham số: hôm nay (giờ VN)
const SELLABLE_STOCK = `GREATEST(stock - COALESCE((SELECT SUM(b.qty_left) FROM stock_batches b
    WHERE b.variant_id = product_variants.id AND b.expires_on < ?), 0), 0) AS stock`;

const PRODUCT_SELECT = `
  SELECT p.*, c.slug AS category_slug, c.name AS category_name, c.is_food AS category_is_food
  FROM products p JOIN categories c ON c.id = p.category_id`;

/**
 * Danh sách sản phẩm kèm biến thể.
 * @param {{ includeInactive?: boolean }} opts includeInactive cho trang quản trị
 */
async function listProducts({ includeInactive = false } = {}) {
  const where = includeInactive ? '' : 'WHERE p.is_active = 1 AND c.is_active = 1';
  const rows = await db.query(`${PRODUCT_SELECT} ${where} ORDER BY c.sort_order, p.id`);
  if (!rows.length) return [];

  const variantWhere = includeInactive ? '' : 'AND is_active = 1';
  const variants = await db.query(
    `SELECT id, product_id, label, grams, price, compare_at_price, ${SELLABLE_STOCK}, is_active FROM product_variants
     WHERE product_id IN (?) ${variantWhere} ORDER BY product_id, sort_order, id`,
    [todayVN(), rows.map((r) => r.id)]
  );
  const byProduct = new Map();
  for (const v of variants) {
    if (!byProduct.has(v.product_id)) byProduct.set(v.product_id, []);
    byProduct.get(v.product_id).push(v);
  }
  return rows
    .map((r) => toProductDto(r, byProduct.get(r.id) || []))
    // Ở trang bán hàng, món không còn biến thể nào đang bán thì ẩn
    .filter((p) => includeInactive || p.variants.length > 0);
}

async function getProductByCode(code) {
  const rows = await db.query(`${PRODUCT_SELECT} WHERE p.code = ? AND p.is_active = 1 AND c.is_active = 1`, [code]);
  if (!rows.length) return null;
  const variants = await db.query(
    `SELECT id, label, grams, price, compare_at_price, ${SELLABLE_STOCK} FROM product_variants WHERE product_id = ? AND is_active = 1 ORDER BY sort_order, id`,
    [todayVN(), rows[0].id]
  );
  return toProductDto(rows[0], variants);
}

async function listCategories({ includeInactive = false } = {}) {
  const rows = await db.query(
    `SELECT c.id, c.slug, c.name, c.description, c.is_food, c.group_name, c.sort_order, c.is_active,
            (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) AS product_count
     FROM categories c ${includeInactive ? '' : 'WHERE c.is_active = 1'}
     ORDER BY c.sort_order, c.id`
  );
  return rows.map((c) => ({
    id: c.id, slug: c.slug, name: c.name, description: c.description,
    isFood: Boolean(c.is_food), group: c.group_name || null, sortOrder: c.sort_order, isActive: Boolean(c.is_active),
    productCount: c.product_count
  }));
}

module.exports = { SPECIES_LABELS, NEED_LABELS, listProducts, getProductByCode, listCategories, toProductDto };
