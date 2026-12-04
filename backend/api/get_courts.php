<?php

declare(strict_types=1);

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store, private');

function courtListResponse(int $status, bool $success, string $message, ?array $data = null): never
{
    http_response_code($status);
    $response = ['success' => $success, 'message' => $message];
    if ($data !== null) {
        $response['data'] = $data;
    }
    echo json_encode($response, JSON_UNESCAPED_UNICODE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    header('Allow: GET');
    courtListResponse(405, false, 'Phương thức không được hỗ trợ.');
}

try {
    // Giữ nguyên cơ chế PHP Session của login.php và create_court.php.
    $basePath = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/badminton-management/backend/api/get_courts.php', 3)), '/');
    $isHttps = !empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off';
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    session_set_cookie_params([
        'lifetime' => 0, 'path' => $basePath . '/', 'secure' => $isHttps,
        'httponly' => true, 'samesite' => 'Lax',
    ]);
    if (!session_start()) {
        throw new RuntimeException('Session unavailable.');
    }
    $userId = filter_var($_SESSION['user_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if (($_SESSION['logged_in'] ?? false) !== true || $userId === false) {
        courtListResponse(401, false, 'Vui lòng đăng nhập để xem danh sách sân.');
    }

    require_once __DIR__ . '/../config/database.php';
    $conn->setAttribute(PDO::ATTR_EMULATE_PREPARES, false);
    // Đọc lại quyền/trạng thái hiện tại; không tin role lưu cũ hoặc dữ liệu client.
    $statement = $conn->prepare('SELECT role, status FROM users WHERE id = :id LIMIT 1');
    $statement->execute([':id' => $userId]);
    $user = $statement->fetch();
    if (!$user) {
        courtListResponse(401, false, 'Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại.');
    }
    if ($user['role'] !== 'admin' || $user['status'] !== 'active') {
        courtListResponse(403, false, 'Chỉ quản trị viên đang hoạt động mới có quyền xem danh sách quản lý sân.');
    }
    session_write_close();

    // Lấy đúng dữ liệu đã lưu trong courts; không tạo hoặc trộn dữ liệu mẫu.
    $statement = $conn->prepare(
        'SELECT id, court_code, court_name, court_type, price, image, description, status
         FROM courts ORDER BY id DESC'
    );
    $statement->execute();
    $courts = $statement->fetchAll();
    foreach ($courts as &$court) {
        $court['id'] = (int) $court['id'];
    }
    unset($court);
    courtListResponse(200, true, 'Lấy danh sách sân thành công!', $courts);
} catch (Throwable $exception) {
    error_log('Court list failed: ' . get_class($exception));
    courtListResponse(500, false, 'Không thể tải danh sách sân. Vui lòng thử lại sau.');
}
