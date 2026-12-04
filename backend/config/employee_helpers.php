<?php
declare(strict_types=1);
// Dùng lại phân quyền Session/CSRF và validation tài khoản đã có; SQL nhân viên luôn role=staff.
require_once __DIR__ . '/customer_helpers.php';

function employeeSelect(): string
{
    return 'SELECT id, full_name, phone, email, role, status, created_at FROM users';
}

function employeePublic(array $row): array
{
    return ['id' => (int) $row['id'], 'full_name' => $row['full_name'], 'phone' => $row['phone'],
        'email' => $row['email'], 'role' => $row['role'], 'status' => $row['status'], 'created_at' => $row['created_at']];
}

function employeeRead(PDO $conn, int $id): array
{
    $query = $conn->prepare(employeeSelect() . " WHERE id = :id AND role = 'staff' LIMIT 1");
    $query->execute([':id' => $id]);
    $row = $query->fetch();
    if (!$row) customerFail(404, 'Không tìm thấy nhân viên.');
    return employeePublic($row);
}

function employeeLock(PDO $conn, int $id): array
{
    $query = $conn->prepare(employeeSelect() . " WHERE id = :id AND role = 'staff' LIMIT 1 FOR UPDATE");
    $query->execute([':id' => $id]);
    $row = $query->fetch();
    if (!$row) customerFail(404, 'Không tìm thấy nhân viên.');
    return $row;
}

function employeeError(Throwable $error, ?PDO $conn, string $action, string $message): never
{
    if ($conn instanceof PDO && $conn->inTransaction()) {
        try { $conn->rollBack(); } catch (Throwable $rollbackError) { error_log('Employee: rollback failed.'); }
    }
    if ($error instanceof CustomerRequestException) courtResponse($error->httpStatus, false, str_replace('khách hàng', 'nhân viên', $error->getMessage()));
    if ($error instanceof PDOException && ($error->errorInfo[1] ?? null) === 1062) courtResponse(409, false, 'Email hoặc số điện thoại này đã được sử dụng.');
    if ($error instanceof PDOException && in_array($error->errorInfo[1] ?? null, [1205, 1213], true)) courtResponse(409, false, 'Nhân viên đang được cập nhật. Hãy tải lại thông tin trước khi thử lại.');
    error_log($action . ': ' . get_class($error));
    courtResponse(500, false, $message);
}
