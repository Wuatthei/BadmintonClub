# Tổng quan Admin dữ liệu MySQL — 04/12/2026

## API

`GET http://localhost:9000/badminton-management/backend/api/get_admin_dashboard.php`.

PHP Session Admin active, role/status đối chiếu MySQL mỗi request qua courtAdmin. GET chỉ đọc; không nhận ngày/quyền/đơn từ client, không bootstrap mock, không tự tạo invoice/history. JSON UTF-8, Cache-Control no-store. 200 dữ liệu, 401 chưa phiên, 403 sai quyền/inactive/blocked/đổi role, 405 sai method (Allow GET), 503 thiếu schema invoices, 500 lỗi hệ thống. Không lộ SQL/stack trace/password.

Response success/message/data. data gồm date (hôm nay Asia/Ho_Chi_Minh), generated_at, summary, revenue_points, today_bookings, courts và revenue_basis='paid_invoice_updated_at'. Snapshot REPEATABLE READ chứa các chỉ số thống nhất; lỗi rollback transaction. Không thay cấu trúc database hoặc ghi bảng thật.

## Ý nghĩa từng mục

| Mục | Nguồn / quy tắc |
|---|---|
| Doanh thu hôm nay | Hóa đơn paid và booking paid khớp tiền/phương thức/khách/sân/thời gian, đơn confirmed/in_use/completed, ngày ghi nhận hôm nay |
| Doanh thu tháng | Cùng điều kiện, trong tháng hiện tại và không ở ngày tương lai |
| Biểu đồ 7/30 ngày | 30 điểm liên tục đến hôm nay, ngày không thu tiền = 0; tổng 7/30 ngày tính tại backend |
| Đặt sân hôm nay | booking_date=hôm nay, không cancelled |
| Đang chờ xác nhận | pending của hôm nay |
| Khách hàng | COUNT users.role=customer, gồm active/inactive/blocked; không đếm Admin/Staff |
| Tổng số sân | Mọi courts, mọi trạng thái |
| Sân đang sử dụng | Mỗi court có booking in_use, kể cả lượt ngày trước chưa trả; đếm mỗi sân một lần |
| Sân hoạt động còn trống | courts active và không có in_use |
| Bảo trì/ngừng hoạt động | courts maintenance/inactive không có in_use |
| Tỷ lệ donut | in_use / toàn bộ số sân, 0 nếu không có sân; 3 nhóm rời nhau, tổng bằng tổng sân |
| Giờ đã đặt hôm nay | Tổng end_time-start_time của mọi booking không cancelled trong ngày, có tính phút/giây |
| Lịch hôm nay | Tối đa 6 dòng: in_use trước, confirmed/pending, completed, cancelled; theo giờ và ID. Footer đếm đầy đủ, ghi số đã hủy |
| Không gian sân đấu | Mọi sân từ courts, không giới hạn 6; trạng thái vận hành và thời gian nhận sân thực tế, liên kết lịch đúng ID/ngày |

Doanh thu không cộng gộp booking và invoice hai lần, không lấy tổng đơn chưa thu làm doanh thu. Paid thiếu invoice, trạng thái/tiền lệch, pending/cancelled đã đánh dấu paid hoặc ngày ghi nhận không hợp lệ được loại và có ghi chú đối soát khi tồn tại. Dùng paymentSelect của trang Thanh toán để giữ quy tắc đối chiếu nhất quán; không tự sửa dữ liệu lỗi.

Tiền tính bằng số nguyên xu, kiểm tra overflow, trả chuỗi DECIMAL. Frontend chỉ định dạng tổng và chuyển điểm sang số cho đồ thị, không tính tổng doanh thu từ kho mẫu.

## Giới hạn ngày ghi nhận

Schema hiện có issued_at và updated_at, chưa có paid_at hoặc bảng giao dịch thanh toán. API confirm_invoice_payment cập nhật invoice.updated_at khi ghi paid; retry paid không ghi lại. Dashboard dùng invoice.updated_at để không chuyển doanh thu sang ngày nhận/trả sân khi booking.updated_at thay đổi. Với hóa đơn được tạo paid từ đơn cũ hoặc sửa trực tiếp phpMyAdmin, thời điểm cập nhật không chứng minh được thời điểm nhận tiền ngoài hệ thống. Không tự thêm cột hoặc suy ra lịch sử giao dịch đã mất.

## Frontend và thao tác

Trang Admin dùng admin/overview.js, dữ liệu từ admin.dashboard. app.js không gọi mock read/settings cho Admin dashboard, giữ user phiên thật. Header/sidebar/CSS/responsive và cấu trúc thẻ/biểu đồ/bảng giữ nguyên. Rỗng hiển thị 0 và thông báo bảng/sân trống; API lỗi xóa số liệu/biểu đồ/bảng cũ, hiển thị lỗi/Thử lại và khóa thao tác cần dữ liệu.

Đọc lại mỗi 15 giây, khi focus hoặc có tín hiệu workflow/invoices; pause tab ẩn/modal mở/đang lấy form tạo. Giữ lựa chọn 7/30 ngày. Chống phản hồi cũ sau tạo hoặc rời trang, cleanup listeners/timer/modal. Không xóa Storage, không fallback mẫu.

Tạo đặt sân lấy booking.form mới, kiểm tra sân/customer active, mở form chung với _databaseBookings=true; POST tạo dùng API thật và tự lập invoice như hiện có, refresh Tổng quan sau lưu. Xem chi tiết đọc booking.detail mới, dùng bookingDetails và link Quản lý đặt sân?q=mã đơn, không dùng booking.transition/invoice.create mô phỏng. Kiểm thử không gửi create thật.

Staff dashboard và Reports dùng module cũ theo phạm vi riêng; lineChart thêm formatter tiền tùy chọn, hai tham số cũ giữ hành vi. API Tổng quan tài chính không được mở cho Staff/Customer.

## Kiểm tra đã chạy

- 18 request HTTP PHP/MySQL TEMPORARY cùng các assertion số liệu: doanh thu tiền lẻ chính xác; ngày trả sân không đổi ngày thu; invoice chưa thu/hủy/lệch/thiếu invoice/pending/future bị loại; tổng 7/30 ngày và tháng; customer-only; nhóm sân rời nhau, lượt in_use quá ngày và sân bảo trì vẫn đang dùng; giờ 1,5; bảng 6 dòng/sắp xếp; rỗng/role/status/503/lỗi trong transaction/rollback/read-only.
- 36 kiểm tra JavaScript: GET thật/no fallback/validation, 4 thẻ, 4 thống kê nhỏ, mọi sân, số tiền/7–30 ngày/chart zero, escape dữ liệu, chi tiết/quản lý, form tạo thật, lỗi/rỗng/thử lại, polling/tín hiệu/modal/response cũ/cleanup và app boot Admin không lấy bootstrap mock.
- 66 kiểm tra JavaScript hồi quy đặt sân Customer và 77 kiểm tra JavaScript hóa đơn Staff đều đạt khi lớp api.js chung được cập nhật.
- Fixture ghi chỉ vào bảng TEMPORARY theo kết nối riêng; API dashboard không ghi dữ liệu. Không tạo/hủy/thanh toán đơn thật để kiểm thử.

## Postman và kiểm tra thủ công

Đăng nhập Admin active, giữ cookie, gọi GET API. Đối chiếu users.role=customer, số sân, trạng thái nhận sân và booking_date hôm nay. Đối chiếu invoice/booking paid cùng tiền/phương thức và invoice.updated_at để kiểm tra doanh thu; ngày không có thu phải 0. Thử Staff/Customer/chưa phiên, sai method và actor bị khóa; không được nhận số liệu tài chính.

Mở Tổng quan, thử 7/30 ngày, đối chiếu tổng/tooltip, tỷ lệ và tất cả thẻ sân. Xem chi tiết bằng ID thật, kiểm tra liên kết Quản lý đặt sân. Mở/hủy form Tạo đặt sân không ghi gì; chỉ thử xác nhận tạo bằng dữ liệu được phép. Thay đổi trạng thái trong môi trường thử rồi quay lại/chờ polling để xem số liệu. API lỗi không hiện mẫu hoặc giữ số cũ như dữ liệu mới.

Không cần chạy SQL. Chưa kiểm tra trực quan bằng phiên Chrome Admin thật.
