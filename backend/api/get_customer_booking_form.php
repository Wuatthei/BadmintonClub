<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/customer_booking_helpers.php';
courtMethod('GET');
try {
    $conn = courtRequireRoles(['customer'], false, 'đặt sân');
    $query = $conn->prepare('SELECT id,full_name,phone,email FROM users WHERE id=:id');
    $query->execute([':id'=>(int)$_SESSION['user_id']]); $customer = $query->fetch();
    if (!$customer) bookingFail(401, 'Vui lòng đăng nhập lại.');
    $customer['id'] = (int)$customer['id'];
    $courts = $conn->query("SELECT id,court_code,court_name,court_type,price,image,description,status FROM courts WHERE status='active' ORDER BY court_name,id")->fetchAll();
    foreach ($courts as &$court) $court['id'] = (int)$court['id']; unset($court);
    courtResponse(200, true, 'Lấy thông tin đặt sân thành công.', ['customer'=>$customer, 'courts'=>$courts, 'rules'=>customerBookingRules()]);
} catch (Throwable $error) {
    invoiceError($error, null, 'Customer booking form failed', 'Không thể tải thông tin đặt sân. Vui lòng thử lại.');
}
