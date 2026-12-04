import { request } from '../api.js?v=staff-booking-create-20261203';
import { $, $$, esc, options, formatDate, shiftDate, toast, modal } from '../common.js?v=html-20261202';
import { STATUS_LABELS } from '../config.js';
import { hours, openBookingForm, bookingDetails } from './booking-actions.js?v=staff-booking-create-20261203';
import { bookingRecord } from './bookings.js?v=calendar-20261203';

const POLL_MS = 15000;
let stopPrevious = () => {};
export function timeHours(value) {
  if (typeof value !== 'string' || !/^(?:(?:[01][0-9]|2[0-3]):[0-5][0-9](?::[0-5][0-9])?|24:00(?::00)?)$/.test(value)) throw new Error('Khung giờ đặt sân không hợp lệ.');
  const [hour, minute, second = 0] = value.split(':').map(Number);
  return hour + minute / 60 + second / 3600;
}
export function eventHours(start, end) {
  const first = timeHours(start), last = timeHours(end);
  if (last <= first) throw new Error('Giờ kết thúc lịch đặt sân không hợp lệ.');
  return Math.min(23, last) > Math.max(6, first) ? { start: Math.max(6, first), end: Math.min(23, last) } : null;
}
const courtRecord = court => ({ ...court, id: String(court.id), name: court.court_name, type: court.court_type === 'premium' ? 'Cao cấp' : 'Tiêu chuẩn' });

export const initAdminCalendar = initialData => initCalendar(initialData, false);
export const initStaffCalendar = initialData => initCalendar(initialData, true);

async function initCalendar(initialData, isStaff) {
  stopPrevious();
  const params = new URLSearchParams(location.search);
  let date = params.get('date') || null, courtFilter = params.get('court') || '';
  let data = null, generation = 0, active = true, timer = null, ready = false, creating = false;
  const current = () => active && !document.hidden;
  const modalOpen = () => Boolean(document.querySelector('dialog[open]'));
  function stop() {
    active = false; generation++; clearTimeout(timer);
    window.removeEventListener('focus', onFocus); window.removeEventListener('pagehide', stop);
    document.removeEventListener('visibilitychange', onVisibility);
  }
  stopPrevious = stop;
  function schedule() {
    clearTimeout(timer);
    if (current()) timer = setTimeout(() => { if (modalOpen()) schedule(); else void load(date); }, POLL_MS);
  }
  function draw() {
    const courts = data.courts.filter(court => !courtFilter || court.id === courtFilter);
    const visibleBookings = data.bookings.filter(booking => !courtFilter || booking.courtId === courtFilter);
    $('#calendar-date').value = date;
    $('#calendar-day-label').textContent = `${new Intl.DateTimeFormat('vi-VN', { weekday: 'long' }).format(new Date(`${date}T12:00:00`))}, ${formatDate(date)}`;
    $('#calendar-court').innerHTML = options(data.courts, courtFilter, 'Tất cả sân');
    $('#timeline-rows').innerHTML = courts.map(court => {
      const bookings = visibleBookings.filter(booking => booking.courtId === court.id);
      return `<div class="timeline-row"><div class="timeline-court"><strong>${esc(court.name)}</strong><small>${esc(court.type)} · ${esc(STATUS_LABELS[court.status])}</small></div><div class="timeline-track">${hours(6, 22).map(hour => {
        const first = timeHours(hour), last = first + 1;
        const busy = bookings.some(booking => first < timeHours(booking.end_time) && last > timeHours(booking.start_time));
        const past = date < data.bookingRules.today || (date === data.bookingRules.today && new Date(`${date}T${hour}:00+07:00`).getTime() <= Date.parse(data.bookingRules.now));
        const disabled = court.status !== 'active' || hour < data.bookingRules.open || hour >= data.bookingRules.close || past || busy;
        return `<button type="button" class="timeline-cell" data-calendar-court="${esc(court.id)}" data-hour="${hour}" ${disabled ? 'disabled' : ''} aria-label="Đặt ${esc(court.name)}, ${formatDate(date)}, ${hour}">+</button>`;
      }).join('')}${bookings.map(booking => {
        const bounds = eventHours(booking.start_time, booking.end_time);
        if (!bounds) return '';
        return `<button type="button" class="timeline-event ${booking.status}" data-start="${bounds.start}" data-end="${bounds.end}" data-calendar-booking="${booking.databaseId}" aria-label="${esc(booking.id)}, ${esc(booking.customerName)}, ${esc(booking.start)} đến ${esc(booking.end)}"><strong>${esc(booking.customerName)}</strong><small>${esc(booking.start)} – ${esc(booking.end)}</small></button>`;
      }).join('')}</div></div>`;
    }).join('');
    $$('[data-calendar-court]').forEach(button => { button.onclick = () => { if (!button.disabled) void createBooking({ courtId: button.dataset.calendarCourt, date, start: button.dataset.hour, end: `${String(Number(button.dataset.hour.slice(0, 2)) + 1).padStart(2, '0')}:00` }); }; });
    $$('[data-calendar-booking]').forEach(button => {
      button.style.setProperty('--start', Number(button.dataset.start)); button.style.setProperty('--end', Number(button.dataset.end));
      button.onclick = async () => {
        if (button.disabled) return;
        button.disabled = true;
        const selectedDate = date, selectedGeneration = generation;
        try {
          const result = isStaff ? await request('calendar.read', { date: selectedDate }) : await request('booking.detail', { id: Number(button.dataset.calendarBooking) });
          if (!active || !data || date !== selectedDate || generation !== selectedGeneration) return;
          const row = isStaff ? result.bookings.find(item => item.id === Number(button.dataset.calendarBooking)) : result;
          if (!row) throw new Error('Lịch đặt sân không còn trong ngày này. Vui lòng tải lại lịch.');
          const booking = bookingRecord(row);
          const context = isStaff ? { ...data, courts: result.courts.map(courtRecord) } : data;
          modal(`Chi tiết đặt sân #${booking.id}`, bookingDetails(context, booking), { wide: true });
        } catch (error) { toast(error.message, 'error'); }
        finally { button.disabled = false; }
      };
    });
    const outside = visibleBookings.filter(booking => !eventHours(booking.start_time, booking.end_time)).length;
    const message = !data.courts.length ? (isStaff ? 'Chưa có sân nào trong hệ thống.' : 'Chưa có sân nào trong hệ thống. Hãy thêm sân tại Quản lý sân.')
      : !courts.length ? 'Không có sân phù hợp.' : outside ? `Có ${outside} lịch nằm ngoài khung 06:00–23:00. Xem tại Quản lý đặt sân.`
        : !visibleBookings.length ? 'Chưa có lịch đặt sân trong ngày này.' : '';
    $('#calendar-empty').textContent = message; $('#calendar-empty').hidden = !message;
    $('#new-calendar-booking').disabled = creating || date < data.bookingRules.today || !data.courts.some(court => court.status === 'active');
  }
  async function load(selectedDate) {
    clearTimeout(timer);
    const id = ++generation;
    const keepRows = data?.calendarDate === selectedDate;
    ready = false; $('#new-calendar-booking').disabled = true;
    $('#calendar-loading').hidden = keepRows; $('#calendar-error').hidden = true; $('#calendar-empty').hidden = true;
    $('#timeline').setAttribute('aria-busy', 'true');
    // Không để các ô của ngày cũ trông như dữ liệu của ngày vừa chọn.
    if (!keepRows) $('#timeline-rows').innerHTML = '';
    try {
      const result = await request('calendar.read', selectedDate ? { date: selectedDate } : {});
      if (!active || id !== generation) return false;
      date = result.date;
      data = { ...initialData, calendarDate: date, _databaseBookings: true, courts: result.courts.map(courtRecord), bookings: result.bookings.map(bookingRecord),
        customers: [], services: [], invoices: [], payments: [], bookingRules: result.rules };
      // Validate times before exposing any empty slot or event.
      data.bookings.forEach(booking => { eventHours(booking.start_time, booking.end_time); });
      if (courtFilter && !data.courts.some(court => court.id === courtFilter)) courtFilter = '';
      draw(); ready = true; return true;
    } catch (error) {
      if (!active || id !== generation) return false;
      data = null; $('#timeline-rows').innerHTML = ''; $('#calendar-empty').hidden = true;
      $('[data-calendar-error]').textContent = error.message; $('#calendar-error').hidden = false;
      return false;
    } finally {
      if (active && id === generation) { $('#calendar-loading').hidden = true; $('#timeline').setAttribute('aria-busy', 'false'); schedule(); }
    }
  }
  async function createBooking(values) {
    if (!ready || !data || creating) return;
    const selectedDate = date, selectedGeneration = generation;
    creating = true;
    $('#new-calendar-booking').disabled = true;
    try {
      const form = await request('booking.form');
      if (!active || !ready || !data || date !== selectedDate || generation !== selectedGeneration) return;
      const context = { ...data, _databaseBookings: true, bookingRules: form.rules, courts: form.courts.map(courtRecord),
        customers: form.customers.map(customer => ({ ...customer, id: String(customer.id), name: customer.full_name, label: customer.full_name + ' · ' + customer.phone })) };
      if (!context.courts.some(court => court.status === 'active')) throw new Error('Chưa có sân đang hoạt động để tạo lịch.');
      openBookingForm(context, async saved => {
        date = saved.booking_date;
        if (courtFilter && courtFilter !== String(saved.court_id)) courtFilter = '';
        await load(date);
      }, values);
    } catch (error) { toast(error.message, 'error'); }
    finally { creating = false; if (active && ready && data) $('#new-calendar-booking').disabled = date < data.bookingRules.today || !data.courts.some(court => court.status === 'active'); }
  }
  function onFocus() { if (current() && !modalOpen()) void load(date); }
  function onVisibility() { if (document.hidden) clearTimeout(timer); else onFocus(); }
  $('#calendar-date').onchange = event => { if (event.target.value) { date = event.target.value; void load(date); } };
  $('#previous-day').onclick = () => { if (date) { date = shiftDate(date, -1); void load(date); } };
  $('#next-day').onclick = () => { if (date) { date = shiftDate(date, 1); void load(date); } };
  $('#today').onclick = () => { date = null; void load(null); };
  $('#calendar-court').onchange = event => { courtFilter = event.target.value; if (ready && data) draw(); };
  $('#new-calendar-booking').onclick = () => { void createBooking({ date }); };
  $('#retry-calendar').onclick = () => { void load(date); };
  window.addEventListener('focus', onFocus); window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', onVisibility);
  await load(date);
  return { refresh: () => load(date), stop };
}
