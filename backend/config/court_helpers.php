<?php
declare(strict_types=1);

// Tiện ích nhỏ dùng chung cho ba API sân; kết nối PDO vẫn chỉ ở database.php.
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store, private');

function courtResponse(int $status, bool $success, string $message, ?array $data = null): never
{
    http_response_code($status);
    $body = ['success' => $success, 'message' => $message];
    if ($data !== null) $body['data'] = $data;
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function courtMethod(string $method): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== $method) {
        header('Allow: ' . $method);
        courtResponse(405, false, 'Phương thức không được hỗ trợ.');
    }
}

function courtOrigin(string $url): ?string
{
    $parts = parse_url($url);
    if (!$parts || !isset($parts['scheme'], $parts['host']) || isset($parts['user']) || isset($parts['pass'])) return null;
    $scheme = strtolower($parts['scheme']);
    if (!in_array($scheme, ['http', 'https'], true)) return null;
    return $scheme . '://' . strtolower($parts['host']) . ':' . ($parts['port'] ?? ($scheme === 'https' ? 443 : 80));
}

function courtAdmin(bool $mutation = false, string $resource = 'sân'): PDO
{
    return courtRequireRoles(['admin'], $mutation, $resource);
}

// Danh sách quyền do từng API khai báo cố định, không nhận từ client.
function courtRequireRoles(array $allowedRoles, bool $mutation = false, string $resource = 'sân'): PDO
{
    $basePath = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'], 3)), '/');
    $https = !empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off';
    // Cùng tên cookie, đường dẫn và identity với login.php; không tạo kiểu phiên mới.
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    session_set_cookie_params(['lifetime' => 0, 'path' => $basePath . '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Lax']);
    if (!session_start()) throw new RuntimeException('Session unavailable.');
    $id = filter_var($_SESSION['user_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if (($_SESSION['logged_in'] ?? false) !== true || !$id) courtResponse(401, false, 'Vui lòng đăng nhập để tiếp tục.');
    if ($mutation) {
        $expected = courtOrigin(($https ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? ''));
        if (!$expected) throw new RuntimeException('Invalid server origin.');
        if (strtolower(trim($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '')) !== 'xmlhttprequest') courtResponse(403, false, 'Yêu cầu không hợp lệ. Vui lòng thử lại từ website.');
        foreach (['HTTP_ORIGIN', 'HTTP_REFERER'] as $header) {
            if (isset($_SERVER[$header]) && courtOrigin($_SERVER[$header]) !== $expected) courtResponse(403, false, 'Nguồn yêu cầu không được phép.');
        }
        if (isset($_SERVER['HTTP_SEC_FETCH_SITE']) && !in_array(strtolower($_SERVER['HTTP_SEC_FETCH_SITE']), ['same-origin', 'none'], true)) courtResponse(403, false, 'Nguồn yêu cầu không được phép.');
    }
    require_once __DIR__ . '/database.php';
    $conn->setAttribute(PDO::ATTR_EMULATE_PREPARES, false);
    $query = $conn->prepare('SELECT role, status FROM users WHERE id = :id LIMIT 1');
    $query->execute([':id' => $id]);
    $user = $query->fetch();
    if (!$user) courtResponse(401, false, 'Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại.');
    if (!in_array($user['role'], $allowedRoles, true) || $user['status'] !== 'active') courtResponse(403, false, $allowedRoles === ['admin']
        ? 'Chỉ quản trị viên đang hoạt động mới có quyền quản lý ' . $resource . '.'
        : ($allowedRoles === ['customer'] ? 'Chỉ khách hàng đang hoạt động mới có quyền sử dụng ' . $resource . '.' : 'Chỉ quản trị viên hoặc nhân viên đang hoạt động mới có quyền xem ' . $resource . '.'));
    session_write_close();
    return $conn;
}

function courtId(mixed $value): int
{
    if (!is_string($value) || !preg_match('/^[1-9][0-9]*$/D', $value)) courtResponse(400, false, 'ID sân phải là số nguyên dương.');
    $id = filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 2147483647]]);
    if (!$id) courtResponse(400, false, 'ID sân không hợp lệ.');
    return $id;
}

function courtFind(PDO $conn, int $id, bool $lock = false): array|false
{
    $query = $conn->prepare('SELECT id, court_code, court_name, court_type, price, image, description, status, created_at, updated_at FROM courts WHERE id = :id LIMIT 1' . ($lock ? ' FOR UPDATE' : ''));
    $query->execute([':id' => $id]);
    $court = $query->fetch();
    if ($court) $court['id'] = (int) $court['id'];
    return $court;
}

function courtRemoveImage(PDO $conn, ?string $image): void
{
    // Chỉ tên do create_court.php sinh ra; ảnh mặc định/đường dẫn bên ngoài luôn được giữ.
    if (!$image || !preg_match('~^backend/uploads/courts/(court_[a-f0-9]{32}\.(?:jpg|png|webp))$~D', $image, $matches)) return;
    try {
        $query = $conn->prepare('SELECT id FROM courts WHERE image = :image LIMIT 1');
        $query->execute([':image' => $image]);
        if ($query->fetch()) return;
        $directory = realpath(__DIR__ . '/../uploads/courts');
        $candidate = __DIR__ . '/../uploads/courts/' . $matches[1];
        $path = realpath($candidate);
        if (!$directory || !$path || is_link($candidate) || strcasecmp(dirname($path), $directory) !== 0 || !is_file($path)) return;
        if (!@unlink($path)) error_log('Court image cleanup: cannot remove unused upload.');
    } catch (Throwable $error) {
        // DB đã commit: lỗi dọn ảnh không được biến thành thông báo thao tác DB thất bại.
        error_log('Court image cleanup failed: ' . get_class($error));
    }
}
