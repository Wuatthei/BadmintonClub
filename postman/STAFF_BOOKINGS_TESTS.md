# Quản lý đặt sân Staff dùng chung Admin — 03/12/2026

Trang `frontend/staff/bookings.html` dùng cùng `admin/bookings.js`/`initBookings` với Admin. Danh sách, khách hàng, sân, ngày/giờ, phí, trạng thái đặt sân và thanh toán từ MySQL, không lấy danh sách mẫu. Giữ bảng/cột, sidebar/header, CSS/responsive, tìm kiếm, lọc sân/ngày/trạng thái, phân trang, tạo/xem/sửa/xóa. Tải dữ liệu khi mở/tải lại trang và sau thao tác lưu thành công như luồng Admin hiện có.

## API dùng chung

Base: `http://localhost:9000/badminton-management/backend/api/`.

| Method | Endpoint | Chức năng |
|---|---|---|
| GET | `get_bookings.php` | Mọi đơn, kể cả cancelled và lịch sử |
| GET | `get_booking_detail.php?id=123` | Chi tiết mới nhất dùng cho thao tác |
| GET | `get_booking_form_data.php` | Khách active/court/rules thật |
| POST | `create_booking.php` | Tạo đơn và hóa đơn theo luồng đã có |
| POST | `update_booking.php` | Sửa biểu mẫu của đơn đủ điều kiện |
| DELETE | `delete_booking.php?id=123` | Xóa đơn đủ điều kiện sau xác nhận |

Admin/Staff đang active trong PHP Session, role/status đọc lại từ users ở mỗi API. Không tin role từ query/body/Storage. POST JSON Content-Type application/json; POST/DELETE dùng X-Requested-With XMLHttpRequest và kiểm tra cùng origin. Các endpoint tạo/form đã mở ở nhiệm vụ trước; lần này chỉ mở thêm list/detail/update/delete. Không tạo endpoint trùng, không đổi schema/auth, không mở quyền quản lý sân/tài khoản hoặc xác nhận thanh toán.

Update nhận `id,customer_id,court_id,booking_date,start_time,end_time,payment_method,note` theo contract Admin. Không nhận tiền/status/created_by từ client. Tiền tính lại từ giá sân hiện tại, đổi sân khóa theo ID tăng dần; giữ booking_code, created_by, created_at và trạng thái. Chống trùng giờ theo cùng quy tắc Admin. Delete dùng ID MySQL, không body.

Giữ chặn lịch sử: chỉ sửa đơn pending/confirmed chưa thanh toán, chưa đến giờ, không có phí dịch vụ/giảm giá hoặc quan hệ hóa đơn/nghiệp vụ. Xóa chấp nhận thêm cancelled nhưng vẫn phải thỏa các điều kiện còn lại. Paid/in_use/completed/past, phí đã phát sinh và đơn có hóa đơn đều 409; không gỡ FK hoặc xóa dây chuyền. Vì đơn mới hiện tự sinh hóa đơn, các đơn mới đó bị khóa sửa/xóa để giữ chi phí đã chốt.

Xem chi tiết trên bảng dùng dữ liệu đã tải từ API như Admin. Sửa/xóa lấy lại chi tiết mới nhất trước khi mở form/xác nhận. Lỗi giữ form/modal, không báo đã lưu/xóa. Thành công cập nhật dòng rồi tải lại danh sách; lỗi tải lại sau ghi được báo riêng. Không gọi booking.save/transition/invoice/payment mô phỏng cho các dòng thật.

Rỗng: “Chưa có dữ liệu đặt sân.” Lỗi tải trang đi qua error state hiện có, không fallback mẫu. Không xóa kho mock/Storage hoặc dữ liệu thật của các trang khác.

## Kết quả kiểm thử

- 89 HTTP checks trên PHP/MySQL TEMPORARY: cùng danh sách Admin/Staff, form/chi tiết, sửa và đổi sân/giá đúng, giữ identity, xóa đơn đủ điều kiện, khóa paid/in_use/completed/past/dịch vụ/hóa đơn, trùng giờ/liền kề, input, CSRF, role/status, rỗng/lỗi và các bảng liên quan không thay đổi. Không sửa/xóa bảng thật để thử nghiệm.
- 29 JavaScript VM checks: route API thật, không fallback, bảng/cột và tiền thập phân, tìm/lọc, tạo/chi tiết/sửa, template xác nhận xóa, lỗi/thử lại, chặn gửi lặp, tải lại lỗi sau xóa thành công, empty state và payload booking.update từ form dùng chung.
- Chưa kiểm tra trực quan bằng phiên Chrome Staff thật; các thao tác ghi thành công được kiểm thử với PHP Session trong môi trường cô lập.

Contract chi tiết: [EDIT_BOOKING_TESTS.md](EDIT_BOOKING_TESTS.md), [CREATE_BOOKING_TESTS.md](CREATE_BOOKING_TESTS.md). Không cần chạy thêm SQL.
