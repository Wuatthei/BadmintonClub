<?php
declare(strict_types=1);
require_once __DIR__ . '/court_helpers.php';

// Giữ khung giờ/nguyên giờ đã có trên giao diện; không dùng giá/dữ liệu mock.
const BOOKING_OPEN_TIME = '06:00';
const BOOKING_CLOSE_TIME = '23:00';

final class BookingRequestException extends RuntimeException
{
    public function __construct(public readonly int $httpStatus, string $message) { parent::__construct($message); }
}
function bookingFail(int $status, string $message): never { throw new BookingRequestException($status, $message); }
function bookingInteger(mixed $value, string $label): int
{
    if (!(is_int($value) || is_string($value)) || !preg_match('/^[1-9][0-9]*$/D', (string) $value)) bookingFail(400, $label . ' không hợp lệ.');
    $id=filter_var($value,FILTER_VALIDATE_INT,['options'=>['min_range'=>1,'max_range'=>2147483647]]);
    if (!$id) bookingFail(400, $label . ' không hợp lệ.');
    return $id;
}
function bookingString(array $input, string $key, bool $required = true): string
{
    $value=$input[$key] ?? '';
    if (!is_string($value) || !mb_check_encoding($value,'UTF-8') || str_contains($value,"\0")) bookingFail(400,'Dữ liệu ' . $key . ' không hợp lệ.');
    $value=trim($value);
    if ($required && $value==='') bookingFail(400,'Vui lòng nhập đầy đủ thông tin đặt sân.');
    return $value;
}
function bookingMoney(int $cents): string { return intdiv($cents,100) . '.' . str_pad((string)($cents%100),2,'0',STR_PAD_LEFT); }
function bookingSelect(): string
{
    return 'SELECT b.id,b.booking_code,b.customer_id,b.court_id,b.booking_date,b.start_time,b.end_time,
        b.court_fee,b.service_fee,b.discount,b.total_amount,b.status,b.payment_status,b.payment_method,
        b.note,b.created_by,b.created_at,b.updated_at,u.full_name AS customer_name,u.phone AS customer_phone,
        c.court_code,c.court_name FROM bookings b JOIN users u ON u.id=b.customer_id JOIN courts c ON c.id=b.court_id';
}
function bookingPublic(array $row): array
{
    foreach (['id','customer_id','court_id','created_by'] as $key) $row[$key]=$row[$key]===null ? null : (int)$row[$key];
    return $row;
}


function bookingReadJson(array $allowed): array
{
    if (strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE'] ?? '')[0]))!=='application/json') bookingFail(415,'Vui lòng gửi dữ liệu JSON.');
    if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0)>8192) bookingFail(413,'Dữ liệu đặt sân quá lớn.');
    $body=file_get_contents('php://input');
    if ($body===false || strlen($body)>8192) bookingFail(413,'Dữ liệu đặt sân quá lớn.');
    try { $object=json_decode($body,false,32,JSON_THROW_ON_ERROR); }
    catch (JsonException $error) { bookingFail(400,'Dữ liệu JSON không hợp lệ.'); }
    if (!$object instanceof stdClass) bookingFail(400,'Dữ liệu đặt sân phải là một đối tượng JSON.');
    $input=(array)$object;
    if (array_diff(array_keys($input),$allowed)) bookingFail(400,'Yêu cầu có trường dữ liệu không được phép.');
    return $input;
}

function bookingLockForChange(PDO $conn, int $id, ?int $newCourtId = null): array
{
    $query=$conn->prepare('SELECT court_id FROM bookings WHERE id=:id');
    $query->execute([':id'=>$id]);$initial=$query->fetch();
    if (!$initial) bookingFail(404,'Không tìm thấy lịch đặt sân.');
    $oldCourtId=(int)$initial['court_id'];
    $courtIds=array_unique([$oldCourtId,$newCourtId ?? $oldCourtId]);sort($courtIds,SORT_NUMERIC);
    $conn->beginTransaction();
    // Cùng thứ tự sân -> đơn với API tạo; đổi sân khóa hai sân theo ID tăng dần.
    $courts=[];
    foreach ($courtIds as $courtId) {
        $query=$conn->prepare('SELECT id,price,status FROM courts WHERE id=:id LIMIT 1 FOR UPDATE');
        $query->execute([':id'=>$courtId]);$court=$query->fetch();
        if (!$court) bookingFail(404,'Không tìm thấy sân cầu lông.');
        $courts[$courtId]=$court;
    }
    $query=$conn->prepare('SELECT id,booking_code,customer_id,court_id,booking_date,start_time,end_time,court_fee,service_fee,discount,total_amount,status,payment_status,payment_method,note,created_by,created_at,updated_at FROM bookings WHERE id=:id LIMIT 1 FOR UPDATE');
    $query->execute([':id'=>$id]);$booking=$query->fetch();
    if (!$booking) bookingFail(404,'Không tìm thấy lịch đặt sân.');
    if ((int)$booking['court_id']!==$oldCourtId) bookingFail(409,'Lịch đặt sân vừa được thay đổi. Vui lòng tải lại trước khi tiếp tục.');
    return [$booking,$courts];
}

function bookingAssertMutable(array $booking, bool $deleting = false): void
{
    $states=$deleting ? ['pending','confirmed','cancelled'] : ['pending','confirmed'];
    if (!in_array($booking['status'],$states,true) || $booking['payment_status']!=='unpaid') bookingFail(409,'Chỉ được sửa hoặc xóa đơn chưa thanh toán và chưa sử dụng.');
    $zone=new DateTimeZone('Asia/Ho_Chi_Minh');
    $start=new DateTimeImmutable($booking['booking_date'].' '.$booking['start_time'],$zone);
    if ($start<=new DateTimeImmutable('now',$zone)) bookingFail(409,'Lịch đã đến giờ sử dụng, không thể sửa hoặc xóa để bảo toàn lịch sử.');
    if ((string)$booking['service_fee']!=='0.00' || (string)$booking['discount']!=='0.00') bookingFail(409,'Đơn đã có tiền dịch vụ hoặc giảm giá, không thể sửa hoặc xóa trong chức năng hiện tại.');
}

function bookingAssertNoRelations(PDO $conn, array $booking): void
{
    // Chặn cả FK CASCADE và booking_id chưa khai báo FK; không xóa dữ liệu liên quan.
    $query=$conn->prepare("SELECT TABLE_SCHEMA,TABLE_NAME,COLUMN_NAME,REFERENCED_COLUMN_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE REFERENCED_TABLE_SCHEMA=DATABASE() AND REFERENCED_TABLE_NAME='bookings'
        UNION SELECT TABLE_SCHEMA,TABLE_NAME,COLUMN_NAME,'id' AS REFERENCED_COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND COLUMN_NAME='booking_id' AND TABLE_NAME!='bookings'");
    $query->execute();
    foreach ($query->fetchAll() as $reference) {
        $schema='`'.str_replace('`','``',$reference['TABLE_SCHEMA']).'`';
        $table='`'.str_replace('`','``',$reference['TABLE_NAME']).'`';
        $column='`'.str_replace('`','``',$reference['COLUMN_NAME']).'`';
        $key=$reference['REFERENCED_COLUMN_NAME'];
        if (!array_key_exists($key,$booking)) throw new RuntimeException('Unknown booking reference.');
        $related=$conn->prepare("SELECT 1 FROM $schema.$table WHERE $column=:value LIMIT 1 FOR UPDATE");
        $related->execute([':value'=>$booking[$key]]);
        if ($related->fetchColumn()!==false) bookingFail(409,'Đơn đã có dữ liệu nghiệp vụ liên quan, không thể sửa hoặc xóa.');
    }
}
