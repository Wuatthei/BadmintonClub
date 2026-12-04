<?php
declare(strict_types=1);
require_once __DIR__ . '/invoice_helpers.php';

function workflowNow(): DateTimeImmutable
{
    return new DateTimeImmutable('now', new DateTimeZone('Asia/Ho_Chi_Minh'));
}

function workflowCheckInReason(array $booking, string $courtStatus, bool $busy, DateTimeImmutable $now): string
{
    if ($booking['status'] !== 'confirmed') return 'Chỉ nhận sân cho đơn đã xác nhận.';
    $today = $now->format('Y-m-d');
    if ($booking['booking_date'] > $today) return 'Chưa đến ngày sử dụng sân.';
    if ($booking['booking_date'] < $today) return 'Đơn đã qua ngày sử dụng.';
    $end = new DateTimeImmutable($booking['booking_date'] . ' ' . $booking['end_time'], $now->getTimezone());
    if ($now >= $end) return 'Đã hết khung giờ đặt sân.';
    if ($courtStatus !== 'active') return 'Sân đang bảo trì hoặc ngừng hoạt động.';
    if ($busy) return 'Sân đang có khách sử dụng. Vui lòng trả sân cho lượt trước.';
    return '';
}

function workflowReadBooking(PDO $conn, int $id): array
{
    $query = $conn->prepare(bookingSelect() . ' WHERE b.id=:id LIMIT 1');
    $query->execute([':id'=>$id]); $row = $query->fetch();
    if (!$row) bookingFail(404, 'Không tìm thấy đơn đặt sân.');
    return bookingPublic($row);
}
