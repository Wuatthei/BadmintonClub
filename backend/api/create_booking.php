<?php
declare(strict_types=1);
require_once __DIR__ . '/../config/invoice_helpers.php';
courtMethod('POST');
$conn=null;
try {
    // Dùng nguyên PHP Session, custom header/kiểm tra cùng origin và PDO hiện có.
    $conn=courtRequireRoles(['admin','staff'], true, 'tạo đặt sân');
    $creatorId=(int)$_SESSION['user_id'];
    invoiceRequireStorage($conn);
    if (strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE'] ?? '')[0]))!=='application/json') bookingFail(415,'Vui lòng gửi dữ liệu JSON.');
    if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0)>8192) bookingFail(413,'Dữ liệu đặt sân quá lớn.');
    $body=file_get_contents('php://input');
    if ($body===false || strlen($body)>8192) bookingFail(413,'Dữ liệu đặt sân quá lớn.');
    try { $object=json_decode($body,false,32,JSON_THROW_ON_ERROR); }
    catch (JsonException $error) { bookingFail(400,'Dữ liệu JSON không hợp lệ.'); }
    if (!$object instanceof stdClass) bookingFail(400,'Dữ liệu đặt sân phải là một đối tượng JSON.');
    $input=(array)$object;
    $allowed=['customer_id','court_id','booking_date','start_time','end_time','payment_method','note','services','promo_code'];
    if (array_diff(array_keys($input),$allowed)) bookingFail(400,'Yêu cầu có trường dữ liệu không được phép.');
    $customerId=bookingInteger($input['customer_id'] ?? null,'Khách hàng');
    $courtId=bookingInteger($input['court_id'] ?? null,'Sân');
    $date=bookingString($input,'booking_date');
    $start=bookingString($input,'start_time'); $end=bookingString($input,'end_time');
    $method=bookingString($input,'payment_method'); $note=bookingString($input,'note',false);
    if (!in_array($method,['cash','bank'],true)) bookingFail(400,'Phương thức thanh toán không hợp lệ.');
    if (mb_strlen($note,'UTF-8')>500) bookingFail(400,'Ghi chú không được vượt quá 500 ký tự.');
    if (isset($input['services']) && (!is_array($input['services']) || $input['services']!==[])) bookingFail(400,'Hiện chưa hỗ trợ đặt dịch vụ đi kèm.');
    if (bookingString($input,'promo_code',false)!=='') bookingFail(400,'Hiện chưa áp dụng mã khuyến mãi cho lịch đặt sân.');
    $zone=new DateTimeZone('Asia/Ho_Chi_Minh');
    $parsed=DateTimeImmutable::createFromFormat('!Y-m-d',$date,$zone);
    if (!preg_match('/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/D',$date) || !$parsed || $parsed->format('Y-m-d')!==$date || $date<'1000-01-01') bookingFail(400,'Ngày sử dụng không hợp lệ.');
    if (!preg_match('/^(?:[01][0-9]|2[0-3]):00$/D',$start) || !preg_match('/^(?:[01][0-9]|2[0-3]):00$/D',$end) || $start>=$end || $start<BOOKING_OPEN_TIME || $end>BOOKING_CLOSE_TIME) bookingFail(400,'Chọn khung giờ nguyên tiếng, ít nhất 1 giờ, trong khoảng 06:00–23:00.');
    $startAt=new DateTimeImmutable($date.' '.$start.':00',$zone);
    if ($startAt<=new DateTimeImmutable('now',$zone)) bookingFail(400,'Thời gian bắt đầu phải ở trong tương lai.');
    $hours=(int)substr($end,0,2)-(int)substr($start,0,2);

    $conn->beginTransaction();
    // Mọi request tạo lịch khóa cùng bản ghi sân trước khi kiểm tra/ghi để chống đặt trùng đồng thời.
    $query=$conn->prepare('SELECT id,price,status FROM courts WHERE id=:id LIMIT 1 FOR UPDATE');
    $query->execute([':id'=>$courtId]); $court=$query->fetch();
    if (!$court) bookingFail(404,'Không tìm thấy sân cầu lông.');
    if ($court['status']!=='active') bookingFail(409,'Sân đang bảo trì hoặc ngừng hoạt động. Vui lòng chọn sân khác.');
    $query=$conn->prepare('SELECT id,role,status FROM users WHERE id=:id LIMIT 1 FOR UPDATE');
    $query->execute([':id'=>$customerId]); $customer=$query->fetch();
    if (!$customer || $customer['role']!=='customer' || $customer['status']!=='active') bookingFail(400,'Khách hàng không tồn tại hoặc không hoạt động.');
    $query=$conn->prepare("SELECT id FROM bookings WHERE court_id=:court_id AND booking_date=:booking_date AND status IN ('pending','confirmed','in_use','completed') AND start_time<:end_time AND end_time>:start_time LIMIT 1 FOR UPDATE");
    $query->execute([':court_id'=>$courtId,':booking_date'=>$date,':end_time'=>$end.':00',':start_time'=>$start.':00']);
    if ($query->fetch()) bookingFail(409,'Sân đã được đặt trong khung giờ này. Vui lòng chọn thời gian khác.');
    // Tiền tính từ DECIMAL MySQL bằng số nguyên xu, không nhận tổng tiền/giá từ client.
    $rate=(string)$court['price'];
    if (!preg_match('/^[0-9]{1,10}\.[0-9]{2}$/D',$rate)) throw new RuntimeException('Invalid stored court price.');
    $totalCents=(int)str_replace('.','',$rate)*$hours;
    if ($totalCents>999999999999) bookingFail(400,'Tổng tiền vượt quá giới hạn cho phép.');
    if ($startAt<=new DateTimeImmutable('now',$zone)) bookingFail(400,'Thời gian bắt đầu phải ở trong tương lai.');
    $total=bookingMoney($totalCents);
    $code='DS'.$startAt->format('ymd').strtoupper(bin2hex(random_bytes(6)));
    $query=$conn->prepare("INSERT INTO bookings (booking_code,customer_id,court_id,booking_date,start_time,end_time,court_fee,service_fee,discount,total_amount,status,payment_status,payment_method,note,created_by) VALUES (:code,:customer_id,:court_id,:booking_date,:start_time,:end_time,:court_fee,0.00,0.00,:total,'confirmed','unpaid',:method,:note,:created_by)");
    $query->execute([':code'=>$code,':customer_id'=>$customerId,':court_id'=>$courtId,':booking_date'=>$date,':start_time'=>$start.':00',':end_time'=>$end.':00',':court_fee'=>$total,':total'=>$total,':method'=>$method,':note'=>$note===''?null:$note,':created_by'=>$creatorId]);
    $id=(int)$conn->lastInsertId();
    $query=$conn->prepare(bookingSelect().' WHERE b.id=:id'); $query->execute([':id'=>$id]);
    $saved=$query->fetch(); if (!$saved) throw new RuntimeException('Created booking unavailable.');
    $invoice=invoiceEnsureForBooking($conn,$id,$creatorId);
    $response=bookingPublic($saved);$response['invoice_id']=$invoice['invoice']['id'];$response['invoice_code']=$invoice['invoice']['invoice_code'];
    $conn->commit();
    courtResponse(201,true,'Tạo lịch đặt sân và hóa đơn thành công!',$response);
} catch (Throwable $error) {
    if ($conn instanceof PDO && $conn->inTransaction()) {
        try { $conn->rollBack(); } catch (Throwable $rollbackError) { error_log('Create booking: rollback failed.'); }
    }
    if ($error instanceof BookingRequestException) courtResponse($error->httpStatus,false,$error->getMessage());
    if ($error instanceof PDOException && in_array($error->errorInfo[1] ?? null,[1062,1205,1213],true)) courtResponse(409,false,'Yêu cầu đặt sân đang xung đột. Hãy tải lại danh sách trước khi thử lại.');
    error_log('Create booking failed: '.get_class($error));
    courtResponse(500,false,'Không thể tạo lịch đặt sân. Vui lòng thử lại sau.');
}
