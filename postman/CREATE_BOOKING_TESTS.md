# API tạo lịch đặt sân Admin/Staff — 03/12/2026

Đã triển khai trực tiếp tại C:\xampp\htdocs\badminton-management, giữ nguyên schema bookings/users/courts và các API auth/quản lý sân. Không migration/seed, không sửa cổng/cấu hình DB, không lưu mật khẩu thử vào mã nguồn hay Collection.

## File và endpoint

| Method | File tại backend/api/ | Chức năng |
|---|---|---|
| POST | create_booking.php | Tạo lịch đặt sân Admin/Staff, cùng hóa đơn |
| GET | get_booking_form_data.php | Sân, khách hàng và quy tắc cho biểu mẫu Admin/Staff |
| GET | get_bookings.php | Danh sách MySQL cho Admin/Staff; calendar vẫn có API riêng |

Base URL: http://localhost:9000/badminton-management/backend/api/

Helper nhỏ mới: backend/config/booking_helpers.php. Tái sử dụng court_helpers.php để kiểm tra đúng PHP Session, role/status hiện tại, CSRF/nguồn request, JSON và PDO từ database.php. Mỗi API một file; không router/MVC/service mới.

Frontend: frontend/assets/js/admin/bookings.js mới điều phối dữ liệu thật; sửa api.js, app.js, admin/management.js, admin/booking-actions.js và frontend/admin/bookings.html. Không thay CSS, không sửa nguồn mock chung. Biểu mẫu/modal vẫn viết trong HTML.

## Contract tạo lịch

Đăng nhập login.php bằng tài khoản Admin hoặc Staff active, giữ cookie Session cùng hostname. POST create_booking.php với Content-Type: application/json và X-Requested-With: XMLHttpRequest. Trình duyệt dùng credentials: same-origin. Origin/Referer nếu có phải cùng scheme/host/port; nguồn cross-site bị từ chối. Không CORS. Staff hiện dùng thêm danh sách/chi tiết/sửa/xóa đặt sân qua cùng endpoint Admin, giữ điều kiện bảo vệ lịch sử/hóa đơn.

Ví dụ body (lấy ID có thật từ get_booking_form_data.php; chọn ngày giờ tương lai còn trống):

```json
{
  "customer_id": 63,
  "court_id": 2,
  "booking_date": "2026-12-17",
  "start_time": "10:00",
  "end_time": "11:00",
  "payment_method": "cash",
  "note": "Ghi chú tùy chọn"
}
```

- ID là số nguyên dương thuộc INT; khách hàng phải tồn tại, role customer và status active; sân phải tồn tại và active.
- Ngày YYYY-MM-DD hợp lệ, giờ HH:00, đặt theo nguyên giờ từ 06:00 đến 23:00; tối thiểu 1 giờ, cùng ngày, bắt đầu trong tương lai theo Asia/Ho_Chi_Minh. Đây là khung giờ đang có trên giao diện; chưa có bảng cấu hình giờ hoạt động thật.
- payment_method chỉ cash/bank. Ghi chú không bắt buộc, tối đa 500 ký tự UTF-8, không NUL. Body tối đa 8192 byte. Không nhận trường tùy ý.
- Giá lấy từ courts.price hiện tại, nhân số giờ. Không cộng phụ thu loại sân/giờ cao điểm từ mock. Tính bằng số nguyên xu, trả DECIMAL dưới dạng chuỗi hai số lẻ, kiểm tra tràn DECIMAL(12,2).
- Server tự sinh booking_code 20 ký tự, set created_by từ Session, status=confirmed, payment_status=unpaid, service_fee=0.00 và discount=0.00. Không nhận giá/tổng/trạng thái/creator từ client. Chọn chuyển khoản chưa có nghĩa đã thanh toán.
- Chưa có bảng dịch vụ/khuyến mãi thật: services nếu gửi chỉ được là []; promo_code chỉ được trống. Biểu mẫu Admin chưa áp dụng hai phần này; không báo tiền giả.
- Transaction khóa courts.id FOR UPDATE trước khi đọc lịch/ghi. Kiểm tra overlap theo start_time < end mới và end_time > start mới, cùng sân/ngày; pending/confirmed/in_use/completed giữ lịch, cancelled không giữ. SELECT lịch là locking read; hai giờ liền kề được phép. Khóa khách hàng khi kiểm tra trạng thái. Mọi lỗi rollback. Kiểm tra lại giờ bắt đầu sau khi chờ khóa.
- Thành công HTTP 201 với success=true, message tiếng Việt và data là đơn vừa được đọc lại bằng JOIN users/courts. Có booking_code, ID, tên/điện thoại khách hàng, tên sân, giờ, tiền, trạng thái và ngày tạo/cập nhật; không trả mật khẩu hoặc dữ liệu tài khoản khác.

| HTTP | Trường hợp |
|---|---|
| 201 | Tạo lịch thành công |
| 200 | Hai API GET thành công |
| 400 | Input/JSON/ID/ngày giờ/khách hàng/phương thức không hợp lệ hoặc trường không cho phép |
| 401 | Chưa đăng nhập hoặc user không còn tồn tại |
| 403 | Customer, Admin/Staff không active/đổi vai trò hoặc CSRF/nguồn request sai |
| 404 | Sân không tồn tại |
| 405 | Sai method; có Allow |
| 409 | Sân không hoạt động, trùng lịch hoặc tranh chấp DB |
| 413 | Body quá lớn |
| 415 | Content-Type khác application/json |
| 500 | Lỗi hệ thống; không lộ SQL/stack trace |

## Tích hợp frontend

Trang Admin bookings lấy sân/khách hàng/lịch từ MySQL, không fallback LocalStorage. Tạm tính dùng đơn giá sân thật; API tính lại khi lưu. Submit bị khóa trong lúc gửi, ngăn đóng modal khi request đang xử lý; lỗi giữ dữ liệu. Sau thành công, đóng modal, thêm dòng từ response rồi tải lại danh sách. Refresh lỗi sau lưu được báo riêng để tránh gửi tạo lại. Tìm/lọc/phân trang vẫn dùng renderer hiện có. Tải lại trang giữ đơn từ DB. Tiền có phần lẻ hiển thị đúng hai số lẻ tối đa.

Các đơn thật không gọi thao tác sửa/hủy/thanh toán mô phỏng. Lịch Admin và Staff đọc MySQL; Staff đã nối form/tạo đơn thật, sau lưu tải lại calendar để hiển thị. Luồng Customer và các trang Staff khác chưa chuyển API giữ nguyên. Hóa đơn tự tạo trong cùng transaction với đơn, người tạo/người lập lấy PHP Session; lỗi hóa đơn rollback cả đơn. Không tự đánh dấu đã thanh toán.

## Postman

Import lại postman/login.postman_collection.json; 25 nhóm/request cũ được giữ nguyên. Folder mới **26 - Tạo lịch đặt sân Admin (chạy riêng, tạo một đơn thử)** có 10 request, mặc định bị bỏ qua bởi run_create_booking_tests=false.

Điền booking_admin_email/password bằng tài khoản thử của bạn, chọn booking_customer_id/court_id, booking_date, booking_start/end còn trống. Bật Cookie Jar, đặt run_create_booking_tests=true và chạy riêng folder 26 theo thứ tự. Nếu để trống ID/ngày, request 02 lấy khách hàng/sân active đầu tiên và ngày sau 14 ngày; vẫn cần kiểm tra đây là dữ liệu thử được phép. Folder tạo một đơn thật và lưu created_booking_id/code để kiểm chứng. Sau thử, chỉ dọn đúng đơn thử qua phpMyAdmin khi được phép; nhiệm vụ này không thêm API xóa đặt sân. Không lưu mật khẩu thật vào collection chia sẻ.

## Kết quả thực tế

- 38/38 kiểm thử HTTP trên Apache + MySQL thật đạt: đăng nhập Admin qua login.php; danh sách/thông tin biểu mẫu; input sai; quyền chưa đăng nhập; method/JSON/size/CSRF; chống giả giá/trạng thái; tạo thành công; kiểm tra giá thật, trạng thái/creator, tồn tại sau đọc lại và trùng lịch.
- Hai request tạo đồng thời cùng sân/ngày/giờ: đúng một 201 và một 409, chỉ một bản ghi được commit. Đơn thử trên Sân 7 (80.000đ/giờ), khách hàng thử hiện có, đã được người dùng cho phép. Đã dọn đúng đơn này sau đối chiếu ID/mã/note/creator/trạng thái; bảng bookings trở lại 0 bản ghi. Không xóa/sửa sân, khách hàng hoặc đơn có sẵn. Bộ đếm AUTO_INCREMENT có thể tăng sau kiểm thử và không bị reset.
- 42/42 kiểm thử HTTP tách biệt PHP Session/SQLite đạt, gồm Staff/Customer 403, Admin inactive/blocked/quyền cũ, customer inactive, sân bảo trì, ID/date/note sai, tiền lẻ 260000.50, overlap nhiều dạng, giờ liền kề, lịch cancelled, lỗi ghi/rollback, deadlock 409, tiền vượt DECIMAL và giá 0. Endpoint/helper là bản sao nguyên bản; chỉ fixture database.php thay PDO bằng SQLite, bỏ FOR UPDATE và chuẩn hóa DECIMAL/chèn lỗi. Các test khóa đồng thời MySQL được chạy riêng trên MySQL thật như trên.
- Trình duyệt MySQL thật: đăng nhập Admin, hiển thị đúng đơn DB/sân/khách hàng/giá; biểu mẫu lấy dữ liệu thật; submit lịch trùng hiển thị lỗi và giữ form; refresh giữ đơn; xem chi tiết đúng. Trình duyệt fixture: submit thành công, đóng modal, cập nhật bảng và tồn tại sau reload. Tab sạch ban đầu không có lỗi JavaScript; request 409 trong ca trùng lịch là lỗi nghiệp vụ dự kiến.
- PHP lint/JavaScript syntax và đối chiếu schema/file được chạy ở bước kiểm tra cuối. Collection được kiểm tra cú pháp script; chưa chạy bằng ứng dụng Postman.
- Không có kiểm thử tạo thành công qua nút trình duyệt trên MySQL thật: luồng tạo thật được kiểm tra bằng HTTP, còn luồng submit thành công trên trình duyệt dùng fixture để tuân thủ giới hạn một đơn thử đã được cho phép.

## Cập nhật sau khi bổ sung Sửa/Xóa

Các đơn thật tại bảng Admin hiện đã có thêm Sửa và Xóa qua API, kèm điều kiện bảo vệ lịch sử; xem [EDIT_BOOKING_TESTS.md](EDIT_BOOKING_TESTS.md). Phần chỉ có Xem ở trên mô tả kết quả của nhiệm vụ tạo trước đó.
