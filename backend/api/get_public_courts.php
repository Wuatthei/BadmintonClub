<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/court_helpers.php';
courtMethod('GET');
try {
    // Danh mục công khai chỉ đọc; không mở quyền API quản lý sân.
    require_once __DIR__ . '/../config/database.php';
    $query = $conn->prepare('SELECT id,court_code,court_name,court_type,price,image,description,status FROM courts ORDER BY court_name,id');
    $query->execute(); $courts = $query->fetchAll();
    foreach ($courts as &$court) $court['id'] = (int)$court['id'];
    unset($court);
    courtResponse(200, true, 'Lấy danh sách sân thành công.', $courts);
} catch (Throwable $error) {
    error_log('Public court list failed: ' . get_class($error));
    courtResponse(500, false, 'Không thể tải danh sách sân. Vui lòng thử lại sau.');
}
