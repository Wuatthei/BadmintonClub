<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/workflow_helpers.php';
courtMethod('POST');
$conn = null;
try {
    $conn = courtRequireRoles(['admin','staff'], true, 'trả sân');
    $input = bookingReadJson(['booking_id']);
    $id = bookingInteger($input['booking_id'] ?? null, 'Đơn đặt sân');
    invoiceRequireStorage($conn);
    [$booking] = bookingLockForChange($conn, $id);
    if ($booking['status'] === 'completed') {
        $saved = workflowReadBooking($conn, $id); $conn->commit();
        courtResponse(200, true, 'Đơn đã được trả sân trước đó.', $saved);
    }
    if ($booking['status'] !== 'in_use') bookingFail(409, 'Chỉ trả sân cho đơn đang sử dụng.');
    $query = $conn->prepare("UPDATE bookings SET status='completed' WHERE id=:id AND status='in_use'");
    $query->execute([':id'=>$id]);
    if ($query->rowCount() !== 1) bookingFail(409, 'Đơn vừa thay đổi trạng thái. Vui lòng tải lại.');
    $invoice = invoiceEnsureForBooking($conn, $id, (int) $_SESSION['user_id']);
    $saved = workflowReadBooking($conn, $id);
    $saved['invoice_id'] = $invoice['invoice']['id'];
    $saved['invoice_code'] = $invoice['invoice']['invoice_code'];
    $conn->commit();
    courtResponse(200, true, 'Trả sân thành công. Hóa đơn đã được lưu.', $saved);
} catch (Throwable $error) {
    invoiceError($error, $conn, 'Check out booking failed', 'Không thể trả sân. Vui lòng tải lại danh sách trước khi thử lại.');
}
