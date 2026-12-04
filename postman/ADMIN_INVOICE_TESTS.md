# Hóa đơn Admin từ đặt sân MySQL

## Chuẩn bị

- Kiểm tra bảng `users`, `courts`, `bookings` hiện có. Tạo riêng bảng `invoices` theo `database/invoices.sql` sau khi được phép; không chạy lại nếu đã có bảng. Không sửa/xóa bảng hoặc dữ liệu cũ, không seed.
- Dùng PHP Session đăng nhập Admin hoặc Staff đang `active`; API đọc lại quyền từ MySQL. Base URL: `http://localhost:9000/badminton-management/backend/api/`.
- POST dùng `Content-Type: application/json`, `X-Requested-With: XMLHttpRequest` và cùng origin. Không gửi giá, trạng thái, người lập từ trình duyệt.

## Contract

| Endpoint | Method / dữ liệu | Kết quả |
|---|---|---|
| `get_invoices.php` | GET | 200 danh sách hóa đơn, mới nhất trước; `[]` nếu trống |
| `get_invoice_detail.php?id=123` | GET / ID nguyên dương | 200 chi tiết snapshot; 404 nếu không có |
| `get_invoice_form_data.php` | GET | Đơn `confirmed`, `in_use`, `completed` chưa có hóa đơn |
| `create_invoice.php` | POST `{"booking_id":123}` | 201 hóa đơn mới; 200 hóa đơn đã tồn tại cho cùng đơn |
| `create_booking.php` | POST contract đặt sân hiện có | 201 đơn mới và hóa đơn trong cùng transaction; trả thêm `invoice_id`, `invoice_code` |

Response giữ `{success,message,data}`. Hóa đơn trả các ID kiểu số nguyên, tiền DECIMAL dạng chuỗi; `status` là `issued` hoặc `paid`, `payment_method` là `cash` hoặc `bank`. Tiền/tên khách/sân/khung giờ lấy từ booking và quan hệ thật tại thời điểm lập, lưu snapshot; không tính lại bằng giá sân hiện tại. Chỉ sao chép `paid` khi đơn đã thanh toán; tạo hóa đơn không tự ghi nhận thanh toán. Mỗi booking có tối đa một hóa đơn nhờ khóa đơn và UNIQUE `booking_id`.

Lỗi: 400 dữ liệu sai/không cho phép, 401 chưa đăng nhập, 403 sai quyền/tài khoản bị ngừng/CSRF, 404 không tìm thấy, 405 sai method, 409 trạng thái đơn không cho phép hoặc xung đột, 413 quá lớn, 415 sai content type, 503 chưa thiết lập schema, 500 lỗi lưu. Không trả stack trace, SQL hay mật khẩu. GET không tạo hóa đơn cho đơn cũ.

## Kiểm tra cần thực hiện

1. Lập từ đơn đã xác nhận; đối chiếu phí sân, dịch vụ, giảm giá, tổng tiền, người lập theo DB. Gửi lại cùng `booking_id`: trả hóa đơn đã có và không tạo trùng.
2. Đơn pending/cancelled bị từ chối; đơn completed/paid tạo hóa đơn paid. Client không thể sửa tiền hoặc giả người lập.
3. Đặt sân mới qua API thật: cả đơn và hóa đơn được commit; giả lập lỗi INSERT hóa đơn trong môi trường kiểm thử: cả đơn mới cũng rollback.
4. Snapshot không đổi khi tên khách, sân hay giá hiện hành thay đổi. Hóa đơn đã lập khiến booking bị chặn sửa/xóa theo quy tắc quan hệ hiện có; FK giữ lịch sử.
5. Bảng Admin chỉ hiển thị hóa đơn từ API, dù kho mẫu có hóa đơn. Thử tìm/lọc/phân trang, xem chi tiết, in, lập từ nút hiện có. Trống hiện “Chưa có hóa đơn nào trong hệ thống.”; API lỗi hiện lỗi/thử lại, không dùng mẫu.
6. Khi mở bảng: đọc lại mỗi 15 giây, khi quay lại tab và khi nhận tín hiệu hóa đơn mới từ tab khác. Dừng polling khi tab ẩn/modal mở/rời trang; kết quả cũ không ghi đè hóa đơn vừa lưu.
7. Không gọi API thanh toán mô phỏng từ hóa đơn thật. Không thay đổi đăng nhập/đăng ký/đăng xuất, Staff và luồng Customer LocalStorage theo phạm vi đã chốt.

## Kết quả kiểm thử tự động trước triển khai

- 66 kiểm tra HTTP bằng PHP và MySQL TEMPORARY theo từng kết nối, không ghi bảng thật: phân quyền, CSRF, validation, tiền chính xác, snapshot, chống trùng, đọc rỗng/lỗi, atomic rollback và chặn sửa/xóa đơn đã có hóa đơn.
- 46 kiểm tra JavaScript VM: routing API thật, giữ phạm vi Staff, bỏ fallback mẫu, tìm/lọc, tiền thập phân, lỗi/phục hồi, submit/in, polling/cleanup và lỗi phản hồi cũ sau khi lập hóa đơn.
- Đây là kiểm tra API/logic DOM; cần kiểm tra trực quan trong trình duyệt với phiên Admin thật sau triển khai.

Luồng Customer hiện vẫn mô phỏng trong LocalStorage theo phạm vi trước: các đơn đó chưa được lưu MySQL nên không sinh hóa đơn thật. Tự tạo hóa đơn áp dụng cho đơn mới qua `create_booking.php`; các đơn MySQL cũ dùng nút “Lập hóa đơn từ đặt sân”. Không tự tạo dữ liệu lịch sử trong GET.

## Xác nhận đã thanh toán — 03/12/2026

POST `http://localhost:9000/badminton-management/backend/api/confirm_invoice_payment.php` bằng phiên Admin/Staff active, `Content-Type: application/json`, `X-Requested-With: XMLHttpRequest`, cùng origin.

Body: `{"invoice_id":123,"payment_method":"cash"}`. Phương thức chỉ nhận `cash` hoặc `bank`. Không gửi tổng tiền, trạng thái, booking_id hay người lập. Đây là ghi nhận đã thu đủ tiền; không thực hiện chuyển tiền qua ngân hàng.

Trả 200 `{success:true,message,data:<invoice>}` với `data.status="paid"` và phương thức đã ghi nhận. Backend khóa sân -> booking -> invoice, kiểm tra trạng thái và đối chiếu thông tin/tiền đã chốt, rồi đồng thời cập nhật `invoices.status`, `invoices.payment_method`, `bookings.payment_status`, `bookings.payment_method` trong một transaction. Giữ nguyên tổng tiền, ngày lập/người lập hóa đơn và trạng thái sử dụng sân. Lỗi một UPDATE thì rollback cả hai. Không đổi schema hoặc tạo dữ liệu thanh toán trong kho mẫu.

Khi cả hai đã paid, gọi lại trả hóa đơn đã lưu, không sửa phương thức hay ghi thêm giao dịch. Nếu chỉ một bảng paid, hoặc đơn pending/cancelled, hoặc thông tin/số tiền không khớp: 409, không ghi. Các lỗi phiên/quyền/CSRF/JSON/method/schema/DB theo contract phía trên.

Cách dùng: xem hóa đơn -> “Xác nhận đã thanh toán” -> kiểm tra số tiền, chọn tiền mặt/chuyển khoản -> xác nhận. Nút chỉ hiện với hóa đơn issued; hóa đơn paid vẫn xem/in được. Trong lúc gửi: khóa submit, radio và đóng modal để tránh gửi lặp. API lỗi giữ form và thông báo; thành công cập nhật badge trong chi tiết và dòng bảng. Nếu lưu thành công nhưng tải lại danh sách lỗi, vẫn giữ trạng thái đã lưu và thông báo rõ. Không có hoàn/hủy thanh toán trong phạm vi này.

Kiểm thử bổ sung: 102 kiểm tra HTTP cô lập (gồm hồi quy hóa đơn và xác nhận thanh toán), 69 kiểm tra JavaScript VM. Đã kiểm tra cả cash/bank, quyền Admin, CSRF, đầu vào, gửi lại khi đã paid, trạng thái/tiền mâu thuẫn, và rollback khi cập nhật hóa đơn hoặc booking bị lỗi. Không đánh dấu hóa đơn thật đã thanh toán để thử nghiệm.

## Mở quyền dùng chung cho Staff — 04/12/2026

Năm endpoint hóa đơn hiện cho phép cả Admin và Staff active, gồm xác nhận thanh toán. Các kết quả Staff bị 403 trong các đợt kiểm tra lịch sử ở trên phản ánh phạm vi trước khi mở quyền; chúng không còn là contract hiện hành. API Thanh toán tổng hợp vẫn chỉ Admin.

Trang Staff invoices dùng đúng module và form hóa đơn/thanh toán của Admin. Không đổi quy tắc tính tiền, snapshot, chống trùng, rollback hoặc chính sách chặn pending/cancelled khi thanh toán. Ghi người lập từ phiên thật, giữ người lập cũ khi hóa đơn đã có. Contract và kiểm tra hiện hành: [STAFF_INVOICES_TESTS.md](STAFF_INVOICES_TESTS.md).
