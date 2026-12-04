# Sân Customer từ bảng courts — 04/12/2026

## Phạm vi

Danh sách tại frontend/customer/courts.html và Chi tiết lấy sân MySQL. Giữ header/footer, bộ lọc, sắp xếp, card và CSS/responsive. Lấy đúng tên/mã sân, loại standard/premium (Tiêu chuẩn/Cao cấp), giá, ảnh, mô tả và trạng thái active/maintenance/inactive. NULL description hiển thị rỗng; ảnh chưa có hoặc đường dẫn không an toàn dùng ảnh mặc định có sẵn. Ảnh upload nội bộ được dùng đúng đường dẫn.

Tìm kiếm theo tên/mô tả, lọc loại/trạng thái, sắp theo tên hoặc giá. Không trộn data.courts mô phỏng từ read/LocalStorage. Rỗng hiện “Chưa có sân nào trong hệ thống.”; không có kết quả lọc hiện gợi ý đổi bộ lọc. API danh mục lỗi đi vào trang lỗi/thử lại hiện có, không dựng sân giả.

Chi tiết dùng đúng ID MySQL, không tìm thấy hiện trạng thái không có sân. Giá giữ đến hai chữ số thập phân như DB. Khung giờ đọc lịch bận thật theo ngày/sân, không dùng bookings LocalStorage; lỗi xóa kết quả cũ và có Thử lại, response ngày cũ không ghi đè ngày đang chọn. Giao nhau theo [start,end); bảo trì/ngừng hoạt động không có nút Đặt sân hoặc giờ trống.

## API

Base URL: `http://localhost:9000/badminton-management/backend/api/`.

| Method | Endpoint | Kết quả |
|---|---|---|
| GET | get_public_courts.php | success/message/data là mảng 8 trường sân; [] nếu trống |
| GET | get_public_court_availability.php?id=123&date=2026-12-04 | court_id, date, court_status, busy, rules |

Hai endpoint công khai cho trang khách/Customer, chỉ đọc. Không cần phiên để xem thông tin sân. Không mở quyền API quản trị get_courts.php/get_court_detail.php/create/update/delete_court.php.

Danh mục chỉ trả id (integer), court_code/court_name, court_type, price (chuỗi DECIMAL), image/description (string hoặc null), status. Không có dữ liệu tài khoản, lịch sử khách hoặc metadata riêng.

Availability: ID nguyên dương tối đa 2147483647; date đúng ngày YYYY-MM-DD từ 1000-01-01, mặc định ngày hiện tại Asia/Ho_Chi_Minh. busy chỉ có start_time/end_time của bookings cùng sân/ngày có status pending/confirmed/in_use/completed; cancelled không giữ chỗ. Không trả ID/mã đặt sân, customer_id, tên/điện thoại/email, tiền hoặc người tạo. rules gồm open 06:00, close 23:00, today. Transaction snapshot giữ court status và lịch bận nhất quán, không ghi DB.

200 thành công; 400 ID/ngày sai; 404 sân không tồn tại; 405 sai method (Allow GET); 500 lỗi hệ thống, message tiếng Việt và không lộ SQL/stack trace. JSON UTF-8, Cache-Control no-store. Dùng PDO từ database.php hiện có, prepared statements; không có SQL thay schema, seed hoặc thao tác ghi.

## Ảnh và liên kết

Chỉ dùng đường dẫn upload court_<32 ký tự hex>.jpg/png/webp hoặc ảnh nội bộ frontend/assets/images hợp lệ, không có '..'. Chấp nhận tên ảnh đơn giản trong thư mục ảnh có sẵn. Không đưa javascript:, data URI hoặc URL ngoài từ DB vào src. Tên/mô tả/mã sân được escape khi dựng card, dùng textContent khi điền Chi tiết.

Chi tiết và Đặt sân mang đúng ID database. Luồng Customer đã được nối MySQL theo yêu cầu tiếp theo: chọn sân, quote/create, lịch cá nhân, xác nhận/chi tiết/hủy, tự confirmed và lập hóa đơn unpaid. Form không dùng kho mô phỏng hoặc tự chọn một sân khác khi ID không có. Trang chủ nay lấy sân/giá thật để các liên kết đặt sân có đúng ID. Xem [CUSTOMER_BOOKING_TESTS.md](CUSTOMER_BOOKING_TESTS.md).

## Kiểm tra đã thực hiện

- 46 kiểm tra HTTP với PHP/MySQL TEMPORARY: danh mục công khai, giá/NULL/status, ngày mặc định/leap day/sai định dạng/NULL byte, ID sai/không có, giờ bận đúng 4 trạng thái và đúng sân/ngày, dữ liệu rỗng, lỗi DB/schema/rollback, không lộ thông tin khách và không thay quyền Admin API sân.
- 49 kiểm tra JavaScript VM: GET thật kể cả USE_MOCK_DATA=true, validation/no fallback, ảnh upload/path traversal/javascript, XSS tên/mô tả, giá thập phân, lọc/sắp xếp, link ID thật, rỗng/lỗi, Chi tiết/khung giờ theo [start,end), bảo trì, retry, response ngày cũ và guard chống chọn nhầm sân mô phỏng.
- 77 kiểm tra JavaScript hồi quy hóa đơn Staff đạt sau khi cập nhật lớp api.js chung.
- Mọi phép ghi để dựng fixture chỉ dùng bảng TEMPORARY theo kết nối; không ghi bảng MySQL thật. Không tạo dữ liệu mẫu trong hệ thống.

## Kiểm tra bằng Postman/trình duyệt

Gọi hai GET bằng khách chưa đăng nhập và Customer, đối chiếu dữ liệu courts trong phpMyAdmin. Thử POST/PUT/DELETE phải 405. Thử ID array/0/âm/SQL text, ngày không tồn tại/array/NULL byte phải 400; ID không tồn tại 404. Response giờ bận không chứa danh tính khách.

Trên Customer Sân cầu lông, tải lại để cập nhật thay đổi sân từ Admin; kiểm tra ảnh/tên/giá/trạng thái và các bộ lọc. Vào Chi tiết kiểm tra đúng sân, đổi ngày/retry khi lỗi và khung giờ từ bookings. API rỗng/lỗi không hiển thị sân mẫu. Luồng đặt sân mới đã ghi MySQL; chỉ thử thao tác ghi bằng dữ liệu/môi trường được phép.

Không cần chạy SQL. Chưa kiểm tra trực quan bằng phiên Chrome thật.


## Cập nhật sau khi nối đặt sân Customer

Kiểm tra guard mô phỏng ở đợt đầu là lịch sử. Hiện ID thật được form/API đặt sân xử lý đầy đủ; hồi quy danh mục và Chi tiết còn 45 kiểm tra JavaScript, luồng đặt sân riêng có 66 kiểm tra JavaScript và 154 kiểm tra HTTP cô lập. Không thay schema hoặc mở quyền quản trị sân.
