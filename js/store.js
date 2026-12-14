/**
 * DOCA PET — Quản lý Giỏ hàng, Mã giảm giá (DOCA10) và Lịch sử đơn hàng qua localStorage
 */
(function (global) {
  'use strict';

  var KEYS = {
    CART: 'docapet_cart_v1',
    META: 'docapet_meta_v1',
    ORDERS: 'docapet_orders_v1'
  };

  // ===== Quy tắc giá dùng chung cho MỌI trang (SPA, chi tiết món, thanh toán) =====
  // Muốn đổi ngưỡng miễn phí ship, phí ship hay mã giảm giá: chỉ sửa ở đây.
  var FREE_SHIP_THRESHOLD = 500000;

  var SHIPPING_METHODS = {
    standard: { label: 'Giao hàng tiêu chuẩn (2 – 4 ngày)', fee: 30000 },
    express: { label: 'Giao hỏa tốc 2H (Nội thành TP.HCM)', fee: 25000 }
  };
  var DEFAULT_SHIPPING = 'standard';

  // percent: giảm theo %; amount + minSubtotal: giảm số tiền cố định cho đơn từ minSubtotal
  var PROMO_CODES = {
    DOCA10: { percent: 10, message: 'Đã áp dụng mã DOCA10: giảm 10% tiền món ăn.' },
    CHAO10: { percent: 10, message: 'Đã áp dụng mã CHAO10: giảm 10% tiền món ăn.' },
    BEPMOI: { amount: 25000, minSubtotal: 250000, message: 'Đã áp dụng mã BEPMOI: giảm 25.000đ cho đơn từ 250.000đ.' }
  };

  // Gói giao định kỳ được giảm 10% trên đơn giá
  var SUBSCRIPTION_DISCOUNT = 0.1;

  var PAYMENT_LABELS = {
    vietqr: 'Chuyển khoản VietQR',
    bank: 'Chuyển khoản khi bếp chốt đơn',
    cod: 'Thanh toán khi nhận hàng (COD)'
  };

  // Dự phòng trong bộ nhớ nếu trình duyệt chặn localStorage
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
      // Bỏ qua lỗi quota / private mode
    }
  }

  // Định dạng tiền VNĐ chuẩn kiểu 185.000đ
  function formatVND(amount) {
    var num = Math.round(Number(amount) || 0);
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ';
  }

  function getCart() {
    var items = readStorage(KEYS.CART, []);
    return Array.isArray(items) ? items : [];
  }

  function saveCart(items) {
    writeStorage(KEYS.CART, items);
  }

  function getMeta() {
    var meta = readStorage(KEYS.META, { promoCode: '', deliveryNote: '' });
    return {
      promoCode: (meta && meta.promoCode) ? String(meta.promoCode) : '',
      deliveryNote: (meta && meta.deliveryNote) ? String(meta.deliveryNote) : ''
    };
  }

  function saveMeta(partial) {
    var current = getMeta();
    var next = {
      promoCode: partial.promoCode !== undefined ? String(partial.promoCode) : current.promoCode,
      deliveryNote: partial.deliveryNote !== undefined ? String(partial.deliveryNote) : current.deliveryNote
    };
    writeStorage(KEYS.META, next);
    return next;
  }

  function getOrders() {
    var orders = readStorage(KEYS.ORDERS, []);
    return Array.isArray(orders) ? orders : [];
  }

  // Một dòng giỏ hàng được xác định bởi món + khối lượng + (mua lẻ / giao định kỳ)
  function isSameLine(item, productId, variantLabel, subscription) {
    return item.productId === productId &&
      item.variantLabel === variantLabel &&
      Boolean(item.subscription) === Boolean(subscription);
  }

  function addItem(product, variantLabel, quantity, options) {
    if (!product) return getCart();
    var subscription = Boolean(options && options.subscription);
    var qty = Math.max(1, parseInt(quantity, 10) || 1);
    var variant = null;

    for (var i = 0; i < product.variants.length; i += 1) {
      if (product.variants[i].label === variantLabel) {
        variant = product.variants[i];
        break;
      }
    }
    if (!variant) variant = product.variants[0];

    var cart = getCart();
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
    return cart;
  }

  function getSubscriptionPrice(price) {
    return Math.round((price * (1 - SUBSCRIPTION_DISCOUNT)) / 1000) * 1000;
  }

  function updateQuantity(productId, variantLabel, delta, subscription) {
    var cart = getCart();
    var next = [];
    for (var i = 0; i < cart.length; i += 1) {
      var item = cart[i];
      if (isSameLine(item, productId, variantLabel, subscription)) {
        var newQty = item.quantity + delta;
        if (newQty > 0) {
          item.quantity = newQty;
          next.push(item);
        }
      } else {
        next.push(item);
      }
    }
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

  function applyPromoCode(rawCode) {
    var code = String(rawCode || '').trim().toUpperCase();
    if (!code) {
      saveMeta({ promoCode: '' });
      return { ok: true, code: '', message: 'Đã gỡ mã giảm giá.' };
    }
    if (Object.prototype.hasOwnProperty.call(PROMO_CODES, code)) {
      saveMeta({ promoCode: code });
      return { ok: true, code: code, message: PROMO_CODES[code].message };
    }
    return { ok: false, code: code, message: 'Mã "' + code + '" chưa đúng. Bạn thử nhập DOCA10 nhé.' };
  }

  function computeDiscount(subtotal, code) {
    var promo = Object.prototype.hasOwnProperty.call(PROMO_CODES, code) ? PROMO_CODES[code] : null;
    if (!promo || subtotal <= 0) return 0;
    if (promo.percent) {
      return Math.round((subtotal * promo.percent / 100) / 1000) * 1000;
    }
    if (promo.amount && subtotal >= (promo.minSubtotal || 0)) {
      return Math.min(promo.amount, subtotal);
    }
    return 0;
  }

  // shippingMethod: 'standard' | 'express' (mặc định 'standard')
  function getTotals(shippingMethod) {
    var method = SHIPPING_METHODS[shippingMethod] ? shippingMethod : DEFAULT_SHIPPING;
    var cart = getCart();
    var meta = getMeta();
    var totalCount = 0;
    var subtotal = 0;

    for (var i = 0; i < cart.length; i += 1) {
      totalCount += cart[i].quantity;
      subtotal += cart[i].unitPrice * cart[i].quantity;
    }

    var activeCode = meta.promoCode;
    var discount = computeDiscount(subtotal, activeCode);

    var afterDiscount = Math.max(0, subtotal - discount);
    var shippingFee = subtotal === 0 ? 0 : (afterDiscount >= FREE_SHIP_THRESHOLD ? 0 : SHIPPING_METHODS[method].fee);
    var finalTotal = afterDiscount + shippingFee;

    return {
      totalCount: totalCount,
      subtotal: subtotal,
      promoCode: activeCode,
      discount: discount,
      shippingMethod: method,
      shippingFee: shippingFee,
      freeShipThreshold: FREE_SHIP_THRESHOLD,
      remainingForFreeShip: Math.max(0, FREE_SHIP_THRESHOLD - afterDiscount),
      finalTotal: finalTotal
    };
  }

  function placeOrder(customerInfo) {
    var cart = getCart();
    if (!cart.length) {
      return { ok: false, message: 'Giỏ hàng đang trống.' };
    }

    var totals = getTotals(customerInfo.shippingMethod);
    var meta = getMeta();
    var now = new Date();
    var paymentCode = PAYMENT_LABELS[customerInfo.paymentMethod] ? customerInfo.paymentMethod : 'cod';
    // Ghép địa chỉ đầy đủ để mọi trang hiển thị giống nhau
    var fullAddress = [customerInfo.address, customerInfo.district, customerInfo.city]
      .map(function (part) { return String(part || '').trim(); })
      .filter(Boolean)
      .join(', ');
    var stamp =
      String(now.getDate()).padStart(2, '0') +
      String(now.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(Math.floor(1000 + Math.random() * 9000));

    var order = {
      orderId: 'DC-' + stamp,
      createdAt: now.toISOString(),
      customer: {
        name: String(customerInfo.name || '').trim(),
        phone: String(customerInfo.phone || '').trim(),
        address: fullAddress,
        paymentCode: paymentCode,
        paymentMethod: PAYMENT_LABELS[paymentCode]
      },
      shippingMethod: totals.shippingMethod,
      shippingLabel: SHIPPING_METHODS[totals.shippingMethod].label,
      deliveryNote: String(customerInfo.deliveryNote !== undefined ? customerInfo.deliveryNote : meta.deliveryNote).trim(),
      promoCode: totals.promoCode,
      items: cart.map(function (item) {
        return Object.assign({}, item);
      }),
      subtotal: totals.subtotal,
      discount: totals.discount,
      shippingFee: totals.shippingFee,
      finalTotal: totals.finalTotal,
      status: 'Bếp đã ghi nhận đơn'
    };

    var orders = getOrders();
    orders.unshift(order);
    writeStorage(KEYS.ORDERS, orders);

    // Dọn giỏ hàng và xóa ghi chú đơn cũ sau khi đặt thành công
    clearCart();
    saveMeta({ deliveryNote: '', promoCode: '' });

    return { ok: true, order: order };
  }

  function reorderToCart(orderId) {
    var orders = getOrders();
    var target = null;
    for (var i = 0; i < orders.length; i += 1) {
      if (orders[i].orderId === orderId) {
        target = orders[i];
        break;
      }
    }
    if (!target) return false;

    var catalog = global.DocaCatalog;
    for (var j = 0; j < target.items.length; j += 1) {
      var line = target.items[j];
      var product = catalog ? catalog.getById(line.productId) : null;
      if (product) {
        addItem(product, line.variantLabel, line.quantity, { subscription: line.subscription });
      }
    }
    return true;
  }

  function clearOrders() {
    writeStorage(KEYS.ORDERS, []);
  }

  function findOrder(query) {
    var q = String(query || '').trim().toUpperCase();
    if (!q) return null;
    var orders = getOrders();
    for (var i = 0; i < orders.length; i += 1) {
      var ord = orders[i];
      if (String(ord.orderId).toUpperCase() === q || (ord.customer && ord.customer.phone === q)) {
        return ord;
      }
    }
    return null;
  }

  global.DocaStore = {
    FREE_SHIP_THRESHOLD: FREE_SHIP_THRESHOLD,
    SHIPPING_METHODS: SHIPPING_METHODS,
    SUBSCRIPTION_DISCOUNT: SUBSCRIPTION_DISCOUNT,
    getSubscriptionPrice: getSubscriptionPrice,
    findOrder: findOrder,
    formatVND: formatVND,
    getCart: getCart,
    getMeta: getMeta,
    saveMeta: saveMeta,
    getOrders: getOrders,
    addItem: addItem,
    updateQuantity: updateQuantity,
    removeItem: removeItem,
    clearCart: clearCart,
    applyPromoCode: applyPromoCode,
    getTotals: getTotals,
    placeOrder: placeOrder,
    reorderToCart: reorderToCart,
    clearOrders: clearOrders
  };
})(window);
