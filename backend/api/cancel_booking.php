<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/workflow_helpers.php';
courtMethod('POST');
$conn = null;
try {
    $conn = courtRequireRoles(['admin','staff'], true, 'xóa đặt sân khỏi danh sách nhận sân');
    $input = bookingReadJson(['booking_id']);
    $id = bookingInteger($input['booking_id'] ?? null, 'Đơn đặt sân');
    invoiceRequireStorage($conn);
    // Giữ cùng thứ tự khóa với nhận sân và thanh toán: sân -> đơn -> hóa đơn.
    [$booking] = bookingLockForChange($conn, $id);
    if (!in_array($booking['status'], ['confirmed','cancelled'], true)) bookingFail(409, 'Chỉ xóa khỏi danh sách Nhận sân các đơn đã xác nhận, chưa nhận sân.');
    if ($booking['payment_status'] !== 'unpaid') bookingFail(409, 'Đơn đã thanh toán, không thể xóa tại Nhận sân. Vui lòng liên hệ quản trị viên để xử lý.');
    if ($booking['service_fee'] !== '0.00' || $booking['discount'] !== '0.00') bookingFail(409, 'Đơn đã có phí dịch vụ hoặc giảm giá, cần kiểm tra riêng trước khi hủy.');
    $query = $conn->prepare(invoiceSelect() . ' WHERE booking_id=:booking_id LIMIT 1 FOR UPDATE');
    $query->execute([':booking_id'=>$id]); $invoice = $query->fetch();
    if ($invoice) {
        if ($invoice['status'] !== 'issued') bookingFail(409, 'Hóa đơn đã thanh toán, không thể xóa đặt sân tại Nhận sân.');
        foreach (['booking_code','customer_id','court_id','booking_date','start_time','end_time','court_fee','service_fee','discount','total_amount','payment_method'] as $field) {
            if ((string)$invoice[$field] !== (string)$booking[$field]) bookingFail(409, 'Thông tin đặt sân và hóa đơn không khớp. Vui lòng kiểm tra trước khi hủy.');
        }
    }
    $alreadyCancelled = $booking['status'] === 'cancelled';
    if (!$alreadyCancelled) {
        // Xóa khỏi hàng chờ bằng trạng thái sẵn có; không xóa tài khoản hoặc lịch sử hóa đơn.
        $query = $conn->prepare("UPDATE bookings SET status='cancelled' WHERE id=:id AND status='confirmed' AND payment_status='unpaid'");
        $query->execute([':id'=>$id]);
        if ($query->rowCount() !== 1) bookingFail(409, 'Đơn vừa thay đổi trạng thái. Vui lòng tải lại.');
    }
    $saved = workflowReadBooking($conn, $id);
    $saved['invoice_id'] = $invoice ? (int)$invoice['id'] : null;
    $conn->commit();
    courtResponse(200, true, $alreadyCancelled ? 'Đơn đã được hủy trước đó.' : 'Đã xóa khỏi danh sách Nhận sân và chuyển đơn sang Đã hủy.', $saved);
} catch (Throwable $error) {
    invoiceError($error, $conn, 'Cancel booking failed', 'Không thể xóa đặt sân khỏi danh sách Nhận sân. Vui lòng tải lại trước khi thử lại.');
}
