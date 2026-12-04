<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/employee_helpers.php';
courtMethod('GET');
$conn = null;
try {
    $conn = courtAdmin(false, 'nhân viên');
    $query = $conn->prepare(employeeSelect() . " WHERE role = 'staff' ORDER BY id DESC");
    $query->execute();
    courtResponse(200, true, 'Lấy danh sách nhân viên thành công.', array_map('employeePublic', $query->fetchAll()));
} catch (Throwable $error) {
    employeeError($error, $conn, 'Get employees failed', 'Không thể tải danh sách nhân viên. Vui lòng thử lại sau.');
}
