<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/booking_helpers.php';
courtMethod('GET');
try {
    $conn=courtRequireRoles(['admin','staff'], false, 'chi tiết đặt sân');$id=bookingInteger($_GET['id'] ?? null,'ID đặt sân');
    $query=$conn->prepare(bookingSelect().' WHERE b.id=:id LIMIT 1');$query->execute([':id'=>$id]);
    $booking=$query->fetch();
    if (!$booking) bookingFail(404,'Không tìm thấy lịch đặt sân.');
    courtResponse(200,true,'Lấy thông tin đặt sân thành công.',bookingPublic($booking));
} catch (Throwable $error) {
    if ($error instanceof BookingRequestException) courtResponse($error->httpStatus,false,$error->getMessage());
    error_log('Booking detail failed: '.get_class($error));courtResponse(500,false,'Không thể tải thông tin đặt sân. Vui lòng thử lại sau.');
}
