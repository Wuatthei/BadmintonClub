<?php
declare(strict_types=1);
require_once __DIR__ . '/court_helpers.php';

final class CustomerRequestException extends RuntimeException
{
    public function __construct(public readonly int $httpStatus, string $message)
    {
        parent::__construct($message);
    }
}

function customerFail(int $status, string $message): never
{
    throw new CustomerRequestException($status, $message);
}

function customerInput(array $input): array
{
    $allowed = ['full_name', 'phone', 'email', 'password', 'confirm_password', 'status'];
    if (array_diff(array_keys($input), $allowed)) customerFail(400, 'Yêu cầu có trường dữ liệu không được phép.');
    foreach (['full_name', 'phone', 'email', 'password', 'confirm_password'] as $field) {
        if (!isset($input[$field]) || !is_string($input[$field])) customerFail(400, 'Vui lòng nhập đầy đủ thông tin khách hàng bằng chuỗi.');
        if (str_contains($input[$field], "\0")) customerFail(400, 'Thông tin khách hàng không được chứa ký tự NUL.');
    }
    $contact = customerContact($input);
    $password = $input['password'];
    $status = array_key_exists('status', $input) ? $input['status'] : 'active';
    if (mb_strlen($password, 'UTF-8') < 8 || (PASSWORD_DEFAULT === PASSWORD_BCRYPT && strlen($password) > 72)) customerFail(400, 'Mật khẩu cần ít nhất 8 ký tự và không vượt quá 72 byte UTF-8.');
    if ($password !== $input['confirm_password']) customerFail(400, 'Xác nhận mật khẩu không khớp.');
    if (!is_string($status) || !in_array($status, ['active', 'inactive', 'blocked'], true)) customerFail(400, 'Trạng thái tài khoản không hợp lệ.');
    return [...$contact, 'password' => $password, 'status' => $status];
}

function customerDuplicate(PDO $conn, string $email, string $phone, int $exceptId = 0): ?string
{
    // Đối chiếu cả Admin/Staff để tuân thủ UNIQUE và collation thực tế của users.
    $query = $conn->prepare('SELECT EXISTS(SELECT 1 FROM users WHERE email = :email AND id <> :email_id) AS email_exists, EXISTS(SELECT 1 FROM users WHERE phone = :phone AND id <> :phone_id) AS phone_exists');
    $query->execute([':email' => $email, ':phone' => $phone, ':email_id' => $exceptId, ':phone_id' => $exceptId]);
    $found = $query->fetch();
    if ($found['email_exists']) return 'Email này đã được sử dụng.';
    if ($found['phone_exists']) return 'Số điện thoại này đã được sử dụng.';
    return null;
}

function customerSelect(): string
{
    return "SELECT u.id, u.full_name, u.phone, u.email, u.role, u.status, u.created_at,
        COALESCE(b.booking_count, 0) AS booking_count, COALESCE(b.total_spending, 0.00) AS total_spending
        FROM users u LEFT JOIN (
            SELECT customer_id, COUNT(*) AS booking_count,
                SUM(CASE WHEN payment_status = 'paid' AND status <> 'cancelled' THEN total_amount ELSE 0.00 END) AS total_spending
            FROM bookings GROUP BY customer_id
        ) b ON b.customer_id = u.id";
}

function customerPublic(array $row): array
{
    return [
        'id' => (int) $row['id'], 'full_name' => $row['full_name'], 'phone' => $row['phone'],
        'email' => $row['email'], 'role' => $row['role'], 'status' => $row['status'],
        'created_at' => $row['created_at'], 'booking_count' => (int) $row['booking_count'],
        'total_spending' => (string) $row['total_spending'],
    ];
}


function customerContact(array $input): array
{
    foreach (['full_name', 'phone', 'email'] as $field) {
        if (!isset($input[$field]) || !is_string($input[$field]) || str_contains($input[$field], "\0")) customerFail(400, 'Họ tên, điện thoại và email phải là chuỗi hợp lệ.');
    }
    $name = preg_replace('/^\s+|\s+$/u', '', $input['full_name']);
    $phone = trim($input['phone']); $email = trim($input['email']);
    if ($name === '' || mb_strlen($name, 'UTF-8') > 100) customerFail(400, 'Họ và tên là bắt buộc, tối đa 100 ký tự.');
    if (!preg_match('/^0[0-9]{9}$/D', $phone)) customerFail(400, 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.');
    if (mb_strlen($email, 'UTF-8') > 255 || !filter_var($email, FILTER_VALIDATE_EMAIL)) customerFail(400, 'Email không hợp lệ hoặc vượt quá 255 ký tự.');
    return ['full_name' => $name, 'phone' => $phone, 'email' => $email];
}

function customerJson(): array
{
    if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json') customerFail(415, 'Vui lòng gửi dữ liệu JSON.');
    if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 8192) customerFail(413, 'Dữ liệu khách hàng quá lớn.');
    $body = file_get_contents('php://input');
    if ($body === false || strlen($body) > 8192) customerFail(413, 'Dữ liệu khách hàng quá lớn.');
    try { $object = json_decode($body, false, 32, JSON_THROW_ON_ERROR); }
    catch (JsonException $error) { customerFail(400, 'Dữ liệu JSON không hợp lệ.'); }
    if (!$object instanceof stdClass) customerFail(400, 'Dữ liệu khách hàng phải là một đối tượng JSON.');
    return (array) $object;
}

function customerId(mixed $value): int
{
    if ((!is_int($value) && !is_string($value)) || !preg_match('/^[1-9][0-9]*$/D', (string) $value)) customerFail(400, 'ID khách hàng phải là số nguyên dương.');
    $id = filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 2147483647]]);
    if ($id === false) customerFail(400, 'ID khách hàng không hợp lệ.');
    return $id;
}

function customerLock(PDO $conn, int $id): array
{
    $query = $conn->prepare("SELECT id, full_name, phone, email, status FROM users WHERE id = :id AND role = 'customer' LIMIT 1 FOR UPDATE");
    $query->execute([':id' => $id]);
    $row = $query->fetch();
    if (!$row) customerFail(404, 'Không tìm thấy khách hàng.');
    return $row;
}

function customerRead(PDO $conn, int $id): array
{
    $query = $conn->prepare(customerSelect() . " WHERE u.role = 'customer' AND u.id = :id");
    $query->execute([':id' => $id]);
    $row = $query->fetch();
    if (!$row) customerFail(404, 'Không tìm thấy khách hàng.');
    return customerPublic($row);
}
