import { request } from '../api.js?v=staff-dashboard-20261204';
import { $, $$, esc, icon, formatDate, badge, avatar, link, modal, toast, cloneTemplate } from '../common.js?v=html-20261202';
import { lineChart } from './dashboard.js?v=admin-dashboard-20261204';
import { bookingRecord } from './bookings.js?v=customer-booking-20261204';
import { openBookingForm, bookingDetails } from './booking-actions.js?v=staff-workflow-20261204';

const money = value => new Intl.NumberFormat('vi-VN', { style:'currency', currency:'VND', maximumFractionDigits:2 }).format(Number(value));
let stopPrevious = () => {};
export function initAdminDashboard(initialData) { return initDashboard(initialData, 'admin'); }
export function initStaffDashboard(initialData) { return initDashboard(initialData, 'staff'); }
async function initDashboard(initialData, role) {
  stopPrevious();
  const staff = role === 'staff';
  let active = true, snapshot = null, period = 7, generation = 0, timer = null, loading = false, refreshAgain = false, creating = false, detailLoading = false, details = null, bookingDialog = null;
  const modalOpen = () => Boolean(details || bookingDialog || document.querySelector('dialog[open]'));
  function schedule() { clearTimeout(timer); if (active && !document.hidden) timer = setTimeout(() => { if (modalOpen() || creating || detailLoading) schedule(); else void refresh(); }, 15000); }
  function controls() {
    $('#quick-booking').disabled = !snapshot || snapshot.summary.active_courts === 0 || creating || detailLoading;
    $$('[data-period]').forEach(button => { button.disabled = !snapshot; button.classList.toggle('active', Number(button.dataset.period) === period); });
  }
  function chart() {
    if (!snapshot) return;
    const points = (staff ? snapshot.booking_points : snapshot.revenue_points).slice(-period).map(point => ({ label:formatDate(point.date).slice(0,5), value:Number(staff ? point.count : point.amount) }));
    $('[data-chart-total]').textContent = staff ? `${new Intl.NumberFormat('vi-VN').format(period === 7 ? snapshot.summary.week_bookings : snapshot.summary.period_bookings)} lượt` : money(period === 7 ? snapshot.summary.week_revenue : snapshot.summary.period_revenue);
    $('[data-chart-period]').textContent = `trong ${period} ngày gần nhất`; $('#dashboard-chart').innerHTML = lineChart(points, !staff, money);
  }
  function draw() {
    if (!active || !snapshot) return;
    const { summary:s } = snapshot;
    const name = initialData.user.name || initialData.user.full_name || (staff ? 'Nhân viên' : 'Quản trị viên');
    $('.page-heading p').textContent = `Chào ${name.trim().split(/\s+/).slice(-1)[0]}, cùng bắt đầu một ngày vận hành hiệu quả.`;
    $('[data-today]').textContent = formatDate(snapshot.date);
    const stats = staff ? [String(s.today_bookings), String(s.today_pending), `${s.in_use_courts}<small> / ${s.total_courts} sân</small>`, String(s.today_completed)] : [money(s.today_revenue), String(s.today_bookings), `${s.in_use_courts}<small> / ${s.total_courts} sân</small>`, String(s.total_customers)];
    $$('.stat-value').forEach((node,i) => { node.innerHTML = stats[i]; });
    $$('.stat-bottom')[1].lastElementChild.textContent = `${s.today_pending} lượt đang chờ xác nhận hôm nay`;
    $$('.stat-bottom')[2].lastElementChild.textContent = `${s.available_courts} sân hoạt động còn trống`;
    if (!staff) {
      const small = [money(s.month_revenue), `${s.total_courts} sân`, `${s.available_courts} sân`, `${new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(s.booked_seconds_today / 3600)} giờ`];
      $$('.small-stats strong').forEach((node,i) => node.textContent = small[i]);
      $('[data-revenue-month]').textContent = `Doanh thu tháng ${Number(snapshot.date.slice(5,7))}`;
    }
    const ratio = s.total_courts ? s.in_use_courts / s.total_courts : 0;
    $('.donut-label strong').textContent = Math.round(ratio * 100) + '%';
    $('.donut-wrap svg').setAttribute('aria-label', `${s.in_use_courts} trên ${s.total_courts} sân đang sử dụng`);
    $('.donut-wrap circle:last-child').setAttribute('stroke-dasharray', `${ratio * 433.54} 433.54`);
    $$('.utilization-list strong').forEach((node,i) => node.textContent = [s.in_use_courts,s.available_courts,s.unavailable_courts][i] + ' sân');
    $('tbody').innerHTML = snapshot.today_bookings.length ? snapshot.today_bookings.map(row => `<tr><td><div class="table-person">${avatar({name:row.customer_name})}<div><span class="table-primary">${esc(row.customer_name)}</span><small>#${esc(row.booking_code)}</small></div></div></td><td>${esc(row.court_name)}</td><td>${esc(row.start_time.slice(0,5))} – ${esc(row.end_time.slice(0,5))}</td><td>${badge(row.status)}</td><td><button class="icon-button" type="button" data-dashboard-detail="${row.id}" aria-label="Xem đặt sân ${esc(row.booking_code)}">${icon('eye')}</button></td></tr>`).join('') : '<tr><td colspan="5">Chưa có lịch đặt sân hôm nay.</td></tr>';
    $('.table-pagination>span').textContent = `${s.today_total} lịch đặt sân hôm nay${s.today_cancelled ? ` · ${s.today_cancelled} đã hủy` : ''}`;
    $('.court-status-grid').innerHTML = snapshot.courts.length ? snapshot.courts.map(court => {
      const busy = court.current_booking, status = court.operational_status;
      const label = status === 'active' ? '<span class="badge active"><span class="status-dot"></span>Còn trống</span>' : badge(status);
      const hint = busy ? `${formatDate(busy.booking_date)} · ${busy.start_time.slice(0,5)}–${busy.end_time.slice(0,5)}` : status === 'maintenance' ? 'Sân đang bảo trì' : status === 'inactive' ? 'Sân ngừng hoạt động' : 'Sẵn sàng đón khách';
      return `<a class="court-status-card ${esc(status)}" href="${link(`frontend/${role}/booking-calendar.html?court=${court.id}&date=${snapshot.date}`)}"><div><strong>${esc(court.court_name)}</strong>${label}</div><svg class="court-mini" viewBox="0 0 140 55" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="4" y="3" width="132" height="49" rx="2"/><path d="M4 27h132M20 3v49M120 3v49M20 12h100M20 42h100M70 3v49"/></svg><small>${court.court_type === 'premium' ? 'Cao cấp' : 'Tiêu chuẩn'} · ${esc(hint)}</small></a>`;
    }).join('') : '<p class="hint">Chưa có sân nào trong hệ thống.</p>';
    $('#dashboard-data-note').hidden = staff || s.excluded_payments === 0;
    $('#dashboard-data-note').textContent = !staff && s.excluded_payments ? `Có ${s.excluded_payments} lượt cần kiểm tra đối soát, chưa được cộng vào doanh thu. Vui lòng kiểm tra mục Thanh toán.` : '';
    $$('[data-dashboard-detail]', $('tbody')).forEach(button => { button.onclick = () => { if (!button.disabled) void openDetail(Number(button.dataset.dashboardDetail), button); }; });
    chart(); controls();
  }
  function clear() {
    $$('.stat-value').forEach(node => node.textContent = '—'); $$('.small-stats strong').forEach(node => node.textContent = '—');
    $$('.stat-bottom')[1].lastElementChild.textContent = '—'; $$('.stat-bottom')[2].lastElementChild.textContent = '—';
    $('[data-today]').textContent = '—';
    $$('.utilization-list strong').forEach(node => node.textContent = '—'); $('.donut-label strong').textContent = '—';
    $('.donut-wrap svg').setAttribute('aria-label','Chưa thể tải tình trạng sân'); $('.donut-wrap circle:last-child').setAttribute('stroke-dasharray','0 433.54');
    $('tbody').innerHTML = ''; $('.court-status-grid').innerHTML = ''; $('#dashboard-chart').innerHTML = '';
    $('[data-chart-total]').textContent = '—'; $('[data-chart-period]').textContent = ''; $('.table-pagination>span').textContent = 'Chưa thể tải lịch đặt sân.';
    $('#dashboard-data-note').hidden = true; controls();
  }
  async function refresh() {
    if (!active || creating || detailLoading || modalOpen()) { schedule(); return false; }
    if (loading) { refreshAgain = true; return false; }
    const read = ++generation; loading = true; clearTimeout(timer); $('#dashboard-loading').hidden = Boolean(snapshot); $('#page-content').setAttribute('aria-busy','true');
    try {
      const result = await request(staff ? 'staff.dashboard' : 'admin.dashboard');
      if (!active || read !== generation) return false;
      snapshot = result; $('#dashboard-error').hidden = true; draw(); return true;
    } catch (error) {
      if (!active || read !== generation) return false;
      snapshot = null; clear(); $('[data-dashboard-error]').textContent = error.message; $('#dashboard-error').hidden = false; return false;
    } finally { loading = false; if (active) { $('#dashboard-loading').hidden = true; $('#page-content').setAttribute('aria-busy','false'); if (refreshAgain && !creating && !detailLoading && !modalOpen()) { refreshAgain = false; void refresh(); } else schedule(); } }
  }
  async function create() {
    if (!active || !snapshot || creating || detailLoading || modalOpen()) return;
    creating = true; generation++; clearTimeout(timer); controls();
    try {
      const form = await request('booking.form'); if (!active) return;
      if (!form.courts.some(court => court.status === 'active')) throw new Error('Chưa có sân đang hoạt động để tạo lịch.');
      if (!form.customers.some(customer => customer.status === 'active')) throw new Error('Chưa có khách hàng đang hoạt động. Vui lòng thêm khách hàng trước.');
      const data = { ...initialData, _databaseBookings:true, bookingRules:form.rules, courts:form.courts.map(court => ({...court,id:String(court.id),name:court.court_name,type:court.court_type === 'premium'?'Cao cấp':'Tiêu chuẩn'})), customers:form.customers.map(customer => ({...customer,id:String(customer.id),name:customer.full_name,label:customer.full_name+' · '+customer.phone})), services:[],invoices:[],payments:[] };
      const box = openBookingForm(data, async () => { bookingDialog = null; generation++; await refresh(); }); bookingDialog = box;
      box.addEventListener('close', () => { if (bookingDialog === box) bookingDialog = null; if (active) schedule(); }, {once:true});
    } catch (error) { if (active) toast(error.message,'error'); }
    finally { creating = false; if (active) { controls(); schedule(); } }
  }
  async function openDetail(id, button) {
    if (!active || creating || detailLoading || modalOpen()) return; detailLoading = true; button.disabled = true; controls();
    try {
      const row = await request('booking.detail', {id}); if (!active) return;
      const content = cloneTemplate('dashboard-booking-detail-template');
      const context = { ...initialData, _databaseBookings:true, customers:[{id:String(row.customer_id),name:row.customer_name,phone:row.customer_phone}], courts:[{id:String(row.court_id),name:row.court_name}],services:[] };
      const body = bookingDetails(context, bookingRecord(row)); const hint = $('[data-no-services]', body); if (hint && Number(row.service_fee) > 0) hint.textContent = 'Phí dịch vụ đã lưu trong đơn; chưa có chi tiết từng dịch vụ.';
      $('[data-dashboard-booking-details]',content).append(body); $('[data-dashboard-manage-booking]',content).href = link(`frontend/${role}/bookings.html?q=${encodeURIComponent(row.booking_code)}`);
      const box = modal(`Chi tiết đặt sân #${row.booking_code}`,content,{wide:true}); details = box;
      box.addEventListener('close', () => { if (details === box) details = null; if (active) schedule(); }, {once:true});
    } catch (error) { if (active) toast(error.message,'error'); }
    finally { detailLoading = false; button.disabled = false; if (active) controls(); }
  }
  function onFocus() { if (active && !document.hidden && !modalOpen()) void refresh(); }
  function onVisibility() { if (document.hidden) clearTimeout(timer); else onFocus(); }
  function onStorage(event) { if (['smash-club-workflow-updated-v1','smash-club-invoices-updated-v1'].includes(event.key)) onFocus(); }
  function stop() { active = false; generation++; clearTimeout(timer); details?.close(); bookingDialog?.close(); details = null; bookingDialog = null; window.removeEventListener('focus',onFocus); window.removeEventListener('storage',onStorage); window.removeEventListener('pagehide',stop); document.removeEventListener('visibilitychange',onVisibility); }
  stopPrevious = stop;
  $$('[data-period]').forEach(button => { button.onclick = () => { if (button.disabled) return; period = Number(button.dataset.period) === 30 ? 30 : 7; chart(); controls(); }; });
  $('#quick-booking').onclick = create; $('#retry-dashboard').onclick = refresh;
  window.addEventListener('focus',onFocus); window.addEventListener('storage',onStorage); window.addEventListener('pagehide',stop); document.addEventListener('visibilitychange',onVisibility);
  controls(); await refresh(); return {refresh,stop};
}
