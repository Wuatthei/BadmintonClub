import { request } from '../api.js?v=html-20261202';
import { $, $$, esc, options, formatDate, localDate, shiftDate, personName, toast } from '../common.js?v=html-20261202';
import { openBookingDetails, openBookingForm, hours } from './booking-actions.js?v=html-20261202';

export function renderCalendar(initialData) {
  let data = initialData; let date = localDate();
  let courtFilter = new URLSearchParams(location.search).get('court') || '';
  const refresh = async () => { data = await request('read'); draw(); };
  $('#calendar-court').innerHTML=options(data.courts,courtFilter,'Tất cả sân');
  function draw() {
    $('#calendar-date').value = date;
    $('#calendar-day-label').textContent = `${new Intl.DateTimeFormat('vi-VN', { weekday: 'long' }).format(new Date(`${date}T12:00:00`))}, ${formatDate(date)}`;
    const courts = data.courts.filter(item => !courtFilter || item.id === courtFilter);
    $('#timeline-rows').innerHTML = `${courts.map(court => `<div class="timeline-row"><div class="timeline-court"><strong>${esc(court.name)}</strong><small>${esc(court.type)}</small></div><div class="timeline-track">${hours(6, 22).map(hour => `<button class="timeline-cell" data-empty-court="${esc(court.id)}" data-hour="${hour}" ${court.status !== 'active' || hour < data.settings.open || hour >= data.settings.close || date < localDate() ? 'disabled' : ''} aria-label="Đặt ${esc(court.name)}, ${formatDate(date)}, ${hour}">+</button>`).join('')}${data.bookings.filter(item => item.courtId === court.id && item.date === date && item.status !== 'cancelled').map(item => {
      const start = Number(item.start.slice(0, 2)); const end = Number(item.end.slice(0, 2));
      return `<button class="timeline-event ${item.status}" data-start="${start}" data-end="${end}" data-booking="${item.id}" aria-label="${esc(personName(data, item.customerId))}, ${item.start} đến ${item.end}"><strong>${esc(personName(data, item.customerId))}</strong><small>${item.start} – ${item.end}</small></button>`;
    }).join('')}</div></div>`).join('')}`;
    $$('[data-empty-court]').forEach(button => { button.onclick = () => openBookingForm(data, refresh, { courtId: button.dataset.emptyCourt, date, start: button.dataset.hour, end: `${String(Number(button.dataset.hour.slice(0, 2)) + 1).padStart(2, '0')}:00` }); });
    $$('[data-booking]').forEach(button => { button.style.setProperty('--start',Number(button.dataset.start)); button.style.setProperty('--end',Number(button.dataset.end)); button.onclick = () => openBookingDetails(data, data.bookings.find(item => item.id === button.dataset.booking), refresh); });
  }
  $('#calendar-date').onchange = event => { if (event.target.value) { date = event.target.value; draw(); } };
  $('#previous-day').onclick = () => { date = shiftDate(date, -1); draw(); };
  $('#next-day').onclick = () => { date = shiftDate(date, 1); draw(); };
  $('#today').onclick = () => { date = localDate(); draw(); };
  $('#calendar-court').onchange = event => { courtFilter = event.target.value; draw(); };
  $('#new-calendar-booking').onclick = () => { if (date < localDate()) return toast('Vui lòng chọn hôm nay hoặc ngày trong tương lai.', 'error'); openBookingForm(data, refresh, { date }); };
  draw();
}
