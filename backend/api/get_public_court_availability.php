<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/booking_helpers.php';
courtMethod('GET');
$conn = null;
try {
    $id = courtId($_GET['id'] ?? null);
    $now = new DateTimeImmutable('now', new DateTimeZone('Asia/Ho_Chi_Minh'));
    $date = $_GET['date'] ?? $now->format('Y-m-d');
    if (!is_string($date) || !preg_match('/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/D', $date) || $date < '1000-01-01') bookingFail(400, 'Ngày xem lịch sân không hợp lệ.');
    $parsed = DateTimeImmutable::createFromFormat('!Y-m-d', $date, $now->getTimezone());
    if (!$parsed || $parsed->format('Y-m-d') !== $date) bookingFail(400, 'Ngày xem lịch sân không hợp lệ.');
    require_once __DIR__ . '/../config/database.php';
    $conn->exec('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');
    $conn->beginTransaction();
    $query = $conn->prepare('SELECT status FROM courts WHERE id=:id');
    $query->execute([':id'=>$id]); $status = $query->fetchColumn();
    if ($status === false) bookingFail(404, 'Không tìm thấy sân cầu lông.');
    // Chỉ công khai khoảng giờ bận, không trả danh tính khách hay thông tin đơn.
    $query = $conn->prepare("SELECT start_time,end_time FROM bookings WHERE court_id=:court_id AND booking_date=:date AND status IN ('pending','confirmed','in_use','completed') ORDER BY start_time,end_time");
    $query->execute([':court_id'=>$id, ':date'=>$date]); $busy = $query->fetchAll();
    $conn->commit();
    courtResponse(200, true, 'Lấy khung giờ sân thành công.', ['court_id'=>$id, 'date'=>$date, 'court_status'=>$status, 'busy'=>$busy, 'rules'=>['open'=>BOOKING_OPEN_TIME, 'close'=>BOOKING_CLOSE_TIME, 'today'=>$now->format('Y-m-d'), 'now'=>$now->format(DateTimeInterface::ATOM)]]);
} catch (Throwable $error) {
    if ($conn instanceof PDO && $conn->inTransaction()) {
        try { $conn->rollBack(); } catch (Throwable $rollbackError) { error_log('Public court availability: rollback failed.'); }
    }
    if ($error instanceof BookingRequestException) courtResponse($error->httpStatus, false, $error->getMessage());
    error_log('Public court availability failed: ' . get_class($error));
    courtResponse(500, false, 'Không thể tải khung giờ sân. Vui lòng thử lại sau.');
}
