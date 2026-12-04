import { request } from '../api.js?v=payments-read-20261203';
import { renderManagement } from './management.js?v=payments-read-20261203';
import { $, $$, esc, icon, modal, badge, formatDate, formatTime, toast } from '../common.js?v=html-20261202';

const money = value => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 2 }).format(Number(value));
const dateTime = value => value ? `${formatTime(value.replace(' ', 'T'))} · ${formatDate(value.replace(' ', 'T'))}` : '—';
const methodLabel = value => value === 'cash' ? 'Tiền mặt' : 'Chuyển khoản';
export const paymentBadge = status => status === 'inconsistent' ? '<span class="badge pending"><span class="status-dot"></span>Cần kiểm tra</span>' : badge(status);
export const paymentRecord = row => ({ ...row, _databasePayment: true, databaseId: row.booking_id, id: row.booking_code,
  invoiceId: row.invoice_code || 'Chưa lập hóa đơn', customerId: String(row.customer_id), customerName: row.customer_name, phone: row.customer_phone, courtName: row.court_name,
  amount: Number(row.total_amount), method: row.payment_method, time: row.updated_at.replace(' ', 'T') });
const columns = [
  { key: 'id', label: 'Mã đặt sân' }, { key: 'invoiceId', label: 'Hóa đơn' }, { key: 'customerName', label: 'Khách hàng' },
  { key: 'amount', label: 'Số tiền', render: row => money(row.amount) },
  { key: 'method', label: 'Phương thức', render: row => methodLabel(row.method) },
  { key: 'time', label: 'Cập nhật', render: row => dateTime(row.time) },
  { key: 'status', label: 'Trạng thái', render: row => paymentBadge(row.status) },
];
let stopPrevious = () => {};

export async function initPayments(initialData) {
  stopPrevious();
  let active = true, pending = false, queued = false, timer = null, sequence = 0, listSequence = 0, detailRequest = 0, latestRows = [], detail = null, detailSnapshot = null;
  const table = await renderManagement(initialData, 'payments', {
    schema: { columns, singular: 'đơn đặt sân' }, defaultSort: 'time', isActive: () => active,
    loadData: async data => {
      const id = ++sequence; let rows = await request('admin.payments.list');
      if (detailSnapshot && detailSnapshot.sequence > id) {
        rows = [detailSnapshot.row, ...rows.filter(row => row.booking_id !== detailSnapshot.row.booking_id)];
      }
      if (id > listSequence) { listSequence = id; latestRows = rows; }
      return { ...data, _databasePayments: true, payments: latestRows.map(paymentRecord) };
    },
    paymentActions: row => `<div class="row-actions"><button class="icon-button" type="button" data-payment-view="${row.databaseId}" aria-label="Xem thanh toán đơn ${esc(row.id)}" title="Xem chi tiết">${icon('eye')}</button></div>`,
    bindPaymentActions: () => {
      $$('[data-payment-view]', $('#data-rows')).forEach(button => { button.onclick = async () => {
        if (button.disabled) return; button.disabled = true;
        const requestId = ++detailRequest, id = ++sequence;
        try {
          let row = await request('admin.payment.detail', { booking_id: Number(button.dataset.paymentView) });
          if (!active || requestId !== detailRequest) return;
          if (listSequence > id) {
            row = latestRows.find(item => item.booking_id === row.booking_id);
            if (!row) throw new Error('Đơn đặt sân không còn trong danh sách.');
          }
          detail?.dialog.close();
          const dialog = modal(`Thông tin thanh toán · ${row.booking_code}`, 'payment-details-template', { wide: true });
          detail = { dialog, id: row.booking_id, sequence: Math.max(id, listSequence) };
          detailSnapshot = { row, sequence: detail.sequence };
          dialog.addEventListener('close', () => { if (detail?.dialog === dialog) detail = null; }, { once: true });
          paintDetail(dialog, row);
        } catch (error) { if (active && requestId === detailRequest) toast(error.message, 'error'); }
        finally { button.disabled = false; }
      }; });
    },
  });
  const visible = () => active && !document.hidden;
  function schedule() { clearTimeout(timer); if (visible()) timer = setTimeout(() => { void refresh(); }, 10000); }
  function detailError(message) {
    if (!detail) return;
    $('[data-payment-detail-error]', detail.dialog).textContent = message;
    $('[data-payment-detail-error]', detail.dialog).hidden = false;
    $('[data-payment-detail-content]', detail.dialog).hidden = true;
  }
  async function refresh() {
    if (!active) return;
    if (pending) { queued = true; return; }
    pending = true; clearTimeout(timer);
    try {
      await table.refresh(); if (!active) return;
      $('#payments-error').hidden = true;
      if (detail && listSequence >= detail.sequence) {
        const row = latestRows.find(item => item.booking_id === detail.id);
        if (row) { paintDetail(detail.dialog, row); detail.sequence = listSequence; }
        else detailError('Đơn đặt sân không còn trong danh sách.');
      }
    } catch (error) {
      if (!active) return;
      table.clear(); $('#table-empty').innerHTML = ''; $('#result-count').textContent = 'Chưa thể tải thông tin thanh toán.';
      $('[data-payments-error]').textContent = error.message; $('#payments-error').hidden = false;
      detailError('Chưa thể cập nhật thông tin thanh toán: ' + error.message);
    } finally {
      pending = false;
      if (active && queued && !document.hidden) { queued = false; void refresh(); }
      else { queued = false; schedule(); }
    }
  }
  function onFocus() { if (visible()) void refresh(); }
  function onVisibility() { if (document.hidden) clearTimeout(timer); else onFocus(); }
  function onStorage(event) { if (event.key === 'smash-club-invoices-updated-v1') onFocus(); }
  function stop() {
    active = false; detailRequest++; clearTimeout(timer);
    detail?.dialog.close(); detail = null;
    window.removeEventListener('focus', onFocus); window.removeEventListener('storage', onStorage); window.removeEventListener('pagehide', stop);
    document.removeEventListener('visibilitychange', onVisibility);
  }
  stopPrevious = stop;
  window.addEventListener('focus', onFocus); window.addEventListener('storage', onStorage); window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', onVisibility);
  $('#retry-payments').onclick = refresh; schedule();
  return { refresh, stop };
}

export function paintDetail(dialog, row) {
  const values = { bookingCode: row.booking_code, invoiceCode: row.invoice_code || 'Chưa lập hóa đơn', customer: row.customer_name,
    phone: row.customer_phone, court: `${row.court_code} · ${row.court_name}`,
    slot: `${formatDate(row.booking_date)} · ${row.start_time.slice(0,5)} – ${row.end_time.slice(0,5)}`,
    method: methodLabel(row.payment_method), courtFee: money(row.court_fee), serviceFee: money(row.service_fee), discount: money(row.discount),
    total: money(row.total_amount), bookingTotal: money(row.booking_total_amount), invoiceTotal: row.invoice_total_amount === null ? 'Chưa lập hóa đơn' : money(row.invoice_total_amount),
    updatedAt: dateTime(row.updated_at), invoiceIssuedAt: dateTime(row.invoice_issued_at), bookingCreatedAt: dateTime(row.booking_created_at) };
  $$('[data-payment-field]', dialog).forEach(node => {
    const key = node.dataset.paymentField;
    if (key === 'status') node.innerHTML = paymentBadge(row.status);
    else if (key === 'bookingStatus') node.innerHTML = badge(row.booking_status);
    else if (key === 'bookingPaymentStatus') node.innerHTML = badge(row.booking_payment_status);
    else if (key === 'invoiceStatus') { if (row.invoice_status) node.innerHTML = badge(row.invoice_status); else node.textContent = 'Chưa lập hóa đơn'; }
    else node.textContent = values[key] ?? '—';
  });
  $('[data-payment-inconsistent]', dialog).hidden = row.status !== 'inconsistent';
  $('[data-payment-detail-error]', dialog).hidden = true;
  $('[data-payment-detail-content]', dialog).hidden = false;
}
