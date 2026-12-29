/**
 * DOCA PET — Hàm gọi API dùng chung cho mọi trang.
 *   DocaApi.get('/api/products').then(function (data) { ... })
 *   DocaApi.post('/api/orders', body)
 * Lỗi từ server ({ error: "..." }) được chuyển thành Error có .message tiếng Việt và .status.
 * Cookie đăng nhập được trình duyệt gửi kèm tự động (credentials: 'same-origin').
 */
(function (global) {
  'use strict';

  function request(method, path, body) {
    var options = {
      method: method,
      credentials: 'same-origin',
      headers: { Accept: 'application/json' }
    };
    if (body !== undefined) {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }

    return fetch(path, options).then(
      function (res) {
        return res.text().then(function (text) {
          var data = null;
          try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
          if (!res.ok) {
            var err = new Error((data && data.error) || 'Có lỗi xảy ra (mã ' + res.status + '). Vui lòng thử lại.');
            err.status = res.status;
            err.data = data; // trường thêm của máy chủ, vd { code: 'PRICE_CHANGED', priceChanges: [...] }
            throw err;
          }
          return data;
        });
      },
      function () {
        // fetch chỉ lỗi ở đây khi mất mạng hoặc máy chủ chưa chạy
        var err = new Error('Không kết nối được máy chủ. Kiểm tra mạng hoặc chạy "npm start" rồi tải lại trang.');
        err.status = 0;
        throw err;
      }
    );
  }

  function toQuery(params) {
    var parts = [];
    Object.keys(params || {}).forEach(function (key) {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
        parts.push(encodeURIComponent(key) + '=' + encodeURIComponent(params[key]));
      }
    });
    return parts.length ? '?' + parts.join('&') : '';
  }

  global.DocaApi = {
    request: request,
    get: function (path, params) { return request('GET', path + toQuery(params)); },
    post: function (path, body) { return request('POST', path, body || {}); },
    put: function (path, body) { return request('PUT', path, body || {}); },
    patch: function (path, body) { return request('PATCH', path, body || {}); },
    del: function (path) { return request('DELETE', path); }
  };
})(window);
