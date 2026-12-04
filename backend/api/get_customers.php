<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/customer_helpers.php';
courtMethod('GET');
try {
    $conn = courtRequireRoles(['admin','staff'], false, 'khách hàng');
    $query = $conn->prepare(customerSelect() . " WHERE u.role = 'customer' ORDER BY u.id DESC");
    $query->execute();
    courtResponse(200, true, 'Lấy danh sách khách hàng thành công.', array_map('customerPublic', $query->fetchAll()));
} catch (Throwable $error) {
    error_log('Get customers failed: ' . get_class($error));
    courtResponse(500, false, 'Không thể tải danh sách khách hàng. Vui lòng thử lại sau.');
}
