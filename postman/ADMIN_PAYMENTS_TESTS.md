# Theo dõi thanh toán Admin từ MySQL — 03/12/2026

Trang `frontend/admin/payments.html` chỉ đọc dữ liệu, không tạo/sửa/xóa hay xác nhận thanh toán. Mỗi dòng ứng với một booking thật, LEFT JOIN invoices bằng booking_id, JOIN users/courts để đọc thông tin liên quan. Bảng invoices hiện có UNIQUE booking_id nên không nhân dòng. Không cần bảng payments hoặc thay đổi schema.

## API

Base: `http://localhost:9000/badminton-management/backend/api/`. Phiên PHP Admin đang active; dữ liệu quyền được đọc từ MySQL. GET, cùng origin, credentials same-origin, X-Requested-With: XMLHttpRequest.

| URL | Ý nghĩa |
|---|---|
| `get_payments.php` | Danh sách mọi đơn và thông tin hóa đơn liên quan, mới cập nhật trước |
| `get_payment_detail.php?booking_id=123` | Một đơn theo ID nguyên dương; 404 nếu không có |

Response `{success,message,data}`. List data là array, trống là `[]`. Detail data là một object có:

- booking_id, booking_code, customer_id, court_id, customer_name, customer_phone, court_code, court_name;
- booking_date, start_time, end_time, booking_status, booking_payment_status, booking_payment_method, booking_total_amount, booking_created_at, booking_updated_at;
- invoice_id, invoice_code, invoice_status, invoice_payment_method, invoice_total_amount, invoice_issued_at, invoice_updated_at (tất cả null khi chưa có hóa đơn);
- court_fee, service_fee, discount, total_amount, payment_method, updated_at, status.

ID là integer (invoice_id có thể null); tiền DECIMAL trả chuỗi, ngày/giờ theo schema MySQL. Tên khách/sân, phí, tổng tiền và phương thức ưu tiên snapshot hóa đơn nếu đã lập; chưa có thì lấy booking/users/courts. Không tính lại theo giá sân hiện tại. Không trả mật khẩu/email hay dữ liệu auth. GET là một SELECT JOIN, không có backfill hoặc mutation.

## Trạng thái hiển thị

1. `inconsistent` / Cần kiểm tra: có hóa đơn nhưng trạng thái paid lệch với booking hoặc phương thức, các khoản tiền, khách/sân/ngày/giờ không khớp. Chỉ báo để đối chiếu, không tự sửa.
2. `paid` / Đã thanh toán: booking paid và hóa đơn nếu có cũng paid, không có mâu thuẫn phía trên. Đơn đã hủy nhưng vẫn paid giữ thông tin đã thu, không tự coi là hoàn tiền.
3. `cancelled` / Đã hủy: booking cancelled và chưa thanh toán.
4. `unpaid` / Chưa thanh toán: các trường hợp chưa thanh toán còn lại.

Cột “Mã đặt sân” dùng booking_code thật; không đặt mã giao dịch GD giả. Cột “Cập nhật” là MAX của updated_at booking và hóa đơn, không phải paid_at hoặc thời điểm chuyển tiền ngân hàng vì schema chưa lưu các trường đó. Chi tiết hiển thị riêng trạng thái đặt sân, hóa đơn và thanh toán, cùng cả tổng tiền booking/hóa đơn để đối chiếu khi lệch.

## Giao diện và đồng bộ

Giữ sidebar/header/bảng/tìm kiếm/lọc/phân trang và CSS hiện có. Chỉ thao tác Xem chi tiết. Tự đọc lại mỗi 10 giây khi tab hiển thị, khi quay lại tab hoặc nhận tín hiệu `smash-club-invoices-updated-v1` từ thao tác lập hóa đơn/xác nhận thanh toán ở tab khác. Chi tiết đang mở cũng cập nhật. Có bảo vệ phản hồi cũ và gom thêm một lượt đọc khi tín hiệu đến lúc đang tải. Dừng timer/listener và đóng chi tiết khi rời trang.

Không có booking: “Chưa có dữ liệu thanh toán trong hệ thống.” Lỗi API: lỗi/thử lại, bỏ dữ liệu bảng cũ và ẩn nội dung chi tiết đã cũ đến khi tải lại thành công. Không fallback mẫu, không lưu danh sách vào Storage và không xóa auth/kho dùng chung của các trang khác. Xác nhận thu tiền tiếp tục thực hiện ở trang Hóa đơn bằng API hiện có.

## Kiểm tra

- 401 khi chưa đăng nhập; 403 Staff/Customer/Admin inactive; 405 và Allow: GET khi sai method; detail ID sai 400, không tồn tại 404; thiếu schema 503; lỗi DB 500, không lộ SQL.
- Mọi booking hiện kể cả chưa có hóa đơn; không trùng dòng; tiền thập phân đúng; paid/unpaid/cancelled và mâu thuẫn được phân biệt.
- Trạng thái thay đổi, hóa đơn/đơn mới xuất hiện, snapshot lịch sử giữ đúng khi tên/giá/trạng thái khách/sân đổi. Hai endpoint không làm thay đổi hàm băm các bảng hoặc để transaction mở.
- Tìm theo mã đặt sân/hóa đơn/tên khách; lọc, phân trang, xem chi tiết; cập nhật khi modal mở; trạng thái trống/lỗi/phục hồi, XSS, tín hiệu tab khác, tab ẩn và cleanup.
- Kết quả: 44 kiểm tra HTTP bằng PHP/MySQL TEMPORARY; 49 kiểm tra JavaScript VM cho Thanh toán; 69 kiểm tra JavaScript hồi quy Hóa đơn. Không ghi bảng thật để thử nghiệm, không xác nhận hóa đơn thật.
- Chưa kiểm tra trực quan bằng phiên Chrome Admin thật. Luồng Customer còn mô phỏng không ghi MySQL giữ nguyên phạm vi trước, không gộp vào trang thật.
