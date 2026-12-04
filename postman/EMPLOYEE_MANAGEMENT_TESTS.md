# Quản lý nhân viên Admin — 03/12/2026

## Nguồn dữ liệu và phạm vi

Trang `frontend/admin/employees.html` dùng bảng MySQL `users` hiện có, chỉ lấy role=staff. Admin/Customer được loại khỏi danh sách và không thể là target xem/sửa/trạng thái nhân viên. Không thay schema hoặc thêm bảng. Tài khoản đăng nhập Staff được tạo trực tiếp trong users, không liên kết với một hồ sơ mẫu ở LocalStorage.

Đã gỡ mảng NV001/NV002 trong mock-data.js. Khi đọc kho smash-club-data-v1, mock-service.js dọn nhân viên chỉ khi đồng thời khớp ID/phone/email seed: NV001–0900000091–staff@example.com hoặc NV002–0900000092–nhanvien2@example.com. Dọn đúng khóa ở LocalStorage và SessionStorage, giữ khóa xác thực, hồ sơ thủ công/không đủ dấu hiệu và các dữ liệu nghiệp vụ khác. Kho mới/reset không tự sinh lại nhân viên. Không xóa bất kỳ tài khoản MySQL nào; tài khoản Staff thật hiện có không khớp dấu hiệu seed.

Schema users không có chức vụ chi tiết hoặc ngày nhận việc. Cột Chức vụ hiển thị “Nhân viên” từ role=staff, và cột ngày hiển thị created_at với tiêu đề “Ngày tạo tài khoản”. Form không cho nhập chức vụ/ngày nhận việc giả để rồi mất khi tải lại.

## Xác thực và quy tắc chung

- Đăng nhập Admin active bằng login.php; giữ cookie PHP Session cùng hostname trong Postman Cookie Jar.
- Base URL: `http://localhost:9000/badminton-management/backend/api/`.
- POST dùng `Content-Type: application/json`, `X-Requested-With: XMLHttpRequest`, body tối đa 8192 byte. Kiểm tra Origin/Referer/Sec-Fetch-Site theo cơ chế hiện có. GET không có body.
- Quyền Admin/status được truy vấn lại từ users, không tin role client/Storage. Staff/Customer không có quyền gọi các API quản lý nhân viên.
- Các response dùng success/message/data, UTF-8 và no-store, private. Không trả password/hash, SQL hoặc stack trace.
- Mọi thao tác ghi có transaction/rollback. UNIQUE email/phone kiểm tra trên toàn bộ users theo collation, bao gồm Admin/Customer/Staff và xử lý lỗi 1062 khi cạnh tranh. Không ghi đè tài khoản trùng.

## API

### POST create_employee.php

JSON full_name, phone, email, password, confirm_password và status tùy chọn (mặc định active). Chỉ nhận các trường trên; role/id/position/joined/created_at/terms_accepted bị từ chối.

Họ tên trim, bắt buộc, tối đa 100 ký tự Unicode; phone đúng `0[0-9]{9}`; email hợp lệ tối đa 255 ký tự. Password giữ nguyên khoảng trắng, ít nhất 8 ký tự, tối đa 72 byte UTF-8 với bcrypt, không chứa NUL; xác nhận khớp. Status active/inactive/blocked; null và sai kiểu bị từ chối.

INSERT cố định role=staff, terms_accepted=0, password_hash(PASSWORD_DEFAULT), thời gian do MySQL cấp. Không giả nhân viên đã chấp nhận điều khoản và không chuyển phiên Admin thành Staff. HTTP 201 trả bản ghi public.

### GET get_employees.php

200 data là mảng các tài khoản role=staff, mọi trạng thái, ORDER BY id DESC. Mảng rỗng khi không có nhân viên. Không trộn hồ sơ mock hoặc LocalStorage vào kết quả.

### GET get_employee_detail.php?id=<id>

ID nguyên dương tối đa 2147483647. 200 data là bản ghi public mới nhất; không phải staff/không tồn tại trả 404. Dùng cho Xem, Sửa và xác nhận trạng thái.

### POST update_employee.php

JSON: id, full_name, phone, email, original. original là object gồm đúng full_name/phone/email lấy nguyên từ GET mới nhất. Thông tin nhập được validate như lúc thêm. Không nhận password/role/status/position/ngày tạo/điều khoản.

Khóa target staff, đối chiếu original để phát hiện thay đổi đồng thời (409), kiểm tra trùng với tài khoản khác và cập nhật liên hệ. Giữ mật khẩu, role, status, terms_accepted và created_at. Thông tin không đổi vẫn thành công; không báo trùng chính email/phone của nhân viên đó. 200 trả bản ghi mới nhất.

### POST change_employee_status.php

JSON có id, status đích và expected_status từ GET. Hai giá trị trạng thái chỉ nhận active/inactive. Ví dụ về cấu trúc để điền ID nhân viên thực sự cần thao tác:

```json
{ "id": 2, "status": "inactive", "expected_status": "active" }
```

Không chạy ví dụ lên tài khoản đang sử dụng để thử. Kích hoạt lại dùng status=active và expected_status=inactive. Khóa target staff; đã ở trạng thái đích thì thành công không đảo lại, trạng thái khác kỳ vọng trả 409. Tài khoản blocked trả 409 và giữ blocked. Không có thao tác mở khóa blocked hoặc xóa tài khoản trong API này.

Ngừng hoạt động không xóa/sửa lịch sử đặt sân, sân hoặc giao dịch. login.php hiện có chặn inactive/blocked và đọc lại status khi xác minh Session. Nhân viên được kích hoạt active đăng nhập lại bằng thông tin hiện có.

### Trường public và mã HTTP

data gồm id (integer), full_name, phone, email, role=staff, status, created_at; không trả password/hash/terms_accepted.

| HTTP | Ý nghĩa |
|---|---|
| 200 | Đọc/sửa/trạng thái thành công |
| 201 | Tạo Staff thành công |
| 400 | JSON, kiểu, trường, ID hoặc giá trị không hợp lệ |
| 401 | Chưa đăng nhập/identity không tồn tại |
| 403 | Sai quyền/trạng thái Admin hoặc CSRF |
| 404 | Target không tồn tại hoặc không phải Staff |
| 405 | Sai method; có Allow phù hợp |
| 409 | Trùng email/phone, dữ liệu cũ, xung đột hoặc target blocked |
| 413 | Body quá 8192 byte |
| 415 | Content-Type không phải application/json |
| 500 | Lỗi hệ thống an toàn |

## Frontend

Thêm mở modal có password/xác nhận, chống nhấn lưu lặp, khóa đóng khi đang ghi, xóa password/reset sau thành công. Xem tải chi tiết mới nhất và dùng textContent. Sửa tự điền tên/phone/email, trạng thái/ngày chỉ đọc. Trạng thái có xác nhận danh tính và ngừng/kích hoạt lại; blocked có nút vô hiệu hóa.

Chỉ áp dụng bản ghi khi API thành công rồi tải lại danh sách. Sau thêm, xóa bộ lọc/từ khóa che hàng mới. Sau sửa/trạng thái giữ bộ lọc đúng điều kiện. Lỗi API giữ form; lỗi refresh sau lưu báo riêng, không gửi POST lần hai hoặc đảo trạng thái. Giữ CSS, sidebar/header, cột bảng và responsive; bảng rỗng có thông báo “Chưa có nhân viên nào trong hệ thống.”

## Kiểm thử thực hiện

- Đạt 281 kiểm tra HTTP trong server riêng với users/bookings TEMPORARY theo từng kết nối, gồm hồi quy các API khách hàng. Không ghi bảng thật.
- Đạt thêm/xem/danh sách/sửa/trạng thái Staff, phân quyền Admin/Staff/Customer, target Admin/Customer bị chặn, CSRF, method, body/JSON/ID/trường sai, email/phone trùng mọi role, hash và role cố định staff, thông tin liên hệ không đổi, original cũ, active/inactive/blocked, ngừng/kích hoạt lại/gửi lặp và lỗi DB.
- So sánh mật khẩu/role/điều khoản/ngày tạo, các tài khoản ngoài target và bookings trong test được giữ nguyên. Staff inactive bị chặn đăng nhập và phiên cũ không được xác thực tiếp.
- JavaScript VM đạt dọn đồng thời seed khách/nhân viên, giữ auth và dữ liệu khác, giữ hồ sơ thủ công/không đủ dấu hiệu, reset không tái sinh; Fetch/cookie/header, nguồn MySQL thay mẫu, các form/thao tác/xác nhận/pending/error/cập nhật bảng/bộ lọc và refresh lỗi sau lưu.
- PHP lint/JavaScript syntax và các URL Apache được kiểm tra. Đối chiếu dữ liệu thật bằng checksum users/bookings/courts trước/sau và manifest nguồn.
- Chưa bấm thử form bằng tài khoản Admin thật trên Chrome. Không ghi thử hoặc sửa/ngừng tài khoản thật để kiểm thử; dọn Storage trình duyệt thực tế diễn ra khi trang tải và request read thành công.
