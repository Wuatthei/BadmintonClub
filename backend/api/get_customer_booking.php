<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/customer_booking_helpers.php';
courtMethod('GET');
try {
    $conn = courtRequireRoles(['customer'], false, 'chi tiết đặt sân'); invoiceRequireStorage($conn);
    $saved = customerBookingRead($conn, bookingInteger($_GET['id'] ?? null, 'Đơn đặt sân'), (int)$_SESSION['user_id']);
    courtResponse(200, true, 'Lấy chi tiết đặt sân thành công.', $saved);
} catch (Throwable $error) {
    invoiceError($error, null, 'Customer booking detail failed', 'Không thể tải chi tiết đặt sân. Vui lòng thử lại.');
}
