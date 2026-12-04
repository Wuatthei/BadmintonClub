# Tổng quan Staff — 04/12/2026

## API

- `GET http://localhost:9000/badminton-management/backend/api/get_staff_dashboard.php`
- Headers: `Accept: application/json`, `X-Requested-With: XMLHttpRequest`.
- Body: không có. Đăng nhập bằng tài khoản Staff/Admin active qua login.php trước; giữ cookie jar cùng host/port.
- PHP Session và role/status đọc lại từ users. Guest 401; Customer, inactive, blocked 403; sai method 405 (`Allow: GET`). Không mở get_admin_dashboard.php hoặc API Thanh toán Admin cho Staff.
- API chỉ đọc, snapshot REPEATABLE READ, múi giờ Asia/Ho_Chi_Minh. Không migration, seed hoặc ghi bảng thật. Lỗi 500 trả thông báo chung, rollback snapshot.

## Response

JSON `{success:true,message:"…",data:{…}}` gồm:

| Trường | Ý nghĩa |
|---|---|
| date, generated_at | Ngày hiện tại YYYY-MM-DD và thời điểm ISO có múi giờ |
| summary.today_bookings | Số lượt có booking_date hôm nay, không cancelled |
| summary.today_total / today_cancelled | Mọi lượt hôm nay / số đã hủy |
| summary.today_pending / today_completed | Pending / completed có ngày sử dụng hôm nay |
| summary.booked_seconds_today | Tổng thời lượng đơn hôm nay, không cancelled |
| summary.total_courts / active_courts | Tổng sân / sân có trạng thái vật lý active |
| summary.in_use_courts | Số sân khác nhau có đơn in_use, gồm lượt cũ chưa trả |
| summary.available_courts | Active và không có đơn in_use |
| summary.unavailable_courts | Maintenance/inactive và không có đơn in_use |
| summary.week_bookings / period_bookings | Lượt sử dụng 7/30 ngày tới hôm nay, không cancelled |
| booking_points | Đúng 30 điểm `{date,count}` liên tiếp, bù 0 ngày không có lượt |
| today_bookings | Tối đa 6 dòng: id/code/date/giờ/status/customer_name/court_name; ưu tiên in_use, confirmed/pending, completed, cancelled; sau đó giờ và id |
| courts | Mọi sân: id/code/name/type/status, operational_status và current_booking hoặc null |

Ba nhóm sân sử dụng/trống/không khả dụng rời nhau, cộng bằng tổng sân. Donut dùng in_use / total_courts, không chia cho active_courts. Đơn in_use luôn giữ sân bận cho tới khi được trả, ngay cả khi ngày chơi đã qua hoặc trạng thái vật lý sân đã đổi. current_booking chỉ có id/code/court_id/date/giờ; không chứa khách hàng/tài chính.

Không trả doanh thu, tổng khách hàng, thông tin hóa đơn/thanh toán, số điện thoại, email hoặc password. Không cần bảng invoices để tải Tổng quan Staff. API Tổng quan Admin giữ contract và quyền riêng.

## Frontend và kiểm tra thủ công

1. Mở frontend/staff/dashboard.html và Ctrl+F5. Kiểm tra request get_staff_dashboard.php trả 200; không có request đọc mock/khởi tạo dữ liệu nghiệp vụ mẫu tại trang này.
2. Đối chiếu bốn KPI với bookings/courts, theo ngày sử dụng; pending/completed của ngày khác không cộng KPI hôm nay.
3. Chọn 7/30 ngày: số lượt và điểm biểu đồ đổi đúng; ngày trống bằng 0, đơn đã hủy không cộng.
4. Mọi sân trong courts xuất hiện, dùng tên/loại/trạng thái thật. Sân mới cập nhật sau tối đa 15 giây hoặc khi quay lại tab. Sân đang nhận không bị hiển thị còn trống chỉ vì qua ngày.
5. Dùng đơn thử trong môi trường riêng để nhận/trả/hủy: KPI, biểu đồ, danh sách và nhóm sân cập nhật tương ứng. Không dùng dữ liệu thật để kiểm thử ghi.
6. Xem chi tiết đọc booking.detail mới nhất; nút Quản lý đặt sân và thẻ sân dẫn tới URL Staff. Tạo đặt sân dùng booking.form và form tạo thật; giá và quyền vẫn được kiểm tra tại API hiện có.
7. API lỗi/mất mạng: xóa số cũ, hiện lỗi và Thử lại, không dùng mock. Hệ thống thực sự trống: KPI 0 và thông báo bảng/sân trống, không lỗi chia 0.
8. Khi mở modal, polling tạm dừng; đóng modal tiếp tục. Quay lại tab/nhận tín hiệu workflow/invoices sẽ tải lại; không ghi đè form đang nhập. Đăng xuất và Back vẫn qua guard phiên thật.
9. Kiểm tra thêm Tổng quan Admin, lịch đặt sân, hóa đơn, sidebar/mobile. Không thay CSS hay cấu trúc các panel, thẻ thống kê, bảng hiện có.

## Kiểm thử tự động và giới hạn

Kiểm thử PHP/HTTP dùng bảng MySQL TEMPORARY theo từng kết nối, không ghi production. Kiểm tra cả Admin regression, mọi vai trò/trạng thái, kỳ biểu đồ, trạng thái sân, đơn hủy/trả, rỗng/lỗi và không phụ thuộc invoices. JavaScript kiểm tra contract, route Staff không mock bootstrap, bốn KPI, biểu đồ, link/action thật, XSS, error/empty/retry, polling và response cũ. Đối chiếu dữ liệu live bằng truy vấn chỉ đọc. Báo cáo đi kèm ghi kết quả thực tế và phần chưa kiểm thử trực quan.
