<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/customer_helpers.php';
courtMethod('GET');
try {
    $conn = courtRequireRoles(['admin','staff'], false, 'khách hàng');
    $id = customerId($_GET['id'] ?? null);
    courtResponse(200, true, 'Lấy thông tin khách hàng thành công.', customerRead($conn, $id));
} catch (Throwable $error) {
    if ($error instanceof CustomerRequestException) courtResponse($error->httpStatus, false, $error->getMessage());
    error_log('Get customer detail failed: ' . get_class($error));
    courtResponse(500, false, 'Không thể tải thông tin khách hàng. Vui lòng thử lại sau.');
}
