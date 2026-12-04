# Lịch đặt sân Admin và Staff từ MySQL — 03/12/2026

## Phạm vi đã xác nhận

Admin và Staff cùng đọc danh sách sân/lịch MySQL qua API hiện có. Staff đã nối thêm GET form/POST tạo lịch thật như Admin; quyền sửa/xóa hoặc các nghiệp vụ quản trị khác không mở rộng. Luồng Customer không thay đổi, không gộp đơn LocalStorage vào lịch thật. Không tạo/xóa sân, đơn hoặc tài khoản để xóa mẫu; kho mock của các trang khác giữ nguyên.

Trang Admin cũ gọi request read/MockService, nên lấy courts/bookings mô phỏng. Bản mới có module riêng lấy API thật; HTML chỉ có khung giờ, không khai báo dòng sân hoặc lịch hardcode. Mã mới không sử dụng mock/Storage cho nội dung lịch và không fallback khi API lỗi.

## API

GET `http://localhost:9000/badminton-management/backend/api/get_booking_calendar.php?date=2026-12-04`.

Đăng nhập Admin hoặc Staff active bằng login.php, giữ cookie PHP Session cùng host. Server kiểm tra lại role/status từ users. Customer, tài khoản inactive/blocked hoặc đã đổi sang vai trò không được phép bị từ chối. GET không có body; response JSON UTF-8, no-store, private.

- `date` tùy chọn, định dạng YYYY-MM-DD, năm 1000–9999, ngày thực hợp lệ. Bỏ date dùng hôm nay tại Asia/Ho_Chi_Minh. Mảng, chuỗi rỗng, sai ngày hoặc SQL injection trả 400.
- 200 data gồm date, courts, bookings, rules. rules có open/close=06:00/23:00, today và now dạng ISO có offset +07:00.
- courts lấy cùng bảng courts mà Quản lý sân đang ghi: id, court_code, court_name, court_type, price, status. Sắp theo court_code/id, gồm cả sân không có đơn, maintenance/inactive.
- bookings lấy booking_date đúng ngày chọn, loại cancelled, join users/courts để có tên khách, phone và tên sân. Giữ pending/confirmed/in_use/completed và lịch sử của khách đang inactive; không lọc mất theo trạng thái hiện tại của khách.
- Các trường booking theo contract get_bookings.php, không có password/hash hoặc email tài khoản. Trả mảng rỗng khi không có dữ liệu.
- Hai SELECT chạy trong transaction với REPEATABLE READ cho cùng snapshot; commit/rollback chỉ cho transaction đọc. Không INSERT/UPDATE/DELETE hoặc thay schema/cấu hình toàn máy.

| HTTP | Trường hợp |
|---|---|
| 200 | Thành công, kể cả danh sách rỗng |
| 400 | Ngày xem không hợp lệ |
| 401 | Chưa đăng nhập/phiên không hợp lệ |
| 403 | Không phải Admin/Staff active |
| 405 | Method khác GET; Allow: GET |
| 500 | Lỗi hệ thống an toàn, không lộ SQL/stack trace |

## Đồng bộ và hiển thị

- Cột sân bên trái dựng từ courts; sân mới hoặc đổi tên/trạng thái xuất hiện ở lần đọc tiếp theo. Lọc sân giữ lựa chọn hợp lệ, tự về tất cả khi sân đó không còn trong dữ liệu.
- Mỗi booking ghép đúng court_id, booking_date và start_time/end_time. Vị trí/chiều rộng tính giờ/phút/giây, dùng biến CSS hiện có trong khung 06:00–23:00; hiển thị tên khách và khoảng giờ. Đơn giáp ranh không khóa nhầm giờ kế tiếp.
- Ô đã có lịch, sân không active, ngày quá khứ và giờ bắt đầu đã qua bị vô hiệu hóa. Sân maintenance/inactive vẫn hiển thị lịch sử đã đặt.
- Nếu có lịch hoàn toàn ngoài 06:00–23:00, trang thông báo số lịch để xem tại Quản lý đặt sân; lịch giao một phần khung được cắt đúng phạm vi nhưng giữ nhãn thời gian thật.
- Dữ liệu rỗng có thông báo, giữ sân khi chỉ thiếu đơn. API lỗi xóa các ô dữ liệu cũ, khóa tạo lịch và hiện lỗi/Thử lại; không khiến ngày mới trông như ngày cũ hoặc lấy mẫu để lấp bảng.
- Tự đọc lại mỗi 15 giây khi tab hiển thị và khi quay về tab. Dừng polling khi ẩn hoặc đang có modal; dọn listener/timer khi rời trang và khi khởi tạo lại. Phản hồi cũ bị bỏ qua khi chọn ngày mới.
- Tạo lịch dùng các API booking.form/booking.create hiện có; dữ liệu form và sân/khách lấy MySQL, giữ ngày vừa chọn, bảo vệ gửi lặp khi tải form. Sau lưu, lịch chuyển về ngày của đơn đã lưu và bỏ bộ lọc nếu nó che sân của đơn mới.
- Chọn sự kiện tải booking.detail mới nhất để xem chi tiết. Không gắn các nút chuyển trạng thái/hóa đơn mô phỏng vào modal lịch thật.
- Giữ sidebar/header, HTML khung giờ, cột sân và responsive; thêm loading/error/empty theo class hiện có. Staff dùng chung module lịch thật với Admin, ô nền trắng; mã Customer không thay đổi.

## Kiểm thử

- Đạt 32 kiểm tra HTTP trong PHP server riêng, users/courts/bookings TEMPORARY trong từng kết nối theo schema thật (bỏ FK ở bản sao tạm). Không ghi bảng thật.
- Đạt ngày mặc định, ngày hợp lệ/leap year/sai ngày/sai kiểu/SQL injection, sai method, không phiên, Staff/Customer, Admin bị ngừng và lỗi DB.
- Đạt toàn bộ sân kể cả sân trống/maintenance/inactive, đúng court/date/time, loại cancelled, giữ lịch khách inactive, cập nhật sân mới/đơn mới, rỗng hoàn toàn và có sân nhưng không có đơn.
- Checksum các bảng test trước/sau request giữ nguyên, transaction đọc được đóng.
- JavaScript VM đạt request GET/cookie/query và response sai/lỗi không fallback; ghép sân/giờ, vị trí 11:30, giáp ranh, khóa ô đã đặt/maintenance, tính biên ngoài khung; thêm sân sau refresh, xem chi tiết thật, ngừng polling/cleanup, bỏ phản hồi ngày cũ, error/empty và tạo form giữ ngày tương lai.
- PHP lint/JavaScript syntax, đối chiếu file triển khai, URL Apache và checksum MySQL thật trước/sau được kiểm tra.
- Không bấm thử bằng tài khoản Admin cá nhân hoặc ghi đơn thật để kiểm thử. Chưa xác minh trực quan Chrome/Console/responsive. Customer đặt sân vẫn theo luồng cũ đã được người dùng chọn giữ nguyên; lịch này chỉ thể hiện đơn đã ghi vào bookings.
