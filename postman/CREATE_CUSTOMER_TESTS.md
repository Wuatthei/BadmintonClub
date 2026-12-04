# Thêm khách hàng Admin/Staff — 03/12/2026

## Contract

- POST `http://localhost:9000/badminton-management/backend/api/create_customer.php`.
- Đăng nhập Admin hoặc Staff đang active bằng `backend/api/login.php` trước; giữ cookie PHP Session cùng host trong Cookie Jar.
- Headers: `Content-Type: application/json`, `X-Requested-With: XMLHttpRequest`. Request trình duyệt phải cùng origin; Origin/Referer/Sec-Fetch-Site không hợp lệ trả 403.
- Admin/Staff có status=active được kiểm tra lại trong MySQL mới được tạo khách; Customer không được cấp quyền.

Body minh họa để điền thông tin khách hàng cần tạo:

```json
{
  "full_name": "Họ và tên khách hàng",
  "phone": "Số điện thoại 10 chữ số bắt đầu bằng 0",
  "email": "Email khách hàng",
  "password": "Mật khẩu khách hàng",
  "confirm_password": "Nhập lại cùng mật khẩu",
  "status": "active"
}
```

Thay các chuỗi minh họa bằng dữ liệu hợp lệ khi thực sự muốn tạo tài khoản. Không chạy ví dụ vào database đang sử dụng để thử dữ liệu mẫu.

Họ tên được trim, bắt buộc và tối đa 100 ký tự Unicode; phone đúng `0[0-9]{9}`; email hợp lệ tối đa 255 ký tự. Password không trim, ít nhất 8 ký tự, tối đa 72 byte UTF-8 khi dùng bcrypt và không chứa NUL; xác nhận phải khớp. Status bỏ qua sẽ là active; giá trị hợp lệ active/inactive/blocked. Sai kiểu (kể cả null) bị từ chối. Chỉ nhận sáu trường trên; role/id/ngày tạo/terms_accepted và trường lạ bị từ chối.

INSERT luôn role=customer, terms_accepted=0. Thời gian tạo do MySQL cấp. Mật khẩu dùng password_hash(PASSWORD_DEFAULT), tương thích đăng nhập hiện có. Không gửi email/mật khẩu qua dịch vụ bên ngoài và không lưu mật khẩu vào Storage.

Thành công HTTP 201: `success=true`, message tiếng Việt, data gồm id (integer), full_name, phone, email, role=customer, status, created_at, booking_count (integer), total_spending (chuỗi thập phân). Không trả password/hash. Người tạo vẫn giữ phiên Admin/Staff hiện tại.

| HTTP | Ý nghĩa |
|---|---|
| 201 | Thêm thành công, transaction đã commit |
| 400 | JSON, trường, kiểu hoặc giá trị không hợp lệ |
| 401 | Chưa đăng nhập hoặc identity không còn tồn tại |
| 403 | Sai quyền/trạng thái hoặc nguồn request không hợp lệ |
| 405 | Sai method; Allow: POST |
| 409 | Email hoặc phone trùng bất kỳ tài khoản nào, kể cả Admin/Staff |
| 413 | Body vượt 8192 byte |
| 415 | Content-Type không phải application/json |
| 500 | Lỗi hệ thống an toàn, không trả SQL/stack trace |

Kiểm tra trùng theo collation MySQL và UNIQUE của users, xử lý cả lỗi 1062 nếu hai request cạnh tranh. Không UPDATE/ghi đè tài khoản trùng. INSERT và đọc lại nằm trong transaction; lỗi thì rollback.

## Tải danh sách và frontend

GET `http://localhost:9000/badminton-management/backend/api/get_customers.php`, không body; PHP Session Admin/Staff active. 200 data là mảng, chỉ `users.role='customer'`, gồm mọi trạng thái, ORDER BY id DESC. Không có khách trả mảng rỗng; 401/403/405/500 tương ứng. Response no-store, private. GET không ghi database.

Lượt đặt là số dòng bookings của khách; tổng chi tiêu cộng total_amount các đơn payment_status=paid và status khác cancelled. Đây là dữ liệu đặt sân thực tế, không đọc hóa đơn mô phỏng.

Trang Admin customers dùng GET khi mở/tải lại và sau khi thêm. Không nhập danh sách khách từ LocalStorage và không fallback mẫu khi API lỗi. Hàng mới được áp dụng từ response thành công, xóa từ khóa/bộ lọc che hàng đó; nếu tải lại danh sách lỗi thì thông báo đã lưu, không gửi lại POST. Khóa submit và chặn đóng modal khi đang gửi; giữ form khi API lỗi, xóa password/reset form sau thành công. Giữ CSS, sidebar/header và cấu trúc bảng; chỉ bổ sung template form thêm và trạng thái Đã khóa.

Đã bổ sung sửa thông tin liên hệ và ngừng hoạt động bằng API thật; xem [UPDATE_CUSTOMER_TESTS.md](UPDATE_CUSTOMER_TESTS.md). Mật khẩu, vai trò, ngày tạo và lịch sử được giữ nguyên.

## Kết quả kiểm thử

- PHP lint và JavaScript syntax: đạt trên file được triển khai.
- 48 kiểm tra HTTP trong máy chủ PHP riêng, dùng users TEMPORARY theo schema thật và bookings TEMPORARY trong từng kết nối; bảng tạm tự mất khi đóng kết nối. Không ghi users/bookings thật.
- Đạt: method, không phiên, Staff/Customer, Admin bị ngừng hoạt động giữa các request, thiếu custom header, Origin/Referer/Sec-Fetch-Site sai, Content-Type, body lớn, JSON hỏng, mảng/null, thiếu trường, sai kiểu, tên/phone/email/password/xác nhận/status, null status, trường quyền/id/ngày tạo/điều khoản gửi trái phép.
- Đạt: trùng email khác chữ hoa thường, trùng phone của Staff, tạo active/inactive/blocked và mặc định active, hash xác minh được, terms_accepted=0, role cố định customer, phiên tạo vẫn là Admin; danh sách loại Admin/Staff và giữ khách inactive; số lượt/chi tiêu từ bookings; lỗi DB trả an toàn.
- Kiểm tra JavaScript trong VM: Fetch thật/cookie/header, lỗi API và response sai, thay nguồn danh sách cũ, validation, chống nhấn lưu hai lần, reset password sau thành công, thêm hàng/tải lại và xóa bộ lọc che kết quả, giữ số liệu thực.
- Kiểm tra localhost thật sau triển khai: endpoint, trang và module truy cập được; yêu cầu không phiên bị chặn.
- Không kiểm thử ghi tài khoản thật hay sửa/xóa tài khoản có sẵn. Không đổi schema, config kết nối, chức năng đăng nhập/đăng ký/đăng xuất hoặc CSS.
- Chưa xác nhận luồng bấm form trên Chrome bằng tài khoản Admin thật; không sử dụng credential cá nhân để kiểm thử.
