import { request } from '../api.js?v=customer-booking-20261204';
import { $, $$, esc, link, icon, formatDate, shiftDate, formError, empty } from '../common.js?v=html-20261202';
import { publicCourtRecord } from './pages.js?v=customer-booking-20261204';

const money = value => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 2 }).format(Number(value));
const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value+'T12:00:00Z')) && new Date(value+'T12:00:00Z').toISOString().slice(0,10) === value;
const hours = Array.from({ length: 17 }, (_, i) => `${String(i + 6).padStart(2, '0')}:00`);
let stopPrevious = () => {};

export async function renderBooking(initialData) {
  stopPrevious();
  let active = true, quoteId = 0, availabilityId = 0, pricing = null, quoting = false, advancing = false, submitting = false, step = 0;
  function stop() { active = false; quoteId++; availabilityId++; window.removeEventListener('pagehide', stop); window.removeEventListener('focus', onFocus); }
  stopPrevious = stop; window.addEventListener('pagehide', stop);
  $('#next-step').disabled = true;
  const data = await request('customer.booking.form');
  if (!active) return { stop };
  if (data.customer.id !== initialData.user.id) throw new Error('Phiên đăng nhập vừa thay đổi. Vui lòng tải lại trang.');
  const courts = data.courts.map(publicCourtRecord), params = new URLSearchParams(location.search), requested = params.get('court');
  const chosen = requested === null ? courts[0] : courts.find(court => court.id === requested);
  const form = $('#step-form');
  if (!chosen) {
    $('#booking-court-choices').innerHTML = empty(courts.length ? 'Sân đã chọn không còn hoạt động. Vui lòng chọn lại sân.' : 'Hiện chưa có sân đang hoạt động để đặt.', { href: link('frontend/customer/courts.html'), label: 'Xem danh sách sân' });
    form.onsubmit = event => event.preventDefault(); return { stop };
  }
  const selectedDate = params.get('date'), selectedStart = params.get('start');
  const model = { courtId: chosen.id, date: validDate(selectedDate) && selectedDate >= data.rules.today ? selectedDate : shiftDate(data.rules.today, 1), start: hours.includes(selectedStart) ? selectedStart : '18:00', end: '', method: 'cash', note: '' };
  model.end = `${String(Number(model.start.slice(0,2)) + 1).padStart(2,'0')}:00`;
  const payload = () => ({ court_id: Number(model.courtId), booking_date: model.date, start_time: model.start, end_time: model.end, payment_method: model.method, note: model.note.trim() });
  $('#booking-court-choices').innerHTML = courts.map(court => `<label class="court-choice"><input type="radio" name="courtId" value="${esc(court.id)}" ${court.id === model.courtId ? 'checked' : ''}><img src="${esc(court.imageUrl)}" alt="${esc(court.name)}"><div><strong>${esc(court.name)} · ${esc(court.type)}</strong><small>${money(court.price)} / giờ</small></div></label>`).join('');
  $('#booking-date').min = data.rules.today;
  $$('[data-quick-date]').forEach((button, i) => { button.dataset.quickDate = shiftDate(data.rules.today, i); button.textContent = i === 0 ? 'Hôm nay' : i === 1 ? 'Ngày mai' : formatDate(button.dataset.quickDate); });
  $('#booking-services').textContent = 'Hiện chưa có dịch vụ đi kèm để đặt trực tuyến. Bạn có thể tiếp tục đặt sân và liên hệ nhân viên nếu cần hỗ trợ.';
  $('#promo-code').value = ''; $('#promo-code').disabled = true;
  $('[data-bank-instructions]').textContent = data.rules.bank_info || 'Nhân viên sẽ cung cấp thông tin chuyển khoản và xác nhận sau khi nhận đủ tiền. Chọn phương thức này chưa ghi nhận đã thanh toán.';

  function fields() {
    const court = courts.find(item => item.id === model.courtId);
    $('[data-summary-court]').textContent = court.name; $('[data-summary-image]').src = court.imageUrl; $('[data-summary-image]').alt = court.name;
    $('[data-summary-date]').textContent = formatDate(model.date); $('[data-summary-time]').textContent = `${model.start} – ${model.end}`; $('[data-summary-type]').textContent = court.type;
    $('[data-summary-pricing]').hidden = !pricing;
    if (pricing) $$('[data-summary-price]').forEach(node => { const key = { courtFee:'court_fee', serviceFee:'service_fee', discount:'discount', total:'total_amount' }[node.dataset.summaryPrice]; node.textContent = (key === 'discount' ? '−' : '') + money(pricing[key]); });
    const values = { customer: data.customer.full_name, phone: data.customer.phone, court: court.name, date: formatDate(model.date), time: `${model.start} – ${model.end}`, method: model.method === 'cash' ? 'Tiền mặt tại quầy' : 'Chuyển khoản ngân hàng', services: 'Không sử dụng dịch vụ đi kèm' };
    $$('[data-review-field]').forEach(node => node.textContent = values[node.dataset.reviewField]);
    const caption = $('[data-booking-time-caption]'); if (caption) caption.textContent = `${court.name} · ${formatDate(model.date)}. Mỗi lượt đặt tối thiểu 1 giờ.`;
  }
  function controls() {
    const busy = advancing || submitting;
    $$('[data-booking-step]').forEach((section, i) => { section.hidden = i !== step; $$('input,select,textarea,button', section).forEach(input => input.disabled = busy || i !== step || input.id === 'promo-code'); });
    $$('.booking-step').forEach((node, i) => { node.classList.toggle('active', i === step); node.classList.toggle('done', i < step); if (i === step) node.setAttribute('aria-current','step'); else node.removeAttribute('aria-current'); const circle = $(':scope>span', node); if (i < step) circle.innerHTML = icon('check'); else circle.textContent = String(i + 1); });
    $('#previous-step').hidden = step === 0; $('#previous-step').disabled = busy;
    $('#next-step').disabled = busy || (step >= 2 && (quoting || !pricing));
    $('#next-step').textContent = submitting ? 'Đang đặt sân...' : advancing ? 'Đang kiểm tra...' : step === 6 ? 'Xác nhận đặt sân' : 'Tiếp tục';
  }
  function draw() {
    $('#booking-date').value = model.date; $('#booking-start').value = model.start; $('#booking-end').value = model.end;
    $('#booking-progress').scrollLeft = Math.max(0, step * 100 - 60); fields(); controls();
  }
  async function quote() {
    const current = ++quoteId; pricing = null; quoting = true; fields(); controls(); $('[data-summary-error]').textContent = 'Đang kiểm tra lịch và tính tiền...'; $('#retry-booking-quote').hidden = true;
    try {
      const result = await request('customer.booking.quote', payload());
      if (!active || current !== quoteId) return false;
      pricing = result; $('[data-summary-error]').textContent = ''; return true;
    } catch (error) {
      if (active && current === quoteId) { $('[data-summary-error]').textContent = error.message; $('#retry-booking-quote').hidden = false; }
      return false;
    } finally { if (active && current === quoteId) { quoting = false; fields(); controls(); } }
  }
  async function availability() {
    const current = ++availabilityId, target = $('.availability', $('[data-booking-step="2"]'));
    target.innerHTML = ''; target.setAttribute('aria-busy','true');
    try {
      const result = await request('public.courtAvailability', { id: Number(model.courtId), date: model.date });
      if (!active || current !== availabilityId) return;
      const now = Date.parse(result.rules.now || data.rules.now);
      target.innerHTML = hours.map(start => {
        const end = `${String(Number(start.slice(0,2)) + 1).padStart(2,'0')}:00`;
        const busy = result.court_status !== 'active' || Date.parse(`${model.date}T${start}:00+07:00`) <= now || result.busy.some(item => start + ':00' < item.end_time && end + ':00' > item.start_time);
        return busy ? `<span title="Không khả dụng">${start}</span>` : `<button class="button light small" type="button" data-start="${start}">${start}</button>`;
      }).join('');
      $$('[data-start]', target).forEach(button => button.onclick = () => { if (advancing || submitting) return; model.start = button.dataset.start; model.end = `${String(Number(model.start.slice(0,2)) + 1).padStart(2,'0')}:00`; draw(); void quote(); });
    } catch (error) { if (active && current === availabilityId) target.textContent = error.message; }
    finally { if (active && current === availabilityId) target.setAttribute('aria-busy','false'); }
  }
  function changed(all = false) { draw(); void quote(); if (all) void availability(); }
  $('#previous-step').onclick = () => { if (!advancing && !submitting && step > 0) { step--; draw(); } };
  $$('[name=courtId]').forEach(input => input.onchange = () => { model.courtId = input.value; changed(true); });
  $('#booking-date').onchange = event => { model.date = event.target.value; changed(true); };
  $$('[data-quick-date]').forEach(button => button.onclick = () => { model.date = button.dataset.quickDate; changed(true); });
  $('#booking-start').onchange = event => { model.start = event.target.value; if (model.end <= model.start) model.end = `${String(Number(model.start.slice(0,2)) + 1).padStart(2,'0')}:00`; changed(); };
  $('#booking-end').onchange = event => { model.end = event.target.value; changed(); };
  $('#booking-note').oninput = event => { model.note = event.target.value; fields(); };
  $$('[name=method]').forEach(input => input.onchange = () => { model.method = input.value; fields(); });
  form.onsubmit = async event => {
    event.preventDefault(); if (!active || advancing || submitting) return;
    $('.form-error', form).textContent = ''; advancing = true; controls();
    try {
      if (!validDate(model.date) || model.date < data.rules.today) throw new Error('Vui lòng chọn hôm nay hoặc ngày trong tương lai.');
      if (step >= 2) {
        const previousTotal = pricing?.total_amount;
        if (!await quote()) throw new Error($('[data-summary-error]').textContent || 'Chưa thể kiểm tra giá và khung giờ.');
        if (!active) return;
        if (step === 6 && previousTotal && previousTotal !== pricing.total_amount) throw new Error('Giá sân đã được cập nhật. Vui lòng kiểm tra lại tổng tiền rồi xác nhận.');
      }
      if (step === 6) {
        if (!$('#agree-policy').checked) throw new Error('Vui lòng đồng ý với thông tin và chính sách đặt sân.');
        submitting = true; controls();
        try {
          const saved = await request('customer.booking.create', { ...payload(), expected_total: pricing.total_amount, agree_policy: true });
          if (active) location.href = link(`frontend/customer/booking-confirmation.html?id=${saved.id}`);
        } catch (error) { $('[data-booking-history-link]').hidden = false; throw error; }
      } else { step++; draw(); if (step === 2) void availability(); }
    } catch (error) { if (active) formError(form, error); }
    finally { advancing = false; submitting = false; if (active) controls(); }
  };
  $('#retry-booking-quote').onclick = () => { if (!advancing && !submitting) return Promise.all([quote(), availability()]); };
  function onFocus() { if (active && !document.hidden && !advancing && !submitting) { void quote(); if (step === 2) void availability(); } }
  window.addEventListener('focus', onFocus);
  draw(); await Promise.all([quote(), availability()]);
  return { stop };
}
