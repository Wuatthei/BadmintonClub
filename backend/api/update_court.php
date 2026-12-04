<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/court_helpers.php';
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

courtMethod('POST');
$conn = null;
$uploadedPath = null;
$committed = false;
try {
    $conn = courtAdmin(true);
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

    $courtId = courtId($_POST['id'] ?? null);
    $courtCode = mb_strtoupper(courtInput('court_code', true), 'UTF-8');
    $courtName = courtInput('court_name', true);
    $courtType = courtInput('court_type', true);
    $priceInput = courtInput('price', true);
    $description = courtInput('description');
    $status = courtInput('status', true);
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


    // Khóa sân trong transaction để giữ ảnh cũ và UPDATE nhất quán.
    $conn->beginTransaction();
    $oldCourt = courtFind($conn, $courtId, true);
    if (!$oldCourt) {
        $conn->rollBack();
        courtResponse(404, false, 'Không tìm thấy sân cầu lông.');
    }
    $statement = $conn->prepare('SELECT id FROM courts WHERE court_code = :court_code AND id != :id LIMIT 1');
    $statement->execute([':court_code' => $courtCode, ':id' => $courtId]);
    if ($statement->fetch()) {
        $conn->rollBack();
        courtResponse(409, false, 'Mã sân đã tồn tại.');
    }
    $relativeImage = $oldCourt['image'];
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


    $statement = $conn->prepare('UPDATE courts SET court_code = :court_code, court_name = :court_name, court_type = :court_type, price = :price, image = :image, description = :description, status = :status WHERE id = :id');
    $statement->execute([
        ':court_code' => $courtCode, ':court_name' => $courtName, ':court_type' => $courtType,
        ':price' => $price, ':image' => $relativeImage, ':description' => $description === '' ? null : $description,
        ':status' => $status, ':id' => $courtId,
    ]);
    $court = courtFind($conn, $courtId);
    if (!$court) throw new RuntimeException('Updated court unavailable.');
    $conn->commit();
    $committed = true;
    if ($relativeImage !== $oldCourt['image']) courtRemoveImage($conn, $oldCourt['image']);
    courtResponse(200, true, 'Cập nhật thông tin sân thành công!', $court);
} catch (Throwable $error) {
    if ($conn instanceof PDO && $conn->inTransaction()) {
        try { $conn->rollBack(); } catch (Throwable $rollbackError) { error_log('Update court: rollback failed.'); }
    }
    if (!$committed && $uploadedPath !== null && is_file($uploadedPath) && !@unlink($uploadedPath)) error_log('Update court: cannot remove failed upload.');
    if ($error instanceof PDOException && ($error->errorInfo[1] ?? null) === 1062) courtResponse(409, false, 'Mã sân đã tồn tại.');
    error_log('Update court failed: ' . get_class($error));
    courtResponse(500, false, 'Không thể cập nhật sân. Vui lòng thử lại sau.');
}
