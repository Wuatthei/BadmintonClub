<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/payment_helpers.php';
courtMethod('GET');
$conn = null;
try {
    $conn = courtAdmin(false, 'thông tin thanh toán');
    $id = bookingInteger($_GET['booking_id'] ?? null, 'Đơn đặt sân');
    invoiceRequireStorage($conn);
    $query = $conn->prepare(paymentSelect() . ' WHERE b.id=:id LIMIT 1');
    $query->execute([':id'=>$id]); $row = $query->fetch();
    if (!$row) bookingFail(404, 'Không tìm thấy thông tin thanh toán của đơn đặt sân.');
    courtResponse(200, true, 'Lấy chi tiết thanh toán thành công.', paymentPublic($row));
} catch (Throwable $error) {
    invoiceError($error, $conn, 'Get payment detail failed', 'Không thể tải chi tiết thanh toán. Vui lòng thử lại.');
}
