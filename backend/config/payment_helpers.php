<?php
declare(strict_types=1);
require_once __DIR__ . '/invoice_helpers.php';

// Tổng hợp chỉ đọc theo booking; không tạo mã/bản ghi giao dịch thanh toán giả.
function paymentSelect(): string
{
    return "SELECT b.id AS booking_id,b.booking_code,b.customer_id,b.court_id,
        COALESCE(i.customer_name,u.full_name) AS customer_name,COALESCE(i.customer_phone,u.phone) AS customer_phone,
        COALESCE(i.court_code,c.court_code) AS court_code,COALESCE(i.court_name,c.court_name) AS court_name,
        b.booking_date,b.start_time,b.end_time,b.status AS booking_status,
        b.payment_status AS booking_payment_status,b.payment_method AS booking_payment_method,
        b.total_amount AS booking_total_amount,b.created_at AS booking_created_at,b.updated_at AS booking_updated_at,
        i.id AS invoice_id,i.invoice_code,i.status AS invoice_status,i.payment_method AS invoice_payment_method,
        i.total_amount AS invoice_total_amount,i.issued_at AS invoice_issued_at,i.updated_at AS invoice_updated_at,
        COALESCE(i.court_fee,b.court_fee) AS court_fee,COALESCE(i.service_fee,b.service_fee) AS service_fee,
        COALESCE(i.discount,b.discount) AS discount,COALESCE(i.total_amount,b.total_amount) AS total_amount,
        COALESCE(i.payment_method,b.payment_method) AS payment_method,
        GREATEST(b.updated_at,COALESCE(i.updated_at,b.updated_at)) AS updated_at,
        CASE
          WHEN i.id IS NOT NULL AND (
            (i.status='paid') <> (b.payment_status='paid') OR i.payment_method<>b.payment_method
            OR i.court_fee<>b.court_fee OR i.service_fee<>b.service_fee OR i.discount<>b.discount OR i.total_amount<>b.total_amount
            OR i.customer_id<>b.customer_id OR i.court_id<>b.court_id OR i.booking_date<>b.booking_date
            OR i.start_time<>b.start_time OR i.end_time<>b.end_time
          ) THEN 'inconsistent'
          WHEN b.payment_status='paid' THEN 'paid'
          WHEN b.status='cancelled' THEN 'cancelled'
          ELSE 'unpaid'
        END AS status
        FROM bookings b
        JOIN users u ON u.id=b.customer_id
        JOIN courts c ON c.id=b.court_id
        LEFT JOIN invoices i ON i.booking_id=b.id";
}

function paymentPublic(array $row): array
{
    foreach (['booking_id','customer_id','court_id'] as $key) $row[$key] = (int) $row[$key];
    $row['invoice_id'] = $row['invoice_id'] === null ? null : (int) $row['invoice_id'];
    return $row;
}
