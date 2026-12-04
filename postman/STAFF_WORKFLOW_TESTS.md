# Staff Nhận sân -> Trả sân từ MySQL — 04/12/2026

Hai trang `frontend/staff/check-in.html`, `check-out.html` dùng cùng bookings MySQL với quản lý đặt sân/lịch. Không sao chép hoặc di chuyển đơn sang bảng khác; chỉ đổi trạng thái. Không thêm bảng/cột hoặc seed dữ liệu.

## API

Base URL: `http://localhost:9000/badminton-management/backend/api/`.
Phiên PHP Staff hoặc Admin active; quyền/status đọc lại từ users. POST dùng JSON, X-Requested-With XMLHttpRequest và kiểm tra cùng origin. GET/POST có no-store/private, không trả mật khẩu/SQL.

| Method | Endpoint | Dữ liệu |
|---|---|---|
| GET | `get_staff_workflow.php?stage=check-in` | Danh sách confirmed và điều kiện nhận |
| GET | `get_staff_workflow.php?stage=check-out` | Danh sách in_use |
| POST | `check_in_booking.php` | `{"booking_id":123}` |
| POST | `check_out_booking.php` | `{"booking_id":123}` |

GET trả `{success,message,data:{stage,bookings,rules:{today,now}}}`. Mỗi booking giữ contract thật đang dùng, thêm court_status, can_process (boolean), unavailable_reason (string). Sân/trạng thái đang sử dụng/đơn lấy trong cùng snapshot. Các đơn confirmed khác ngày vẫn hiển thị với lý do chưa được nhận; không tự xóa/hủy đơn quá giờ.

## Quy tắc nhận/trả

- Nhận chỉ từ confirmed, đúng ngày sử dụng theo Asia/Ho_Chi_Minh, chưa đến end_time, sân active và không có đơn in_use khác trên cùng sân. Staff được nhận sớm trong cùng ngày nếu sân rảnh; không áp dụng cửa sổ nhận sớm cố định. Đến đúng end_time hoặc sau đó không nhận. Quy tắc kiểm tra tại server, không tin đồng hồ hoặc cờ can_process từ client.
- Khóa court -> booking theo helper hiện có rồi kiểm tra sân bận và ghi confirmed -> in_use. Mọi lượt nhận cùng sân đi qua khóa court, không chỉ SELECT rồi UPDATE không bảo vệ. Gửi lại đơn in_use trả 200 dữ liệu đã có, không đổi lần nữa.
- Trả chỉ từ in_use -> completed. Gửi lại completed trả 200, không tạo hóa đơn lần nữa. Pending/confirmed/cancelled không được bỏ qua bước nhận để trả sân.
- Trả sân dùng lại hóa đơn đã có. Nếu thiếu, invoiceEnsureForBooking tạo đúng một hóa đơn từ chi phí đã lưu, issued_by/tên người lập lấy Staff hiện tại. Cùng transaction với UPDATE trạng thái; lỗi lập hóa đơn rollback về in_use. Không tính lại giá, không sửa hóa đơn cũ, payment_status và phương thức/tiền giữ nguyên. Trả sân không tự xác nhận đã thanh toán.
- Hóa đơn đã có không ngăn nhận/trả vì đây là trạng thái sử dụng sân, không phải sửa/xóa thông tin hoặc tiền đã chốt. Quy tắc khóa sửa/xóa tài chính trước đây giữ nguyên.

Lỗi: 400 JSON/ID/stage/field không hợp lệ, 401 chưa có phiên, 403 Customer/inactive/blocked/role đổi/CSRF, 404 không tìm thấy, 405 sai method, 409 trạng thái/ngày/giờ/sân bận hoặc xung đột, 413 quá lớn, 415 sai content type, 503 thiếu schema hóa đơn khi trả, 500 lỗi DB. Các thao tác lỗi rollback, không cập nhật nửa chừng.

## Giao diện và đồng bộ

Giữ thẻ sân, sidebar/header, modal và CSS hiện có. Tên khách/sân, mã đơn, ngày/giờ, tổng tiền, phí dịch vụ và thanh toán từ API thật; không fallback mock/Storage. Xem chi tiết dùng booking.detail thật và template chỉ đọc. Phí dịch vụ tổng đã lưu được hiển thị; chưa có bảng/catalog dịch vụ nên nút thêm dịch vụ chưa được bật, không cộng phí mẫu.

Bấm Nhận sân: khóa nút khi gửi; thành công mới bỏ đơn khỏi danh sách Nhận sân. Trả sân có modal xác nhận và chống gửi lặp/đóng trong lúc đang lưu. Sau ghi, tải lại từ server; phản hồi đọc cũ không đưa đơn đã xử lý trở lại. Lỗi giữ thông báo/thử lại và đọc lại trạng thái thực tế, không báo đã xử lý trước server.

Hai trang tự đọc 10 giây khi hiển thị, khi quay lại tab hoặc nhận tín hiệu `smash-club-workflow-updated-v1` từ tab khác. Khi trả có invoice_id, gửi thêm tín hiệu hóa đơn để các trang liên quan đọc lại. Storage chỉ chứa tín hiệu timestamp/ID, không lưu danh sách hay auth. Tab ẩn dừng polling, rời trang dọn timer/listener/modal. Giữ empty/loading/error state, API lỗi xóa thẻ cũ thay vì hiển thị như dữ liệu mới.

## Kết quả

- 90 HTTP checks bằng PHP/MySQL TEMPORARY: quyền/CSRF/JSON/stage, danh sách/điều kiện, chuỗi HTTP liên tục Nhận -> đọc Trả -> Trả -> đọc lại, gửi lặp, sân bận/giải phóng cho lượt sau, tiền và paid giữ nguyên, hóa đơn cũ không trùng/hóa đơn thiếu tạo đúng Staff, rollback khi INSERT hóa đơn lỗi và từ chối quyền tài chính ngoài phạm vi. Các yêu cầu lỗi/GET không đổi hàm băm dữ liệu.
- 35 JavaScript VM checks: routing API thật/tín hiệu, chuyển danh sách, tiền/escaping, không gọi mock dịch vụ, khóa gửi, lỗi/thử lại, xác nhận trả sân, đọc cũ, rỗng/lỗi/poll/cleanup. 69 JavaScript hồi quy hóa đơn đạt.
- Kiểm tra riêng chính sách thời gian: nhận sớm cùng ngày khi sân trống, trong giờ, đúng giờ kết thúc và quá giờ.
- Không thay đổi trạng thái đơn/hóa đơn thật để kiểm thử. Chưa kiểm tra trực quan bằng phiên Chrome Staff thật.

Không cần chạy thêm SQL. Các trang dịch vụ và hóa đơn Staff khác chưa chuyển API giữ phạm vi trước.
