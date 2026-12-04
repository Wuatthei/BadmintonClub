# Staff dùng API lịch đặt sân hiện có — 03/12/2026

Trang: `frontend/staff/booking-calendar.html`.
API: GET `http://localhost:9000/badminton-management/backend/api/get_booking_calendar.php?date=YYYY-MM-DD`.

Không tạo endpoint lịch mới. API hiện có cho phép PHP Session Admin hoặc Staff đang active, kiểm tra role/status từ MySQL ở mỗi lần gọi. Bỏ date dùng hôm nay Asia/Ho_Chi_Minh; contract dữ liệu, kiểm tra ngày và snapshot courts/bookings giữ nguyên. Customer hoặc tài khoản inactive/blocked bị 403, chưa đăng nhập 401, sai method 405, date sai 400, lỗi DB 500. Header JSON/no-store/private; credentials same-origin.

`courtRequireRoles` tái sử dụng phần xác thực chung; `courtAdmin` tiếp tục chỉ admin. Các endpoint đặt sân được mở cho Staff truyền cố định ['admin','staff'], không nhận quyền từ query/body/Storage. Ngoài lịch/form/tạo, trang quản lý đặt sân Staff hiện dùng thêm list/detail/update/delete; các API quản trị ngoài nghiệp vụ này giữ quyền Admin. Không đổi đăng nhập/đăng ký/đăng xuất hoặc schema.

Staff dùng chung `admin/booking-calendar.js` với Admin qua `initStaffCalendar`; Admin giữ `initAdminCalendar`. Danh sách sân và sự kiện lấy duy nhất từ MySQL: sân chưa có lịch, inactive/maintenance vẫn có hàng; booking không cancelled đặt vào đúng court_id, ngày, giờ kể cả phút/giây. Tên khách/ngày/giờ/trạng thái/thanh toán và ghi chú trong chi tiết dùng dữ liệu thật; lịch Staff vẫn đọc lại calendar theo ngày, còn trang quản lý đặt sân Staff dùng get_booking_detail.php.

Giữ chọn ngày, hôm nay/ngày trước/ngày sau, lọc sân, màu sự kiện, bố cục/responsive và ô nền trắng. Tải lại 15 giây khi tab hiển thị và không mở modal, khi quay lại tab; dọn timer/listener lúc rời trang. Bỏ phản hồi ngày cũ/chi tiết cũ sau khi đổi ngày. Không có dữ liệu có empty state; lỗi có Thử lại, không fallback mẫu.

Staff hiện có thể bấm Tạo đặt sân hoặc ô trống hợp lệ. GET get_booking_form_data.php lấy khách hàng customer active, sân và quy tắc thật; POST create_booking.php tạo đơn và hóa đơn trong cùng transaction. Client chỉ gửi lựa chọn khách/sân/ngày/giờ/phương thức/ghi chú, không gửi giá, trạng thái hay người tạo. Backend giữ kiểm tra CSRF, thời gian tương lai, sân/khách active, trùng giờ và tính tiền từ giá sân MySQL. created_by và issued_by là ID Staff trong PHP Session, issuer_name lấy tên thật trong users. Nếu ghi hóa đơn lỗi, đơn mới cũng rollback.

Sau lưu, lịch tải lại đúng ngày của đơn mới; ô vừa đặt hiển thị sự kiện và bị chặn tạo trùng. Form giữ sân/ngày/giờ của ô được chọn, chống gửi lặp và giữ dữ liệu khi lỗi. Nếu đổi ngày khi đang tải form, phản hồi cũ không mở form của ngày trước. Staff sửa/xóa đơn đủ điều kiện tại trang quản lý đặt sân; điều kiện khóa lịch sử/hóa đơn vẫn giữ. Chưa mở thêm lập hóa đơn thủ công, xác nhận thanh toán hoặc check-in/out trong các nhiệm vụ đặt sân này. Xem [STAFF_BOOKINGS_TESTS.md](STAFF_BOOKINGS_TESTS.md).

Kiểm tra đã đạt:

- 147 HTTP checks trong PHP/MySQL TEMPORARY: Staff tạo đơn/hóa đơn, đúng actor, cash/bank, form chỉ khách hợp lệ, CSRF/JSON/giá/trạng thái không thể giả, role/status, trùng giờ và khung giờ liền kề, atomic rollback khi ghi hóa đơn lỗi; hồi quy Admin/hóa đơn/thanh toán và Staff vẫn bị chặn các API ngoài phạm vi.
- Bộ kiểm tra JavaScript lịch Admin trước đây vẫn đạt; 34 Staff checks về nguồn thật, tạo từ nút/ô trống, prefill ngày/giờ, request booking.create, sự kiện sau lưu, form lỗi/thử lại, chống gửi/mở lặp, phản hồi form/chi tiết cũ, lọc và polling/cleanup.
- Không tạo hoặc sửa dữ liệu MySQL thật để kiểm thử; kiểm tra trực quan bằng phiên Chrome Staff thật chưa thực hiện.

Contract lịch chung xem [ADMIN_CALENDAR_TESTS.md](ADMIN_CALENDAR_TESTS.md). Không cần chạy SQL.
