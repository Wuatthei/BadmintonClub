<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/customer_helpers.php';
courtMethod('POST');
$conn = null;
try {
    $conn = courtRequireRoles(['admin','staff'], true, 'khách hàng');
    $input = customerJson();
    if (array_diff(array_keys($input), ['id'])) customerFail(400, 'Yêu cầu chỉ được chứa ID khách hàng.');
    $id = customerId($input['id'] ?? null);
    $conn->beginTransaction();
    $current = customerLock($conn, $id);
    if (!in_array($current['status'], ['active', 'inactive'], true)) customerFail(409, 'Tài khoản khách hàng đang bị khóa, không thể thay đổi bằng thao tác ngừng hoạt động.');
    if ($current['status'] === 'active') {
        $query = $conn->prepare("UPDATE users SET status = 'inactive' WHERE id = :id AND role = 'customer' AND status = 'active'");
        $query->execute([':id' => $id]);
    }
    $saved = customerRead($conn, $id);
    $conn->commit();
    // Gửi lặp vẫn inactive, không đảo trạng thái hoặc xóa lịch sử.
    courtResponse(200, true, 'Tài khoản khách hàng đã ngừng hoạt động.', $saved);
} catch (Throwable $error) {
    if ($conn instanceof PDO && $conn->inTransaction()) {
        try { $conn->rollBack(); } catch (Throwable $rollbackError) { error_log('Deactivate customer: rollback failed.'); }
    }
    if ($error instanceof CustomerRequestException) courtResponse($error->httpStatus, false, $error->getMessage());
    if ($error instanceof PDOException && in_array($error->errorInfo[1] ?? null, [1205, 1213], true)) courtResponse(409, false, 'Khách hàng đang được cập nhật. Hãy tải lại thông tin trước khi thử lại.');
    error_log('Deactivate customer failed: ' . get_class($error));
    courtResponse(500, false, 'Không thể ngừng hoạt động khách hàng. Vui lòng thử lại sau.');
}
