<?php
declare(strict_types=1);
require_once __DIR__ . '/payment_helpers.php';

function dashboardAdd(int $total, int $amount): int
{
    if ($amount < 0 || $total > PHP_INT_MAX - $amount) throw new RuntimeException('Dashboard amount overflow.');
    return $total + $amount;
}
// Chỉ số vận hành dùng chung; không đọc hoặc trả thông tin tài chính.
// Caller mở transaction để các truy vấn cùng một snapshot.
function dashboardOperations(PDO $conn, DateTimeImmutable $now): array
{
    $today = $now->format('Y-m-d');
    $courts = $conn->query('SELECT id,court_code,court_name,court_type,status FROM courts ORDER BY id')->fetchAll();
    $busy = [];
    foreach ($conn->query("SELECT id,booking_code,court_id,booking_date,start_time,end_time FROM bookings WHERE status='in_use' ORDER BY booking_date,start_time,id")->fetchAll() as $row) {
        $courtId = (int)$row['court_id'];
        if (!isset($busy[$courtId])) { $row['id'] = (int)$row['id']; $row['court_id'] = $courtId; $busy[$courtId] = $row; }
    }
    $using = 0; $available = 0; $unavailable = 0; $active = 0;
    foreach ($courts as &$court) {
        $court['id'] = (int)$court['id']; $court['current_booking'] = $busy[$court['id']] ?? null;
        $court['operational_status'] = $court['current_booking'] ? 'in_use' : $court['status'];
        if ($court['status'] === 'active') $active++;
        if ($court['operational_status'] === 'in_use') $using++;
        elseif ($court['operational_status'] === 'active') $available++;
        else $unavailable++;
    }
    unset($court);
    $query = $conn->prepare("SELECT COUNT(*) AS total,COALESCE(SUM(status<>'cancelled'),0) AS valid_count,COALESCE(SUM(status='pending'),0) AS pending_count,COALESCE(SUM(status='cancelled'),0) AS cancelled_count,COALESCE(SUM(status='completed'),0) AS completed_count,
        COALESCE(SUM(CASE WHEN status<>'cancelled' THEN TIME_TO_SEC(end_time)-TIME_TO_SEC(start_time) ELSE 0 END),0) AS booked_seconds FROM bookings WHERE booking_date=:date");
    $query->execute([':date'=>$today]); $day = $query->fetch();
    $query = $conn->prepare("SELECT b.id,b.booking_code,b.booking_date,b.start_time,b.end_time,b.status,u.full_name AS customer_name,c.court_name
        FROM bookings b JOIN users u ON u.id=b.customer_id JOIN courts c ON c.id=b.court_id WHERE b.booking_date=:date
        ORDER BY CASE b.status WHEN 'in_use' THEN 0 WHEN 'confirmed' THEN 1 WHEN 'pending' THEN 1 WHEN 'completed' THEN 2 ELSE 3 END,b.start_time,b.id LIMIT 6");
    $query->execute([':date'=>$today]); $bookings = $query->fetchAll();
    foreach ($bookings as &$row) $row['id'] = (int)$row['id']; unset($row);

    return ['summary'=>['today_bookings'=>(int)$day['valid_count'], 'today_total'=>(int)$day['total'], 'today_pending'=>(int)$day['pending_count'], 'today_cancelled'=>(int)$day['cancelled_count'], 'today_completed'=>(int)$day['completed_count'], 'booked_seconds_today'=>(int)$day['booked_seconds'], 'total_courts'=>count($courts), 'active_courts'=>$active, 'in_use_courts'=>$using, 'available_courts'=>$available, 'unavailable_courts'=>$unavailable], 'today_bookings'=>$bookings, 'courts'=>$courts];
}

function staffDashboardSnapshot(PDO $conn, DateTimeImmutable $now): array
{
    $today = $now->format('Y-m-d'); $start = $now->modify('-29 days')->format('Y-m-d');
    $conn->exec('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ'); $conn->beginTransaction();
    $operations = dashboardOperations($conn, $now);
    $query = $conn->prepare("SELECT booking_date,COUNT(*) AS count FROM bookings WHERE booking_date BETWEEN :start AND :end AND status<>'cancelled' GROUP BY booking_date");
    $query->execute([':start'=>$start, ':end'=>$today]);
    $counts = $query->fetchAll(PDO::FETCH_KEY_PAIR); $points = []; $week = 0; $period = 0;
    for ($i = 29; $i >= 0; $i--) {
        $date = $now->modify('-' . $i . ' days')->format('Y-m-d'); $count = (int)($counts[$date] ?? 0);
        $points[] = ['date'=>$date, 'count'=>$count]; $period += $count; if ($i < 7) $week += $count;
    }
    $result = ['date'=>$today, 'generated_at'=>$now->format(DateTimeInterface::ATOM), 'summary'=>$operations['summary'] + ['week_bookings'=>$week, 'period_bookings'=>$period], 'booking_points'=>$points, 'today_bookings'=>$operations['today_bookings'], 'courts'=>$operations['courts']];
    $conn->commit();
    return $result;
}

function dashboardSnapshot(PDO $conn, DateTimeImmutable $now): array
{
    invoiceRequireStorage($conn);
    $today = $now->format('Y-m-d'); $month = $now->format('Y-m');
    $conn->exec('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ'); $conn->beginTransaction();
    $operations = dashboardOperations($conn, $now);
    $customers = (int)$conn->query("SELECT COUNT(*) FROM users WHERE role='customer'")->fetchColumn();

    $points = [];
    for ($i = 29; $i >= 0; $i--) $points[$now->modify('-' . $i . ' days')->format('Y-m-d')] = 0;
    $todayRevenue = 0; $monthRevenue = 0; $weekRevenue = 0; $periodRevenue = 0; $excluded = 0; $weekStart = $now->modify('-6 days')->format('Y-m-d');
    // Cùng quy tắc đối chiếu tiền/trạng thái với trang Thanh toán; không đếm hai lần booking + invoice.
    $query = $conn->query('SELECT p.status,p.booking_status,p.booking_payment_status,p.invoice_id,p.invoice_status,p.total_amount,p.invoice_updated_at FROM (' . paymentSelect() . ") p WHERE p.booking_payment_status='paid' OR p.invoice_status='paid' OR p.status='inconsistent'");
    foreach ($query->fetchAll() as $payment) {
        if ($payment['status'] !== 'paid' || $payment['invoice_id'] === null || !in_array($payment['booking_status'], ['confirmed','in_use','completed'], true)) { $excluded++; continue; }
        $stamp = (string)$payment['invoice_updated_at'];
        $parsed = DateTimeImmutable::createFromFormat('!Y-m-d H:i:s', $stamp, $now->getTimezone());
        if (!$parsed || $parsed->format('Y-m-d H:i:s') !== $stamp || $parsed->format('Y-m-d') > $today) { $excluded++; continue; }
        $date = $parsed->format('Y-m-d'); $amount = invoiceCents((string)$payment['total_amount']);
        if ($date === $today) $todayRevenue = dashboardAdd($todayRevenue, $amount);
        if (substr($date,0,7) === $month) $monthRevenue = dashboardAdd($monthRevenue, $amount);
        if (array_key_exists($date, $points)) { $points[$date] = dashboardAdd($points[$date], $amount); $periodRevenue = dashboardAdd($periodRevenue, $amount); if ($date >= $weekStart) $weekRevenue = dashboardAdd($weekRevenue, $amount); }
    }
    $chart = [];
    foreach ($points as $date=>$amount) $chart[] = ['date'=>$date, 'amount'=>bookingMoney($amount)];
    $result = ['date'=>$today, 'generated_at'=>$now->format(DateTimeInterface::ATOM),
        'summary'=>array_diff_key($operations['summary'], ['today_completed'=>true]) + ['today_revenue'=>bookingMoney($todayRevenue), 'month_revenue'=>bookingMoney($monthRevenue), 'week_revenue'=>bookingMoney($weekRevenue), 'period_revenue'=>bookingMoney($periodRevenue), 'total_customers'=>$customers, 'excluded_payments'=>$excluded],
        'revenue_points'=>$chart, 'today_bookings'=>$operations['today_bookings'], 'courts'=>$operations['courts'],
        'revenue_basis'=>'paid_invoice_updated_at'];
    $conn->commit();
    return $result;
}
