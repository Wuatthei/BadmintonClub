# Hóa đơn Staff dùng chung Admin — 04/12/2026

## Trang và nguồn dữ liệu

`frontend/staff/invoices.html` được điều phối tới cùng `admin/invoices.js`/initInvoices với Admin. Các chức năng: danh sách thật, tìm/lọc/sắp xếp/phân trang, lập từ đặt sân, xem/in, xác nhận đã thanh toán. HTML Staff chứa đúng ba template invoice-create-template, invoice-template và payment-form-template từ Admin, cùng vùng lỗi/thử lại; giữ sidebar/header/CSS/responsive.

Chỉ hiển thị hóa đơn MySQL, không tạo dữ liệu mẫu hoặc fallback sang mock khi API lỗi. Rỗng hiện “Chưa có hóa đơn nào trong hệ thống.”. GET không tự lập hóa đơn cũ. Đặt sân mới qua create_booking.php đã tự lập hóa đơn trong transaction như trước; những booking chưa có hóa đơn dùng nút lập. Luồng Customer còn mô phỏng thì chưa sinh hóa đơn MySQL.

## Contract dùng chung

Base URL: `http://localhost:9000/badminton-management/backend/api/`.

| Method | Endpoint | Dữ liệu / kết quả |
|---|---|---|
| GET | get_invoices.php | Danh sách hóa đơn, [] nếu rỗng |
| GET | get_invoice_detail.php?id=123 | Snapshot hóa đơn theo ID |
| GET | get_invoice_form_data.php | Đơn confirmed/in_use/completed chưa có hóa đơn |
| POST | create_invoice.php | {"booking_id":123}; 201 mới hoặc 200 đã có |
| POST | confirm_invoice_payment.php | {"invoice_id":123,"payment_method":"cash"}; 200 đã ghi nhận |

123 là ID ví dụ; khi thử ghi chỉ dùng dữ liệu/môi trường được phép. POST JSON, `Content-Type: application/json`, `X-Requested-With: XMLHttpRequest`, cùng origin; PHP Session Admin hoặc Staff active. Role/status đối chiếu MySQL mỗi request. Customer, actor inactive/blocked hoặc role đã đổi bị từ chối. Không đổi cơ chế đăng nhập/đăng xuất hay courtAdmin dùng cho API khác.

Staff xem chung các hóa đơn vận hành như Admin. Chỉ mở năm API trên, get_payments.php và các quyền quản trị khác giữ nguyên. Tên action admin.invoice.* là tên nội bộ dùng chung frontend; backend quyết định quyền theo phiên thật.

Response giữ `{success,message,data}`, tiền DECIMAL dạng chuỗi, ID dạng số nguyên, không trả password/hash. Hóa đơn status issued/paid, phương thức cash/bank. Không thêm bảng/cột/ENUM hoặc API mới.

## Ghi hóa đơn và thanh toán

Người lập lấy từ user_id phiên đang đăng nhập, không nhận từ client. Lập lại cùng booking trả hóa đơn cũ, giữ người lập và snapshot; không tạo trùng. Tên khách/sân, thời gian, phí/giảm giá là dữ liệu đã lưu lúc lập, không tính lại bằng giá hiện tại.

Thanh toán là ghi nhận đã nhận đủ tiền tại quầy hoặc chuyển khoản, không thực hiện giao dịch ngân hàng. Khóa sân → booking → invoice; kiểm tra trạng thái và khớp thông tin/tiền, cập nhật invoices.status/payment_method và bookings.payment_status/payment_method trong cùng transaction. Lỗi một bước rollback cả hai; không đổi tổng tiền, người lập, ngày lập hoặc trạng thái sử dụng sân.

Khi cả hai paid, gửi lại trả trạng thái đã lưu, không ghi lại hoặc đổi phương thức cũ. Chỉ một bảng paid, đơn pending/cancelled hoặc snapshot/tiền không khớp trả 409. Hóa đơn của booking đã hủy vẫn có thể xem/in để lưu lịch sử nhưng API chặn xác nhận thanh toán.

Các lỗi: 400 input/JSON/trường không cho phép; 401 chưa phiên; 403 quyền/CSRF; 404 không có; 405 sai method; 409 xung đột/trạng thái; 413 quá lớn; 415 sai Content-Type; 503 thiếu cấu trúc invoices; 500 lỗi hệ thống. Không lộ SQL/stack trace hoặc báo thành công trước commit.

## Frontend

Nút Lập hóa đơn từ đặt sân chỉ chọn các đơn đủ điều kiện từ API. Xem mở hóa đơn mới nhất; In dùng bản in hiện có. Hóa đơn issued có nút Xác nhận đã thanh toán, form chọn cash/bank và kiểm tra số tiền; paid ẩn nút này và vẫn in được. Form khóa gửi lặp/đóng trong khi gửi, giữ lỗi để thử lại, cập nhật badge và dòng bảng sau lưu. Lỗi đọc lại sau lưu được thông báo riêng.

Danh sách đọc lại mỗi 15 giây khi đang hiện và không mở modal, khi quay lại tab hoặc có tín hiệu hóa đơn mới từ tab khác. Không xóa LocalStorage/SessionStorage, không gọi invoice.create/payment.create mô phỏng trong trang thật. Các module khác và dữ liệu thật được giữ nguyên.

## Kết quả kiểm tra

- 161 kiểm tra HTTP cô lập PHP/MySQL TEMPORARY: hồi quy Admin, Staff list/detail/form/create/pay, issuer thực tế, snapshot, tiền chính xác, chống trùng, input, CSRF, tài khoản đổi role/inactive/blocked, schema/lỗi và rollback ở cả hai UPDATE.
- Luồng nhiều request giữ trạng thái TEMPORARY: Staff lập → Admin đọc cùng hóa đơn → Staff lập lại không trùng → Staff thanh toán → gửi lại không đổi phương thức → Admin đọc paid; không sửa user/court.
- 69 kiểm tra JavaScript hồi quy Admin và 77 kiểm tra JavaScript Staff đạt: bảng, tìm/lọc, rỗng/lỗi, form, in, thanh toán, pending/validation, cập nhật dòng, lỗi sau lưu, polling và cleanup. Bộ Staff kiểm tra app.js thực sự điều phối phiên Staff sang initInvoices và ba template/cột/bộ lọc giống Admin.
- Các phép ghi thử chỉ dùng bảng TEMPORARY theo kết nối, không lập hoặc thu tiền hóa đơn thật.

## Cách kiểm tra bằng Postman và trình duyệt

Đăng nhập Staff active, giữ cookie cùng host, gọi GET danh sách/chi tiết/form. Trên môi trường thử được phép, lập từ booking hợp lệ và đối chiếu issued_by/issuer_name của Staff; gửi lại phải cùng invoice ID. Xem/in hóa đơn, chọn cash hoặc bank để xác nhận đã thu đủ; kiểm tra cả invoice paid và booking payment_status paid. Gửi lại phải không tạo/ghi thêm hoặc thay phương thức đã lưu.

Thử Customer/chưa phiên, actor inactive/blocked/đổi role, CSRF khác origin, input sai, booking pending/cancelled và snapshot không khớp; phải trả lỗi và giữ nguyên dữ liệu. Trên giao diện thử tìm/lọc/phân trang, API rỗng/lỗi, đóng form và gửi lặp. Không dùng một hóa đơn thật để thử xác nhận thanh toán.

Chưa kiểm tra trực quan bằng phiên Chrome Staff thật hoặc mô phỏng tranh chấp đa kết nối trên bảng thật. Không cần chạy SQL.
