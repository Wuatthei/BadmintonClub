<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/dashboard_helpers.php';
courtMethod('GET');
$conn = null;
try {
    $conn = courtAdmin(false, 'tổng quan');
    $now = new DateTimeImmutable('now', new DateTimeZone('Asia/Ho_Chi_Minh'));
    courtResponse(200, true, 'Lấy dữ liệu tổng quan thành công.', dashboardSnapshot($conn, $now));
} catch (Throwable $error) {
    invoiceError($error, $conn, 'Admin dashboard failed', 'Không thể tải dữ liệu tổng quan. Vui lòng thử lại.');
}
