import { request } from '../api.js?v=staff-checkin-cancel-20261204';
import { $, $$, badge, esc, formatDate, empty, toast, modal, formError, cloneTemplate } from '../common.js?v=html-20261202';
import { bookingRecord } from '../admin/bookings.js?v=staff-bookings-20261203';
import { bookingDetails } from '../admin/booking-actions.js?v=staff-workflow-20261204';

const money = value => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 2 }).format(Number(value));
let stopPrevious = () => {};

export async function renderWorkflow(initialData, page) {
  stopPrevious();
  const checkin = page === 'check-in';
  let rows = [], active = true, generation = 0, timer = null, processing = null, detailDialog = null, checkoutDialog = null, deleteDialog = null;
  const context = row => ({ ...initialData, _databaseBookings: true, customers: [], services: [], invoices: [], payments: [], courts: [{ id: String(row.court_id), name: row.court_name }] });
  function schedule() { clearTimeout(timer); if (active && !document.hidden && processing === null) timer = setTimeout(() => { if (deleteDialog) schedule(); else void refresh(); }, 10000); }
  function draw() {
    if (!active) return;
    $('#workflow-grid').innerHTML = rows.length ? rows.map(row => `<article class="panel workflow-card"><div class="workflow-top"><strong class="table-id">#${esc(row.booking_code)}</strong>${badge(row.status)}</div><h3>${esc(row.court_name)}</h3><p class="workflow-customer">${esc(row.customer_name)}</p><div class="detail-grid"><div><span>Ngày chơi</span><strong>${formatDate(row.booking_date)}</strong></div><div><span>Khung giờ</span><strong>${esc(row.start_time.slice(0,5))} – ${esc(row.end_time.slice(0,5))}</strong></div><div><span>Tổng tiền hiện tại</span><strong>${money(row.total_amount)}</strong></div><div><span>Thanh toán</span>${badge(row.payment_status)}</div><div><span>Phí dịch vụ đã lưu</span><strong>${money(row.service_fee)}</strong></div></div>${row.unavailable_reason ? `<p class="hint">${esc(row.unavailable_reason)}</p>` : ''}<div class="modal-actions"><button class="button secondary" type="button" data-detail="${row.id}">Chi tiết</button>${checkin ? `<button class="button" type="button" data-checkin="${row.id}" ${!row.can_process || processing !== null ? 'disabled' : ''}>${processing === row.id ? (deleteDialog ? 'Đang xóa...' : 'Đang nhận...') : 'Nhận sân'}</button>` : `<button class="button secondary" type="button" disabled title="Chức năng thêm dịch vụ đang chờ hỗ trợ.">Dịch vụ</button><button class="button" type="button" data-checkout="${row.id}" ${processing !== null ? 'disabled' : ''}>Trả sân</button>`}</div></article>`).join('') : `<div class="panel workflow-empty">${empty(checkin ? 'Chưa có đơn đã xác nhận cần nhận sân.' : 'Chưa có sân đang sử dụng cần trả sân.')}</div>`;
    $$('[data-detail]', $('#workflow-grid')).forEach(button => { button.onclick = async () => {
      if (button.disabled || processing !== null || deleteDialog) return; button.disabled = true;
      try {
        const row = await request('booking.detail', { id: Number(button.dataset.detail) });
        if (!active || processing !== null || deleteDialog) return;
        detailDialog?.close();
        const content = bookingDetails(context(row), bookingRecord(row));
        const serviceHint = $('[data-no-services]', content);
        if (serviceHint && Number(row.service_fee) > 0) serviceHint.textContent = 'Phí dịch vụ đã ghi nhận trong đơn. Chưa có chi tiết từng dịch vụ.';
        const wrapper = checkin ? cloneTemplate('checkin-details-template') : content;
        if (checkin) $('[data-workflow-booking-details]', wrapper).append(content);
        const dialog = modal(`Chi tiết đặt sân #${row.booking_code}`, wrapper, { wide: true }); detailDialog = dialog;
        dialog.addEventListener('close', () => { if (detailDialog === dialog) detailDialog = null; }, { once: true });
        if (checkin) {
          const remove = $('[data-delete-booking]', dialog);
          remove.disabled = row.status !== 'confirmed' || row.payment_status !== 'unpaid' || Number(row.service_fee) !== 0 || Number(row.discount) !== 0;
          $('[data-delete-booking-hint]', dialog).textContent = remove.disabled
            ? 'Chỉ xóa lượt đặt đã xác nhận, chưa nhận sân, chưa thanh toán và chưa có phí dịch vụ hoặc giảm giá.'
            : 'Lượt đặt sẽ chuyển sang Đã hủy và được bỏ khỏi danh sách Nhận sân. Tài khoản khách hàng và hóa đơn đã lập được giữ lại.';
          remove.onclick = () => { if (!remove.disabled) openDelete(row); };
        }
      } catch (error) { if (active) toast(error.message, 'error'); }
      finally { button.disabled = false; }
    }; });
    $$('[data-checkin]', $('#workflow-grid')).forEach(button => { button.onclick = () => { if (!button.disabled) void process(Number(button.dataset.checkin)); }; });
    $$('[data-checkout]', $('#workflow-grid')).forEach(button => { button.onclick = () => {
      if (button.disabled || processing !== null) return;
      const id = Number(button.dataset.checkout), row = rows.find(item => item.id === id);
      if (!row) return;
      checkoutDialog?.close();
      const dialog = modal('Xác nhận trả sân?', 'confirm-template'); checkoutDialog = dialog;
      dialog.addEventListener('close', () => { if (checkoutDialog === dialog) checkoutDialog = null; }, { once: true });
      $('[data-confirm-message]', dialog).textContent = `Kết thúc lượt chơi ${row.booking_code} tại ${row.court_name}? Hóa đơn đã có sẽ được giữ nguyên; đơn chưa có hóa đơn sẽ được lập từ chi phí đã lưu.`;
      const confirm = $('[data-confirm]', dialog); confirm.textContent = 'Xác nhận trả sân';
      let pending = false;
      dialog.addEventListener('cancel', event => { if (pending) event.preventDefault(); });
      dialog.addEventListener('click', event => { if (pending && (event.target === dialog || event.target.closest('[data-close]'))) { event.preventDefault(); event.stopImmediatePropagation(); } }, true);
      confirm.onclick = async () => {
        if (pending || processing !== null) return;
        pending = true; confirm.disabled = true; $('.form-error', dialog).textContent = '';
        try { await process(id, dialog); }
        finally { pending = false; confirm.disabled = false; }
      };
    }; });
  }
  function openDelete(row) {
    if (!active || processing !== null || deleteDialog) return;
    generation++; clearTimeout(timer);
    const dialog = modal('Xóa đặt sân khỏi danh sách Nhận sân?', 'confirm-template'); deleteDialog = dialog;
    $('[data-confirm-message]', dialog).textContent = `Xóa lượt đặt #${row.booking_code} của ${row.customer_name} tại ${row.court_name}? Đơn sẽ chuyển sang Đã hủy, khung giờ được mở lại. Tài khoản khách hàng và hóa đơn đã lập vẫn được giữ; không thực hiện hoàn tiền.`;
    const confirm = $('[data-confirm]', dialog); confirm.textContent = 'Xóa đặt sân';
    let pending = false;
    dialog.addEventListener('close', () => { if (deleteDialog === dialog) deleteDialog = null; if (active && processing === null) void refresh(); }, { once: true });
    dialog.addEventListener('cancel', event => { if (pending) event.preventDefault(); });
    dialog.addEventListener('click', event => { if (pending && (event.target === dialog || event.target.closest('[data-close]'))) { event.preventDefault(); event.stopImmediatePropagation(); } }, true);
    confirm.onclick = async () => {
      if (!active || pending || processing !== null) return;
      pending = true; processing = row.id; generation++; clearTimeout(timer); draw();
      confirm.disabled = true; $('.form-error', dialog).textContent = '';
      try {
        await request('staff.cancelBooking', { booking_id: row.id });
        if (!active) return;
        rows = rows.filter(item => item.id !== row.id);
        detailDialog?.close(); detailDialog = null; dialog.close();
        toast('Đã xóa khỏi danh sách Nhận sân. Đơn được lưu với trạng thái Đã hủy.');
      } catch (error) { if (active) formError(dialog, error); }
      finally {
        pending = false; processing = null; confirm.disabled = false;
        if (active) { draw(); $('#workflow-loading').hidden = true; $('#workflow-grid').setAttribute('aria-busy', 'false'); await refresh(); }
      }
    };
  }
  async function refresh() {
    if (!active || processing !== null) return false;
    if (deleteDialog) { schedule(); return false; }
    const id = ++generation; clearTimeout(timer);
    $('#workflow-loading').hidden = rows.length > 0; $('#workflow-grid').setAttribute('aria-busy', 'true');
    try {
      const result = await request('staff.workflow', { stage: page });
      if (!active || id !== generation) return false;
      rows = result.bookings; draw(); $('#workflow-error').hidden = true; return true;
    } catch (error) {
      if (!active || id !== generation) return false;
      rows = []; $('#workflow-grid').innerHTML = ''; detailDialog?.close(); detailDialog = null;
      $('[data-workflow-error]').textContent = error.message; $('#workflow-error').hidden = false; return false;
    } finally {
      if (active && id === generation) { $('#workflow-loading').hidden = true; $('#workflow-grid').setAttribute('aria-busy', 'false'); schedule(); }
    }
  }
  async function process(id, dialog = null) {
    if (!active || processing !== null || deleteDialog) return;
    processing = id; generation++; clearTimeout(timer); draw();
    try {
      await request(checkin ? 'staff.checkin' : 'staff.checkout', { booking_id: id });
      if (!active) return;
      rows = rows.filter(row => row.id !== id); detailDialog?.close(); detailDialog = null;
      dialog?.close(); toast(checkin ? 'Đã nhận sân. Đơn đã chuyển sang Trả sân & dịch vụ.' : 'Đã trả sân. Đơn đã hoàn thành.');
    } catch (error) {
      if (active) { if (dialog) formError(dialog, error); else toast(error.message, 'error'); }
    } finally {
      processing = null;
      if (active) { draw(); $('#workflow-loading').hidden = true; $('#workflow-grid').setAttribute('aria-busy', 'false'); await refresh(); }
    }
  }
  function onFocus() { if (active && !document.hidden) void refresh(); }
  function onVisibility() { if (document.hidden) clearTimeout(timer); else onFocus(); }
  function onStorage(event) { if (event.key === 'smash-club-workflow-updated-v1') onFocus(); }
  function stop() {
    active = false; generation++; clearTimeout(timer); deleteDialog?.close(); deleteDialog = null; detailDialog?.close(); detailDialog = null; checkoutDialog?.close(); checkoutDialog = null;
    window.removeEventListener('focus', onFocus); window.removeEventListener('storage', onStorage); window.removeEventListener('pagehide', stop); document.removeEventListener('visibilitychange', onVisibility);
  }
  stopPrevious = stop; $('#retry-workflow').onclick = refresh;
  window.addEventListener('focus', onFocus); window.addEventListener('storage', onStorage); window.addEventListener('pagehide', stop); document.addEventListener('visibilitychange', onVisibility);
  await refresh();
  return { refresh, stop };
}
