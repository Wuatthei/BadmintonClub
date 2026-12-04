<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/employee_helpers.php';
courtMethod('POST');
$conn = null;
try {
    $conn = courtAdmin(true, 'nhân viên');
    $input = customerJson();
    if (array_diff(array_keys($input), ['id', 'full_name', 'phone', 'email', 'original'])) customerFail(400, 'Yêu cầu có trường dữ liệu không được phép.');
    $id = customerId($input['id'] ?? null);
    $contact = customerContact($input);
    $original = $input['original'] ?? null;
    if (!$original instanceof stdClass || count((array) $original) !== 3 || array_diff(array_keys((array) $original), ['full_name', 'phone', 'email'])) customerFail(400, 'Thiếu thông tin gốc. Hãy mở lại form sửa nhân viên.');
    foreach (['full_name', 'phone', 'email'] as $field) {
        if (!isset($original->$field) || !is_string($original->$field)) customerFail(400, 'Thông tin gốc không hợp lệ. Hãy mở lại form sửa nhân viên.');
    }
    $conn->beginTransaction();
    $current = employeeLock($conn, $id);
    foreach (['full_name', 'phone', 'email'] as $field) {
        if ($current[$field] !== $original->$field) customerFail(409, 'Thông tin nhân viên đã được thay đổi. Hãy đóng và mở lại form để tải dữ liệu mới.');
    }
    $duplicate = customerDuplicate($conn, $contact['email'], $contact['phone'], $id);
    if ($duplicate !== null) customerFail(409, $duplicate);
    $query = $conn->prepare("UPDATE users SET full_name = :full_name, phone = :phone, email = :email WHERE id = :id AND role = 'staff'");
    $query->execute([':full_name' => $contact['full_name'], ':phone' => $contact['phone'], ':email' => $contact['email'], ':id' => $id]);
    $saved = employeeRead($conn, $id);
    $conn->commit();
    courtResponse(200, true, 'Cập nhật nhân viên thành công!', $saved);
} catch (Throwable $error) {
    employeeError($error, $conn, 'Update employee failed', 'Không thể cập nhật nhân viên. Vui lòng thử lại sau.');
}
