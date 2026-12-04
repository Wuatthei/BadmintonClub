<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/employee_helpers.php';
courtMethod('GET');
$conn = null;
try {
    $conn = courtAdmin(false, 'nhân viên');
    courtResponse(200, true, 'Lấy thông tin nhân viên thành công.', employeeRead($conn, customerId($_GET['id'] ?? null)));
} catch (Throwable $error) {
    employeeError($error, $conn, 'Get employee detail failed', 'Không thể tải thông tin nhân viên. Vui lòng thử lại sau.');
}
