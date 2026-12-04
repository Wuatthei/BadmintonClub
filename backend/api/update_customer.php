<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/customer_helpers.php';
courtMethod('POST');
$conn = null;
try {
    $conn = courtRequireRoles(['admin','staff'], true, 'khách hàng');
    $input = customerJson();
    if (array_diff(array_keys($input), ['id', 'full_name', 'phone', 'email', 'original'])) customerFail(400, 'Yêu cầu có trường dữ liệu không được phép.');
    $id = customerId($input['id'] ?? null);
    $contact = customerContact($input);
    $original = $input['original'] ?? null;
    if (!$original instanceof stdClass || count((array) $original) !== 3 || array_diff(array_keys((array) $original), ['full_name', 'phone', 'email'])) customerFail(400, 'Thiếu thông tin gốc. Hãy mở lại form sửa khách hàng.');
    foreach (['full_name', 'phone', 'email'] as $field) {
        if (!isset($original->$field) || !is_string($original->$field)) customerFail(400, 'Thông tin gốc không hợp lệ. Hãy mở lại form sửa khách hàng.');
    }
    $conn->beginTransaction();
    $current = customerLock($conn, $id);
    foreach (['full_name', 'phone', 'email'] as $field) {
        if ($current[$field] !== $original->$field) customerFail(409, 'Thông tin khách hàng đã được thay đổi. Hãy đóng và mở lại form để tải dữ liệu mới.');
    }
    $duplicate = customerDuplicate($conn, $contact['email'], $contact['phone'], $id);
    if ($duplicate !== null) customerFail(409, $duplicate);
    // Chỉ sửa thông tin liên hệ; giữ nguyên mật khẩu, role, status và ngày đăng ký.
    $query = $conn->prepare("UPDATE users SET full_name = :full_name, phone = :phone, email = :email WHERE id = :id AND role = 'customer'");
    $query->execute([':full_name' => $contact['full_name'], ':phone' => $contact['phone'], ':email' => $contact['email'], ':id' => $id]);
    $saved = customerRead($conn, $id);
    $conn->commit();
    courtResponse(200, true, 'Cập nhật khách hàng thành công!', $saved);
} catch (Throwable $error) {
    if ($conn instanceof PDO && $conn->inTransaction()) {
        try { $conn->rollBack(); } catch (Throwable $rollbackError) { error_log('Update customer: rollback failed.'); }
    }
    if ($error instanceof CustomerRequestException) courtResponse($error->httpStatus, false, $error->getMessage());
    if ($error instanceof PDOException && ($error->errorInfo[1] ?? null) === 1062) courtResponse(409, false, 'Email hoặc số điện thoại này đã được sử dụng.');
    if ($error instanceof PDOException && in_array($error->errorInfo[1] ?? null, [1205, 1213], true)) courtResponse(409, false, 'Khách hàng đang được cập nhật. Hãy tải lại thông tin trước khi thử lại.');
    error_log('Update customer failed: ' . get_class($error));
    courtResponse(500, false, 'Không thể cập nhật khách hàng. Vui lòng thử lại sau.');
}
