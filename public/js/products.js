/**
 * DOCA PET — Danh mục sản phẩm, tải từ API /api/products.
 *
 * Trước đây 100 món được viết cứng trong file này. Từ khi có backend, dữ liệu nằm trong MySQL
 * (dữ liệu gốc để nạp: server/database/seed/catalog-data.js) và được sửa qua trang quản trị.
 *
 * Vì tải qua mạng mất thời gian, các trang phải chờ DocaCatalog.ready trước khi dùng:
 *   DocaCatalog.ready.then(function () { ... DocaCatalog.products ... });
 */
(function (global) {
  'use strict';

  var catalog = {
    products: [],
    categories: [],
    labels: { species: {}, category: {}, needs: {} },
    loadError: null,

    getById: function (id) {
      for (var i = 0; i < catalog.products.length; i += 1) {
        if (catalog.products[i].id === id) return catalog.products[i];
      }
      return null;
    },

    /** Tìm biến thể (khối lượng / quy cách) theo id trong CSDL */
    findVariant: function (variantId) {
      for (var i = 0; i < catalog.products.length; i += 1) {
        var variants = catalog.products[i].variants;
        for (var j = 0; j < variants.length; j += 1) {
          if (variants[j].id === variantId) return { product: catalog.products[i], variant: variants[j] };
        }
      }
      return null;
    },

    // Ảnh SVG nội tuyến cuối cùng, khi cả ảnh chính lẫn ảnh dự phòng đều không tải được
    getInlineSvgFallback: function (categoryLabel) {
      var title = (categoryLabel || 'DOCA PET').replace(/[<>&"]/g, '');
      var svg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">' +
        '<rect width="640" height="480" fill="#EFECE4"/>' +
        '<rect x="24" y="24" width="592" height="432" fill="none" stroke="#1E2420" stroke-opacity="0.18"/>' +
        '<text x="320" y="220" text-anchor="middle" font-family="Georgia,serif" font-size="28" fill="#1E2420">DOCA PET</text>' +
        '<text x="320" y="258" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#525B54">' + title + '</text>' +
        '</svg>';
      return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
    }
  };

  catalog.ready = global.DocaApi.get('/api/products').then(
    function (data) {
      catalog.products = data.products;
      catalog.categories = data.categories;
      catalog.labels.species = data.labels.species;
      catalog.labels.needs = data.labels.needs;
      data.categories.forEach(function (c) { catalog.labels.category[c.slug] = c.name; });
      return catalog;
    },
    function (err) {
      catalog.loadError = err;
      throw err;
    }
  );

  global.DocaCatalog = catalog;
})(window);
