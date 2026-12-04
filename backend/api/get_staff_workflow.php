<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/workflow_helpers.php';
courtMethod('GET');
$conn = null;
try {
    $conn = courtRequireRoles(['admin','staff'], false, 'nhận và trả sân');
    $stage = $_GET['stage'] ?? null;
    if (!is_string($stage) || !in_array($stage, ['check-in','check-out'], true)) bookingFail(400, 'Trang nhận/trả sân không hợp lệ.');
    $now = workflowNow();
    $conn->exec('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');
    $conn->beginTransaction();
    $courts = $conn->query('SELECT id,status FROM courts')->fetchAll(PDO::FETCH_KEY_PAIR);
    $busy = array_map('intval', $conn->query("SELECT DISTINCT court_id FROM bookings WHERE status='in_use'")->fetchAll(PDO::FETCH_COLUMN));
    $query = $conn->prepare(bookingSelect() . ' WHERE b.status=:status ORDER BY b.booking_date,b.start_time,b.court_id,b.id');
    $query->execute([':status'=>$stage === 'check-in' ? 'confirmed' : 'in_use']);
    $rows = [];
    foreach ($query->fetchAll() as $row) {
        $row = bookingPublic($row);
        $row['court_status'] = $courts[$row['court_id']] ?? 'inactive';
        $reason = $stage === 'check-in' ? workflowCheckInReason($row, $row['court_status'], in_array($row['court_id'], $busy, true), $now) : '';
        $row['can_process'] = $reason === '';
        $row['unavailable_reason'] = $reason;
        $rows[] = $row;
    }
    $conn->commit();
    courtResponse(200, true, 'Lấy danh sách nhận/trả sân thành công.', ['stage'=>$stage,'bookings'=>$rows,'rules'=>['today'=>$now->format('Y-m-d'),'now'=>$now->format(DateTimeInterface::ATOM)]]);
} catch (Throwable $error) {
    invoiceError($error, $conn, 'Read staff workflow failed', 'Không thể tải danh sách nhận/trả sân. Vui lòng thử lại.');
}
