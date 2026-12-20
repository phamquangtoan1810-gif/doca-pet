/**
 * Gửi một thư thử tới ORDER_NOTIFY_EMAILS để kiểm tra cấu hình SMTP trong .env.
 *   npm run mail:test
 * Thư dùng đúng mẫu "báo đơn mới", dữ liệu là đơn mẫu và tiêu đề có chữ [THƯ THỬ].
 */
'use strict';

const config = require('../src/config');
const mailer = require('../src/services/mailer');
const notify = require('../src/services/notify');

async function main() {
  const m = config.mail;
  if (!m.host) throw new Error('Chưa điền SMTP_HOST trong .env.');
  if (!m.from) throw new Error('Chưa điền MAIL_FROM (hoặc SMTP_USER) trong .env.');
  if (!m.orderNotifyTo.length) throw new Error('Chưa điền ORDER_NOTIFY_EMAILS trong .env (địa chỉ nhận báo đơn).');

  console.log(`Đang kết nối ${m.host}:${m.port} (${m.secure ? 'TLS' : 'STARTTLS'}) bằng tài khoản ${m.user || '(không đăng nhập)'}...`);
  await mailer.verify();
  console.log('Kết nối và đăng nhập máy chủ thư: được.');

  const sample = {
    orderId: 'DC000000-MAU1',
    createdAt: new Date().toISOString(),
    customer: { name: 'Khách mẫu', phone: '0900000000', address: 'Địa chỉ mẫu, không phải đơn thật', paymentMethod: 'Thanh toán khi nhận hàng (COD)' },
    shippingLabel: 'Giao hàng tiêu chuẩn (2 - 4 ngày)',
    deliveryNote: 'Đây là thư thử từ lệnh npm run mail:test',
    promoCode: '',
    items: [{ name: 'Món mẫu', variantLabel: '300g', unitPrice: 58000, quantity: 2, subscription: false }],
    subtotal: 116000, discount: 0, shippingFee: 30000, finalTotal: 146000
  };
  const mail = notify.buildNewOrderEmail(sample);
  mail.subject = `[THƯ THỬ] ${mail.subject}`;
  const info = await mailer.send(mail);
  console.log(`Đã gửi thư thử tới ${mail.to} (mã thư ${info.messageId}). Kiểm tra hộp thư, cả mục Spam.`);
}

main().catch((err) => {
  console.error(`Không gửi được: ${err.message}`);
  if (/Invalid login|535|auth/i.test(err.message)) {
    console.error('Gợi ý: sai SMTP_USER / SMTP_PASS. Với Gmail phải dùng "mật khẩu ứng dụng", không dùng mật khẩu Gmail thường.');
  }
  process.exitCode = 1;
});
