<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/invoice_helpers.php';
courtMethod('GET');
$conn = null;
try {
    $conn = courtRequireRoles(['admin','staff'], false, 'hóa đơn'); invoiceRequireStorage($conn);
    $query = $conn->prepare(bookingSelect() . " WHERE b.status IN ('confirmed','in_use','completed') AND NOT EXISTS (SELECT 1 FROM invoices i WHERE i.booking_id=b.id) ORDER BY b.booking_date DESC,b.start_time DESC,b.id DESC");
    $query->execute();
    courtResponse(200, true, 'Lấy đơn có thể lập hóa đơn thành công.', array_map('bookingPublic', $query->fetchAll()));
} catch (Throwable $error) {
    invoiceError($error, $conn, 'Get invoice form failed', 'Không thể tải đơn đặt sân để lập hóa đơn.');
}
