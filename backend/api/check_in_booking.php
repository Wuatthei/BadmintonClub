<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/workflow_helpers.php';
courtMethod('POST');
$conn = null;
try {
    $conn = courtRequireRoles(['admin','staff'], true, 'nhận sân');
    $input = bookingReadJson(['booking_id']);
    $id = bookingInteger($input['booking_id'] ?? null, 'Đơn đặt sân');
    [$booking,$courts] = bookingLockForChange($conn, $id);
    if ($booking['status'] === 'in_use') {
        $saved = workflowReadBooking($conn, $id); $conn->commit();
        courtResponse(200, true, 'Đơn đã được nhận sân trước đó.', $saved);
    }
    $query = $conn->prepare("SELECT id FROM bookings WHERE court_id=:court_id AND status='in_use' AND id<>:id LIMIT 1 FOR UPDATE");
    $query->execute([':court_id'=>$booking['court_id'], ':id'=>$id]);
    $reason = workflowCheckInReason($booking, $courts[(int)$booking['court_id']]['status'], $query->fetchColumn() !== false, workflowNow());
    if ($reason !== '') bookingFail(409, $reason);
    $query = $conn->prepare("UPDATE bookings SET status='in_use' WHERE id=:id AND status='confirmed'");
    $query->execute([':id'=>$id]);
    if ($query->rowCount() !== 1) bookingFail(409, 'Đơn vừa thay đổi trạng thái. Vui lòng tải lại.');
    $saved = workflowReadBooking($conn, $id);
    $conn->commit();
    courtResponse(200, true, 'Nhận sân thành công. Đơn đã chuyển sang Trả sân & dịch vụ.', $saved);
} catch (Throwable $error) {
    invoiceError($error, $conn, 'Check in booking failed', 'Không thể nhận sân. Vui lòng tải lại danh sách trước khi thử lại.');
}
