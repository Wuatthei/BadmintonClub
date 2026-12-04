<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/booking_helpers.php';
courtMethod('GET');
try {
    $conn=courtRequireRoles(['admin','staff'], false, 'danh sách đặt sân');
    $query=$conn->prepare(bookingSelect().' ORDER BY b.booking_date DESC,b.start_time DESC,b.id DESC');
    $query->execute();
    courtResponse(200,true,'Lấy danh sách đặt sân thành công.',array_map('bookingPublic',$query->fetchAll()));
} catch (Throwable $error) {
    error_log('Booking list failed: '.get_class($error));
    courtResponse(500,false,'Không thể tải danh sách đặt sân. Vui lòng thử lại sau.');
}
