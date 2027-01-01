/**
 * DOCA PET — Trạng thái đăng nhập phía trình duyệt.
 * Phiên đăng nhập nằm trong cookie httpOnly do máy chủ đặt, nên JavaScript không đọc được token;
 * ở đây chỉ hỏi máy chủ "tôi là ai" (/api/auth/me) và giữ lại thông tin hiển thị.
 *
 *   DocaAuth.ready.then(function (user) { ... user hoặc null ... });
 */
(function (global) {
  'use strict';

  var Api = global.DocaApi;
  var listeners = [];

  var auth = {
    user: null,

    onChange: function (fn) { listeners.push(fn); },

    login: function (email, password) {
      return Api.post('/api/auth/login', { email: email, password: password }).then(setUser);
    },

    register: function (data) {
      return Api.post('/api/auth/register', data).then(setUser);
    },

    logout: function () {
      return Api.post('/api/auth/logout').then(function () { setUser({ user: null }); });
    },

    updateProfile: function (data) {
      return Api.put('/api/auth/me', data).then(setUser);
    },

    /** Đặt mật khẩu mới bằng link trong email quên mật khẩu; xong thì đăng nhập luôn */
    resetPassword: function (token, password) {
      return Api.post('/api/auth/reset-password', { token: token, password: password }).then(setUser);
    },

    changePassword: function (currentPassword, newPassword) {
      return Api.put('/api/auth/password', { currentPassword: currentPassword, newPassword: newPassword });
    },

    isStaff: function () {
      return Boolean(auth.user && (auth.user.role === 'staff' || auth.user.role === 'admin'));
    }
  };

  function setUser(data) {
    auth.user = data && data.user ? data.user : null;
    listeners.forEach(function (fn) { fn(auth.user); });
    return auth.user;
  }

  // Lỗi mạng thì coi như chưa đăng nhập, trang vẫn dùng được ở chế độ khách
  // loadError: máy chủ lỗi hoặc mất mạng nên chưa biết có đăng nhập hay không (khác với "chưa đăng nhập")
  auth.loadError = null;
  auth.ready = Api.get('/api/auth/me').then(setUser, function (err) { auth.loadError = err; return null; });

  /** Chưa kiểm tra được đăng nhập: báo lý do và nút thử lại, không đẩy sang trang đăng nhập */
  auth.showLoadError = function (el) {
    el.textContent = auth.loadError.message + ' ';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-outline';
    btn.textContent = 'Tải lại trang';
    btn.addEventListener('click', function () { global.location.reload(); });
    el.appendChild(btn);
    el.setAttribute('role', 'alert');
    el.hidden = false;
  };

  /** Chuyển về trang đăng nhập, kèm địa chỉ để quay lại sau khi đăng nhập */
  auth.redirectToLogin = function () {
    var back = global.location.pathname + global.location.search + global.location.hash;
    global.location.href = '/login.html?next=' + encodeURIComponent(back);
  };

  /** Chỉ cho quay về đường dẫn nội bộ, tránh bị lợi dụng để chuyển sang trang lạ */
  auth.safeNext = function (fallback) {
    var next = new URLSearchParams(global.location.search).get('next') || '';
    return /^\/(?!\/)/.test(next) ? next : (fallback || '/index.html');
  };

  global.DocaAuth = auth;
})(window);
