<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/customer_booking_helpers.php';
courtMethod('POST');
$conn = null;
try {
    $conn = courtRequireRoles(['customer'], true, 'kiểm tra đặt sân');
    $slot = customerBookingInput(bookingReadJson(['court_id','booking_date','start_time','end_time','payment_method','note','services','promo_code']));
    $conn->beginTransaction();
    $court = customerBookingCourt($conn, $slot['court_id']);
    if (customerBookingConflict($conn, $slot)) bookingFail(409, 'Khung giờ đã được đặt. Vui lòng chọn thời gian khác.');
    $total = customerBookingPrice($court, $slot); $conn->commit();
    courtResponse(200, true, 'Tính tiền đặt sân thành công.', ['court_id'=>$slot['court_id'], 'booking_date'=>$slot['booking_date'], 'start_time'=>$slot['start_time'], 'end_time'=>$slot['end_time'], 'court_fee'=>$total, 'service_fee'=>'0.00', 'discount'=>'0.00', 'total_amount'=>$total, 'hourly_price'=>(string)$court['price'], 'rules'=>customerBookingRules()]);
} catch (Throwable $error) {
    invoiceError($error, $conn, 'Customer booking quote failed', 'Không thể tính tiền hoặc kiểm tra lịch sân. Vui lòng thử lại.');
}
