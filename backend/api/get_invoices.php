<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/invoice_helpers.php';
courtMethod('GET');
$conn = null;
try {
    $conn = courtRequireRoles(['admin','staff'], false, 'hóa đơn'); invoiceRequireStorage($conn);
    $query = $conn->prepare(invoiceSelect() . ' ORDER BY issued_at DESC,id DESC'); $query->execute();
    courtResponse(200, true, 'Lấy danh sách hóa đơn thành công.', array_map('invoicePublic', $query->fetchAll()));
} catch (Throwable $error) {
    invoiceError($error, $conn, 'Get invoices failed', 'Không thể tải danh sách hóa đơn. Vui lòng thử lại sau.');
}
