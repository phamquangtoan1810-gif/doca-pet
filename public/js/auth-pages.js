// js/auth-pages.js — Xử lý form đăng nhập (login.html) và đăng ký (register.html)
(function () {
  'use strict';

  const errorEl = document.getElementById('formError');

  function showError(message) {
    errorEl.textContent = message;
    errorEl.hidden = false;
  }

  // Giữ tham số ?next= khi chuyển qua lại giữa trang đăng nhập và đăng ký
  const search = window.location.search;
  ['toRegister', 'toLogin'].forEach((id) => {
    const link = document.getElementById(id);
    if (link && search) link.href += search;
  });

  function goNext(user) {
    const isStaff = user.role === 'staff' || user.role === 'admin';
    window.location.href = DocaAuth.safeNext(isStaff ? '/admin/' : '/account.html');
  }

  // Đã đăng nhập rồi thì không cần ở lại trang này
  DocaAuth.ready.then((user) => { if (user) goNext(user); });

  function withBusy(form, promise) {
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    errorEl.hidden = true;
    return promise.then(
      (user) => goNext(user),
      (err) => { btn.disabled = false; showError(err.message); }
    );
  }

  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('loginPassword').value;
      if (!email || !password) return showError('Vui lòng nhập email và mật khẩu.');
      withBusy(loginForm, DocaAuth.login(email, password));
    });
  }

  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    registerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = {
        fullName: document.getElementById('regName').value.trim(),
        email: document.getElementById('regEmail').value.trim(),
        phone: document.getElementById('regPhone').value.trim(),
        password: document.getElementById('regPassword').value
      };
      // Kiểm tra sơ bộ cho nhanh; máy chủ vẫn kiểm tra lại đầy đủ
      if (data.fullName.length < 2) return showError('Vui lòng nhập họ tên.');
      if (!data.email) return showError('Vui lòng nhập email.');
      if (data.password.length < 8 || !/[A-Za-z]/.test(data.password) || !/\d/.test(data.password)) {
        return showError('Mật khẩu cần ít nhất 8 ký tự, có cả chữ và số.');
      }
      if (data.password !== document.getElementById('regPassword2').value) {
        return showError('Hai lần nhập mật khẩu không khớp.');
      }
      withBusy(registerForm, DocaAuth.register(data));
    });
  }
})();
