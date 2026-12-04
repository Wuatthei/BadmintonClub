<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/customer_booking_helpers.php';
courtMethod('POST');
$conn = null;
try {
    $conn = courtRequireRoles(['customer'], true, 'hủy đặt sân'); $customerId = (int)$_SESSION['user_id'];
    $input = bookingReadJson(['booking_id']); $id = bookingInteger($input['booking_id'] ?? null, 'Đơn đặt sân');
    invoiceRequireStorage($conn); $booking = customerBookingLockOwn($conn, $id, $customerId);
    customerBookingLockAccount($conn, $customerId);
    $query = $conn->prepare(invoiceSelect() . ' WHERE booking_id=:booking_id LIMIT 1 FOR UPDATE');
    $query->execute([':booking_id'=>$id]); $invoice = $query->fetch();
    $row = customerBookingRead($conn, $id, $customerId);
    if ($booking['status'] === 'cancelled') { $conn->commit(); courtResponse(200, true, 'Đơn đã được hủy trước đó.', $row); }
    $reason = customerBookingCancelReason($row);
    if ($reason !== '') bookingFail(409, $reason);
    if ($invoice) {
        if ($invoice['status'] !== 'issued') bookingFail(409, 'Hóa đơn đã thanh toán, vui lòng liên hệ nhân viên.');
        foreach (['booking_code','customer_id','court_id','booking_date','start_time','end_time','court_fee','service_fee','discount','total_amount','payment_method'] as $field) {
            if ((string)$invoice[$field] !== (string)$booking[$field]) bookingFail(409, 'Thông tin đơn và hóa đơn không khớp. Vui lòng liên hệ nhân viên.');
        }
    }
    $query = $conn->prepare("UPDATE bookings SET status='cancelled' WHERE id=:id AND customer_id=:customer_id AND status IN ('pending','confirmed') AND payment_status='unpaid'");
    $query->execute([':id'=>$id, ':customer_id'=>$customerId]);
    if ($query->rowCount() !== 1) bookingFail(409, 'Đơn vừa thay đổi. Vui lòng tải lại trước khi hủy.');
    $saved = customerBookingRead($conn, $id, $customerId); $conn->commit();
    courtResponse(200, true, 'Hủy đặt sân thành công. Khung giờ đã được mở lại.', $saved);
} catch (Throwable $error) {
    invoiceError($error, $conn, 'Customer booking cancel failed', 'Không thể hủy đặt sân. Vui lòng tải lại trước khi thử lại.');
}
