/**
 * Kiểm thử đơn vị: trang nào nạp motion.css cũng phải bật @view-transition ngay trong <head>.
 * Đặt trong motion.css thì trình duyệt có thể chưa đọc tới lúc vẽ lần đầu, hiệu ứng bị hủy và Console báo lỗi.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const PUBLIC_DIR = path.join(__dirname, '..', '..', '..', 'public');
const RULE = '<style>@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }</style>';

test('mọi trang nạp motion.css đều có dòng bật chuyển trang mượt trong <head>', () => {
  const pages = fs.readdirSync(PUBLIC_DIR).filter((f) => f.endsWith('.html'))
    .map((f) => [f, fs.readFileSync(path.join(PUBLIC_DIR, f), 'utf8').split('</head>')[0]])
    .filter(([, head]) => head.includes('css/motion.css'));
  assert.ok(pages.length >= 18);
  assert.deepEqual(pages.filter(([, head]) => !head.includes(RULE)).map(([f]) => f), []);
});
