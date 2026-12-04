<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/invoice_helpers.php';
courtMethod('GET');
$conn = null;
try {
    $conn = courtRequireRoles(['admin','staff'], false, 'hóa đơn'); invoiceRequireStorage($conn);
    courtResponse(200, true, 'Lấy thông tin hóa đơn thành công.', invoiceRead($conn, bookingInteger($_GET['id'] ?? null, 'Hóa đơn')));
} catch (Throwable $error) {
    invoiceError($error, $conn, 'Get invoice detail failed', 'Không thể tải hóa đơn. Vui lòng thử lại sau.');
}
