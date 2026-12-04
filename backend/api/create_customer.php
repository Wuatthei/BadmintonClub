<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/customer_helpers.php';
courtMethod('POST');
$conn = null;
try {
    $conn = courtRequireRoles(['admin','staff'], true, 'khách hàng');
    if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json') customerFail(415, 'Vui lòng gửi dữ liệu JSON.');
    if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 8192) customerFail(413, 'Dữ liệu khách hàng quá lớn.');
    $body = file_get_contents('php://input');
    if ($body === false || strlen($body) > 8192) customerFail(413, 'Dữ liệu khách hàng quá lớn.');
    try { $object = json_decode($body, false, 32, JSON_THROW_ON_ERROR); }
    catch (JsonException $error) { customerFail(400, 'Dữ liệu JSON không hợp lệ.'); }
    if (!$object instanceof stdClass) customerFail(400, 'Dữ liệu khách hàng phải là một đối tượng JSON.');
    $input = customerInput((array) $object);
    $duplicate = customerDuplicate($conn, $input['email'], $input['phone']);
    if ($duplicate !== null) customerFail(409, $duplicate);
    $hash = password_hash($input['password'], PASSWORD_DEFAULT);
    $conn->beginTransaction();
    // Quyền cố định customer. Không nhận ngày tạo, ID hay quyền từ trình duyệt.
    // Admin/Staff tạo thay khách không có nghĩa khách đã chấp nhận điều khoản.
    $query = $conn->prepare("INSERT INTO users (full_name, phone, email, password, role, status, terms_accepted)
        VALUES (:full_name, :phone, :email, :password, 'customer', :status, 0)");
    $query->execute([
        ':full_name' => $input['full_name'], ':phone' => $input['phone'], ':email' => $input['email'],
        ':password' => $hash, ':status' => $input['status'],
    ]);
    $id = (int) $conn->lastInsertId();
    $query = $conn->prepare(customerSelect() . " WHERE u.role = 'customer' AND u.id = :id");
    $query->execute([':id' => $id]);
    $saved = $query->fetch();
    if (!$saved) throw new RuntimeException('Created customer unavailable.');
    $result = customerPublic($saved);
    $conn->commit();
    courtResponse(201, true, 'Thêm khách hàng thành công!', $result);
} catch (Throwable $error) {
    if ($conn instanceof PDO && $conn->inTransaction()) {
        try { $conn->rollBack(); } catch (Throwable $rollbackError) { error_log('Create customer: rollback failed.'); }
    }
    if ($error instanceof CustomerRequestException) courtResponse($error->httpStatus, false, $error->getMessage());
    if ($error instanceof PDOException && ($error->errorInfo[1] ?? null) === 1062) courtResponse(409, false, 'Email hoặc số điện thoại này đã được sử dụng.');
    error_log('Create customer failed: ' . get_class($error));
    courtResponse(500, false, 'Không thể thêm khách hàng. Vui lòng thử lại sau.');
}
