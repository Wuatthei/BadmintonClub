# Xóa lượt đặt trong Chi tiết Nhận sân Staff — 04/12/2026

## Hành vi

Staff mở Nhận sân → Chi tiết → Xóa đặt sân → xác nhận. Thao tác chuyển đơn `confirmed` sang `cancelled`, bỏ khỏi hàng chờ Nhận sân và mở lại khung giờ. Tài khoản khách hàng, bản ghi đặt sân, số tiền và hóa đơn đã lập được giữ để tra cứu. Không xóa tài khoản, không xóa lịch sử giao dịch, không hoàn tiền.

Cho phép hủy đơn đã xác nhận của ngày hiện tại, tương lai và đơn đã quá ngày còn sót trong hàng chờ. Chỉ đơn `unpaid`, chưa sử dụng, phí dịch vụ và giảm giá bằng 0. Không áp dụng giới hạn hủy 2 giờ của luồng Customer mô phỏng; đây là thao tác vận hành của Staff/Admin.

Schema thật của invoices chỉ có `issued`, `paid`; không ghi trạng thái mới hoặc sửa schema. Hóa đơn `issued` khớp thông tin được giữ nguyên. Trang Thanh toán tổng hợp hiện có trả `cancelled` theo booking; API xác nhận thanh toán chặn booking cancelled. Trang Hóa đơn vẫn lưu hóa đơn đã lập với trạng thái issued; yêu cầu thu tiền đơn đã hủy bị từ chối. Không thay API xóa vật lý `delete_booking.php` hoặc bỏ các ràng buộc của nó.

## Contract API

- URL: `http://localhost:9000/badminton-management/backend/api/cancel_booking.php`
- Method: `POST`.
- Headers: `Content-Type: application/json`, `X-Requested-With: XMLHttpRequest`, cùng origin nếu có Origin/Referer/Sec-Fetch-Site.
- Session: Admin/Staff đang active; role/status được đọc lại từ MySQL mỗi request. Customer hoặc actor inactive/blocked/đã đổi role bị từ chối.
- Body: `{"booking_id":123}`. Thay 123 bằng ID lượt đặt được phép thao tác. Không nhận trường status/customer_id/số tiền/quyền từ client.
- Thành công: HTTP 200, `success:true`, message tiếng Việt, `data` là bookingPublic với `status:'cancelled'`, thêm invoice_id là số nguyên hoặc null. Không trả password/hash.
- Gửi lại đơn cancelled đủ điều kiện trả 200, không ghi lại hoặc tạo hóa đơn.
- 400 JSON/ID/trường không hợp lệ; 401 chưa đăng nhập; 403 quyền/CSRF; 404 đơn không có; 405 sai method; 409 trạng thái/đã thanh toán/phí dịch vụ/giảm giá/thông tin hóa đơn không khớp; 413 body quá lớn; 415 sai Content-Type; 503 thiếu cấu trúc invoices; 500 lỗi hệ thống.

Khóa cùng thứ tự với nhận sân và thu tiền: sân → booking → invoice. Chỉ đổi booking sau khi kiểm tra đầy đủ; lỗi sau UPDATE rollback. Nếu đơn vừa được nhận sân hoặc thanh toán, kiểm tra trạng thái dưới khóa chặn việc hủy. Không cho client bỏ bước hoặc hủy đơn in_use/completed/pending.

## Frontend

Mẫu nút/hướng dẫn đặt trong `checkin-details-template` ở check-in.html. JS dùng lại bookingDetails và confirm-template, gửi action `staff.cancelBooking` qua api.js luôn tới PHP thật, kể cả khi USE_MOCK_DATA bật cho module khác. Không gọi customer.deactivate hoặc booking.delete.

Đọc chi tiết mới trước khi hiển thị nút, khóa thao tác với đơn paid/in_use/phí dịch vụ/giảm giá. API tiếp tục kiểm tra độc lập, bao gồm invoice paid khi booking còn unpaid. Hộp xác nhận ghi rõ mã đơn/khách/sân và việc giữ lịch sử. Khóa gửi lặp, Esc và đóng trong lúc gửi; giữ lỗi để thử lại. Chỉ bỏ card sau khi API thành công. Dừng đọc lại nền khi hộp xác nhận mở; response cũ không khôi phục card đã hủy. Sau thành công đọc lại danh sách, lỗi đọc hiển thị riêng, không fallback mẫu.

Phát tín hiệu cập nhật workflow và invoices, không xóa Storage. Các trang lịch/đặt sân/thanh toán tiếp tục dùng polling/focus có sẵn. Trang Trả sân không có nút xóa mới và luồng nhận/trả giữ nguyên.

## Kiểm tra đã thực hiện

- 73 kiểm tra HTTP trên PHP và MySQL TEMPORARY: Admin/Staff, đơn hiện tại/tương lai/quá ngày, có/không hóa đơn, lặp lại, sai trạng thái/đã thu tiền, 11 trường snapshot khác nhau, validation, role/status, CSRF, lỗi schema/DB và rollback khi lỗi sau UPDATE.
- Luồng HTTP nhiều request giữ riêng trạng thái TEMPORARY: hủy → biến mất Nhận sân, không chuyển sang Trả sân, quản lý đặt sân và Thanh toán trả cancelled, nhận sân/thu tiền sau hủy bị chặn; thứ tự nhận sân trước → hủy sau bị chặn.
- 58 kiểm tra JavaScript VM: API thật và tín hiệu, modal/nút/validation, paid/phí dịch vụ bị khóa, hủy đơn quá ngày, xác nhận/thử lại, khóa gửi trùng/Esc/đóng, lỗi đọc sau lưu, response cũ và dừng trang; gồm hồi quy luồng nhận/trả.
- 90 kiểm tra HTTP hồi quy nhận/trả sân và 69 kiểm tra JavaScript hồi quy hóa đơn/thanh toán đều đạt.
- Kiểm thử ghi chỉ dùng bảng TEMPORARY theo kết nối, không tạo/sửa/xóa bản ghi thật. Không kiểm thử tranh chấp đa kết nối với bảng thật.

## Test Postman và thao tác thủ công

Đăng nhập bằng tài khoản thử Admin/Staff được phép và giữ cookie cùng host. Chỉ dùng môi trường/dữ liệu thử cho POST có tác dụng ghi. Với đơn confirmed/unpaid đủ điều kiện, gửi body trên và kiểm tra status cancelled, danh sách Nhận sân không còn đơn khi tải lại, tài khoản và hóa đơn còn nguyên. Gửi lại phải 200, không có bản ghi trùng.

Thử paid ở booking hoặc invoice, in_use/completed/pending, service_fee/discount khác 0, snapshot khác: 409 và không ghi gì. Thử Customer/chưa phiên, sai method/JSON/ID, CSRF khác origin. Trên giao diện kiểm tra Chi tiết → Xóa đặt sân → Quay lại không ghi; xác nhận khóa gửi lặp và lỗi API hiện đúng. Tải lại Nhận sân/Quản lý đặt sân/Lịch/Thanh toán để xem trạng thái chung. Không dùng chức năng này để thử xóa một lượt đặt thật.
