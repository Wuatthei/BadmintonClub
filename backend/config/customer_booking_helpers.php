<?php
declare(strict_types=1);
require_once __DIR__ . '/invoice_helpers.php';

function customerBookingNow(): DateTimeImmutable
{
    return new DateTimeImmutable('now', new DateTimeZone('Asia/Ho_Chi_Minh'));
}
function customerBookingRules(): array
{
    $now = customerBookingNow();
    return ['today'=>$now->format('Y-m-d'), 'now'=>$now->format(DateTimeInterface::ATOM), 'open'=>BOOKING_OPEN_TIME, 'close'=>BOOKING_CLOSE_TIME, 'cancel_before_hours'=>2, 'services_available'=>false, 'promotions_available'=>false, 'bank_info'=>null];
}
function customerBookingInput(array $input, bool $creating = false): array
{
    $courtId = bookingInteger($input['court_id'] ?? null, 'Sân');
    $date = bookingString($input, 'booking_date');
    $start = bookingString($input, 'start_time'); $end = bookingString($input, 'end_time');
    $method = $input['payment_method'] ?? ($creating ? null : 'cash');
    if (!is_string($method) || !in_array($method, ['cash','bank'], true)) bookingFail(400, 'Phương thức thanh toán không hợp lệ.');
    $note = bookingString($input, 'note', false);
    if (mb_strlen($note, 'UTF-8') > 500) bookingFail(400, 'Ghi chú không được vượt quá 500 ký tự.');
    if (isset($input['services']) && (!is_array($input['services']) || $input['services'] !== [])) bookingFail(400, 'Hiện chưa hỗ trợ đặt dịch vụ đi kèm.');
    if (bookingString($input, 'promo_code', false) !== '') bookingFail(400, 'Hiện chưa áp dụng mã khuyến mãi.');
    if (!preg_match('/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/D', $date) || $date < '1000-01-01') bookingFail(400, 'Ngày sử dụng không hợp lệ.');
    $now = customerBookingNow(); $parsed = DateTimeImmutable::createFromFormat('!Y-m-d', $date, $now->getTimezone());
    if (!$parsed || $parsed->format('Y-m-d') !== $date) bookingFail(400, 'Ngày sử dụng không hợp lệ.');
    if (!preg_match('/^(?:[01][0-9]|2[0-3]):00$/D', $start) || !preg_match('/^(?:[01][0-9]|2[0-3]):00$/D', $end) || $start >= $end || $start < BOOKING_OPEN_TIME || $end > BOOKING_CLOSE_TIME) bookingFail(400, 'Chọn khung giờ nguyên tiếng từ 06:00 đến 23:00, ít nhất 1 giờ.');
    $startAt = new DateTimeImmutable($date . ' ' . $start . ':00', $now->getTimezone());
    if ($startAt <= $now) bookingFail(400, 'Thời gian bắt đầu phải ở trong tương lai.');
    if ($creating) {
        if (($input['agree_policy'] ?? null) !== true) bookingFail(400, 'Vui lòng đồng ý với thông tin và chính sách đặt sân.');
        if (!isset($input['expected_total']) || !is_string($input['expected_total']) || !preg_match('/^[0-9]{1,10}\.[0-9]{2}$/D', $input['expected_total'])) bookingFail(400, 'Vui lòng kiểm tra lại tổng tiền trước khi xác nhận.');
    }
    return ['court_id'=>$courtId, 'booking_date'=>$date, 'start_time'=>$start . ':00', 'end_time'=>$end . ':00', 'payment_method'=>$method, 'note'=>$note, 'hours'=>(int)substr($end,0,2) - (int)substr($start,0,2)];
}
function customerBookingCourt(PDO $conn, int $id, bool $lock = false): array
{
    $query = $conn->prepare('SELECT id,court_code,court_name,court_type,price,image,description,status FROM courts WHERE id=:id LIMIT 1' . ($lock ? ' FOR UPDATE' : ''));
    $query->execute([':id'=>$id]); $court = $query->fetch();
    if (!$court) bookingFail(404, 'Không tìm thấy sân cầu lông.');
    if ($court['status'] !== 'active') bookingFail(409, 'Sân đang bảo trì hoặc ngừng hoạt động. Vui lòng chọn sân khác.');
    return $court;
}
function customerBookingConflict(PDO $conn, array $slot, bool $lock = false): array|false
{
    $query = $conn->prepare("SELECT id,customer_id,created_by,start_time,end_time,payment_method,note FROM bookings WHERE court_id=:court_id AND booking_date=:date AND status IN ('pending','confirmed','in_use','completed') AND start_time<:end_time AND end_time>:start_time ORDER BY id LIMIT 1" . ($lock ? ' FOR UPDATE' : ''));
    $query->execute([':court_id'=>$slot['court_id'], ':date'=>$slot['booking_date'], ':end_time'=>$slot['end_time'], ':start_time'=>$slot['start_time']]);
    return $query->fetch();
}
function customerBookingPrice(array $court, array $slot): string
{
    $cents = invoiceCents((string)$court['price']) * $slot['hours'];
    if ($cents > 999999999999) bookingFail(400, 'Tổng tiền vượt quá giới hạn cho phép.');
    return bookingMoney($cents);
}
function customerBookingSelect(): string
{
    return 'SELECT b.id,b.booking_code,b.customer_id,b.court_id,b.booking_date,b.start_time,b.end_time,b.court_fee,b.service_fee,b.discount,b.total_amount,b.status,b.payment_status,b.payment_method,b.note,b.created_at,b.updated_at,
        u.full_name AS customer_name,u.phone AS customer_phone,c.court_code,c.court_name,c.court_type,c.image,
        i.id AS invoice_id,i.invoice_code,i.status AS invoice_status
        FROM bookings b JOIN users u ON u.id=b.customer_id JOIN courts c ON c.id=b.court_id LEFT JOIN invoices i ON i.booking_id=b.id';
}
function customerBookingCancelReason(array $row): string
{
    if (!in_array($row['status'], ['pending','confirmed'], true)) return 'Chỉ hủy đơn chưa nhận sân.';
    if ($row['payment_status'] !== 'unpaid' || ($row['invoice_status'] ?? null) === 'paid') return 'Đơn đã thanh toán. Vui lòng liên hệ nhân viên để được hỗ trợ.';
    if ($row['service_fee'] !== '0.00' || $row['discount'] !== '0.00') return 'Đơn có phí dịch vụ hoặc giảm giá, vui lòng liên hệ nhân viên.';
    $start = new DateTimeImmutable($row['booking_date'] . ' ' . $row['start_time'], new DateTimeZone('Asia/Ho_Chi_Minh'));
    if (customerBookingNow() > $start->modify('-2 hours')) return 'Chỉ có thể hủy trước giờ chơi ít nhất 2 giờ.';
    return '';
}
function customerBookingPublic(array $row): array
{
    foreach (['id','customer_id','court_id','invoice_id'] as $field) $row[$field] = $row[$field] === null ? null : (int)$row[$field];
    $row['cancel_reason'] = customerBookingCancelReason($row); $row['can_cancel'] = $row['cancel_reason'] === '';
    return $row;
}
function customerBookingRead(PDO $conn, int $id, int $customerId): array
{
    $query = $conn->prepare(customerBookingSelect() . ' WHERE b.id=:id AND b.customer_id=:customer_id LIMIT 1');
    $query->execute([':id'=>$id, ':customer_id'=>$customerId]); $row = $query->fetch();
    if (!$row) bookingFail(404, 'Không tìm thấy đơn đặt sân của bạn.');
    return customerBookingPublic($row);
}
function customerBookingLockOwn(PDO $conn, int $id, int $customerId): array
{
    $query = $conn->prepare('SELECT id FROM bookings WHERE id=:id AND customer_id=:customer_id');
    $query->execute([':id'=>$id, ':customer_id'=>$customerId]);
    if (!$query->fetchColumn()) bookingFail(404, 'Không tìm thấy đơn đặt sân của bạn.');
    [$booking] = bookingLockForChange($conn, $id);
    if ((int)$booking['customer_id'] !== $customerId) bookingFail(404, 'Không tìm thấy đơn đặt sân của bạn.');
    return $booking;
}
function customerBookingLockAccount(PDO $conn, int $id): void
{
    $query = $conn->prepare('SELECT role,status FROM users WHERE id=:id LIMIT 1 FOR UPDATE');
    $query->execute([':id'=>$id]); $user = $query->fetch();
    if (!$user || $user['role'] !== 'customer' || $user['status'] !== 'active') bookingFail(403, 'Tài khoản khách hàng không còn hoạt động. Vui lòng đăng nhập lại.');
}
