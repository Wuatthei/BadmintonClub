<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/booking_helpers.php';
courtMethod('GET');
$conn = null;
try {
    $conn = courtRequireRoles(['admin','staff'], false, 'lịch đặt sân');
    $now = new DateTimeImmutable('now', new DateTimeZone('Asia/Ho_Chi_Minh'));
    $date = $_GET['date'] ?? $now->format('Y-m-d');
    if (!is_string($date) || !preg_match('/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/D', $date) || $date < '1000-01-01') bookingFail(400, 'Ngày xem lịch không hợp lệ.');
    $parsed = DateTimeImmutable::createFromFormat('!Y-m-d', $date, $now->getTimezone());
    if (!$parsed || $parsed->format('Y-m-d') !== $date) bookingFail(400, 'Ngày xem lịch không hợp lệ.');
    // Hai SELECT trong cùng snapshot; lấy cả sân chưa có lịch và sân không hoạt động.
    $conn->exec('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');
    $conn->beginTransaction();
    $query = $conn->prepare('SELECT id,court_code,court_name,court_type,price,status FROM courts ORDER BY court_code,id');
    $query->execute();
    $courts = $query->fetchAll();
    foreach ($courts as &$court) $court['id'] = (int) $court['id'];
    unset($court);
    $query = $conn->prepare(bookingSelect() . " WHERE b.booking_date = :date AND b.status <> 'cancelled' ORDER BY b.court_id,b.start_time,b.end_time,b.id");
    $query->execute([':date' => $date]);
    $bookings = array_map('bookingPublic', $query->fetchAll());
    $conn->commit();
    courtResponse(200, true, 'Lấy lịch đặt sân thành công.', [
        'date' => $date, 'courts' => $courts, 'bookings' => $bookings,
        'rules' => ['open' => BOOKING_OPEN_TIME, 'close' => BOOKING_CLOSE_TIME, 'today' => $now->format('Y-m-d'), 'now' => $now->format(DateTimeInterface::ATOM)],
    ]);
} catch (Throwable $error) {
    if ($conn instanceof PDO && $conn->inTransaction()) {
        try { $conn->rollBack(); } catch (Throwable $rollbackError) { error_log('Booking calendar: rollback failed.'); }
    }
    if ($error instanceof BookingRequestException) courtResponse($error->httpStatus, false, $error->getMessage());
    error_log('Booking calendar failed: ' . get_class($error));
    courtResponse(500, false, 'Không thể tải lịch đặt sân. Vui lòng thử lại sau.');
}
