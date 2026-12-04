# Sửa và xóa lịch đặt sân Admin/Staff — 03/12/2026

Đã triển khai trực tiếp tại C:\xampp\htdocs\badminton-management. Cột Thao tác có ba icon Xem/Sửa/Xóa màu xanh lá, tooltip và aria-label; dùng lại CSS hiện có. Không sửa schema, dữ liệu mẫu, auth, API tạo lịch hoặc các trang ngoài phạm vi.

## API và file

Base URL: http://localhost:9000/badminton-management/backend/api/

| Method | File mới | Request |
|---|---|---|
| GET | get_booking_detail.php | ?id=<ID số nguyên trong MySQL> |
| POST | update_booking.php | JSON |
| DELETE | delete_booking.php | ?id=<ID số nguyên>, không body |

Mỗi API một file riêng trong backend/api/. Helper booking_helpers.php bổ sung đọc JSON, khóa bản ghi và bảo vệ lịch sử; vẫn dùng PDO từ database.php và PHP Session/CSRF sẵn có từ court_helpers.php. Không thêm lớp/router hoặc file kết nối DB.

Frontend sửa: frontend/assets/js/api.js; frontend/assets/js/admin/bookings.js; frontend/assets/js/admin/booking-actions.js; frontend/assets/js/admin/management.js; frontend/assets/js/app.js (phiên bản import); frontend/admin/bookings.html (template xác nhận xóa và phiên bản script). Không đổi CSS hoặc layout tổng thể.

## Xác thực và payload

Đăng nhập login.php với Admin hoặc Staff active, giữ cookie Session cùng hostname. POST/DELETE bắt buộc X-Requested-With: XMLHttpRequest, kiểm tra Origin/Referer/Sec-Fetch-Site cùng origin. POST dùng Content-Type: application/json. GET chi tiết cho Admin/Staff active. Quyền/trạng thái được truy vấn lại từ MySQL ở mỗi API, không tin client. Staff dùng cùng các điều kiện khóa lịch sử/hóa đơn của Admin, không chỉ giới hạn bởi việc ẩn nút.

Body sửa gồm id, customer_id, court_id, booking_date (YYYY-MM-DD), start_time/end_time (HH:00), payment_method (cash/bank), note tùy chọn tối đa 500 ký tự. Dùng ID số của bookings, không dùng booking_code làm id. Dữ liệu sân/khách hàng lấy từ get_booking_form_data.php. Không nhận status/payment_status/giá/tổng/creator/ngày tạo từ client. Giới hạn body 8192 byte; services chỉ được [] và promo_code chỉ trống như API tạo.

Ví dụ cấu trúc (thay ID/ngày giờ bằng đơn thử có thật):

```json
{"id":3,"customer_id":63,"court_id":2,"booking_date":"2026-12-24","start_time":"10:00","end_time":"12:00","payment_method":"bank","note":"Ghi chú đã sửa"}
```

Sửa giữ nguyên ID/mã đơn/người tạo/ngày tạo/trạng thái và trạng thái thanh toán. API kiểm tra lại khách hàng active, sân active, ngày/giờ tương lai, nguyên giờ 06:00–23:00. Tính lại court_fee/total_amount từ courts.price hiện tại theo số giờ, dùng số nguyên xu, kiểm tra DECIMAL(12,2). UPDATE không thay đổi giá trị vẫn trả thành công nếu đơn tồn tại. Response trả dữ liệu vừa đọc lại bằng JOIN sau ghi/commit.

## Điều kiện sửa/xóa và chống tranh chấp

- Sửa: đơn pending/confirmed, payment_status=unpaid, chưa đến giờ bắt đầu.
- Xóa: đơn pending/confirmed/cancelled, unpaid, chưa đến giờ bắt đầu. Không tự chuyển trạng thái thay cho xóa.
- Đơn có tiền dịch vụ/giảm giá khác 0 hoặc có bản ghi nghiệp vụ tham chiếu bị chặn. Các trạng thái đang sử dụng/hoàn thành/đã thanh toán và lịch quá giờ được giữ để bảo toàn lịch sử.
- Kiểm tra metadata thật: mọi FK tham chiếu bookings (cả id/booking_code, kể cả CASCADE) và các cột booking_id hiện có. Không tạo bảng nghiệp vụ để kiểm tra, không xóa dây chuyền.
- Transaction khóa sân trước rồi khóa đơn, tương thích với thứ tự của create_booking.php. Đổi sân khóa cả hai sân theo ID tăng dần. Nếu sân hiện tại thay đổi giữa lần đọc đầu và lúc khóa, trả 409 yêu cầu tải lại. Sửa kiểm tra overlap trừ chính ID đang sửa; các khung giờ liền kề được phép.
- Mọi lỗi rollback; lỗi FK/deadlock/lock timeout được phản hồi 409; không lộ SQL/stack trace. Không xóa dòng UI trước response thành công.

| HTTP | Ý nghĩa |
|---|---|
| 200 | Xem/sửa/xóa thành công |
| 400 | Input/JSON/ngày giờ/khách hàng sai hoặc trường không cho phép |
| 401 | Chưa đăng nhập/phiên không hợp lệ |
| 403 | Sai role/trạng thái/CSRF/nguồn request |
| 404 | Không có đơn hoặc sân được chọn |
| 405 | Sai method, có Allow |
| 409 | Đơn không được phép thay đổi, có dữ liệu liên quan hoặc trùng lịch/tranh chấp |
| 413 | Body quá lớn |
| 415 | POST sai Content-Type |
| 500 | Lỗi hệ thống an toàn |

## Giao diện

Sửa/Xóa đều lấy chi tiết mới nhất trước khi mở modal. Sửa dùng lại template form HTML, tự điền ngày giờ/khách hàng/sân/note; dữ liệu cũ không bị reset về hôm nay. Khách hàng/sân hiện tại không còn active được giữ nhãn trong form để Admin chọn lại đối tượng hợp lệ. Submit dùng API thật, khóa gửi lặp, lỗi giữ form, thành công đóng modal và đồng bộ get_bookings.php.

Modal xóa nằm trong HTML, nêu rõ mã đơn/sân/ngày/giờ và cảnh báo không hoàn tác. Hủy chỉ đóng hộp thoại, không gọi DELETE. Xác nhận bị khóa khi đang gửi; chỉ sau API thành công mới bỏ dòng và cập nhật phân trang/kết quả. Tìm kiếm/bộ lọc được giữ; lỗi tải lại sau ghi được báo riêng để tránh gửi thao tác lần hai.

## Postman

Collection hiện có được bổ sung folder **27 - Sửa, xóa đặt sân Admin (tạo và dọn một đơn thử riêng)** gồm 14 request. Mọi request cũ được giữ nguyên. Đặt run_booking_edit_tests=true để chạy riêng folder; mặc định false để tránh ghi ngoài ý muốn. Điền booking_admin_email/password bằng tài khoản thử, chọn booking_customer_id/court_id và booking_edit_date với khung giờ 10:00–12:00 còn trống. Request tạo dùng 10:00–11:00, sửa thành 10:00–12:00. Nếu để trống ID/ngày, request 02 chọn tham chiếu active đầu tiên và ngày sau 21 ngày; cần bảo đảm được phép dùng các dữ liệu đó.

Folder tạo mới đúng một đơn thử, lấy booking_edit_id/code tự động, xem/sửa/no-op/validation/CSRF/method, sau đó xóa đúng đơn vừa tạo và xác nhận không còn. Không nhập ID đơn có sẵn vào biến để thử xóa. Nếu dừng giữa chừng, kiểm tra chính mã/ID đơn thử trước khi dọn. Không có mật khẩu thật trong file Collection. Chưa chạy bằng ứng dụng Postman; script được kiểm tra cú pháp.

## Kết quả ban đầu khi mới triển khai cho Admin

- 48/48 kiểm thử HTTP trên Apache/MySQL thật đạt: login Admin thật, tạo một đơn thử đã được cho phép, chi tiết, sửa thành hai giờ và tính lại giá, giữ mã/ngày tạo/creator/status, no-op, ID/JSON/giờ/khách hàng/sân/giá giả/trạng thái giả/CSRF/method/body sai. Không thao tác ghi lên đơn có sẵn.
- Trình duyệt MySQL thật: có đủ ba icon xanh lá, Sửa điền đúng dữ liệu mới nhất; giờ kết thúc sai giữ form; sửa đơn thử thành 3 giờ hiển thị 240.000đ; Xóa hiển thị đúng mã/sân/giờ; Hủy giữ nguyên đơn; xác nhận xóa thành công bỏ dòng, giữ từ khóa tìm kiếm, xóa bộ lọc và tải lại vẫn giữ đúng đơn có sẵn. Không có lỗi/cảnh báo console trong tab kiểm thử.
- Đã xóa đúng một đơn CODEX_BOOKING_EDIT_TEST được người dùng cho phép bằng nút Xóa, không phải xóa trực tiếp dữ liệu có sẵn bằng SQL. Dữ liệu từng trường của đơn có sẵn được đối chiếu hash trước/sau, cùng schema và số dòng của các bảng hiện có.
- 59/59 kiểm thử HTTP PHP Session/SQLite tách biệt đạt: Staff/Customer 403; Admin inactive/blocked/thu hồi quyền; giữ identity; đổi sân/đơn giá/tiền lẻ; loại chính đơn khỏi overlap; khung giờ giao nhau/liền kề; chặn paid/in_use/completed/past; dữ liệu dịch vụ/giảm giá; tham chiếu theo id và booking_code; sân/customer inactive; lỗi sau UPDATE/readback và sau DELETE đều rollback; deadlock 409; xóa lại 404. Endpoint/helper được sao chép nguyên bản, chỉ database.php fixture ánh xạ SQLite/metadata/DECIMAL và chèn lỗi. Không tạo bảng test trong MySQL thật.
- Kiểm tra cuối gồm PHP lint, JavaScript syntax, HTML template/ID, script Postman, file bảo vệ, schema và hash đơn cũ. Không thay schema/credential/cổng hoặc commit/push. Bộ đếm AUTO_INCREMENT có thể tăng vì có đơn thử, không reset.

Giới hạn: chưa kiểm thử đồng thời hai thao tác đổi sân/xóa trên hai đơn MySQL thật; các quy tắc chống tranh chấp được triển khai bằng thứ tự khóa và được kiểm tra logic/fixture. API tạo đã kiểm thử hai request đồng thời ở nhiệm vụ trước. Calendar/Staff/Customer vẫn giữ phạm vi hiện tại; nhiệm vụ này chỉ thêm Sửa/Xóa trên bảng Admin.
