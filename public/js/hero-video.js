/**
 * DOCA PET — Banner video đầu trang chủ
 * - Video chỉ hiện ra khi đã phát được; trước đó (hoặc nếu chưa có file video) hiện ảnh nền zoom chậm.
 * - Không tự phát khi người dùng bật "giảm chuyển động" hoặc chế độ tiết kiệm dữ liệu.
 * - Nút tạm dừng/phát; video cũng tự dừng khi cuộn khỏi màn hình hoặc chuyển tab SPA để đỡ tốn pin.
 * - iPhone/iPad: trình duyệt có sẵn trong Zalo, Facebook, Instagram có thể không cho phát video trong trang,
 *   mỗi lần phát lại bật toàn màn hình. Ở đó chỉ hiện ảnh tĩnh; nơi khác nếu video vẫn bị bật toàn màn hình
 *   thì thoát ra, dừng hẳn và giữ ảnh tĩnh.
 */
(function () {
  'use strict';

  var hero = document.getElementById('hero-video');
  if (!hero) return;

  var video = hero.querySelector('.hero-media-video');
  var toggle = document.getElementById('hero-video-toggle');
  var label = toggle.querySelector('.hero-video-toggle-label');

  var prefersReducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saveData = navigator.connection && navigator.connection.saveData;
  var ua = navigator.userAgent || '';
  var iosInApp = /iPhone|iPad|iPod/.test(ua) && /Zalo|FBAN|FBAV|FB_IAB|Instagram|Line\//i.test(ua);

  var userPaused = false;   // Người dùng đã bấm tạm dừng
  var inView = true;        // Banner đang nằm trong màn hình
  var blocked = false;      // Trình duyệt không phát được video trong trang: chỉ dùng ảnh tĩnh

  function setToggleState(paused) {
    toggle.setAttribute('aria-pressed', paused ? 'true' : 'false');
    label.textContent = paused ? 'Phát video' : 'Tạm dừng video';
  }

  function tryPlay() {
    if (blocked || userPaused || !inView) return;
    var attempt = video.play();
    // Trình duyệt có thể chặn tự phát: khi đó vẫn giữ ảnh nền, không báo lỗi
    if (attempt && attempt.catch) attempt.catch(function () {});
  }

  // Khi chưa có file video (hoặc file lỗi), nguồn cuối cùng báo lỗi → giữ ảnh nền, ẩn nút
  var sources = video.querySelectorAll('source');
  var lastSource = sources[sources.length - 1];
  if (lastSource) {
    lastSource.addEventListener('error', function () {
      hero.classList.remove('is-playing');
      toggle.hidden = true;
    });
  }

  video.addEventListener('playing', function () {
    hero.classList.add('is-playing');
    toggle.hidden = false;
    setToggleState(false);
  });

  // Trình duyệt vẫn bật video ra toàn màn hình: thoát ra và chuyển hẳn sang ảnh tĩnh, không phát lại
  function stopForGood() {
    if (blocked) return;
    blocked = true;
    video.pause();
    hero.classList.remove('is-playing');
    toggle.hidden = true;
  }
  video.addEventListener('webkitbeginfullscreen', function () {
    try { video.webkitExitFullscreen(); } catch (e) { /* bỏ qua */ }
    stopForGood();
  });
  document.addEventListener('fullscreenchange', function () {
    if (document.fullscreenElement === video) {
      if (document.exitFullscreen) document.exitFullscreen().catch(function () {});
      stopForGood();
    }
  });

  video.addEventListener('pause', function () {
    setToggleState(true);
  });

  toggle.addEventListener('click', function () {
    if (video.paused) {
      userPaused = false;
      tryPlay();
    } else {
      userPaused = true;
      video.pause();
    }
  });

  if (prefersReducedMotion || saveData || iosInApp) {
    // Không tải video; ảnh nền vẫn hiển thị (hiệu ứng zoom cũng đã tắt bằng CSS)
    video.removeAttribute('autoplay');
    video.preload = 'none';
    return;
  }

  // Dừng video khi banner ra khỏi màn hình (cuộn xuống hoặc chuyển sang tab SPA khác)
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      if (inView) {
        tryPlay();
      } else if (!video.paused) {
        video.pause();
      }
    }, { threshold: 0.15 }).observe(hero);
  } else {
    tryPlay();
  }
})();
