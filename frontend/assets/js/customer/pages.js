import { request } from '../api.js?v=customer-booking-20261204';

import { $, $$, esc, link, money, formatDate, badge, imageSource, empty, localDate, toast } from '../common.js?v=html-20261202';
import { bookingDetails, openBookingDetails } from '../admin/booking-actions.js?v=html-20261202';

let courtReadGeneration = 0;
function publicCourtImage(image) {
  if (typeof image === 'string' && !image.includes('..') && /^(?:backend\/uploads\/courts\/court_[a-f0-9]{32}\.(?:jpg|png|webp)|frontend\/assets\/images\/[a-zA-Z0-9_/-]+\.(?:svg|jpg|jpeg|png|webp))$/.test(image)) return link(image);
  if (typeof image === 'string' && /^[a-zA-Z0-9_-]+\.(?:svg|jpg|jpeg|png|webp)$/.test(image)) return imageSource(image);
  return imageSource(null);
}
export const publicCourtRecord = row => ({ ...row, _databaseCourt: true, id: String(row.id), name: row.court_name, type: row.court_type === 'premium' ? 'Cao cấp' : 'Tiêu chuẩn', price: Number(row.price), description: row.description || '', imageUrl: publicCourtImage(row.image) });
const courtPrice = court => court._databaseCourt ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 2 }).format(court.price) : money(court.price);

export function courtCard(court) {
  return `<article class="court-card"><div class="court-card-image"><img src="${esc(court._databaseCourt ? court.imageUrl : imageSource(court.image))}" alt="Không gian ${esc(court.name)}" loading="lazy">${badge(court.status)}<span class="court-type">${esc(court.type)}</span></div><div class="court-card-body"><div class="court-card-title"><h3>${esc(court.name)}</h3><span>${esc(court._databaseCourt ? court.court_code : 'Thảm PVC · Trong nhà')}</span></div><p>${esc(court.description)}</p><div class="court-card-bottom"><div class="price">${courtPrice(court)}<small> / giờ, từ</small></div><div class="court-card-actions"><a class="button secondary" href="${link(`frontend/customer/court-detail.html?id=${encodeURIComponent(court.id)}`)}">Chi tiết</a>${court.status === 'active' ? `<a class="button light" href="${link(`frontend/customer/booking.html?court=${encodeURIComponent(court.id)}`)}">Đặt sân</a>` : ''}</div></div></div></article>`;
}
export function serviceCards(data) {
  return data.services.filter(item => item.status === 'active').map(item => `<article class="service-card"><img src="${imageSource(item.image)}" alt="${esc(item.name)}" loading="lazy"><div><h3>${esc(item.name)}</h3><p>${esc(item.type)} · ${item.stock > 0 ? 'Sẵn sàng phục vụ' : 'Tạm hết'}</p><strong>${money(item.price)}</strong></div></article>`).join('');
}
export async function renderCustomerPage(data, page) {
  const renderers = { home: renderHome, courts: renderCourts, 'court-detail': renderCourtDetail, services: renderServices, contact: renderContact, 'my-bookings': renderHistory, 'booking-detail': renderBookingDetail, 'booking-confirmation': renderConfirmation };
  const renderer = renderers[page]; if (!renderer) throw new Error('Trang chưa tồn tại.');
  await renderer(data, ++courtReadGeneration);
}
async function renderHome(data, view) {
  const courts = await request('public.courts');
  if (view !== courtReadGeneration) return;
  bindHome({ ...data, courts: courts.map(publicCourtRecord) });
}
async function renderCourts(data, view) {
  const rows = await request('public.courts');
  if (view !== courtReadGeneration) return;
  data = { ...data, courts: rows.map(publicCourtRecord) };

  function draw() {
    const search = $('#court-search').value.trim().toLocaleLowerCase('vi');
    let courts = data.courts.filter(item => (!search || `${item.name} ${item.description}`.toLocaleLowerCase('vi').includes(search)) && (!$('#court-type').value || item.type === $('#court-type').value) && (!$('#court-status').value || item.status === $('#court-status').value));
    courts.sort((a, b) => $('#court-sort').value === 'low' ? a.price - b.price : $('#court-sort').value === 'high' ? b.price - a.price : a.name.localeCompare(b.name, 'vi'));
    $('#court-results').innerHTML = courts.length ? courts.map(courtCard).join('') : `<div class="span-2">${empty(data.courts.length ? 'Hãy thử tên sân hoặc loại sân khác.' : 'Chưa có sân nào trong hệ thống.')}</div>`;
  }
  $('#court-search').oninput = draw; $$('.public-filter select').forEach(input => input.onchange = draw); draw();
}
async function renderCourtDetail(data, view) {
  const rows = await request('public.courts');
  if (view !== courtReadGeneration) return;
  data = { ...data, courts: rows.map(publicCourtRecord) };
  const params = new URLSearchParams(location.search);
  const court = params.has('id') ? data.courts.find(item => item.id === params.get('id')) : data.courts[0];
  if (!court) { showCustomerEmpty('Sân này không còn tồn tại.'); return; }
  bindCourtDetail(data, court);
  let generation = 0;
  async function draw() {
    const current = ++generation, date = $('#availability-date').value;
    $('#availability').innerHTML = ''; $('#availability').setAttribute('aria-busy', 'true');
    $('#availability-message').textContent = 'Đang tải khung giờ sân...'; $('#retry-availability').hidden = true;
    try {
      const result = await request('public.courtAvailability', { id: Number(court.id), date });
      if (view !== courtReadGeneration || current !== generation) return;
      court.status = result.court_status;
      $('[data-court-detail=status]').outerHTML = badge(court.status).replace('class="badge', 'data-court-detail="status" class="badge');
      $('[data-court-book]').hidden = court.status !== 'active'; $('[data-court-unavailable]').hidden = court.status === 'active';
      $('#availability-date').min = result.rules.today;
      $('[data-court-hours]').textContent = `${result.rules.open} – ${result.rules.close} · Mở cửa mỗi ngày`;
      $('#availability').innerHTML = Array.from({ length: 17 }, (_, index) => {
        const start = `${String(index + 6).padStart(2, '0')}:00`, end = `${String(index + 7).padStart(2, '0')}:00`;
        const occupied = court.status !== 'active' || (result.rules.now && Date.parse(`${date}T${start}:00+07:00`) <= Date.parse(result.rules.now)) || start < result.rules.open || end > result.rules.close || result.busy.some(item => start + ':00' < item.end_time && end + ':00' > item.start_time);
        return occupied ? `<span title="Không khả dụng">${start}</span>` : `<a href="${link(`frontend/customer/booking.html?court=${encodeURIComponent(court.id)}&date=${encodeURIComponent(date)}&start=${start}`)}" aria-label="Đặt sân lúc ${start}">${start}</a>`;
      }).join('');
      $('#availability-message').textContent = court.status === 'active' ? 'Ô xanh là giờ bắt đầu còn trống theo lịch đã lưu.' : 'Sân hiện không khả dụng.';
    } catch (error) {
      if (view !== courtReadGeneration || current !== generation) return;
      $('#availability').innerHTML = ''; $('#availability-message').textContent = error.message; $('#retry-availability').hidden = false;
    } finally { if (view === courtReadGeneration && current === generation) $('#availability').setAttribute('aria-busy', 'false'); }
  }
  $('#availability-date').onchange = draw; $('#retry-availability').onclick = draw; await draw();
}
function renderServices(data) {
  $('#public-services').innerHTML=serviceCards(data)||empty('Chưa có dịch vụ đang hoạt động.');
}
function renderContact(data) {
  $$('[data-contact-setting]').forEach(node=>node.textContent=node.dataset.contactSetting==='hours'?`${data.settings.open} – ${data.settings.close}, mỗi ngày`:data.settings[node.dataset.contactSetting]);
  $('#contact-form').onsubmit = event => { event.preventDefault(); event.currentTarget.reset(); toast('Đã hoàn tất mô phỏng gửi lời nhắn. Không có nội dung được gửi ra ngoài.'); };
}
function renderHistory(data) {

  function draw() {
    const items = data.bookings.filter(item => item.customerId === data.user.personId && (!$('#history-status').value || item.status === $('#history-status').value) && (!$('#history-search').value || item.id.toLowerCase().includes($('#history-search').value.trim().toLowerCase()))).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    $('#booking-history').innerHTML = items.length ? items.map(item => {
      const court = data.courts.find(value => value.id === item.courtId);
      return `<article class="panel history-card"><img src="${imageSource(court?.image)}" alt="${esc(court?.name)}"><div class="history-info">${badge(item.status)}<h3>${esc(court?.name)} · ${esc(court?.type)}</h3><p>${formatDate(item.date)} · ${item.start} – ${item.end}</p><p>#${item.id} · ${item.paymentStatus === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'}</p></div><div class="history-actions"><strong>${money(item.total)}</strong><a class="button secondary" href="${link(`frontend/customer/booking-detail.html?id=${item.id}`)}">Xem chi tiết</a></div></article>`;
    }).join('') : empty('Chưa có lịch đặt sân phù hợp.', {href:link('frontend/customer/booking.html'),label:'Đặt buổi chơi đầu tiên'});
  }
  $('#history-search').oninput = draw; $('#history-status').onchange = draw; draw();
}
function ownBooking(data) { return data.bookings.find(item => item.id === new URLSearchParams(location.search).get('id') && item.customerId === data.user.personId); }
function renderBookingDetail(data) {
  const booking = ownBooking(data);
  bindBookingDetail(data,booking);
  if ($('#manage-booking')) $('#manage-booking').onclick = () => openBookingDetails(data, booking, async () => renderBookingDetail(await request('read')));
}
function renderConfirmation(data) {
  const booking = ownBooking(data);
  if (!booking) { showCustomerEmpty('Không tìm thấy xác nhận đặt sân.'); return; }
  const court = data.courts.find(item => item.id === booking.courtId);
  bindConfirmation(data,booking,court);
}

function showCustomerEmpty(message) {
  $$('#page-content>:not(#customer-empty)').forEach(node=>node.hidden=true);
  $('#customer-empty').hidden=false;$('[data-customer-empty-message]').textContent=message;
}
function bindHome(data) {
  $('#home-courts').innerHTML=data.courts.filter(item=>item.status==='active').slice(0,3).map(courtCard).join('')||empty('Hiện chưa có sân đang hoạt động.');
  $('#home-services').innerHTML=serviceCards(data);
  $('[data-home-courts]').textContent=`${data.courts.filter(item=>item.status==='active').length} sân hoạt động · Đặt trực tuyến dễ dàng`;
  $('.hero-art-badge').textContent=`MỖI NGÀY · ${data.settings.open}–${data.settings.close}`;
  const clock=$$('.benefit-item')[1];$('span',clock).textContent=`${data.settings.open} – ${data.settings.close} mỗi ngày`;
  $('#home-prices').innerHTML=data.courts.filter(court=>court.status==='active').slice(0,3).map(court=>`<div class="price-row"><div><strong>${esc(court.name)}</strong><small>${esc(court.type)}</small></div><div><span class="price">${courtPrice(court)}</span><small>/ giờ</small></div></div>`).join('')||empty('Hiện chưa có sân đang hoạt động.');
}
function bindCourtDetail(data,court){
  $('[data-court-detail=title]').textContent=`${court.name} · ${court.type}`;
  $('[data-court-detail=name]').textContent=court.name;
  $('[data-court-detail=status]').outerHTML=badge(court.status).replace('class="badge','data-court-detail="status" class="badge');
  $('[data-court-description]').textContent=court.description;
  $('[data-court-price]').textContent=courtPrice(court);
  $('[data-court-image]').src=court._databaseCourt?court.imageUrl:imageSource(court.image);$('[data-court-image]').alt=court.name;
  $('[data-court-book]').href=link(`frontend/customer/booking.html?court=${encodeURIComponent(court.id)}`);$('[data-court-book]').hidden=court.status!=='active';
  $('[data-court-unavailable]').hidden=court.status==='active';
  $('#availability-date').min=localDate();$('#availability-date').value=localDate();
  $('[data-court-address]').textContent=data.settings.address;
  $('[data-court-policy]').textContent=data.settings.bookingPolicy;
  $('[data-court-cancellation]').textContent=data.settings.cancellationPolicy;
  $('[data-court-hours]').textContent=`${data.settings.open} – ${data.settings.close} · Mở cửa mỗi ngày`;
}
function bindBookingDetail(data,booking){
  $('#booking-detail-actions').hidden=!booking;
  if(!booking){$('#booking-detail-content').innerHTML=empty('Không tìm thấy đơn đặt sân của bạn.');return;}
  $('#booking-detail-content').replaceChildren(bookingDetails(data,booking));
  $('#manage-booking').hidden=!['pending','confirmed'].includes(booking.status);
}
function bindConfirmation(data,booking,court){
  $('[data-confirm-id]').textContent='#'+booking.id;
  $('[data-confirm-note]').textContent=booking.status==='pending'?'Yêu cầu đang chờ nhân viên xác nhận.':'Theo dõi trạng thái trong lịch đặt sân của bạn.';
  const values={customer:data.user.name,phone:data.user.phone,court:court?.name,date:formatDate(booking.date),time:`${booking.start} – ${booking.end}`,method:booking.method==='cash'?'Tiền mặt tại quầy':'Chuyển khoản mô phỏng'};
  $$('[data-confirm-field]').forEach(node=>node.textContent=values[node.dataset.confirmField]);
  $('[data-confirm-status]').className='';$('[data-confirm-status]').innerHTML=badge(booking.status);$('[data-confirm-total]').textContent=money(booking.total);
}
