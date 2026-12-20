// js/password-reset.js — Quên mật khẩu (forgot-password.html) và đặt mật khẩu mới (reset-password.html)
(function () {
  'use strict';

  const errorEl = document.getElementById('formError');

  function showError(message) {
    errorEl.textContent = message;
    errorEl.hidden = false;
  }

  // ---------- Bước 1: nhập email để nhận link ----------
  const forgotForm = document.getElementById('forgotForm');
  if (forgotForm) {
    const btn = forgotForm.querySelector('button[type="submit"]');

    // Cửa hàng chưa cấu hình email thì báo ngay, không để khách gửi rồi chờ thư không bao giờ tới
    DocaApi.get('/api/config').then((cfg) => {
      if (cfg && cfg.accountRecovery === false) {
        showError('Cửa hàng chưa bật chức năng lấy lại mật khẩu qua email. Bạn vui lòng liên hệ cửa hàng để được hỗ trợ.');
        btn.disabled = true;
      }
    }, () => {});

    forgotForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('forgotEmail').value.trim();
      if (!email) return showError('Vui lòng nhập email.');
      btn.disabled = true;
      errorEl.hidden = true;
      DocaApi.post('/api/auth/forgot-password', { email }).then((res) => {
        const done = document.getElementById('forgotDone');
        done.textContent = res.message;
        done.hidden = false;
        forgotForm.hidden = true;
        done.setAttribute('tabindex', '-1');
        done.focus();
      }, (err) => {
        btn.disabled = false;
        showError(err.message);
      });
    });
  }

  // ---------- Bước 2: mở link trong thư, đặt mật khẩu mới ----------
  const resetForm = document.getElementById('resetForm');
  if (resetForm) {
    const intro = document.getElementById('resetIntro');
    const bad = document.getElementById('resetBad');
    const again = document.getElementById('resetAgain');

    // Mã nằm sau dấu # (máy chủ không nhận được phần này qua log hay Referer).
    // Đọc xong thì xóa khỏi thanh địa chỉ để không lộ khi chụp màn hình hay chia sẻ link.
    const token = new URLSearchParams(location.hash.replace(/^#/, '')).get('token') || '';
    if (location.hash) history.replaceState(null, '', location.pathname);

    function showBad(message) {
      intro.hidden = true;
      resetForm.hidden = true;
      bad.textContent = message;
      bad.hidden = false;
      again.hidden = false;
    }

    if (!token) {
      showBad('Link đặt lại mật khẩu bị thiếu mã. Bạn hãy mở lại đúng link trong email, hoặc gửi yêu cầu mới.');
    } else {
      DocaApi.post('/api/auth/reset-password/check', { token }).then(() => {
        intro.textContent = 'Nhập mật khẩu mới cho tài khoản của bạn. Sau khi lưu, các thiết bị khác đang đăng nhập sẽ bị đăng xuất.';
        resetForm.hidden = false;
        document.getElementById('resetPassword').focus();
      }, (err) => showBad(err.message));
    }

    resetForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const password = document.getElementById('resetPassword').value;
      if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
        return showError('Mật khẩu cần ít nhất 8 ký tự, có cả chữ và số.');
      }
      if (password !== document.getElementById('resetPassword2').value) {
        return showError('Hai lần nhập mật khẩu không khớp.');
      }
      const btn = resetForm.querySelector('button[type="submit"]');
      btn.disabled = true;
      errorEl.hidden = true;
      DocaAuth.resetPassword(token, password).then(() => {
        window.location.href = '/account.html?matkhau=moi';
      }, (err) => {
        btn.disabled = false;
        if (err.status === 400 && /link/i.test(err.message)) showBad(err.message);
        else showError(err.message);
      });
    });
  }
})();
