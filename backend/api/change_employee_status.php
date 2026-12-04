<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/employee_helpers.php';
courtMethod('POST');
$conn = null;
try {
    $conn = courtAdmin(true, 'nhân viên');
    $input = customerJson();
    if (array_diff(array_keys($input), ['id', 'status', 'expected_status'])) customerFail(400, 'Yêu cầu có trường dữ liệu không được phép.');
    $id = customerId($input['id'] ?? null);
    foreach (['status', 'expected_status'] as $field) {
        if (!isset($input[$field]) || !is_string($input[$field]) || !in_array($input[$field], ['active', 'inactive'], true)) customerFail(400, 'Trạng thái phải là active hoặc inactive.');
    }
    $conn->beginTransaction();
    $current = employeeLock($conn, $id);
    if (!in_array($current['status'], ['active', 'inactive'], true)) customerFail(409, 'Tài khoản nhân viên đang bị khóa, không thể thay đổi bằng thao tác này.');
    if ($current['status'] !== $input['status']) {
        if ($current['status'] !== $input['expected_status']) customerFail(409, 'Trạng thái nhân viên đã thay đổi. Hãy mở lại hộp xác nhận.');
        $query = $conn->prepare("UPDATE users SET status = :status WHERE id = :id AND role = 'staff'");
        $query->execute([':status' => $input['status'], ':id' => $id]);
    }
    $saved = employeeRead($conn, $id);
    $conn->commit();
    courtResponse(200, true, $saved['status'] === 'active' ? 'Đã kích hoạt tài khoản nhân viên.' : 'Đã ngừng hoạt động nhân viên.', $saved);
} catch (Throwable $error) {
    employeeError($error, $conn, 'Change employee status failed', 'Không thể cập nhật trạng thái nhân viên. Vui lòng thử lại sau.');
}
