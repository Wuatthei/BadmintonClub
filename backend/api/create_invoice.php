<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/invoice_helpers.php';
courtMethod('POST');
$conn = null;
try {
    $conn = courtRequireRoles(['admin','staff'], true, 'hóa đơn');
    $input = bookingReadJson(['booking_id']);
    $bookingId = bookingInteger($input['booking_id'] ?? null, 'Đơn đặt sân');
    invoiceRequireStorage($conn);
    bookingLockForChange($conn, $bookingId);
    $result = invoiceEnsureForBooking($conn, $bookingId, (int) $_SESSION['user_id']);
    $conn->commit();
    courtResponse($result['created'] ? 201 : 200, true, $result['created'] ? 'Lập hóa đơn thành công!' : 'Đơn đặt sân đã có hóa đơn.', $result['invoice']);
} catch (Throwable $error) {
    invoiceError($error, $conn, 'Create invoice failed', 'Không thể lập hóa đơn. Vui lòng thử lại sau.');
}
