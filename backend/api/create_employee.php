<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/employee_helpers.php';
courtMethod('POST');
$conn = null;
try {
    $conn = courtAdmin(true, 'nhân viên');
    $input = customerInput(customerJson());
    $duplicate = customerDuplicate($conn, $input['email'], $input['phone']);
    if ($duplicate !== null) customerFail(409, $duplicate);
    $hash = password_hash($input['password'], PASSWORD_DEFAULT);
    $conn->beginTransaction();
    $query = $conn->prepare("INSERT INTO users (full_name, phone, email, password, role, status, terms_accepted)
        VALUES (:full_name, :phone, :email, :password, 'staff', :status, 0)");
    $query->execute([':full_name' => $input['full_name'], ':phone' => $input['phone'], ':email' => $input['email'], ':password' => $hash, ':status' => $input['status']]);
    $saved = employeeRead($conn, (int) $conn->lastInsertId());
    $conn->commit();
    courtResponse(201, true, 'Thêm nhân viên thành công!', $saved);
} catch (Throwable $error) {
    employeeError($error, $conn, 'Create employee failed', 'Không thể thêm nhân viên. Vui lòng thử lại sau.');
}
