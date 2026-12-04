# Quản lý khách hàng Staff dùng chung Admin — 04/12/2026

Trang `frontend/staff/customers.html` dùng cùng `admin/customers.js`/initCustomers với Admin. Staff đọc danh sách MySQL, giữ tìm kiếm/lọc/sắp xếp/phân trang và thao tác Thêm/Xem/Sửa/Ngừng hoạt động. Sao chép đúng ba template form/xác nhận từ Admin vào HTML Staff; không tạo API hoặc bộ xử lý CRUD trùng, không đổi CSS/sidebar/header/responsive.

## API

Base: `http://localhost:9000/badminton-management/backend/api/`.

| Method | Endpoint | Dữ liệu |
|---|---|---|
| GET | `get_customers.php` | Danh sách mọi trạng thái, chỉ users.role=customer |
| GET | `get_customer_detail.php?id=123` | Chi tiết và số liệu đặt sân thật |
| POST | `create_customer.php` | full_name, phone, email, password, confirm_password, status |
| POST | `update_customer.php` | id, full_name, phone, email, original:{full_name,phone,email} |
| POST | `deactivate_customer.php` | id |

PHP Session Admin hoặc Staff đang active, đối chiếu role/status từ MySQL mỗi request. POST JSON, X-Requested-With XMLHttpRequest và cùng origin. Customer hoặc actor inactive/blocked/đổi role bị từ chối. Không tin quyền/role từ client; không mở API nhân viên/sân/tài chính khác cho Staff.

Target chỉ role customer: không đọc/sửa/ngừng Admin, Staff hoặc chính tài khoản Staff. Create cố định role=customer, password_hash, terms_accepted=0; không giả khách đã chấp nhận điều khoản. Edit chỉ sửa liên hệ, giữ password/role/status/created_at/terms_accepted. Original chống ghi đè thông tin vừa được người khác sửa. Duplicate email/phone kiểm tra trên tất cả tài khoản, kể cả Admin/Staff.

Ngừng hoạt động chỉ đổi active -> inactive, không DELETE user hoặc lịch sử đặt sân/hóa đơn. Gửi lại inactive không đảo trạng thái; blocked bị 409. Các phiên Customer bị inactive không được tiếp tục xác thực theo login/session API hiện có. Không thêm thao tác kích hoạt lại hoặc đổi mật khẩu ngoài chức năng Admin hiện có.

Response giữ success/message/data, CustomerPublic không chứa mật khẩu/hash. booking_count đếm booking thật; total_spending là tổng booking paid và không cancelled. Không dùng dữ liệu mẫu/Storage để tính số liệu, không fallback khi API lỗi. Rỗng hiện “Chưa có khách hàng nào trong hệ thống.”.

Form khóa gửi/đóng trong lúc request, giữ thông tin khi lỗi; sau thêm thành công reset/xóa password. Sửa và ngừng đọc lại chi tiết mới nhất trước thao tác. Sau lưu cập nhật dòng rồi đọc lại danh sách; lỗi tải lại sau khi đã lưu được báo riêng. Giữ lọc hiện tại khi sửa/ngừng, sau thêm xóa bộ lọc che dòng mới như Admin.

HTTP: 201 thêm mới; 200 đọc/sửa/ngừng, kể cả ngừng lặp; 400 đầu vào/field không cho phép; 401 chưa phiên; 403 actor/CSRF; 404 target không phải customer/không tồn tại; 405 sai method; 409 trùng liên hệ/thông tin cũ/blocked; 413 quá lớn; 415 sai content type; 500 lỗi DB. Transaction/rollback và prepared statements giữ nguyên.

## Kiểm thử

- 188 HTTP checks bằng PHP/MySQL TEMPORARY, gồm hồi quy Admin và Staff list/create/detail/edit/deactivate, target customer-only, mật khẩu hash/không đổi khi sửa, role/điều khoản/ngày tạo và lịch sử giữ nguyên, unique contacts trên mọi role, stale edits, CSRF/status và Customer inactive không đăng nhập/đọc phiên được.
- Hai bộ JavaScript VM create và edit/deactivate đạt: request thật/không fallback, validation, pending/đóng modal, gửi lặp, dữ liệu trả về an toàn, mật khẩu form xóa sau thêm, xác nhận ngừng, action inactive/blocked disabled, số liệu thật và cập nhật dòng/bộ lọc/lỗi sau lưu.
- Không tạo/sửa/ngừng tài khoản thật để kiểm thử. Chưa kiểm tra trực quan bằng phiên Chrome Staff thật.

Không cần SQL. Tài liệu chung: [CREATE_CUSTOMER_TESTS.md](CREATE_CUSTOMER_TESTS.md), [UPDATE_CUSTOMER_TESTS.md](UPDATE_CUSTOMER_TESTS.md).
