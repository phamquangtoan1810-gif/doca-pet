# Kịch bản thuyết trình: Website DOCA PET

Đi kèm `docs/slide-thuyet-trinh.pptx` (19 slide). Tổng thời gian nói khoảng 19 phút (có demo ở slide 17), chưa tính phần hỏi đáp.

Cách đọc kịch bản:
- **Thời lượng** là thời gian gợi ý cho slide đó. Nếu hội đồng giới hạn 15 phút, bỏ bớt phần in nghiêng *(có thể bỏ)*.
- **Trên màn hình** là việc cần làm: chỉ vào đâu, có mở trang web không.
- **Lời nói** viết theo giọng nói, không cần đọc thuộc từng chữ. Nhớ ý chính và các con số là đủ.
- Chỗ có `[ ]` là thông tin anh tự điền.

Chuẩn bị trước buổi:
- 5–10 phút trước giờ trình bày, chạy `npm run demo:wake` (hoặc tự mở https://doca-pet.onrender.com). Gói miễn phí của Render ngủ sau 15 phút không có ai truy cập; lần đo ngày 25/12 mất 33 giây mới mở được.
- Mở sẵn hai tab: trang chủ và `/dai-ly.html`. Không cần đăng nhập trang quản trị trên bản demo.
- **Bản dự phòng trên máy:** bật MySQL của XAMPP, chạy `npm run demo:prepare` rồi `npm run demo:start`, mở http://localhost:3000. Lệnh này tạo CSDL demo riêng có sẵn 5 đơn ở 5 trạng thái và in mã đơn, số điện thoại để tra cứu; dữ liệu đang làm việc không bị đụng. Ghi mã đơn ra giấy.
- **Video dự phòng:** quay sẵn 3–4 phút trên bản chạy ở máy: đặt một đơn, xử lý đơn trong trang quản trị, tra cứu đơn đổi trạng thái. Mất mạng hoặc máy chiếu lỗi thì chiếu video.
- Điền tên sinh viên, giảng viên hướng dẫn ở slide 1.

---

## Phần 1. Mở đầu (khoảng 2 phút)

### Slide 1. Bìa

**Thời lượng:** 30 giây

**Lời nói:**
> Em chào thầy cô và anh chị. Em là [ ], sinh viên lớp [ ]. Em thực tập tại DOCA PET, một cửa hàng thức ăn và đồ dùng cho chó mèo ở Quận 12. Đề tài của em là xây dựng website cho cửa hàng: vừa bán lẻ online, vừa giới thiệu doanh nghiệp, và nhận đăng ký đại lý. Website đang chạy bản demo tại địa chỉ trên slide.

### Slide 2. Nội dung trình bày

**Thời lượng:** 30 giây

**Lời nói:**
> Bài trình bày của em có năm phần. Đầu tiên là bài toán cửa hàng gặp phải. Sau đó em trình bày phần thiết kế và xây dựng. Phần ba là yêu cầu mới doanh nghiệp đưa ra ở cuối kỳ: giới thiệu công ty và nhận đăng ký đại lý, đây là phần em làm gần nhất. Cuối cùng là kiểm thử, triển khai và kết quả.

### Slide 3. Website cũ: đơn hàng không về cửa hàng

**Thời lượng:** 1 phút

**Trên màn hình:** chỉ lần lượt bốn ô, nhấn mạnh ô số 1.

**Lời nói:**
> Khi em bắt đầu, cửa hàng đã có một bản giao diện website. Nhưng bản này chạy hoàn toàn trên trình duyệt: danh sách món viết cứng trong mã, giỏ hàng và đơn hàng lưu trong bộ nhớ của máy khách.
>
> Vấn đề lớn nhất là ô số 1: khách bấm "Đặt hàng" xong thì đơn chỉ nằm trên máy của khách, cửa hàng không nhận được gì.
>
> Đọc mã, em thấy thêm ba lỗi nữa. Trang chủ và trang thanh toán dùng hai giỏ hàng khác nhau. Phí giao hàng và mã giảm giá viết ở nhiều chỗ, con số không khớp. Và vì giá tính ở trình duyệt, khách biết mở công cụ của trình duyệt là sửa được giá.

### Slide 4. Mục tiêu và người dùng

**Thời lượng:** 45 giây

**Lời nói:**
> Từ đó em đặt ra mục tiêu: khách đặt hàng thì đơn phải về cơ sở dữ liệu, nhân viên thấy và xử lý được. Cửa hàng cần trang quản trị cho đơn, giá, kho, mã giảm giá và doanh thu. Em cũng viết tài liệu và bộ kiểm thử để người sau làm tiếp được.
>
> Bảng bên phải là năm nhóm người dùng. Nhóm "cửa hàng muốn làm đại lý" được thêm ở cuối kỳ, em sẽ nói kỹ ở phần ba.

---

## Phần 2. Thiết kế và xây dựng (khoảng 5 phút)

### Slide 5. Kiến trúc ba lớp, máy chủ tự tính tiền

**Thời lượng:** 1 phút

**Trên màn hình:** chỉ vào sơ đồ, đi từ trình duyệt sang máy chủ rồi sang MySQL.

**Lời nói:**
> Hệ thống có ba lớp: trình duyệt, máy chủ Node.js với Express, và cơ sở dữ liệu MySQL.
>
> Điểm quan trọng nhất là trình duyệt chỉ hiển thị và gửi yêu cầu. Giá và tồn kho máy chủ luôn đọc lại từ cơ sở dữ liệu. Nếu khách gửi lên giá 1.000 đồng thì máy chủ bỏ qua, tính theo giá thật.
>
> Em giữ giao diện bằng HTML, CSS, JavaScript thuần vì bản có sẵn đã viết như vậy. Vấn đề của cửa hàng nằm ở phần máy chủ, nên em dồn thời gian vào đó thay vì viết lại giao diện bằng framework khác.

### Slide 6. Cơ sở dữ liệu: bốn quyết định chính

**Thời lượng:** 1 phút

**Lời nói:**
> Cơ sở dữ liệu có 15 bảng. Em xin nói bốn quyết định em cân nhắc lâu nhất.
>
> Một, tách sản phẩm và quy cách: ví dụ pate Ostech có ba vị, hạt Reflex Plus cho mèo có năm loại, mỗi loại có giá và tồn kho riêng.
>
> Hai, dòng đơn lưu lại giá lúc mua. Như vậy hôm nay cửa hàng đổi giá thì đơn tháng trước vẫn giữ đúng số tiền.
>
> Ba, trừ kho trong giao dịch, có khóa dòng. Khi hai khách cùng đặt món cuối cùng, người thứ hai phải chờ người thứ nhất xong, rồi mới thấy kho đã hết.
>
> Bốn, mọi lần kho thay đổi đều ghi nhật ký: lý do, ai làm, đơn nào.
>
> Hai bảng mới nhất lưu lô hàng: mỗi lần nhập kho ghi hạn dùng và giá nhập, mỗi đơn ghi đã lấy hàng từ lô nào. Bảng mới tự tạo khi máy chủ khởi động, nên cơ sở dữ liệu đang chạy không mất dữ liệu.

### Slide 7. Bán lẻ online: giữ nguyên, vẫn hiện giá

**Thời lượng:** 45 giây

**Lời nói:**
> Đây là phần bán lẻ. Website đang bán 55 sản phẩm thật của cửa hàng: thức ăn hạt, pate, súp và bánh thưởng của các hãng, cùng bát ăn, nệm, quần áo, khay vệ sinh và đồ chơi.
>
> Khách lọc theo loài, theo danh mục, tìm kiếm không cần gõ dấu. Khách đặt hàng không cần tài khoản, trả tiền khi nhận hàng hoặc chuyển khoản bằng mã VietQR, rồi tra cứu đơn bằng mã đơn và số điện thoại.
>
> Phần này doanh nghiệp quyết định giữ nguyên khi đổi yêu cầu, và vẫn hiện giá.

### Slide 8. Trang quản trị: 12 mục cho nhân viên

**Thời lượng:** 45 giây

**Trên màn hình:** chỉ vào mục "Đăng ký đại lý" tô màu.

**Lời nói:**
> Trang quản trị có 12 mục. Nhân viên xử lý đơn, sửa giá, nhập kho theo lô, xem tin nhắn liên hệ. Quản trị viên có thêm quyền quản lý danh mục, mã giảm giá, tài khoản, xem lãi gộp và đối soát tiền thu hộ.
>
> Ảnh bên phải là báo cáo doanh thu theo khoảng ngày, xuất được file CSV, phía dưới là phần lãi gộp tính theo giá vốn lúc bán. Ngày được tính theo giờ Việt Nam, vì lúc đầu em nhóm theo giờ quốc tế nên đơn đặt lúc 0 giờ đến 7 giờ sáng bị xếp vào ngày hôm trước.
>
> Mục tô màu là mục mới cho đơn đăng ký đại lý.

### Slide 9. Cuối kỳ: giao diện mới, kho theo lô, hàng thật

**Thời lượng:** 1 phút

**Lời nói:**
> Ở các đợt cuối kỳ, doanh nghiệp yêu cầu thêm ba việc.
>
> Thứ nhất, đổi giao diện: nền trắng, chữ đen, lấy màu vàng của logo cửa hàng làm màu nhấn. Đầu trang chủ giờ chia đôi: bên trái là video ngắn trên nền đen cùng hai nút chính, bên phải là bốn ảnh hàng thật trên nền vàng, bấm vào là tới danh mục. Khi đổi màu, em đo lại độ tương phản của từng cặp chữ và nền. Chữ chính trên nền trắng đạt 18,9 trên 1. Màu vàng trên nền trắng chỉ đạt 1,5 trên 1, nên em chỉ dùng vàng làm nền, chữ đặt trên đó luôn là chữ đen.
>
> Thứ hai, quản lý kho theo lô và hạn dùng. Pate, hạt, bánh thưởng đều có hạn dùng, nên mỗi lần nhập kho nhân viên ghi hạn dùng của lô. Khi bán, hệ thống lấy lô có hạn gần nhất trước. Lô còn 7 ngày thì báo sắp hết hạn, hàng quá hạn tự ngừng bán cho tới khi nhân viên ghi hủy.
>
> Thứ ba, đưa hàng thật lên website. Cửa hàng gửi 73 ảnh hàng đang bán, em nhập thành 50 sản phẩm theo đúng tên, khối lượng, vị trên bao bì, thêm danh mục Quần áo, và ẩn 100 món cũ cùng 26 món mẫu. Cửa hàng chưa gửi bảng giá, nên giá đang là giá tham khảo thị trường và em ghi rõ là chờ cửa hàng xác nhận.
>
> *(có thể bỏ)* Hiệu ứng chỉ thay đổi độ mờ và vị trí nên không làm bố cục xê dịch. Máy nào bật chế độ giảm chuyển động thì tắt hết hiệu ứng.

---

## Phần 3. Giới thiệu doanh nghiệp và đăng ký đại lý (khoảng 6 phút)

### Slide 10. Chuyển phần

**Thời lượng:** 10 giây

**Lời nói:**
> Tiếp theo là phần em làm gần nhất: yêu cầu mới doanh nghiệp đưa ra ở cuối kỳ.

### Slide 11. So yêu cầu mới với website đang có

**Thời lượng:** 1 phút 15 giây

**Trên màn hình:** chỉ cột trái trước, rồi sang khung đen bên phải.

**Lời nói:**
> Doanh nghiệp muốn website giới thiệu được công ty, gồm năm phần: trang chủ có định vị doanh nghiệp, nhóm khách hàng và năng lực cung ứng; danh mục sản phẩm; giới thiệu doanh nghiệp; đăng ký đại lý; và liên hệ.
>
> Em so với website đang có. Danh mục sản phẩm và trang liên hệ đã có sẵn. Trang giới thiệu cần viết lại. Hai phần cần làm mới là trang chủ và đăng ký đại lý.
>
> Trước khi làm, em hỏi lại doanh nghiệp bốn câu, vì yêu cầu mới có thể hiểu là bỏ bán lẻ. Doanh nghiệp trả lời: vẫn giữ bán lẻ online, vẫn hiện giá, vẫn giữ nhóm đồ dùng. Còn chính sách đại lý thì cửa hàng chưa có, nên em đề xuất nội dung để cửa hàng duyệt.

### Slide 12. Trang chủ: DOCA PET là ai, bán cho ai

**Thời lượng:** 1 phút

**Trên màn hình:** nếu có thời gian, chuyển sang tab trang chủ trên bản demo và cuộn xuống hai khu này.

**Lời nói:**
> Trang chủ thêm hai khu. Khu "Về DOCA PET" nói cửa hàng ở đâu, bán những gì, và ba nhóm khách: người nuôi chó mèo, cửa hàng và người bán online, phòng khám và spa. Mỗi nhóm có đường dẫn tới đúng trang họ cần xem.
>
> Khu thứ hai là "Năng lực cung ứng" với bốn con số. Các con số này em không gõ tay: số loại thức ăn, số dòng thức ăn, số danh mục và số món đồ dùng được đếm thẳng từ cơ sở dữ liệu lúc tải trang, nên cửa hàng thêm hay ẩn sản phẩm thì số tự đổi.

### Slide 13. Trang đại lý: chưa có căn cứ thì không ghi số

**Thời lượng:** 1 phút 15 giây

**Lời nói:**
> Phần khó nhất là nội dung cho trang đại lý, vì cửa hàng chưa có văn bản chính sách.
>
> Em tìm trang đại lý của các hãng thức ăn thú cưng trong nước nhưng không thấy hãng nào công bố chiết khấu hay điều kiện nhập hàng cụ thể. Căn cứ em dùng là Luật Thương mại 2005, Điều 167: bên làm đại lý phải là thương nhân. Vì vậy form có hỏi đăng ký kinh doanh, nhưng người chưa có vẫn gửi được, vì giấy tờ chỉ cần khi ký hợp đồng. Phần còn lại của trang là nội dung em đề xuất để cửa hàng duyệt.
>
> Em đặt ra một nguyên tắc: con số nào chưa có căn cứ thì không ghi. Chiết khấu, số lượng nhập tối thiểu, khu vực bán, sản lượng mỗi tháng đều chưa có, nên trang chỉ ghi "thỏa thuận trong hợp đồng". Nếu em tự đặt ra một con số, khách hàng đọc sẽ tưởng đó là cam kết của cửa hàng.

### Slide 14. Luồng đăng ký đại lý

**Thời lượng:** 1 phút 15 giây

**Trên màn hình:** đi theo bốn ô từ trái sang phải.

**Lời nói:**
> Đây là luồng đăng ký. Bước một, cửa hàng muốn làm đại lý điền form. Nếu đã đăng nhập thì tên, số điện thoại, email được điền sẵn.
>
> Bước hai, máy chủ kiểm tra lại mọi trường, không tin dữ liệu từ trình duyệt. Mỗi địa chỉ IP gửi tối đa ba lần trong mười phút để tránh bị gửi rác.
>
> Bước ba, đơn được lưu vào bảng mới, và cửa hàng nhận một email báo có đơn. Tên cửa hàng là do người ngoài nhập, nên em bỏ ký tự xuống dòng khỏi tiêu đề thư và mã hóa HTML trong nội dung thư. Thư gửi sau khi đã trả lời khách, nên nếu gửi thư lỗi thì đơn vẫn không mất.
>
> Bước bốn, nhân viên theo dõi trong trang quản trị, đổi trạng thái từ Mới sang Đang liên hệ, rồi Đã ký hoặc Không hợp tác, kèm ghi chú nội bộ. Hai ảnh dưới là dữ liệu kiểm thử.

---

## Phần 4. Kiểm thử và triển khai (khoảng 5 phút)

### Slide 15. Kiểm thử tự động sau mỗi đợt

**Thời lượng:** 1 phút

**Trên màn hình:** chỉ vào biểu đồ, đi từ cột 32 lên cột 93.

**Lời nói:**
> Sau mỗi đợt sửa, em chạy lại toàn bộ kiểm thử. Hiện có 114 kiểm thử tự động: 56 kiểm thử đơn vị cho phần tính tiền, kiểm tra dữ liệu, bảo mật, nội dung thư, và 58 kiểm thử API. Kiểm thử API chạy trên một cơ sở dữ liệu riêng, xóa và tạo lại mỗi lần chạy.
>
> Ngoài ra em viết một script điều khiển Chrome, bấm nút và điền form như người dùng thật. Biểu đồ cho thấy số bước tăng từ 32 ở đợt đầu lên 93 hiện tại. Đợt kho theo lô và thư báo trạng thái đơn thêm nhiều bước nhất. Khi chuyển sang hàng thật, em đổi các bước sang sản phẩm thật rồi chạy lại, vẫn đạt 93 trên 93.
>
> Một script khác chụp 26 trang ở ba khổ màn hình. Lần chạy cuối không có lỗi JavaScript nào.

### Slide 16. Kiểm thử đạt chưa chắc giao diện dùng được

**Thời lượng:** 1 phút 15 giây

**Lời nói:**
> Đây là bài học lớn nhất của em trong kỳ thực tập: kiểm thử tự động đạt hết chưa có nghĩa là giao diện dùng được.
>
> Ba lỗi trên slide là lỗi 2, 3 và 6 trong Bảng 3.5 của báo cáo.
>
> Lỗi 2: trước khi đưa bản demo lên mạng, em bật chế độ SQL chặt giống cơ sở dữ liệu trên mạng rồi chạy lại toàn bộ kiểm thử, và tìm ra một câu truy vấn làm mục Khách hàng không tải được. Trên máy em, kiểm thử vẫn đạt vì chế độ đó đang tắt.
>
> Lỗi 3: sau khi bật nén cho máy chủ, độ xê dịch bố cục của trang danh mục tăng từ 0,065 lên 0,414, vì dữ liệu về sớm hơn phông chữ làm tiêu đề rộng ra và đẩy nội dung xuống. Trang nhanh hơn nhưng lại khó dùng hơn, nên giờ sau mỗi lần tối ưu em đều đo lại trên cấu hình điện thoại.
>
> Lỗi 6: mục Báo cáo trong trang quản trị bị tràn ngang ở màn hình 1024 px, trong khi kiểm thử vẫn đạt. Em chỉ thấy nhờ script chụp ảnh 26 trang ở ba khổ màn hình. Giờ sau mỗi lần sửa giao diện, em đều mở ảnh ra xem.

### Slide 17. Triển khai: bản demo trên mạng

**Thời lượng:** 1 phút 30 giây (có demo) hoặc 1 phút (không demo)

**Trên màn hình:** chỉ vào sơ đồ: khung dưới là máy cá nhân, khung trên là bản chạy trên mạng. Nếu được phép, chuyển sang tab `/dai-ly.html` trên bản demo, cuộn qua phần "Hàng có thể nhập", rồi bấm "Gửi đăng ký" khi form còn trống để thấy thông báo lỗi. **Không gửi đơn thật** lên bản demo.

**Lời nói:**
> Đây là sơ đồ triển khai, giống Hình 3.14 trong báo cáo. Khung dưới là máy của em: em viết mã, chạy kiểm thử trên MariaDB với ba cơ sở dữ liệu riêng cho làm việc, kiểm thử và demo. Khi em đẩy mã lên nhánh main trên GitHub, Render tự triển khai bản mới. Máy chủ trên Render kết nối tới TiDB Cloud qua kết nối mã hóa TLS, cả hai đặt ở Singapore và đều dùng gói miễn phí.
>
> Bản demo có vài giới hạn. Máy chủ ngủ sau 15 phút không ai truy cập, nên trước buổi em chạy lệnh đánh thức; lần đo ngày 25/12 mất 33 giây. Render chặn gửi email nên phần email em demo trên máy cá nhân. Em cũng chặn Google lập chỉ mục để không ai tưởng đây là cửa hàng thật và đặt hàng.
>
> Để buổi trình bày không phụ thuộc vào mạng, em có lệnh tạo cơ sở dữ liệu demo riêng trên máy, có sẵn năm đơn ở năm trạng thái. Lệnh này chỉ chạy với cơ sở dữ liệu trên máy, nên không xóa nhầm dữ liệu trên mạng.
>
> *(nếu demo)* Đây là trang đại lý trên bản demo. Số món ở phần này đọc trực tiếp từ cơ sở dữ liệu trên mạng. Nếu em bấm gửi khi chưa điền, form báo thiếu tên cửa hàng và đưa con trỏ về đúng ô đó.

---

## Phần 5. Kết quả (khoảng 2 phút)

### Slide 18. Kết quả và phần còn chờ doanh nghiệp

**Thời lượng:** 1 phút

**Lời nói:**
> Kết quả, website có 17 trang bán hàng, trang quản trị 12 mục, 68 đường dẫn API và 15 bảng dữ liệu. Các yêu cầu chính trong Bảng 3.6 của báo cáo đều đã hoàn thành: đơn hàng về cửa hàng, máy chủ quyết định giá và tồn kho, kho theo lô và hạn dùng, báo cáo doanh thu và lãi gộp, thư báo trạng thái, giới thiệu doanh nghiệp và đăng ký đại lý. Riêng trang danh mục trên điện thoại hiện ảnh chính sau 2,6 giây, chậm hơn ngưỡng 2,5 giây khoảng 0,1 giây.
>
> Một số phần đang chờ doanh nghiệp: chính sách đại lý gồm chiết khấu, số lượng nhập tối thiểu, khu vực và sản lượng; bảng giá chính thức, bảng size quần áo, ảnh 5 món Freshtrino; giá nhập để có số lãi gộp thật; số liệu dinh dưỡng, phí giao và giờ chốt đơn. Những chỗ chưa có, em không điền số mẫu.
>
> Phần chưa làm là cổng thanh toán trực tuyến, tải ảnh lên máy chủ, tự tạo đơn giao định kỳ và đánh giá sản phẩm.

### Slide 19. Hướng phát triển và cảm ơn

**Thời lượng:** 45 giây

**Lời nói:**
> Hướng phát triển tiếp theo: đưa website lên máy chủ chính thức có HTTPS và sao lưu tự động. Khi cửa hàng chốt chính sách đại lý, ghi điều kiện lên trang và làm tài khoản để đại lý xem giá nhập, đặt hàng trên website. Sau đó là cổng thanh toán trực tuyến, kết nối đơn vị vận chuyển, thông báo qua Zalo, tự tạo đơn cho khách giao định kỳ và cho khách đã mua đánh giá sản phẩm.
>
> Em xin cảm ơn thầy cô và anh chị ở DOCA PET đã hướng dẫn em trong kỳ thực tập. Em xin nhận câu hỏi ạ.

---

## Câu hỏi hội đồng có thể hỏi

Gợi ý trả lời dựa trên báo cáo. Mục nào ghi `[ ]` là phần anh tự trả lời theo việc anh đã làm.

**1. Vì sao không dùng React hay một framework giao diện?**
> Bản giao diện có sẵn đã viết bằng HTML, CSS, JavaScript. Vấn đề chính của cửa hàng là đơn không về được, tức là thiếu máy chủ và cơ sở dữ liệu. Viết lại giao diện tốn thời gian mà không giải quyết vấn đề đó.

**2. Làm sao biết khách không sửa được giá?**
> Máy chủ không nhận giá từ trình duyệt. Khi tạo đơn, máy chủ đọc giá từ cơ sở dữ liệu và tự tính lại. Kiểm thử TC-20 gửi kèm giá giả 1.000 đồng và kiểm tra đơn vẫn tính theo giá thật.

**3. Hai khách cùng mua món cuối cùng thì sao?**
> Trừ kho nằm trong một giao dịch, dùng `SELECT ... FOR UPDATE` để khóa dòng tồn kho. Người thứ hai phải chờ người thứ nhất xong, lúc đó kho đã về 0 nên đơn thứ hai bị từ chối. Kiểm thử TC-21 kiểm tra trường hợp đặt nhiều hơn số còn trong kho.

**4. Vì sao trang đại lý không ghi mức chiết khấu?**
> Cửa hàng chưa có chính sách. Em không tự đặt ra con số, vì khách đọc trên website sẽ hiểu đó là cam kết. Trang ghi "thỏa thuận trong hợp đồng". Danh sách những gì cửa hàng cần chốt em ghi trong `docs/12`.

**5. Có bị người khác gửi đơn đại lý rác không?**
> Mỗi địa chỉ IP gửi tối đa ba lần trong mười phút. Máy chủ kiểm tra lại mọi trường: số điện thoại đúng dạng, loại hình và nhóm hàng phải nằm trong danh sách cho phép. Nếu cần chặn mạnh hơn thì có thể thêm captcha, hiện em chưa làm.

**6. Mật khẩu lưu như thế nào?**
> Mật khẩu được băm một chiều bằng scrypt kèm chuỗi ngẫu nhiên riêng cho mỗi người. Phiên đăng nhập để trong cookie mà JavaScript trên trang không đọc được. Khi đổi mật khẩu, các máy khác đang đăng nhập bị đăng xuất.

**7. Vì sao bản demo không gửi được email?**
> Gói miễn phí của Render chặn gửi thư qua SMTP. Chức năng email em kiểm thử trên máy cá nhân. Khi cửa hàng đưa lên máy chủ thật thì điền cấu hình email vào file `.env` là chạy.

**8. Sản phẩm trên website có phải hàng thật không?**
> Có. 50 sản phẩm em nhập từ ảnh cửa hàng chụp, tên, khối lượng, vị lấy theo bao bì. Thêm 5 món Freshtrino cửa hàng xác nhận có bán, đang dùng ảnh vẽ vì chưa có ảnh. Giá hiện là giá tham khảo thị trường, em ghi trong `docs/09` là chờ cửa hàng xác nhận. 100 món cũ và 26 món mẫu được ẩn chứ không xóa, để đơn cũ vẫn giữ liên kết.

**9. Em dùng AI trong đồ án như thế nào?**
> [ ] Trả lời theo mục 3.5.3 của báo cáo: phần nào có dùng AI, phần nào anh tự làm và tự kiểm tra, và cách anh kiểm soát việc dùng AI.

**10. Sao trang sản phẩm không có bảng thành phần, dinh dưỡng?**
> Em chỉ ghi thông tin đọc được trên bao bì trong ảnh cửa hàng gửi. Thành phần và chỉ số dinh dưỡng phải lấy từ bao bì thật hoặc nhà sản xuất, em không tự điền để tránh ghi sai cho khách. Ô "Thành phần chính" đã có trong trang quản trị, cửa hàng nhập là hiện trên trang sản phẩm. Bảng chỉ số dinh dưỡng thì chưa có ô nhập trên trang quản trị, khi cửa hàng gửi số liệu em nạp vào dữ liệu sản phẩm. Danh sách chờ cửa hàng gửi nằm trong `docs/09`.

**11. Báo cáo lãi gộp tính thế nào khi chưa có giá vốn?**
> Lãi gộp chỉ tính trên những sản phẩm đã có giá vốn. Sản phẩm chưa có giá vốn được gắn nhãn "Thiếu giá vốn" và không cộng vào lãi, để con số không bị sai. Hiện cửa hàng chưa gửi giá nhập nên phần này chưa có số.

**12. Website trên điện thoại có chậm không?**
> Em đo bằng công cụ rà soát tự động với cấu hình giống Lighthouse bản điện thoại: mạng 4G chậm, CPU chậm bốn lần. Sau đợt sửa ngày 25/12, trang chi tiết sản phẩm hiện ảnh chính sau 0,7 giây, trang chủ 0,7 giây, trang danh mục 2,6 giây; không trang nào bị xê dịch bố cục quá ngưỡng. Ảnh sản phẩm có thêm bản 400 px nên trang danh mục tải ít hơn một nửa so với trước.

**13. Nếu đang demo mà bản trên mạng không mở được?**
> Em chuyển sang bản chạy trên máy đã chuẩn bị sẵn dữ liệu demo. Nếu máy cũng gặp sự cố thì em chiếu video quay trước.

**14. Nếu có thêm thời gian, em sẽ làm gì trước?**
> Đưa lên máy chủ thật để cửa hàng dùng được, vì bản demo hiện tại chỉ để xem thử. Sau đó là tài khoản đại lý khi cửa hàng đã chốt chính sách.
