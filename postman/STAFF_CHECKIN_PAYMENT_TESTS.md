# Xác nhận thanh toán trong Chi tiết Trả sân & dịch vụ — 04/12/2026

Nút và form thanh toán đã được chuyển khỏi Nhận sân sang frontend/staff/check-out.html theo yêu cầu mới. Giữ tên tài liệu từ lần tích hợp ban đầu để các liên kết hiện có tiếp tục hoạt động.

## Luồng giao diện

1. Nhận sân → Chi tiết chỉ có Đóng và Xóa đặt sân; không có nút hoặc form Xác nhận thanh toán.
2. Trả sân & dịch vụ → Chi tiết có Đóng và Xác nhận thanh toán. Nút bật khi đơn in_use/unpaid, khóa và ghi Đã thanh toán nếu paid.
3. Bấm nút lấy/lập hóa đơn bằng create_invoice.php hiện có; mở form ghi rõ mã hóa đơn, tên khách, tổng tiền và lựa chọn Tiền mặt/Chuyển khoản. Chỉ xác nhận khi đã thu đủ tiền, kiểm tra tiền vào tài khoản với bank.
4. Submit gọi confirm_invoice_payment.php để cập nhật paid đồng thời cho invoice/booking. Badge tại Chi tiết và card cập nhật ngay; khóa thu lại. Booking vẫn in_use cho tới khi bấm Trả sân.
5. Đóng form trước submit không ghi paid. Hóa đơn đã lập vẫn được giữ. Phí dịch vụ/giảm giá tính theo số đã lưu và được backend đối chiếu như trước.

Không đổi cách nhận/trả sân hoặc bắt buộc thu tiền để trả sân trong nhiệm vụ di chuyển nút. Không tạo endpoint/quyền/schema mới, không tích hợp ngân hàng tự động.

## API hiện có

Base: http://localhost:9000/badminton-management/backend/api/

| Method/API | Dữ liệu | Kết quả |
|---|---|---|
| POST create_invoice.php | JSON booking_id của đơn đang xem | 200 hóa đơn đã có hoặc 201 hóa đơn mới |
| POST confirm_invoice_payment.php | JSON invoice_id và payment_method cash/bank | 200 invoice paid |
| GET get_booking_detail.php?id=... | ID đơn | Trạng thái booking mới nhất để đối chiếu nếu người khác vừa thu tiền |

Dùng cookie Session Admin/Staff active, Content-Type application/json cho POST và X-Requested-With XMLHttpRequest, nguồn cùng origin. Backend kiểm tra role/status, CSRF, snapshot/tiền và khóa sân → booking → invoice; retry không tạo hoặc thu trùng. Giữ nguyên 401/403/400/404/405/409/413/415/500/503 theo contract hiện có; không gửi giá hoặc trạng thái tự chọn từ client.

## Kiểm tra sau di chuyển

- Nhận sân không có nút thanh toán; xóa đơn chưa thu và nhận sân vẫn hoạt động.
- Trả sân có nút ở đúng Chi tiết, dùng form HTML của chính trang; nút submit có type submit.
- Cash/bank, Quay lại, lỗi/thử lại, paid, người khác vừa thu tiền, invoice khác đơn và trạng thái lệch.
- Chặn bấm trùng, nhận/trả/xóa đơn hoặc đóng modal đang xử lý; tạm dừng polling khi thu tiền.
- Sau thu, trạng thái paid không tự chuyển booking thành completed; bấm Trả sân vẫn dùng API trả sân hiện có.
- Phản hồi polling cũ không đổi paid về unpaid; tín hiệu workflow/invoices cập nhật giữa các tab.
- Đóng trang khi chờ không được mở lại modal sau khi response về. Timeout khi ghi cần tải lại để kiểm tra kết quả.
- Kiểm thử frontend và HTTP chỉ đọc trên Apache; không thu tiền hoặc tạo đơn thử trong dữ liệu thật. API/PHP không thay đổi trong lần di chuyển này.

Ctrl+F5 ở cả Nhận sân và Trả sân để tải phiên bản mới. Không cần chạy SQL.
