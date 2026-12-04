<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/booking_helpers.php';
courtMethod('GET');
try {
    $conn=courtRequireRoles(['admin','staff'], false, 'thông tin tạo đặt sân');
    $query=$conn->prepare("SELECT id,full_name,phone,status FROM users WHERE role='customer' AND status='active' ORDER BY full_name,id");
    $query->execute(); $customers=$query->fetchAll();
    foreach ($customers as &$customer) $customer['id']=(int)$customer['id']; unset($customer);
    $query=$conn->prepare('SELECT id,court_code,court_name,court_type,price,status FROM courts ORDER BY court_code,id');
    $query->execute(); $courts=$query->fetchAll();
    foreach ($courts as &$court) $court['id']=(int)$court['id']; unset($court);
    courtResponse(200,true,'Lấy thông tin tạo lịch thành công.',['customers'=>$customers,'courts'=>$courts,'rules'=>['open'=>BOOKING_OPEN_TIME,'close'=>BOOKING_CLOSE_TIME,'today'=>(new DateTimeImmutable('now',new DateTimeZone('Asia/Ho_Chi_Minh')))->format('Y-m-d')]]);
} catch (Throwable $error) {
    error_log('Booking form data failed: '.get_class($error));
    courtResponse(500,false,'Không thể tải danh sách sân và khách hàng. Vui lòng thử lại sau.');
}
