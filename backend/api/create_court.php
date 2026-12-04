<?php

declare(strict_types=1);

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store, private');

function courtResponse(int $status, bool $success, string $message, ?array $data = null): never
{
    http_response_code($status);
    $response = ['success' => $success, 'message' => $message];
    if ($data !== null) {
        $response['data'] = $data;
    }
    echo json_encode($response, JSON_UNESCAPED_UNICODE);
    exit;
}

function courtOrigin(string $url): ?string
{
    $parts = parse_url($url);
    if ($parts === false || !isset($parts['scheme'], $parts['host']) || isset($parts['user']) || isset($parts['pass'])) {
        return null;
    }
    $scheme = strtolower($parts['scheme']);
    if (!in_array($scheme, ['http', 'https'], true)) {
        return null;
    }
    return $scheme . '://' . strtolower($parts['host']) . ':' . ($parts['port'] ?? ($scheme === 'https' ? 443 : 80));
}

function courtInput(string $key, bool $required = false): string
{
    $value = $_POST[$key] ?? '';
    if (!is_string($value) || !mb_check_encoding($value, 'UTF-8') || str_contains($value, "\0")) {
        courtResponse(400, false, 'Dữ liệu ' . $key . ' không hợp lệ.');
    }
    $value = preg_replace('/^\s+|\s+$/u', '', $value);
    if ($required && $value === '') {
        courtResponse(400, false, 'Vui lòng nhập đầy đủ mã sân, tên sân, loại sân và đơn giá.');
    }
    return $value;
}

function courtIniBytes(string $value): int
{
    $value = trim($value);
    $unit = strtolower(substr($value, -1));
    $multiplier = match ($unit) { 'g' => 1073741824, 'm' => 1048576, 'k' => 1024, default => 1 };
    return (int) ((float) $value * $multiplier);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    courtResponse(405, false, 'Phương thức không được hỗ trợ.');
}

$conn = null;
$uploadedPath = null;
$committed = false;

try {
    // Dùng đúng cookie và các khóa PHP Session của login.php.
    $basePath = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/badminton-management/backend/api/create_court.php', 3)), '/');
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
        courtResponse(401, false, 'Vui lòng đăng nhập để tiếp tục.');
    }

    // Giữ chính sách chống CSRF cùng origin như logout; không mở CORS.
    $expectedOrigin = courtOrigin(($isHttps ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? ''));
    if ($expectedOrigin === null) {
        throw new RuntimeException('Invalid server origin.');
    }
    if (strtolower(trim($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '')) !== 'xmlhttprequest') {
        courtResponse(403, false, 'Yêu cầu thêm sân không hợp lệ. Vui lòng thử lại từ website.');
    }
    foreach (['HTTP_ORIGIN', 'HTTP_REFERER'] as $header) {
        if (isset($_SERVER[$header]) && courtOrigin($_SERVER[$header]) !== $expectedOrigin) {
            courtResponse(403, false, 'Nguồn yêu cầu thêm sân không được phép.');
        }
    }
    if (isset($_SERVER['HTTP_SEC_FETCH_SITE']) && !in_array(strtolower($_SERVER['HTTP_SEC_FETCH_SITE']), ['same-origin', 'none'], true)) {
        courtResponse(403, false, 'Nguồn yêu cầu thêm sân không được phép.');
    }

    require_once __DIR__ . '/../config/database.php';
    $conn->setAttribute(PDO::ATTR_EMULATE_PREPARES, false);
    $statement = $conn->prepare('SELECT role, status FROM users WHERE id = :id LIMIT 1');
    $statement->execute([':id' => $userId]);
    $user = $statement->fetch();
    if (!$user) {
        courtResponse(401, false, 'Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại.');
    }
    if ($user['role'] !== 'admin' || $user['status'] !== 'active') {
        courtResponse(403, false, 'Chỉ quản trị viên đang hoạt động mới có quyền thêm sân.');
    }
    session_write_close();

    $contentType = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]));
    if ($contentType !== 'multipart/form-data') {
        courtResponse(415, false, 'Vui lòng gửi dữ liệu bằng multipart/form-data.');
    }
    $requestSize = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
    $postLimit = courtIniBytes((string) ini_get('post_max_size'));
    // Bắt cả trường hợp PHP bỏ rỗng $_POST/$_FILES do vượt post_max_size.
    if (($postLimit > 0 && $requestSize > $postLimit) || $requestSize > 6 * 1024 * 1024) {
        courtResponse(413, false, 'Request quá lớn. Hình ảnh tối đa 5 MB.');
    }
    if (!preg_match('/;\s*boundary=(?:"[^"]+"|[^;\s]+)/i', $_SERVER['CONTENT_TYPE'] ?? '')) {
        courtResponse(400, false, 'Dữ liệu multipart/form-data thiếu boundary hợp lệ.');
    }

    $courtCode = mb_strtoupper(courtInput('court_code', true), 'UTF-8');
    $courtName = courtInput('court_name', true);
    $courtType = courtInput('court_type', true);
    $priceInput = courtInput('price', true);
    $description = courtInput('description');
    $status = array_key_exists('status', $_POST) ? courtInput('status') : 'active';
    if (mb_strlen($courtCode, 'UTF-8') > 20) {
        courtResponse(400, false, 'Mã sân không được vượt quá 20 ký tự.');
    }
    if (mb_strlen($courtName, 'UTF-8') > 100) {
        courtResponse(400, false, 'Tên sân không được vượt quá 100 ký tự.');
    }
    if (!in_array($courtType, ['standard', 'premium'], true)) {
        courtResponse(400, false, 'Loại sân không hợp lệ.');
    }
    if (!in_array($status, ['active', 'maintenance', 'inactive'], true)) {
        courtResponse(400, false, 'Trạng thái sân không hợp lệ.');
    }
    // Xử lý tiền bằng chuỗi thập phân để không làm tròn qua số thực.
    if (!preg_match('/^[0-9]+(?:\.[0-9]{1,2})?$/D', $priceInput)) {
        courtResponse(400, false, 'Đơn giá phải là số không âm, tối đa hai chữ số thập phân.');
    }
    $priceParts = explode('.', $priceInput, 2);
    $integerPart = ltrim($priceParts[0], '0');
    $integerPart = $integerPart === '' ? '0' : $integerPart;
    if (strlen($integerPart) > 10) {
        courtResponse(400, false, 'Đơn giá không được vượt quá 9999999999.99 VNĐ.');
    }
    $price = $integerPart . '.' . str_pad($priceParts[1] ?? '', 2, '0');
    if (strlen($description) > 65535) {
        courtResponse(400, false, 'Mô tả không được vượt quá 65535 byte UTF-8.');
    }

    $statement = $conn->prepare('SELECT id FROM courts WHERE court_code = :court_code LIMIT 1');
    $statement->execute([':court_code' => $courtCode]);
    if ($statement->fetch()) {
        courtResponse(409, false, 'Mã sân đã tồn tại.');
    }

    $relativeImage = null;
    if (isset($_FILES['image'])) {
        $image = $_FILES['image'];
        if (!is_array($image) || !isset($image['error']) || !is_int($image['error'])) {
            courtResponse(400, false, 'Dữ liệu upload hình ảnh không hợp lệ.');
        }
        if (in_array($image['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)) {
            courtResponse(413, false, 'Hình ảnh không được vượt quá 5 MB hoặc giới hạn upload của máy chủ.');
        }
        if (in_array($image['error'], [UPLOAD_ERR_NO_TMP_DIR, UPLOAD_ERR_CANT_WRITE, UPLOAD_ERR_EXTENSION], true)) {
            throw new RuntimeException('Upload service unavailable.');
        }
        if ($image['error'] !== UPLOAD_ERR_NO_FILE) {
            if ($image['error'] !== UPLOAD_ERR_OK) {
                courtResponse(400, false, 'Không thể upload hình ảnh. Vui lòng chọn lại file.');
            }
            if (!isset($image['tmp_name'], $image['name']) || !is_string($image['tmp_name']) || !is_string($image['name']) || !is_uploaded_file($image['tmp_name'])) {
                courtResponse(400, false, 'File upload không hợp lệ.');
            }
            $imageSize = filesize($image['tmp_name']);
            if ($imageSize === false || $imageSize === 0) {
                courtResponse(415, false, 'Nội dung hình ảnh không hợp lệ.');
            }
            if ($imageSize > 5 * 1024 * 1024) {
                courtResponse(413, false, 'Hình ảnh không được vượt quá 5 MB.');
            }
            $extension = strtolower(pathinfo($image['name'], PATHINFO_EXTENSION));
            $allowed = ['image/jpeg' => ['jpg', 'jpeg'], 'image/png' => ['png'], 'image/webp' => ['webp']];
            $mime = (new finfo(FILEINFO_MIME_TYPE))->file($image['tmp_name']);
            $imageInfo = @getimagesize($image['tmp_name']);
            if (!isset($allowed[$mime]) || !in_array($extension, $allowed[$mime], true) || $imageInfo === false || ($imageInfo['mime'] ?? '') !== $mime || $imageInfo[0] < 1 || $imageInfo[1] < 1) {
                courtResponse(415, false, 'Chỉ chấp nhận hình ảnh JPG, JPEG, PNG hoặc WEBP có nội dung hợp lệ.');
            }
            $directory = __DIR__ . '/../uploads/courts';
            if (!is_dir($directory) && !mkdir($directory, 0755, true) && !is_dir($directory)) {
                throw new RuntimeException('Upload directory unavailable.');
            }
            $fileName = 'court_' . bin2hex(random_bytes(16)) . '.' . $allowed[$mime][0];
            $uploadedPath = $directory . '/' . $fileName;
            if (!move_uploaded_file($image['tmp_name'], $uploadedPath)) {
                throw new RuntimeException('Cannot save uploaded image.');
            }
            $relativeImage = 'backend/uploads/courts/' . $fileName;
        }
    }

    // Transaction giữ INSERT và dữ liệu trả về nhất quán; UNIQUE xử lý cả tranh chấp.
    $conn->beginTransaction();
    $statement = $conn->prepare(
        'INSERT INTO courts (court_code, court_name, court_type, price, image, description, status)
         VALUES (:court_code, :court_name, :court_type, :price, :image, :description, :status)'
    );
    $statement->execute([
        ':court_code' => $courtCode, ':court_name' => $courtName, ':court_type' => $courtType,
        ':price' => $price, ':image' => $relativeImage,
        ':description' => $description === '' ? null : $description, ':status' => $status,
    ]);
    $courtId = (int) $conn->lastInsertId();
    $statement = $conn->prepare('SELECT id, court_code, court_name, court_type, price, image, description, status FROM courts WHERE id = :id');
    $statement->execute([':id' => $courtId]);
    $court = $statement->fetch();
    if (!$court) {
        throw new RuntimeException('Created court unavailable.');
    }
    $court['id'] = (int) $court['id'];
    $conn->commit();
    $committed = true;
    courtResponse(201, true, 'Thêm sân cầu lông thành công!', $court);
} catch (Throwable $exception) {
    if ($conn instanceof PDO && $conn->inTransaction()) {
        try {
            $conn->rollBack();
        } catch (Throwable $rollbackError) {
            error_log('Create court: rollback failed.');
        }
    }
    // Chỉ xóa đúng ảnh vừa upload bởi request thất bại, không động vào ảnh có sẵn.
    if (!$committed && $uploadedPath !== null && is_file($uploadedPath)) {
        if (!unlink($uploadedPath)) {
            error_log('Create court: cannot remove failed upload.');
        }
    }
    if ($exception instanceof PDOException && ($exception->errorInfo[1] ?? null) === 1062) {
        courtResponse(409, false, 'Mã sân đã tồn tại.');
    }
    error_log('Create court failed: ' . get_class($exception));
    courtResponse(500, false, 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.');
}
