<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/payment_helpers.php';
courtMethod('GET');
$conn = null;
try {
    $conn = courtAdmin(false, 'thông tin thanh toán');
    invoiceRequireStorage($conn);
    $query = $conn->prepare(paymentSelect() . ' ORDER BY updated_at DESC,b.id DESC');
    $query->execute();
    courtResponse(200, true, 'Lấy thông tin thanh toán thành công.', array_map('paymentPublic', $query->fetchAll()));
} catch (Throwable $error) {
    invoiceError($error, $conn, 'Get payments failed', 'Không thể tải thông tin thanh toán. Vui lòng thử lại.');
}
