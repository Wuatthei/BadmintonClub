<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/booking_helpers.php';
courtMethod('DELETE');
$conn=null;
try {
    $conn=courtRequireRoles(['admin','staff'], true, 'xóa đặt sân');$id=bookingInteger($_GET['id'] ?? null,'ID đặt sân');
    [$booking,$courts]=bookingLockForChange($conn,$id);
    bookingAssertMutable($booking,true);
    bookingAssertNoRelations($conn,$booking);
    $query=$conn->prepare('DELETE FROM bookings WHERE id=:id');$query->execute([':id'=>$id]);
    $conn->commit();
    courtResponse(200,true,'Xóa lịch đặt sân thành công!',['id'=>$id,'booking_code'=>$booking['booking_code']]);
} catch (Throwable $error) {
    if ($conn instanceof PDO && $conn->inTransaction()) {try {$conn->rollBack();} catch(Throwable $rollbackError) {error_log('Delete booking: rollback failed.');}}
    if ($error instanceof BookingRequestException) courtResponse($error->httpStatus,false,$error->getMessage());
    if ($error instanceof PDOException && in_array($error->errorInfo[1] ?? null,[1205,1213,1451,1452],true)) courtResponse(409,false,'Đơn đang có dữ liệu liên quan hoặc xung đột, không thể xóa.');
    error_log('Delete booking failed: '.get_class($error));courtResponse(500,false,'Không thể xóa lịch đặt sân. Vui lòng thử lại sau.');
}
