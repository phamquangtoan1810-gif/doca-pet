/**
 * DOCA PET — Giỏ hàng, mã giảm giá và đơn hàng phía trình duyệt.
 *
 * Phân vai giữa trình duyệt và máy chủ:
 *  - Giỏ hàng lưu trong localStorage (khách chưa đăng nhập vẫn chọn món được).
 *  - Tiền trong giỏ tính ở đây chỉ để HIỂN THỊ. Khi đặt hàng, máy chủ tính lại toàn bộ
 *    bằng giá trong CSDL; số tiền cuối cùng là số máy chủ trả về.
 *  - Mã giảm giá được máy chủ kiểm tra (/api/vouchers/check), ở đây chỉ nhớ lại quy tắc để hiển thị.
 *  - Đơn đã đặt: lưu bản sao trên máy để khách vãng lai xem lại, trạng thái mới nhất lấy từ máy chủ.
 */
(function (global) {
  'use strict';

  var Api = global.DocaApi;

  var KEYS = {
    CART: 'docapet_cart_v2',
    META: 'docapet_meta_v2',
    ORDERS: 'docapet_orders_v2'
  };

  // Giá trị mặc định; được thay bằng cấu hình thật từ /api/config khi tải trang
  var CONFIG = {
    freeShipThreshold: 500000,
    shippingMethods: {
      standard: { label: 'Giao hàng tiêu chuẩn (2 – 4 ngày)', shortLabel: 'Giao tiêu chuẩn', fee: 30000, delivery: { minDays: 2, maxDays: 4 } },
      express: { label: 'Giao hỏa tốc 2H (trong TP.HCM)', shortLabel: 'Hỏa tốc trong TP.HCM', fee: 25000, delivery: { hours: 2 }, area: { name: 'TP.HCM', match: ['hochiminh', 'hcm', 'saigon'] } }
    },
    deliveryHours: { open: 8, cutoff: 17 },
    defaultShipping: 'standard',
    subscriptionDiscount: 0.1
  };

  // Cách giao máy chủ đặt làm mặc định (dự phòng: cách đầu tiên trong danh sách)
  function defaultShipping() {
    if (CONFIG.shippingMethods[CONFIG.defaultShipping]) return CONFIG.defaultShipping;
    return Object.keys(CONFIG.shippingMethods)[0];
  }

  function loadConfig() {
    return Api.get('/api/config').then(
      function (data) { CONFIG = data; return CONFIG; },
      function () { return CONFIG; } // máy chủ lỗi thì vẫn hiển thị theo giá trị đang có
    );
  }
  var configReady = loadConfig();

  // Dự phòng trong bộ nhớ nếu trình duyệt chặn localStorage (chế độ riêng tư)
  var memoryFallback = {};

  function readStorage(key, fallbackValue) {
    try {
      var raw = global.localStorage.getItem(key);
      if (raw === null) return fallbackValue;
      return JSON.parse(raw);
    } catch (err) {
      return memoryFallback[key] !== undefined ? memoryFallback[key] : fallbackValue;
    }
  }

  function writeStorage(key, value) {
    memoryFallback[key] = value;
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      // Bỏ qua lỗi hết dung lượng / chế độ riêng tư
    }
  }

  // Định dạng tiền kiểu 185.000đ
  function formatVND(amount) {
    var num = Math.round(Number(amount) || 0);
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ';
  }

  function roundThousand(amount) {
    return Math.round(amount / 1000) * 1000;
  }

  // ==================== GIỎ HÀNG ====================
  function getCart() {
    var items = readStorage(KEYS.CART, []);
    return Array.isArray(items) ? items : [];
  }

  function saveCart(items) {
    writeStorage(KEYS.CART, items);
    notifyCartChange();
  }

  // Báo cho header / ngăn kéo giỏ hàng vẽ lại. Tab khác cập nhật qua sự kiện "storage".
  function notifyCartChange() {
    try { global.dispatchEvent(new CustomEvent('doca:cart-change')); } catch (err) { /* trình duyệt cũ */ }
  }
  global.addEventListener('storage', function (e) {
    if (e.key === KEYS.CART) notifyCartChange();
  });

  function getMeta() {
    var meta = readStorage(KEYS.META, {}) || {};
    return {
      promoCode: meta.promoCode ? String(meta.promoCode) : '',
      promo: meta.promo || null, // quy tắc voucher máy chủ trả về: { discountType, discountValue, minSubtotal, maxDiscount }
      deliveryNote: meta.deliveryNote ? String(meta.deliveryNote) : '',
      // Khóa của lần đặt đang dở: gửi lại (bấm hai lần, mạng chập chờn) vẫn dùng khóa cũ để máy chủ không tạo đơn thứ hai
      orderKey: meta.orderKey ? String(meta.orderKey) : ''
    };
  }

  function saveMeta(partial) {
    var next = getMeta();
    Object.keys(partial).forEach(function (k) { next[k] = partial[k]; });
    writeStorage(KEYS.META, next);
    return next;
  }

  // Một dòng giỏ hàng = món + quy cách + (mua lẻ / giao định kỳ)
  function isSameLine(item, productId, variantLabel, subscription) {
    return item.productId === productId &&
      item.variantLabel === variantLabel &&
      Boolean(item.subscription) === Boolean(subscription);
  }

  function getSubscriptionPrice(price) {
    return roundThousand(price * (1 - CONFIG.subscriptionDiscount));
  }

  /**
   * Thêm món vào giỏ.
   * @returns {{ ok: boolean, message?: string }} ok = false nếu vượt tồn kho
   */
  function addItem(product, variantLabel, quantity, options) {
    if (!product) return { ok: false, message: 'Không tìm thấy món.' };
    var subscription = Boolean(options && options.subscription);
    var qty = Math.max(1, parseInt(quantity, 10) || 1);

    var variant = null;
    for (var i = 0; i < product.variants.length; i += 1) {
      if (product.variants[i].label === variantLabel) { variant = product.variants[i]; break; }
    }
    if (!variant) variant = product.variants[0];

    // Không cho bỏ vào giỏ nhiều hơn số còn trong kho (cộng cả dòng mua lẻ và định kỳ)
    var cart = getCart();
    var inCart = 0;
    cart.forEach(function (it) { if (it.variantId === variant.id) inCart += it.quantity; });
    if (inCart + qty > variant.stock) {
      return {
        ok: false,
        message: variant.stock <= 0
          ? 'Quy cách ' + variant.label + ' đang tạm hết hàng.'
          : 'Chỉ còn ' + variant.stock + ' sản phẩm ' + variant.label + (inCart ? ' (giỏ đã có ' + inCart + ')' : '') + '.'
      };
    }

    var found = false;
    for (var j = 0; j < cart.length; j += 1) {
      if (isSameLine(cart[j], product.id, variant.label, subscription)) {
        cart[j].quantity += qty;
        found = true;
        break;
      }
    }

    if (!found) {
      cart.push({
        productId: product.id,
        variantId: variant.id,
        sku: product.sku,
        name: product.name,
        speciesLabel: product.speciesLabel,
        categoryLabel: product.categoryLabel,
        variantLabel: variant.label,
        grams: variant.grams,
        unitPrice: subscription ? getSubscriptionPrice(variant.price) : variant.price,
        originalPrice: variant.price,
        subscription: subscription,
        quantity: qty,
        image: product.image,
        fallbackImage: product.fallbackImage
      });
    }

    saveCart(cart);
    return { ok: true };
  }

  function updateQuantity(productId, variantLabel, delta, subscription) {
    var next = [];
    getCart().forEach(function (item) {
      if (isSameLine(item, productId, variantLabel, subscription)) {
        var newQty = item.quantity + delta;
        if (newQty > 0) {
          item.quantity = newQty;
          next.push(item);
        }
      } else {
        next.push(item);
      }
    });
    saveCart(next);
    return next;
  }

  function removeItem(productId, variantLabel, subscription) {
    var cart = getCart().filter(function (item) {
      return !isSameLine(item, productId, variantLabel, subscription);
    });
    saveCart(cart);
    return cart;
  }

  function clearCart() {
    saveCart([]);
  }

  // Đặt lại một dòng vừa xóa (nút "Hoàn tác") ở đúng vị trí cũ
  function restoreLine(line, index) {
    var cart = getCart();
    var pos = Math.max(0, Math.min(index === undefined ? cart.length : index, cart.length));
    cart.splice(pos, 0, line);
    saveCart(cart);
  }

  /**
   * Đồng bộ giỏ với danh mục mới nhất: cập nhật giá, bỏ món đã ngừng bán.
   * Gọi sau khi DocaCatalog.ready để giá trong giỏ không bị cũ.
   * @returns {string[]} tên các món bị bỏ khỏi giỏ
   */
  function syncCartWithCatalog(catalog) {
    var removed = [];
    var next = [];
    getCart().forEach(function (item) {
      var found = catalog.findVariant(item.variantId);
      if (!found) {
        removed.push(item.name + ' (' + item.variantLabel + ')');
        return;
      }
      item.originalPrice = found.variant.price;
      item.unitPrice = item.subscription ? getSubscriptionPrice(found.variant.price) : found.variant.price;
      item.image = found.product.image;
      next.push(item);
    });
    saveCart(next);
    return removed;
  }

  // ==================== MÃ GIẢM GIÁ ====================
  function getSubtotal() {
    return getCart().reduce(function (sum, it) { return sum + it.unitPrice * it.quantity; }, 0);
  }

  /**
   * Kiểm tra mã với máy chủ. Mã rỗng = gỡ mã.
   * @returns {Promise<{ ok: boolean, code: string, message: string }>}
   */
  function applyPromoCode(rawCode) {
    var code = String(rawCode || '').trim().toUpperCase();
    if (!code) {
      saveMeta({ promoCode: '', promo: null });
      return Promise.resolve({ ok: true, code: '', message: 'Đã gỡ mã giảm giá.' });
    }
    return Api.post('/api/vouchers/check', { code: code, subtotal: getSubtotal() }).then(
      function (data) {
        saveMeta({
          promoCode: data.code,
          promo: promoRule(data)
        });
        return { ok: true, code: data.code, message: data.message };
      },
      function (err) {
        return { ok: false, code: code, message: err.message };
      }
    );
  }

  // Cùng công thức với server/src/services/pricing.js (chỉ để hiển thị)
  function computeDiscount(subtotal, promo) {
    if (!promo || subtotal <= 0 || subtotal < (promo.minSubtotal || 0)) return 0;
    var discount = promo.discountType === 'percent'
      ? roundThousand(subtotal * promo.discountValue / 100)
      : promo.discountValue;
    if (promo.maxDiscount) discount = Math.min(discount, promo.maxDiscount);
    return Math.min(discount, subtotal);
  }

  // shippingMethod: 'standard' | 'express' (mặc định 'standard')
  function getTotals(shippingMethod) {
    var method = CONFIG.shippingMethods[shippingMethod] ? shippingMethod : defaultShipping();
    var cart = getCart();
    var meta = getMeta();
    var totalCount = 0;
    var subtotal = 0;
    cart.forEach(function (it) {
      totalCount += it.quantity;
      subtotal += it.unitPrice * it.quantity;
    });

    var discount = computeDiscount(subtotal, meta.promo);
    var afterDiscount = Math.max(0, subtotal - discount);
    var shippingFee = subtotal === 0 ? 0 : (afterDiscount >= CONFIG.freeShipThreshold ? 0 : CONFIG.shippingMethods[method].fee);

    return {
      totalCount: totalCount,
      subtotal: subtotal,
      promoCode: meta.promoCode,
      // Mã đã nhận nhưng giỏ chưa đủ điều kiện (vd bớt món sau khi áp mã)
      promoNotMet: Boolean(meta.promo && discount === 0 && subtotal > 0),
      discount: discount,
      shippingMethod: method,
      shippingFee: shippingFee,
      freeShipThreshold: CONFIG.freeShipThreshold,
      remainingForFreeShip: Math.max(0, CONFIG.freeShipThreshold - afterDiscount),
      finalTotal: afterDiscount + shippingFee
    };
  }

  // ==================== ĐẶT HÀNG & LỊCH SỬ ĐƠN ====================
  function getOrders() {
    var orders = readStorage(KEYS.ORDERS, []);
    return Array.isArray(orders) ? orders : [];
  }

  function saveOrders(orders) {
    writeStorage(KEYS.ORDERS, orders.slice(0, 50));
  }

  function rememberOrder(order) {
    var orders = getOrders().filter(function (o) { return o.orderId !== order.orderId; });
    orders.unshift(order);
    saveOrders(orders);
  }

  function newOrderKey() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') return global.crypto.randomUUID();
    var s = '';
    for (var i = 0; i < 4; i++) s += Math.random().toString(36).slice(2, 10);
    return (Date.now().toString(36) + s).slice(0, 40);
  }

  /** Cập nhật đơn giá trong giỏ theo giá mới máy chủ báo (khách xem lại tổng tiền rồi đặt lần nữa) */
  function applyPriceChanges(changes) {
    var cart = getCart();
    (changes || []).forEach(function (c) {
      cart.forEach(function (it) {
        if (String(it.variantId) === String(c.variantId) && Boolean(it.subscription) === Boolean(c.subscription)) {
          it.unitPrice = c.newPrice;
        }
      });
    });
    saveCart(cart);
  }

  /** Quy tắc mã giảm giá lưu lại để hiển thị, từ dữ liệu máy chủ trả về */
  function promoRule(data) {
    return {
      discountType: data.discountType,
      discountValue: data.discountValue,
      minSubtotal: data.minSubtotal,
      maxDiscount: data.maxDiscount
    };
  }

  /**
   * Gửi đơn lên máy chủ.
   * @param {{ name, phone, email?, address, district?, city?, deliveryNote?, paymentMethod, shippingMethod? }} info
   * @returns {Promise<{ ok: boolean, order?: object, message?: string, priceChanges?: object[], totalChanged?: boolean, placedOrderCode?: string }>}
   */
  function placeOrder(info) {
    var cart = getCart();
    if (!cart.length) return Promise.resolve({ ok: false, message: 'Giỏ hàng đang trống.' });
    var meta = getMeta();
    var orderKey = meta.orderKey || saveMeta({ orderKey: newOrderKey() }).orderKey;

    var body = {
      customer: {
        name: info.name,
        phone: info.phone,
        email: info.email || undefined,
        address: info.address,
        district: info.district,
        city: info.city
      },
      deliveryNote: info.deliveryNote !== undefined ? info.deliveryNote : meta.deliveryNote,
      paymentMethod: info.paymentMethod,
      shippingMethod: info.shippingMethod || defaultShipping(),
      voucherCode: meta.promoCode || undefined,
      requestKey: orderKey,
      // Tổng tiền khách đang thấy, để máy chủ báo lại khi tổng đã đổi (vd mã giảm giá vừa bị sửa)
      expectedTotal: getTotals(info.shippingMethod).finalTotal,
      // Tiền do máy chủ tự tính từ CSDL. expectedUnitPrice là đơn giá khách đang thấy, chỉ để máy chủ
      // báo lại khi giá đã đổi thay vì âm thầm tạo đơn theo giá mới
      items: cart.map(function (it) {
        return {
          variantId: it.variantId,
          quantity: it.quantity,
          subscription: Boolean(it.subscription),
          expectedUnitPrice: typeof it.unitPrice === 'number' ? it.unitPrice : undefined
        };
      })
    };

    return Api.post('/api/orders', body).then(
      function (order) {
        rememberOrder(order);
        clearCart();
        saveMeta({ deliveryNote: '', promoCode: '', promo: null, orderKey: '' });
        return { ok: true, order: order };
      },
      function (err) {
        var data = err.data || {};
        if (data.code === 'PRICE_CHANGED') {
          applyPriceChanges(data.priceChanges);
          return { ok: false, message: err.message, priceChanges: data.priceChanges };
        }
        if (data.code === 'TOTAL_CHANGED') {
          // Lấy lại quy tắc mã và phí giao mới rồi vẽ lại tổng tiền; khách xem rồi bấm đặt lần nữa
          if (data.voucher) saveMeta({ promoCode: data.voucher.code, promo: promoRule(data.voucher) });
          return loadConfig().then(function () {
            notifyCartChange();
            return { ok: false, message: err.message, totalChanged: true };
          });
        }
        if (data.code === 'ORDER_ALREADY_PLACED') {
          // Lần bấm trước đã tạo đơn (phản hồi bị mất) nhưng khách đã sửa giỏ hoặc thông tin: giữ giỏ,
          // bỏ khóa cũ để lần bấm sau là một đơn mới do khách chủ động đặt
          saveMeta({ orderKey: '' });
          return { ok: false, message: err.message, placedOrderCode: data.orderCode };
        }
        return { ok: false, message: err.message };
      }
    );
  }

  /** Tra cứu một đơn trên máy chủ bằng mã đơn + số điện thoại */
  function lookupOrder(code, phone) {
    return Api.get('/api/orders/lookup', { code: String(code || '').trim(), phone: phone }).then(function (order) {
      // Cập nhật bản sao trên máy nếu đơn này đã từng đặt từ trình duyệt này
      if (getOrders().some(function (o) { return o.orderId === order.orderId; })) rememberOrder(order);
      return order;
    });
  }

  function cancelOrder(code, phone) {
    return Api.post('/api/orders/' + encodeURIComponent(code) + '/cancel', { phone: phone }).then(function (order) {
      rememberOrder(order);
      return order;
    });
  }

  /**
   * Lấy trạng thái mới nhất cho lịch sử đơn:
   *  - đã đăng nhập: lấy toàn bộ đơn của tài khoản từ máy chủ, gộp với đơn lưu trên máy
   *  - chưa đăng nhập: tra cứu lại từng đơn lưu trên máy (bằng mã + SĐT)
   * @returns {Promise<object[]>}
   */
  function syncOrders(isLoggedIn) {
    var local = getOrders();
    var refreshLocal = Promise.all(local.map(function (o) {
      return Api.get('/api/orders/lookup', { code: o.orderId, phone: o.customer.phone }).then(
        function (fresh) { return fresh; },
        function () { return o; } // không tra được thì giữ bản cũ
      );
    }));
    var fromAccount = isLoggedIn ? Api.get('/api/orders/me').catch(function () { return []; }) : Promise.resolve([]);

    return Promise.all([refreshLocal, fromAccount]).then(function (results) {
      var merged = {};
      results[0].concat(results[1]).forEach(function (o) { merged[o.orderId] = o; });
      var list = Object.keys(merged).map(function (k) { return merged[k]; });
      list.sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; });
      saveOrders(list);
      return list;
    });
  }

  // order: mã đơn (tìm trong đơn lưu trên máy) hoặc chính đơn lấy từ máy chủ
  function reorderToCart(order) {
    var target = order && typeof order === 'object' ? order : null;
    if (!target) getOrders().forEach(function (o) { if (o.orderId === order) target = o; });
    if (!target) return { ok: false, message: 'Không tìm thấy đơn.' };

    var catalog = global.DocaCatalog;
    var skipped = [];
    target.items.forEach(function (line) {
      var product = catalog ? catalog.getById(line.productId) : null;
      var res = product ? addItem(product, line.variantLabel, line.quantity, { subscription: line.subscription }) : { ok: false };
      if (!res.ok) skipped.push(line.name);
    });
    return skipped.length
      ? { ok: true, message: 'Một số món không thêm được do hết hàng hoặc ngừng bán: ' + skipped.join(', ') }
      : { ok: true };
  }

  // Chỉ xóa bản sao trên máy này; đơn trên máy chủ vẫn còn
  function clearOrders() {
    saveOrders([]);
  }

  global.DocaStore = {
    configReady: configReady,
    formatVND: formatVND,
    getSubscriptionPrice: getSubscriptionPrice,
    getCart: getCart,
    getMeta: getMeta,
    saveMeta: saveMeta,
    addItem: addItem,
    updateQuantity: updateQuantity,
    removeItem: removeItem,
    clearCart: clearCart,
    restoreLine: restoreLine,
    syncCartWithCatalog: syncCartWithCatalog,
    applyPromoCode: applyPromoCode,
    getTotals: getTotals,
    getOrders: getOrders,
    placeOrder: placeOrder,
    lookupOrder: lookupOrder,
    cancelOrder: cancelOrder,
    syncOrders: syncOrders,
    reorderToCart: reorderToCart,
    clearOrders: clearOrders
  };

  // Giữ các thuộc tính cũ (DocaStore.FREE_SHIP_THRESHOLD...) nhưng luôn đọc cấu hình mới nhất
  Object.defineProperty(global.DocaStore, 'FREE_SHIP_THRESHOLD', { get: function () { return CONFIG.freeShipThreshold; } });
  Object.defineProperty(global.DocaStore, 'SHIPPING_METHODS', { get: function () { return CONFIG.shippingMethods; } });
  Object.defineProperty(global.DocaStore, 'DEFAULT_SHIPPING', { get: defaultShipping });
  Object.defineProperty(global.DocaStore, 'DELIVERY_HOURS', { get: function () { return CONFIG.deliveryHours; } });
  // Tài khoản nhận chuyển khoản (null nếu cửa hàng chưa cấu hình)
  Object.defineProperty(global.DocaStore, 'shopInfo', { get: function () { return CONFIG.shop || { name: 'DOCA PET' }; } });
  Object.defineProperty(global.DocaStore, 'bankInfo', { get: function () { return CONFIG.bank || null; } });
  Object.defineProperty(global.DocaStore, 'SUBSCRIPTION_DISCOUNT', { get: function () { return CONFIG.subscriptionDiscount; } });
})(window);
