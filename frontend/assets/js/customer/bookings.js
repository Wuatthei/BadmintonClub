import { request } from '../api.js?v=customer-booking-20261204';
import { $, $$, esc, link, badge, formatDate, empty, modal, formError, toast } from '../common.js?v=html-20261202';
import { bookingRecord } from '../admin/bookings.js?v=customer-booking-20261204';
import { bookingDetails } from '../admin/booking-actions.js?v=staff-workflow-20261204';
import { publicCourtRecord } from './pages.js?v=customer-booking-20261204';

const money = value => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 2 }).format(Number(value));
let stopPrevious = () => {};
export async function initCustomerBookings(initialData, page) {
  stopPrevious();
  const history = page === 'my-bookings', confirmation = page === 'booking-confirmation';
  const id = Number(new URLSearchParams(location.search).get('id'));
  let active = true, rows = [], current = null, generation = 0, timer = null, processing = false, dialog = null;
  const image = row => publicCourtRecord({ ...row, id: row.court_id, price: row.court_fee }).imageUrl;
  function schedule() { clearTimeout(timer); if (active && !document.hidden) timer = setTimeout(() => { if (dialog || processing) schedule(); else void refresh(); }, 15000); }
  function drawHistory() {
    if (!active || !$('#booking-read-error').hidden) return;
    const search = $('#history-search').value.trim().toLocaleLowerCase('vi'), status = $('#history-status').value;
    const selected = rows.filter(row => (!status || row.status === status) && (!search || row.booking_code.toLocaleLowerCase('vi').includes(search)));
    $('#booking-history').innerHTML = selected.length ? selected.map(row => `<article class="panel history-card"><img src="${esc(image(row))}" alt="${esc(row.court_name)}"><div class="history-info">${badge(row.status)}<h3>${esc(row.court_name)} · ${row.court_type === 'premium' ? 'Cao cấp' : 'Tiêu chuẩn'}</h3><p>${formatDate(row.booking_date)} · ${esc(row.start_time.slice(0,5))} – ${esc(row.end_time.slice(0,5))}</p><p>#${esc(row.booking_code)} · ${row.payment_status === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'}</p></div><div class="history-actions"><strong>${money(row.total_amount)}</strong><a class="button secondary" href="${link(`frontend/customer/booking-detail.html?id=${row.id}`)}">Xem chi tiết</a></div></article>`).join('') : empty(rows.length ? 'Chưa có lịch đặt sân phù hợp bộ lọc.' : 'Bạn chưa có lịch đặt sân nào.', { href: link('frontend/customer/booking.html'), label: 'Đặt sân mới' });
  }
  function drawDetail(row) {
    const record = bookingRecord(row), context = { ...initialData, customers:[{ id:String(row.customer_id), name:row.customer_name, phone:row.customer_phone }], courts:[{ id:String(row.court_id), name:row.court_name }], services:[] };
    const details = bookingDetails(context, record);
    const hint = $('[data-no-services]', details); if (hint && Number(row.service_fee) > 0) hint.textContent = 'Phí dịch vụ đã được lưu trong đơn; chưa có chi tiết từng dịch vụ.';
    $('#booking-detail-content').replaceChildren(details);
    $('#booking-detail-actions').hidden = false;
    const cancel = $('#manage-booking'); cancel.textContent = 'Hủy đặt sân'; cancel.hidden = !['pending','confirmed'].includes(row.status); cancel.disabled = !row.can_cancel || processing;
    $('#booking-cancel-hint').textContent = row.can_cancel ? 'Có thể hủy trước giờ chơi ít nhất 2 giờ nếu chưa thanh toán. Khi muốn đổi lịch, hãy hủy và đặt lại.' : row.cancel_reason;
    cancel.onclick = () => { if (!cancel.disabled && row.can_cancel) confirmCancel(row); };
  }
  function drawConfirmation(row) {
    $('[data-confirm-id]').textContent = '#' + row.booking_code;
    $('[data-confirm-note]').textContent = row.status === 'cancelled' ? 'Đơn đã hủy.' : 'Đơn được lưu trong hệ thống. Theo dõi trạng thái trong Lịch đặt sân của tôi.';
    $('[data-confirm-status]').innerHTML = badge(row.status);
    const values = { customer:row.customer_name, phone:row.customer_phone, court:row.court_name, date:formatDate(row.booking_date), time:row.start_time.slice(0,5)+' – '+row.end_time.slice(0,5), method:row.payment_method === 'cash' ? 'Tiền mặt tại quầy' : 'Chuyển khoản ngân hàng', payment:row.payment_status === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán' };
    $$('[data-confirm-field]').forEach(node => node.textContent = values[node.dataset.confirmField]);
    $('[data-confirm-payment-note]').textContent = row.payment_status === 'paid' ? 'Nhân viên đã xác nhận thanh toán.' : 'Đơn chưa thanh toán. Nhân viên sẽ xác nhận sau khi nhận đủ tiền.';
    $('[data-confirm-total]').textContent = money(row.total_amount); $('[data-confirm-invoice]').textContent = row.invoice_code ? '#' + row.invoice_code : 'Chưa có hóa đơn';
  }
  function clear() {
    if (history) $('#booking-history').innerHTML = '';
    else if (confirmation) $('.confirmation-wrap').hidden = true;
    else { $('#booking-detail-content').innerHTML = ''; $('#booking-detail-actions').hidden = true; $('#booking-cancel-hint').textContent = ''; }
  }
  async function refresh() {
    if (!active || processing || dialog) { schedule(); return; }
    const read = ++generation; clearTimeout(timer); $('#booking-read-loading').hidden = false;
    try {
      if (!history && (!Number.isInteger(id) || id < 1)) throw new Error('Mã đặt sân không hợp lệ.');
      const result = await request(history ? 'customer.bookings.list' : 'customer.booking.detail', history ? {} : { id });
      if (!active || read !== generation) return;
      if ((history ? result : [result]).some(row => row.customer_id !== initialData.user.id)) throw new Error('Thông tin đơn không thuộc phiên đăng nhập hiện tại. Vui lòng tải lại.');
      $('#booking-read-error').hidden = true;
      if (history) { rows = result; drawHistory(); }
      else { current = result; if (confirmation) { $('.confirmation-wrap').hidden = false; drawConfirmation(current); } else drawDetail(current); }
    } catch (error) {
      if (!active || read !== generation) return;
      rows = []; current = null; clear(); $('[data-booking-read-error]').textContent = error.message; $('#booking-read-error').hidden = false;
    } finally { if (active && read === generation) { $('#booking-read-loading').hidden = true; schedule(); } }
  }
  function confirmCancel(row) {
    if (processing || dialog || !active) return;
    generation++; clearTimeout(timer);
    dialog = modal('Hủy đặt sân?', 'confirm-template'); const box = dialog, button = $('[data-confirm]', box);
    $('[data-confirm-message]', box).textContent = `Hủy lượt đặt #${row.booking_code} tại ${row.court_name}, ngày ${formatDate(row.booking_date)}, ${row.start_time.slice(0,5)} – ${row.end_time.slice(0,5)}? Khung giờ sẽ được mở lại. Đơn và hóa đơn được giữ để tra cứu.`;
    button.textContent = 'Hủy đặt sân';
    box.addEventListener('close', () => { if (dialog === box) dialog = null; if (active && !processing) void refresh(); }, { once:true });
    box.addEventListener('cancel', event => { if (processing) event.preventDefault(); });
    box.addEventListener('click', event => { if (processing && (event.target === box || event.target.closest('[data-close]'))) { event.preventDefault(); event.stopImmediatePropagation(); } }, true);
    button.onclick = async () => {
      if (!active || processing) return;
      processing = true; generation++; button.disabled = true; $('.form-error', box).textContent = '';
      try {
        const saved = await request('customer.booking.cancel', { booking_id:row.id });
        if (!active) return;
        current = saved; drawDetail(current); box.close(); toast('Đã hủy đặt sân. Khung giờ được mở lại.');
      } catch (error) { if (active) formError(box, error); }
      finally { processing = false; button.disabled = false; if (active) { if (current && !confirmation && !history) drawDetail(current); await refresh(); schedule(); } }
    };
  }
  function onFocus() { if (active && !document.hidden) void refresh(); }
  function onVisibility() { if (document.hidden) clearTimeout(timer); else onFocus(); }
  function onStorage(event) { if (['smash-club-workflow-updated-v1','smash-club-invoices-updated-v1'].includes(event.key)) onFocus(); }
  function stop() { active = false; generation++; clearTimeout(timer); dialog?.close(); dialog = null; window.removeEventListener('focus',onFocus); window.removeEventListener('storage',onStorage); window.removeEventListener('pagehide',stop); document.removeEventListener('visibilitychange',onVisibility); }
  stopPrevious = stop;
  if (history) { $('#history-search').oninput = drawHistory; $('#history-status').onchange = drawHistory; }
  $('#retry-booking-read').onclick = refresh;
  window.addEventListener('focus',onFocus); window.addEventListener('storage',onStorage); window.addEventListener('pagehide',stop); document.addEventListener('visibilitychange',onVisibility);
  await refresh(); return { refresh, stop };
}
