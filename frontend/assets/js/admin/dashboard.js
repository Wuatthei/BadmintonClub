import { request } from '../api.js?v=html-20261202';
import { $, $$, esc, icon, money, formatDate, badge, avatar, personName, courtName, localDate, shiftDate, link } from '../common.js?v=html-20261202';
import { openBookingForm, openBookingDetails } from './booking-actions.js?v=html-20261202';


export function lineChart(points, currency = true, formatCurrency = money) {
  const width = 700, height = 215, left = 54, right = 16, top = 15, bottom = 32;
  const max = Math.max(1, ...points.map(point => point.value)) * 1.2;
  const x = index => left + index * (width - left - right) / Math.max(1, points.length - 1);
  const y = value => height - bottom - value / max * (height - top - bottom);
  const path = points.map((point, index) => `${index ? 'L' : 'M'}${x(index).toFixed(1)},${y(point.value).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${width} ${height}" class="chart-svg" role="img" aria-label="${currency ? 'Biểu đồ doanh thu' : 'Biểu đồ lượt đặt sân'}"><defs><linearGradient id="chart-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#72b987" stop-opacity=".28"/><stop offset="100%" stop-color="#c5e2c9" stop-opacity=".02"/></linearGradient></defs>${Array.from({ length: 5 }, (_, index) => { const value = max * index / 4; return `<line x1="${left}" y1="${y(value)}" x2="${width - right}" y2="${y(value)}" stroke="#e9eee9" stroke-dasharray="3 5"/><text x="${left - 10}" y="${y(value) + 4}" text-anchor="end">${currency ? value >= 1000000 ? `${(value / 1000000).toFixed(1)}tr` : `${Math.round(value / 1000)}k` : Math.round(value)}</text>`; }).join('')}<path d="${path} L${x(points.length - 1)},${height - bottom} L${left},${height - bottom}Z" fill="url(#chart-area)"/><path d="${path}" fill="none" stroke="#4c9c68" stroke-width="2.7" stroke-linejoin="round"/>${points.map((point, index) => `<circle cx="${x(index)}" cy="${y(point.value)}" r="3.5" fill="white" stroke="#4c9c68" stroke-width="2"><title>${esc(point.label)}: ${currency ? formatCurrency(point.value) : point.value}</title></circle>${points.length <= 12 || index % Math.ceil(points.length / 7) === 0 || index === points.length - 1 ? `<text x="${x(index)}" y="${height - 9}" text-anchor="middle">${esc(point.label)}</text>` : ''}`).join('')}</svg>`;
}
export function dailyPoints(data, days, revenue = true, endDate = localDate()) {
  return Array.from({ length: days }, (_, index) => {
    const date = shiftDate(endDate, index - days + 1);
    const value = revenue ? data.payments.filter(item => localDate(new Date(item.time)) === date).reduce((sum, item) => sum + item.amount, 0) : data.bookings.filter(item => item.date === date && item.status !== 'cancelled').length;
    return { date, label: formatDate(date).slice(0, 5), value };
  });
}
export async function renderDashboard(data) {
  const role = data.user.role; const staff = role === 'staff'; const today = localDate();
  const current = data.bookings.filter(item => item.date === today);
  const active = data.courts.filter(item => item.status === 'active');
  const using = new Set(current.filter(item => item.status === 'in_use').map(item => item.courtId)).size;
  const todayRevenue = data.payments.filter(item => localDate(new Date(item.time)) === today).reduce((sum, item) => sum + item.amount, 0);
  const monthRevenue = data.payments.filter(item => localDate(new Date(item.time)).slice(0, 7) === today.slice(0, 7)).reduce((sum, item) => sum + item.amount, 0);
  const refresh = async () => renderDashboard(await request('read'));
  bindDashboard(data, { staff, current, active, using, todayRevenue, monthRevenue, today });
  function draw(days) {
    const points = dailyPoints(data, days, !staff);
    $('[data-chart-total]').textContent = staff ? `${points.reduce((sum,item)=>sum+item.value,0)} lượt` : money(points.reduce((sum,item)=>sum+item.value,0)); $('[data-chart-period]').textContent = `trong ${days} ngày gần nhất`; $('#dashboard-chart').innerHTML = lineChart(points, !staff);
  }
  draw(7);
  $$('[data-period]').forEach(button => { button.onclick = () => { $$('[data-period]').forEach(item => item.classList.toggle('active', item === button)); draw(Number(button.dataset.period)); }; });
  $('#quick-booking').onclick = () => openBookingForm(data, refresh);
  $$('[data-detail]').forEach(button => { button.onclick = () => openBookingDetails(data, data.bookings.find(item => item.id === button.dataset.detail), refresh); });
}

function bindDashboard(data, values) {
  const { staff, current, active, using, todayRevenue, monthRevenue, today } = values;
  $('.page-heading p').textContent = `Chào ${data.user.name.split(' ').slice(-1)[0]}, cùng bắt đầu một ngày vận hành hiệu quả.`;
  $('[data-today]').textContent = formatDate(today);
  const stats = staff ? [current.filter(x => x.status !== 'cancelled').length,current.filter(x => x.status === 'pending').length,`${using}<small> / ${active.length} sân</small>`,current.filter(x => x.status === 'completed').length]
    : [money(todayRevenue),current.filter(x => x.status !== 'cancelled').length,`${using}<small> / ${data.courts.length} sân</small>`,data.customers.length];
  $$('.stat-value').forEach((node,index) => { node.innerHTML = String(stats[index]); });
  if (!staff) {
    const small = [money(monthRevenue),`${data.courts.length} sân`,`${Math.max(0,active.length-using)} sân`,`${current.filter(x=>x.status!=='cancelled').reduce((sum,x)=>sum+Number(x.end.slice(0,2))-Number(x.start.slice(0,2)),0)} giờ`];
    $$('.small-stats strong').forEach((node,index)=>node.textContent=small[index]);
    $('[data-revenue-month]').textContent = `Doanh thu tháng ${Number(today.slice(5,7))}`;
    $$('.stat-bottom')[2].lastElementChild.textContent = `${Math.max(0,active.length-using)} sân hoạt động còn trống`;
    $$('.stat-bottom')[1].lastElementChild.textContent = `${current.filter(x=>x.status==='pending').length} lượt đang chờ xác nhận`;
  }
  const percent = active.length ? Math.round(using/active.length*100) : 0;
  $('.donut-label strong').textContent = percent+'%';
  $('.donut-wrap svg').setAttribute('aria-label',`${using} trên ${active.length} sân đang sử dụng`);
  $('.donut-wrap circle:last-child').setAttribute('stroke-dasharray',`${active.length ? using/active.length*433.54 : 0} 433.54`);
  $$('.utilization-list strong').forEach((node,index)=>node.textContent=[using,Math.max(0,active.length-using),data.courts.length-active.length][index]+' sân');
  $('tbody').innerHTML = current.slice(0,6).map(item=>`<tr><td><div class="table-person">${avatar({name:personName(data,item.customerId)})}<div><span class="table-primary">${esc(personName(data,item.customerId))}</span><small>#${esc(item.id)}</small></div></div></td><td>${esc(courtName(data,item.courtId))}</td><td>${esc(item.start)} – ${esc(item.end)}</td><td>${badge(item.status)}</td><td><button class="icon-button" data-detail="${esc(item.id)}" aria-label="Xem đặt sân ${esc(item.id)}">${icon('eye')}</button></td></tr>`).join('');
  $('.table-pagination>span').textContent = `${current.length} lịch đặt sân hôm nay`;
  $('.court-status-grid').innerHTML = data.courts.slice(0,6).map(court=>{
    const booking=current.find(x=>x.courtId===court.id&&x.status==='in_use'); const status=court.status==='active'?(booking?'in_use':'active'):court.status;
    return `<a class="court-status-card ${esc(status)}" href="${link(`frontend/${data.user.role}/booking-calendar.html?court=${encodeURIComponent(court.id)}`)}"><div><strong>${esc(court.name)}</strong>${badge(status==='active'?'Còn trống':status)}</div><svg class="court-mini" viewBox="0 0 140 55" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="4" y="3" width="132" height="49" rx="2"/><path d="M4 27h132M20 3v49M120 3v49M20 12h100M20 42h100M70 3v49"/></svg><small>${esc(court.type)} · ${booking?`${esc(booking.start)}–${esc(booking.end)}`:'Sẵn sàng đón khách'}</small></a>`;
  }).join('');
}
