// js/contact.js — Gửi câu hỏi cho cửa hàng (lưu vào bảng contact_messages, nhân viên xem ở trang quản trị)
(function () {
  'use strict';

  const form = document.getElementById('contactForm');
  const msg = document.getElementById('contactMsg');

  function setMessage(ok, text) {
    msg.className = ok ? 'form-ok' : 'form-error';
    msg.textContent = text;
    msg.hidden = false;
  }

  // Đã đăng nhập thì điền sẵn tên, SĐT, email
  DocaAuth.ready.then((user) => {
    if (!user) return;
    document.getElementById('ctName').value = user.fullName;
    document.getElementById('ctPhone').value = user.phone;
    document.getElementById('ctEmail').value = user.email;
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = {
      fullName: document.getElementById('ctName').value.trim(),
      phone: document.getElementById('ctPhone').value.trim(),
      email: document.getElementById('ctEmail').value.trim(),
      message: document.getElementById('ctMessage').value.trim()
    };
    if (!data.phone && !data.email) {
      setMessage(false, 'Vui lòng để lại số điện thoại hoặc email để cửa hàng liên hệ lại.');
      return;
    }
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    DocaApi.post('/api/contact', data).then((res) => {
      btn.disabled = false;
      document.getElementById('ctMessage').value = '';
      setMessage(true, res.message);
    }, (err) => {
      btn.disabled = false;
      setMessage(false, err.message);
    });
  });
})();
