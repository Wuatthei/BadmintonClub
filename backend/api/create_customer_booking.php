<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/customer_booking_helpers.php';
courtMethod('POST');
$conn = null;
try {
    $conn = courtRequireRoles(['customer'], true, 'đặt sân'); $customerId = (int)$_SESSION['user_id'];
    $input = bookingReadJson(['court_id','booking_date','start_time','end_time','payment_method','note','services','promo_code','expected_total','agree_policy']);
    $slot = customerBookingInput($input, true); invoiceRequireStorage($conn);
    $conn->beginTransaction();
    // Cùng khóa sân trước với create_booking.php để chống trùng giữa mọi vai trò.
    $court = customerBookingCourt($conn, $slot['court_id'], true);
    customerBookingLockAccount($conn, $customerId);
    $conflict = customerBookingConflict($conn, $slot, true);
    if ($conflict) {
        $same = (int)$conflict['customer_id'] === $customerId && (int)$conflict['created_by'] === $customerId && $conflict['start_time'] === $slot['start_time'] && $conflict['end_time'] === $slot['end_time'] && $conflict['payment_method'] === $slot['payment_method'] && ($conflict['note'] ?? '') === $slot['note'];
        if (!$same) bookingFail(409, 'Khung giờ đã được đặt. Vui lòng chọn thời gian khác.');
        invoiceEnsureForBooking($conn, (int)$conflict['id'], $customerId);
        $saved = customerBookingRead($conn, (int)$conflict['id'], $customerId); $conn->commit();
        courtResponse(200, true, 'Bạn đã đặt khung giờ này trước đó.', $saved);
    }
    $total = customerBookingPrice($court, $slot);
    if ($input['expected_total'] !== $total) bookingFail(409, 'Giá sân vừa thay đổi. Vui lòng kiểm tra tổng tiền mới trước khi xác nhận.');
    $start = new DateTimeImmutable($slot['booking_date'] . ' ' . $slot['start_time'], customerBookingNow()->getTimezone());
    if ($start <= customerBookingNow()) bookingFail(400, 'Thời gian bắt đầu phải ở trong tương lai.');
    $code = 'DS' . $start->format('ymd') . strtoupper(bin2hex(random_bytes(6)));
    $query = $conn->prepare("INSERT INTO bookings (booking_code,customer_id,court_id,booking_date,start_time,end_time,court_fee,service_fee,discount,total_amount,status,payment_status,payment_method,note,created_by) VALUES (:code,:customer_id,:court_id,:date,:start,:end,:fee,0.00,0.00,:total,'confirmed','unpaid',:method,:note,:creator)");
    $query->execute([':code'=>$code, ':customer_id'=>$customerId, ':court_id'=>$slot['court_id'], ':date'=>$slot['booking_date'], ':start'=>$slot['start_time'], ':end'=>$slot['end_time'], ':fee'=>$total, ':total'=>$total, ':method'=>$slot['payment_method'], ':note'=>$slot['note'] === '' ? null : $slot['note'], ':creator'=>$customerId]);
    $id = (int)$conn->lastInsertId();
    invoiceEnsureForBooking($conn, $id, $customerId);
    $saved = customerBookingRead($conn, $id, $customerId); $conn->commit();
    courtResponse(201, true, 'Đặt sân thành công. Đơn đã được xác nhận và lập hóa đơn.', $saved);
} catch (Throwable $error) {
    invoiceError($error, $conn, 'Customer booking create failed', 'Không thể đặt sân. Vui lòng kiểm tra Lịch đặt sân của tôi trước khi thử lại.');
}
