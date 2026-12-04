<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/court_helpers.php';
courtMethod('DELETE');
$conn = null;
$conflict = 'Sân đang có dữ liệu liên quan và không thể xóa. Vui lòng chuyển sân sang trạng thái ngừng hoạt động.';
try {
    $conn = courtAdmin(true);
    $id = courtId($_GET['id'] ?? null);
    $conn->beginTransaction();
    $court = courtFind($conn, $id, true);
    if (!$court) {
        $conn->rollBack();
        courtResponse(404, false, 'Không tìm thấy sân cầu lông.');
    }
    // Đọc metadata thực: chặn cả FK CASCADE và court_id chưa khai báo FK.
    // Không tạo bảng đặt sân khi schema hiện hành chưa có.
    $query = $conn->prepare(
        "SELECT TABLE_SCHEMA, TABLE_NAME, COLUMN_NAME, REFERENCED_COLUMN_NAME FROM information_schema.KEY_COLUMN_USAGE
         WHERE REFERENCED_TABLE_SCHEMA = DATABASE() AND REFERENCED_TABLE_NAME = 'courts'
         UNION
         SELECT TABLE_SCHEMA, TABLE_NAME, COLUMN_NAME, 'id' AS REFERENCED_COLUMN_NAME FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND COLUMN_NAME = 'court_id' AND TABLE_NAME != 'courts'"
    );
    $query->execute();
    foreach ($query->fetchAll() as $reference) {
        // Identifier chỉ lấy từ metadata MySQL, quote riêng; ID luôn được bind.
        $schema = '`' . str_replace('`', '``', $reference['TABLE_SCHEMA']) . '`';
        $table = '`' . str_replace('`', '``', $reference['TABLE_NAME']) . '`';
        $column = '`' . str_replace('`', '``', $reference['COLUMN_NAME']) . '`';
        $referencedColumn = $reference['REFERENCED_COLUMN_NAME'];
        if (!array_key_exists($referencedColumn, $court)) throw new RuntimeException('Unknown referenced court column.');
        $related = $conn->prepare("SELECT 1 FROM $schema.$table WHERE $column = :value LIMIT 1 FOR UPDATE");
        $related->execute([':value' => $court[$referencedColumn]]);
        if ($related->fetchColumn() !== false) {
            $conn->rollBack();
            courtResponse(409, false, $conflict);
        }
    }
    $query = $conn->prepare('DELETE FROM courts WHERE id = :id');
    $query->execute([':id' => $id]);
    $conn->commit();
    courtRemoveImage($conn, $court['image']);
    courtResponse(200, true, 'Xóa sân cầu lông thành công!');
} catch (Throwable $error) {
    if ($conn instanceof PDO && $conn->inTransaction()) {
        try { $conn->rollBack(); } catch (Throwable $rollbackError) { error_log('Delete court: rollback failed.'); }
    }
    if ($error instanceof PDOException && in_array($error->errorInfo[1] ?? null, [1451, 1452], true)) courtResponse(409, false, $conflict);
    error_log('Delete court failed: ' . get_class($error));
    courtResponse(500, false, 'Không thể xóa sân. Vui lòng thử lại sau.');
}
