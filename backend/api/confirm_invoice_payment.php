<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/invoice_helpers.php';
courtMethod('POST');
$conn = null;
try {
    $conn = courtRequireRoles(['admin','staff'], true, 'thanh toán hóa đơn');
    $input = bookingReadJson(['invoice_id', 'payment_method']);
    $id = bookingInteger($input['invoice_id'] ?? null, 'Hóa đơn');
    $method = $input['payment_method'] ?? null;
    if (!is_string($method) || !in_array($method, ['cash', 'bank'], true)) bookingFail(400, 'Vui lòng chọn thanh toán tiền mặt hoặc chuyển khoản.');
    invoiceRequireStorage($conn);
    $initial = invoiceRead($conn, $id);
    // Cùng thứ tự khóa sân -> đơn -> hóa đơn với các API đặt sân/lập hóa đơn.
    [$booking] = bookingLockForChange($conn, $initial['booking_id']);
    $query = $conn->prepare(invoiceSelect() . ' WHERE id=:id LIMIT 1 FOR UPDATE');
    $query->execute([':id'=>$id]); $invoice = $query->fetch();
    if (!$invoice) bookingFail(404, 'Không tìm thấy hóa đơn.');
    if ((int) $invoice['booking_id'] !== (int) $booking['id']) bookingFail(409, 'Hóa đơn vừa được thay đổi. Vui lòng tải lại.');
    if (!in_array($booking['status'], ['confirmed','in_use','completed'], true)) bookingFail(409, 'Không thể xác nhận thanh toán cho đơn chưa xác nhận hoặc đã hủy.');
    if ($invoice['status'] === 'paid' && $booking['payment_status'] === 'paid') {
        $conn->commit();
        courtResponse(200, true, 'Hóa đơn đã được xác nhận thanh toán trước đó.', invoicePublic($invoice));
    }
    if ($invoice['status'] !== 'issued' || $booking['payment_status'] !== 'unpaid') bookingFail(409, 'Trạng thái thanh toán của hóa đơn và đơn đặt sân không khớp. Vui lòng kiểm tra lại.');
    foreach (['customer_id','court_id','booking_date','start_time','end_time'] as $field) {
        if ((string) $invoice[$field] !== (string) $booking[$field]) bookingFail(409, 'Thông tin đơn đặt sân đã khác hóa đơn. Vui lòng kiểm tra trước khi xác nhận thanh toán.');
    }
    $amounts = [];
    foreach (['court_fee','service_fee','discount','total_amount'] as $field) {
        $amounts[$field] = invoiceCents($invoice[$field]);
        if ($amounts[$field] !== invoiceCents($booking[$field])) bookingFail(409, 'Số tiền đơn đặt sân không khớp hóa đơn. Vui lòng kiểm tra trước khi xác nhận thanh toán.');
    }
    if ($amounts['discount'] > $amounts['court_fee'] + $amounts['service_fee'] || $amounts['total_amount'] !== $amounts['court_fee'] + $amounts['service_fee'] - $amounts['discount']) bookingFail(409, 'Tổng tiền hóa đơn không hợp lệ. Vui lòng kiểm tra lại.');
    $query = $conn->prepare("UPDATE invoices SET status='paid',payment_method=:method WHERE id=:id AND status='issued'");
    $query->execute([':method'=>$method, ':id'=>$id]);
    if ($query->rowCount() !== 1) bookingFail(409, 'Hóa đơn vừa được thay đổi. Vui lòng tải lại.');
    $query = $conn->prepare("UPDATE bookings SET payment_status='paid',payment_method=:method WHERE id=:id AND payment_status='unpaid'");
    $query->execute([':method'=>$method, ':id'=>$booking['id']]);
    if ($query->rowCount() !== 1) bookingFail(409, 'Đơn đặt sân vừa được thay đổi. Vui lòng tải lại.');
    $saved = invoiceRead($conn, $id);
    $conn->commit();
    courtResponse(200, true, 'Xác nhận đã thanh toán thành công!', $saved);
} catch (Throwable $error) {
    invoiceError($error, $conn, 'Confirm invoice payment failed', 'Không thể xác nhận thanh toán. Vui lòng tải lại hóa đơn trước khi thử lại.');
}
