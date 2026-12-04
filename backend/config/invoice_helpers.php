<?php
declare(strict_types=1);
require_once __DIR__ . '/booking_helpers.php';

function invoiceSelect(): string
{
    return 'SELECT id,invoice_code,booking_id,booking_code,customer_id,customer_name,customer_phone,court_id,court_code,court_name,booking_date,start_time,end_time,court_fee,service_fee,discount,total_amount,status,payment_method,issued_by,issuer_name,issued_at FROM invoices';
}

function invoiceRequireStorage(PDO $conn): void
{
    try { $conn->query(invoiceSelect() . ' LIMIT 0'); }
    catch (PDOException $error) {
        if (in_array((string) $error->getCode(), ['42S02', '42S22'], true)) bookingFail(503, 'Chưa có cấu trúc lưu hóa đơn phù hợp. Vui lòng thiết lập bảng invoices theo file database/invoices.sql.');
        throw $error;
    }
}

function invoicePublic(array $row): array
{
    foreach (['id','booking_id','customer_id','court_id','issued_by'] as $key) $row[$key] = (int) $row[$key];
    return $row;
}

function invoiceRead(PDO $conn, int $id): array
{
    $query = $conn->prepare(invoiceSelect() . ' WHERE id=:id LIMIT 1');
    $query->execute([':id'=>$id]); $row = $query->fetch();
    if (!$row) bookingFail(404, 'Không tìm thấy hóa đơn.');
    return invoicePublic($row);
}

function invoiceCents(mixed $amount): int
{
    if (!is_string($amount) || !preg_match('/^[0-9]{1,10}\.[0-9]{2}$/D', $amount)) throw new RuntimeException('Invalid stored invoice amount.');
    return (int) str_replace('.', '', $amount);
}

// Caller da khoa san -> booking va mo transaction; invoice la khoa cuoi cung.
function invoiceEnsureForBooking(PDO $conn, int $bookingId, int $issuerId): array
{
    if (!$conn->inTransaction()) throw new RuntimeException('Invoice requires a transaction.');
    $query = $conn->prepare(invoiceSelect() . ' WHERE booking_id=:booking_id LIMIT 1 FOR UPDATE');
    $query->execute([':booking_id'=>$bookingId]); $found = $query->fetch();
    if ($found) return ['created'=>false, 'invoice'=>invoicePublic($found)];
    $query = $conn->prepare(bookingSelect() . ' WHERE b.id=:id LIMIT 1');
    $query->execute([':id'=>$bookingId]); $booking = $query->fetch();
    if (!$booking) bookingFail(404, 'Không tìm thấy đơn đặt sân.');
    if (!in_array($booking['status'], ['confirmed','in_use','completed'], true)) bookingFail(409, 'Chỉ lập hóa đơn cho đơn đã xác nhận, đang sử dụng hoặc đã hoàn thành.');
    $court = invoiceCents($booking['court_fee']); $service = invoiceCents($booking['service_fee']);
    $discount = invoiceCents($booking['discount']); $total = invoiceCents($booking['total_amount']);
    if ($discount > $court + $service || $total !== $court + $service - $discount) throw new RuntimeException('Stored booking amounts are inconsistent.');
    $query = $conn->prepare('SELECT full_name FROM users WHERE id=:id LIMIT 1');
    $query->execute([':id'=>$issuerId]); $issuer = $query->fetchColumn();
    if (!is_string($issuer) || $issuer === '') throw new RuntimeException('Invoice issuer unavailable.');
    $code = 'HD' . (new DateTimeImmutable('now', new DateTimeZone('Asia/Ho_Chi_Minh')))->format('ymd') . strtoupper(bin2hex(random_bytes(6)));
    $query = $conn->prepare('INSERT INTO invoices (invoice_code,booking_id,booking_code,customer_id,customer_name,customer_phone,court_id,court_code,court_name,booking_date,start_time,end_time,court_fee,service_fee,discount,total_amount,status,payment_method,issued_by,issuer_name) VALUES (:code,:booking_id,:booking_code,:customer_id,:customer_name,:phone,:court_id,:court_code,:court_name,:date,:start,:end,:court_fee,:service_fee,:discount,:total,:status,:method,:issuer_id,:issuer_name)');
    $query->execute([
        ':code'=>$code, ':booking_id'=>$bookingId, ':booking_code'=>$booking['booking_code'], ':customer_id'=>$booking['customer_id'],
        ':customer_name'=>$booking['customer_name'], ':phone'=>$booking['customer_phone'], ':court_id'=>$booking['court_id'], ':court_code'=>$booking['court_code'], ':court_name'=>$booking['court_name'],
        ':date'=>$booking['booking_date'], ':start'=>$booking['start_time'], ':end'=>$booking['end_time'],
        ':court_fee'=>bookingMoney($court), ':service_fee'=>bookingMoney($service), ':discount'=>bookingMoney($discount), ':total'=>bookingMoney($total),
        ':status'=>$booking['payment_status']==='paid' ? 'paid' : 'issued', ':method'=>$booking['payment_method'], ':issuer_id'=>$issuerId, ':issuer_name'=>$issuer,
    ]);
    return ['created'=>true, 'invoice'=>invoiceRead($conn, (int) $conn->lastInsertId())];
}

function invoiceError(Throwable $error, ?PDO $conn, string $action, string $message): never
{
    if ($conn instanceof PDO && $conn->inTransaction()) {
        try { $conn->rollBack(); } catch (Throwable $rollbackError) { error_log('Invoice: rollback failed.'); }
    }
    if ($error instanceof BookingRequestException) courtResponse($error->httpStatus, false, $error->getMessage());
    if ($error instanceof PDOException && in_array($error->errorInfo[1] ?? null, [1062,1205,1213], true)) courtResponse(409, false, 'Yêu cầu hóa đơn đang xung đột. Hãy tải lại trước khi thử lại.');
    error_log($action . ': ' . get_class($error));
    courtResponse(500, false, $message);
}
