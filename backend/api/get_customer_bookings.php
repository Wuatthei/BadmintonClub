<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/customer_booking_helpers.php';
courtMethod('GET');
try {
    $conn = courtRequireRoles(['customer'], false, 'lịch đặt sân cá nhân'); invoiceRequireStorage($conn);
    $query = $conn->prepare(customerBookingSelect() . ' WHERE b.customer_id=:customer_id ORDER BY b.booking_date DESC,b.start_time DESC,b.id DESC');
    $query->execute([':customer_id'=>(int)$_SESSION['user_id']]);
    courtResponse(200, true, 'Lấy lịch đặt sân thành công.', array_map('customerBookingPublic', $query->fetchAll()));
} catch (Throwable $error) {
    invoiceError($error, null, 'Customer bookings read failed', 'Không thể tải lịch đặt sân của bạn. Vui lòng thử lại.');
}
