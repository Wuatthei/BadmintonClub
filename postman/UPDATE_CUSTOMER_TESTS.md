# Sửa và ngừng hoạt động khách hàng Admin — 03/12/2026

## Điều kiện chung

Đăng nhập Admin active bằng login.php, giữ cookie PHP Session cùng hostname. Tất cả API kiểm tra lại role/status trong users. Chỉ xử lý target role=customer; ID Admin/Staff hoặc không tồn tại trả 404. Không thay schema, mật khẩu, quyền, điều khoản, ngày đăng ký hoặc dữ liệu lịch sử.

POST gửi `Content-Type: application/json`, `X-Requested-With: XMLHttpRequest`, body tối đa 8192 byte, nguồn cùng origin. Origin/Referer/Sec-Fetch-Site khác nguồn bị chặn. Không nhận role từ Storage/JSON để quyết định quyền.

## 1. Đọc thông tin trước khi sửa hoặc xác nhận

GET `http://localhost:9000/badminton-management/backend/api/get_customer_detail.php?id=<id>`.

ID là số nguyên dương, tối đa 2147483647. HTTP 200 trả success=true và data theo contract danh sách khách hàng: id/full_name/phone/email/role/status/created_at/booking_count/total_spending; không có password/hash. GET không ghi dữ liệu. Response no-store, private.

Sai method 405 (Allow: GET), ID sai 400, không phiên 401, sai quyền 403, không phải khách hàng/không tồn tại 404, lỗi hệ thống 500.

## 2. Sửa thông tin khách hàng

POST `http://localhost:9000/badminton-management/backend/api/update_customer.php`.

Body có đúng các trường sau; điền ID và dữ liệu của khách cần sửa, original lấy nguyên bộ ba trường từ response GET mới nhất:

```json
{
  "id": 3,
  "full_name": "Tên muốn cập nhật",
  "phone": "0901234567",
  "email": "khachhang@example.com",
  "original": {
    "full_name": "Tên hiện tại từ GET",
    "phone": "Số điện thoại hiện tại từ GET",
    "email": "Email hiện tại từ GET"
  }
}
```

Không chạy ví dụ lên khách hàng thật để kiểm thử. Form trang Admin tự tải và điền original, người dùng chỉ sửa tên/phone/email.

Họ tên trim và bắt buộc, tối đa 100 ký tự Unicode; phone 10 chữ số bắt đầu bằng 0; email hợp lệ tối đa 255 ký tự. Sai kiểu, NUL, trường lạ hoặc dữ liệu role/status/password/created_at/terms_accepted bị từ chối. Giữ nguyên ngày tạo, trạng thái và mật khẩu. Có thể sửa liên hệ của khách inactive/blocked mà không kích hoạt tài khoản.

Transaction khóa bản ghi khách hàng. Nếu một trong ba trường hiện tại khác original, trả 409 để tránh ghi đè thay đổi mới; đóng/mở lại form để tải dữ liệu hiện tại. Kiểm tra trùng email/phone trên toàn bộ users, loại chính ID đang sửa, so sánh theo collation và bảo vệ bằng UNIQUE. Dữ liệu không đổi vẫn thành công. Các cập nhật không đụng bookings hoặc lịch sử thanh toán.

HTTP 200 trả khách hàng mới nhất theo contract GET. 400 dữ liệu sai; 401/403 phân quyền/CSRF; 404 target; 405 method; 409 trùng dữ liệu/thay đổi đồng thời; 413 body lớn; 415 Content-Type; 500 lỗi an toàn. Lỗi trong transaction được rollback; không trả SQL/stack trace/password.

## 3. Ngừng hoạt động

POST `http://localhost:9000/badminton-management/backend/api/deactivate_customer.php`.

Body JSON chỉ có `id`, ví dụ `{ "id": 3 }` với ID của khách hàng cần ngừng hoạt động.

Transaction khóa target role=customer, chuyển active thành inactive. Gửi lặp hoặc khách vốn inactive trả 200 và giữ inactive; không đảo trạng thái. Khách blocked trả 409, giữ blocked. Không có thao tác kích hoạt lại trong API này. Không xóa tài khoản, lịch đặt, hóa đơn hoặc giao dịch. Thông tin liên hệ và mật khẩu giữ nguyên.

HTTP 200 trả khách hàng với status=inactive. 400/401/403/404/405/409/413/415/500 theo các trường hợp tương ứng ở trên. login.php hiện có từ chối inactive và kiểm tra lại status khi đọc phiên, nên phiên khách bị ngừng sẽ không tiếp tục được xác thực ở lần kiểm tra kế tiếp; không sửa API xác thực.

## Frontend

- Giữ icon/class và bố cục cột Thao tác. Nút Sửa tải chi tiết mới nhất, mở form tự điền tên/phone/email; ngày đăng ký và trạng thái chỉ đọc.
- Nút Ngừng hoạt động tải chi tiết mới nhất rồi mở hộp xác nhận tên/phone/email. Chỉ gửi POST sau xác nhận. Khách inactive/blocked hiển thị nút vô hiệu hóa với nhãn đúng trạng thái.
- Khóa submit, chặn đóng modal trong lúc ghi và không gửi trùng. API lỗi giữ form/hộp xác nhận, hiển thị thông báo; không thay đổi UI như đã thành công.
- Sau response thành công, áp dụng bản ghi mới rồi tải lại danh sách. Giữ tìm/lọc/sắp xếp/phân trang; nếu bộ lọc active đang bật, khách vừa inactive rời khỏi kết quả đúng điều kiện.
- Lỗi refresh sau khi lưu được báo riêng; dữ liệu đã lưu không bị đảo lại và không tự gửi POST lần hai. Không ghi mock/Storage hoặc fallback dữ liệu mẫu.

## Kiểm thử và giới hạn

Đã đạt 146 kiểm tra HTTP dùng máy chủ PHP riêng và các bảng users/bookings TEMPORARY trong từng kết nối; bảng thật và schema không bị ghi hoặc sửa. Bao gồm hồi quy API thêm, phân quyền/CSRF, ID/JSON/kiểu dữ liệu, trùng email/phone, giữ thông tin không đổi, xung đột original, bảo vệ target Admin/Staff, active/inactive/blocked, lỗi DB và xác thực khách inactive. So sánh các trường mật khẩu/role/điều khoản/ngày tạo, bản ghi ngoài target và toàn bộ bookings trước/sau mỗi thao tác trong môi trường thử.

Kiểm thử JavaScript VM: request thật/header/cookie, response lỗi, tự điền thông tin, payload liên hệ, chống nhấn lặp, xác nhận, khóa modal, giữ form khi lỗi, vô hiệu hóa nút và cập nhật hàng/bộ lọc/refresh lỗi sau khi lưu.

PHP lint/JavaScript syntax và kiểm tra URL Apache thực tế được thực hiện sau triển khai. Không dùng tài khoản cá nhân hoặc ghi thử khách hàng thật; chưa kiểm tra bấm form trên Chrome bằng tài khoản Admin thật.


## Staff dùng chung — 04/12/2026

Trang Staff customers nay dùng cùng module/API Admin cho danh sách, thêm, xem, sửa liên hệ và ngừng hoạt động. Năm endpoint nhận Admin/Staff active, vẫn chỉ target role customer; các kết quả từ chối Staff trước đó là giai đoạn trước khi mở quyền này. Kiểm thử mới và phạm vi bảo vệ tài khoản/lịch sử: [STAFF_CUSTOMERS_TESTS.md](STAFF_CUSTOMERS_TESTS.md).
