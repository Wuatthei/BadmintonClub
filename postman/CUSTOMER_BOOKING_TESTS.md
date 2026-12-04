# Đặt sân Customer từ đầu đến lịch sử MySQL — 04/12/2026

## Phạm vi đã thống nhất

Customer đặt thành công tự xác nhận và lập hóa đơn ngay; không chờ nhân viên duyệt. Dùng 4 bảng hiện có users/courts/bookings/invoices, không thêm bảng dịch vụ hoặc khuyến mãi. Cả cash và bank đều chỉ là lựa chọn phương thức, chưa tạo giao dịch ngân hàng và không tự coi đã thanh toán.

Các trang: booking.html, booking-confirmation.html, my-bookings.html, booking-detail.html; các lối vào ở Trang chủ/danh mục/Chi tiết dùng courts thật. Giữ 7 bước và thiết kế hiện có. Dịch vụ hiển thị chưa hỗ trợ, mã khuyến mãi khóa và không có mã mẫu. Hướng dẫn bank không chứa số tài khoản giả. Luồng đặt sân này không gọi bootstrap/read/quote/booking.save/booking.transition mô phỏng, không ghi đơn vào LocalStorage.

## API và quyền

Base: `http://localhost:9000/badminton-management/backend/api/`.

| Method | Endpoint | Dữ liệu |
|---|---|---|
| GET | get_customer_booking_form.php | customer phiên thật, sân active, rules giờ/ngày/hủy |
| POST | quote_customer_booking.php | court_id, booking_date, start_time, end_time; có thể kèm payment_method/note |
| POST | create_customer_booking.php | các trường trên + payment_method, expected_total, agree_policy:true |
| GET | get_customer_bookings.php | lịch sử chỉ customer_id từ phiên, không nhận owner từ client |
| GET | get_customer_booking.php?id=123 | chỉ đơn thuộc customer phiên hiện tại |
| POST | cancel_customer_booking.php | {"booking_id":123}, chỉ chủ đơn |

PHP Session Customer active, đọc lại role/status từ MySQL mỗi request. Admin/Staff không dùng các API Customer thay khách; họ có API vận hành riêng. Customer không được gọi API quản lý sân/đặt sân/thu tiền của Admin/Staff. Chỉ bổ sung thông báo phù hợp cho nhánh ['customer'] trong courtRequireRoles; không đổi các quyền sẵn có.

POST JSON với `Content-Type: application/json`, `X-Requested-With: XMLHttpRequest`, cùng origin/Referer/Sec-Fetch-Site. Body tối đa 8192 byte. ID int dương tối đa 2147483647; ngày thật YYYY-MM-DD và thời gian nguyên tiếng HH:00, 06:00–23:00, tối thiểu 1 giờ, start trong tương lai theo Asia/Ho_Chi_Minh. note tối đa 500 ký tự. Không nhận customer_id/creator/issued_by/role/status/payment_status/giá sân/tổng tiền tùy ý. services không rỗng hoặc promo_code không rỗng bị 400.

Body quote ví dụ: `{"court_id":123,"booking_date":"2026-12-11","start_time":"18:00","end_time":"20:00","payment_method":"cash","note":""}`. Chọn ID/ngày giờ thực tế được phép khi kiểm thử. Quote trả court_fee/service_fee/discount/total_amount/hourly_price dạng chuỗi DECIMAL, rules. Create thêm expected_total lấy nguyên chuỗi quote và agree_policy=true; tạo mới 201, retry cùng lượt 200, data là đơn thật kèm invoice_id/invoice_code/invoice_status/can_cancel/cancel_reason.

Không có giao dịch thực được tạo bởi ví dụ. Chỉ thử ghi trên môi trường/dữ liệu được phép.

## Giá, lịch và hóa đơn

Quote lấy courts.price, kiểm tra active và xung đột lịch. Tiền tính bằng số nguyên xu, không FLOAT. Create tính lại dưới khóa court, kiểm tra expected_total để phát hiện đổi giá khi đang xem form. Không dựa vào quote cũ hoặc JS để giữ chỗ.

Mọi vai trò tạo đơn cùng khóa bản ghi sân trước khi kiểm tra giao nhau `[start,end)`, cùng trạng thái giữ chỗ pending/confirmed/in_use/completed; cancelled không giữ chỗ. Chặn hai lượt giao nhau; cho phép nối tiếp tại biên. Court khóa trước account/customer rồi kiểm tra booking, invoice là bước sau. Các mutation khác dùng khóa court trước nên cùng sân được tuần tự hóa.

Create cố định customer_id/created_by từ phiên, confirmed/unpaid, service_fee/discount=0. Ghi booking và invoice cùng transaction, lỗi invoice rollback cả booking. Mỗi booking một invoice nhờ UNIQUE booking_id/khóa booking. Customer thực sự khởi tạo nên issued_by/issuer_name là Customer, không giả Staff/Admin; nhãn cột hóa đơn đổi thành Người lập.

Retry đúng Customer, creator, court/date/start/end/method/note trả đơn cũ thay vì chèn thêm. Xung đột đơn khác hoặc nội dung khác trả 409, không lộ thông tin người đặt. Nếu timeout, hướng dẫn kiểm tra Lịch đặt sân của tôi; không báo chắc chắn thất bại khi có thể đã commit.

Chọn bank không ghi paid. Chỉ API xác nhận thanh toán của Admin/Staff cập nhật đồng thời invoices và bookings. Customer không có endpoint tự đánh dấu đã thu tiền. Admin/Staff dùng cùng dữ liệu để xem lịch/nhận sân/trả sân/thu tiền.

## Lịch sử, xác nhận và hủy

Các SELECT có điều kiện b.customer_id=user_id phiên. Foreign ID trả 404; không dùng personId của kho mẫu. Response chỉ dữ liệu cần cho đơn của chủ sở hữu, không chứa password/hash hoặc metadata tài khoản khác. Trang xác nhận dùng mã DS và hóa đơn thật; giá, ngày giờ và trạng thái lấy lại từ API, không tin query string ngoài ID.

Giữ tìm kiếm/lọc lịch sử và Chi tiết bookingDetails thật. Poll 15 giây khi hiện, focus và tín hiệu workflow/invoices cập nhật khi Staff nhận/trả/thu tiền; pause khi modal mở/đang ghi/tab ẩn và cleanup khi rời trang. Bảng Quản lý đặt sân Admin/Staff cũng đọc lại 15 giây/focus/tín hiệu để nhận đơn mới. Shared management bỏ phản hồi tải cũ khi một lượt refresh mới hơn đã bắt đầu, giữ dòng vừa lưu khỏi lỗi poll cũ.

Hủy giữ quy tắc hiện có: own pending/confirmed, chưa sử dụng, unpaid ở booking/invoice, trước start ít nhất 2 giờ. Có phí dịch vụ/giảm giá hoặc invoice snapshot lệch thì liên hệ nhân viên, không tự xử lý hoàn tiền/tồn kho. Lock court -> booking -> account -> invoice; cập nhật chỉ status=cancelled, giữ user/bookings/invoices/tiền để tra cứu. Retry cancelled trả 200 không ghi lại. Hóa đơn vẫn issued theo ENUM hiện tại; trang Thanh toán tổng hợp hiểu cancelled và API thu tiền từ chối booking cancelled. Khung giờ được mở lại và có thể đặt lượt mới.

## HTTP và lỗi

200 đọc/quote/hủy/retry; 201 tạo mới; 400 đầu vào/đồng ý chính sách; 401 chưa phiên/phiên mất; 403 role/status/CSRF; 404 không có hoặc không thuộc mình; 405 sai method; 409 lịch/giá/trạng thái/xung đột; 413 quá lớn; 415 sai Content-Type; 503 thiếu schema invoices; 500 lỗi hệ thống. Không lộ SQL/stack trace và không fallback mẫu.

Form chặn gửi lặp, khóa input trong khi xác nhận, kiểm tra lại quote trước bước tiếp theo/xác nhận cuối. Đổi giá ở lần kiểm tra cuối yêu cầu xem lại rồi xác nhận. API lỗi giữ thông tin và có retry, submit không ghi khi chưa agree_policy. Sau thành công chuyển đến confirmation bằng ID vừa lưu. Lỗi lịch sử/Chi tiết hiển thị lỗi/thử lại và xóa nội dung cũ, không thể dùng bộ lọc để hiện lại bản ghi lỗi.

## Kiểm tra thực tế đã chạy

- 154 kiểm tra HTTP PHP/MySQL TEMPORARY: Customer quote/create/list/detail/cancel, active courts, tiền chính xác, expected_total, agree_policy, CSRF/input, role inactive/blocked/đổi role, ownership, xung đột/biên giờ, duplicate retry, invoice failure rollback, cancel failure rollback, hủy trước 2 giờ, giữ lịch sử và liên kết Admin/Staff.
- Luồng nhiều request: Customer A đặt confirmed/unpaid + invoice của chính actor -> retry không trùng -> Customer B không thể chiếm cùng lịch/xem/hủy -> Staff/Admin thấy cùng đơn/hóa đơn -> Staff xác nhận paid -> Customer thấy paid và không tự hủy -> hủy một lượt khác unpaid, invoice còn issued, public giờ trống mở lại -> đặt lại được.
- 66 kiểm tra JavaScript VM: 7 bước đến create/redirect, quote/retry/giá thập phân, consent/double submit, bank chưa paid, không dùng mock bootstrap, lịch sử/tìm/lọc/rỗng/lỗi, Chi tiết/receipt/hủy/retry/pending, ownership, polling/focus/storage/cleanup và đồng bộ bảng Admin/Staff.
- 161 kiểm tra HTTP hồi quy hóa đơn/đặt sân Admin/Staff, 77 kiểm tra JavaScript hóa đơn Staff và 45 kiểm tra JavaScript danh mục/Chi tiết sân đạt.
- Kiểm thử ghi chỉ dùng bảng TEMPORARY theo kết nối, không tạo/sửa/hủy/thanh toán lượt đặt thật. Không chạy thử tranh chấp đa kết nối trên bảng thật; cơ chế khóa cùng bản ghi sân đã được rà soát và giữ nhất quán với API vận hành.

Không cần SQL/schema mới. Chưa kiểm tra trực quan bằng phiên Chrome Customer thật; không tích hợp cổng thanh toán, dịch vụ/khuyến mãi theo phạm vi đã chọn. Profile và các module Customer ngoài đặt sân giữ phạm vi riêng.
