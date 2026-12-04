<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/court_helpers.php';
courtMethod('GET');
try {
    $conn = courtAdmin();
    $id = courtId($_GET['id'] ?? null);
    $court = courtFind($conn, $id);
    if (!$court) courtResponse(404, false, 'Không tìm thấy sân cầu lông.');
    courtResponse(200, true, 'Lấy thông tin sân thành công.', $court);
} catch (Throwable $error) {
    error_log('Court detail failed: ' . get_class($error));
    courtResponse(500, false, 'Không thể tải thông tin sân. Vui lòng thử lại sau.');
}
