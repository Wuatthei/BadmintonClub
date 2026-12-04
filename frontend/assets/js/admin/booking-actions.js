import { request } from '../api.js?v=invoices-20261203';
import { $, $$, esc, modal, options, money, formatDate, badge, personName, courtName, localDate, formError, toast, confirmDialog, cloneTemplate, applySettings } from '../common.js?v=html-20261202';

export const hours = (start = 6, end = 23) => Array.from({ length: end - start + 1 }, (_, index) => `${String(index + start).padStart(2, '0')}:00`);
export function serviceInputs(data, selected = []) {
  return data.services.filter(item => item.status === 'active' || selected.some(value => value.serviceId === item.id)).map(item => `<label class="service-quantity"><span><strong>${esc(item.name)}</strong><small>${money(item.price)} · Còn ${item.stock}</small></span><input type="number" data-service="${esc(item.id)}" aria-label="Số lượng ${esc(item.name)}" min="0" max="${item.stock + (selected.find(value => value.serviceId === item.id)?.quantity || 0)}" step="1" value="${selected.find(value => value.serviceId === item.id)?.quantity || 0}"></label>`).join('');
}
export function getServiceValues(parent) {
  return $$('[data-service]', parent).map(input => ({ serviceId: input.dataset.service, quantity: Number(input.value) })).filter(item => item.quantity > 0);
}
export function openBookingForm(data, refresh, values = {}) {
  const useDatabase = Boolean(data._databaseBookings);
  const court = data.courts.find(item => item.id === values.courtId) || data.courts.find(item => item.status === 'active');
  const record = { date: localDate(), start: '18:00', end: '19:00', method: 'cash', ...values };
  const dialog = modal(record.id ? `Chỉnh sửa đặt sân ${record.id}` : 'Tạo lịch đặt sân', 'booking-form-template', { wide: true });
  const form = $('#booking-form', dialog);
  form.elements.customerId.innerHTML = options(data.customers.filter(item => item.status === 'active'), record.customerId, 'Chọn khách hàng');
  form.elements.courtId.innerHTML = options(data.courts.filter(item => item.status === 'active'), court?.id);
  for (const key of ['date','start','end','method','promoCode','note']) form.elements[key].value = record[key] || '';
  form.elements.date.min = useDatabase ? data.bookingRules.today : localDate();
  if (useDatabase) {
    if (!record.id && !values.date) form.elements.date.value=data.bookingRules.today;
    if (record.id && !data.customers.some(item=>item.id===record.customerId && item.status==='active')) form.elements.customerId.add(new Option((record.customerName||'Khách hàng hiện tại')+' (không hoạt động)',record.customerId,true,true));
    if (record.id && !data.courts.some(item=>item.id===record.courtId && item.status==='active')) form.elements.courtId.add(new Option((record.courtName||'Sân hiện tại')+' (không hoạt động)',record.courtId,true,true));
    form.elements.promoCode.disabled=true;
    $('[data-service-inputs]',form).textContent='Chưa có dịch vụ đi kèm để chọn.';
  }
  if (!useDatabase) $('[data-service-inputs]', form).innerHTML = serviceInputs(data, record.services);
  const payload = () => ({ ...Object.fromEntries(new FormData(form)), services: getServiceValues(form), ...(record.id ? { id: record.id } : {}) });
  if (useDatabase) {
    dialog.addEventListener('cancel',event=>{if($('[type=submit]',form).disabled)event.preventDefault();});
    dialog.addEventListener('click',event=>{if($('[type=submit]',form).disabled && (event.target===dialog || event.target.closest('[data-close]'))){event.preventDefault();event.stopImmediatePropagation();}},true);
  }
  let generation = 0;
  const updateQuote = async () => {
    const current = ++generation;
    if (useDatabase) {
      const selected=data.courts.find(item=>item.id===form.elements.courtId.value);
      const hours=Number(form.elements.end.value.slice(0,2))-Number(form.elements.start.value.slice(0,2));
      $('#booking-quote',dialog).textContent=selected && hours>0 ? 'Tạm tính tiền sân: '+new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND',maximumFractionDigits:2}).format(Number(selected.price)*hours)+' · '+hours+' giờ. Tổng tiền được xác nhận khi lưu.' : 'Chọn sân và giờ kết thúc sau giờ bắt đầu.';
      return;
    }
    try { const price = await request('quote', payload()); if (current === generation) $('#booking-quote', dialog).textContent = `Tiền sân: ${money(price.courtFee)} · Dịch vụ: ${money(price.serviceFee)} · Giảm: ${money(price.discount)} · Tổng: ${money(price.total)}`; }
    catch (error) { if (current === generation) $('#booking-quote', dialog).textContent = error.message; }
  };
  form.oninput = updateQuote; updateQuote();
  form.onsubmit = async event => {
    event.preventDefault(); const submit = $('[type=submit]', form); if(submit.disabled)return; submit.disabled = true;
    try {
      if (useDatabase) {
        $('.form-error',form).textContent='';
        const fields=form.elements;
        if (!fields.customerId.value || !fields.courtId.value) throw new Error('Vui lòng chọn khách hàng và sân.');
        if (fields.start.value>=fields.end.value) throw new Error('Giờ kết thúc phải sau giờ bắt đầu.');
        const saved=await request(record.id?'booking.update':'booking.create',{...(record.id?{id:record.databaseId}:{}),customer_id:Number(fields.customerId.value),court_id:Number(fields.courtId.value),booking_date:fields.date.value,start_time:fields.start.value,end_time:fields.end.value,payment_method:fields.method.value,note:fields.note.value.trim()});
        dialog.close(); toast(record.id?'Cập nhật lịch đặt sân thành công!':saved.invoice_id?'Tạo lịch đặt sân và hóa đơn thành công!':'Tạo lịch đặt sân thành công!');
        try { await refresh(saved); } catch(error) { toast('Lịch đã được lưu. Chưa tải lại được danh sách: '+error.message,'error'); }
        return;
      }
      await request('booking.save', payload()); await refresh(); dialog.close(); toast('Đã lưu lịch đặt sân.'); }
    catch (error) { formError(form, error); submit.disabled = false; }
  };
  return dialog;
}
export function bookingDetails(data, booking) {
  const displayMoney=booking._databaseBooking ? value=>new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND',maximumFractionDigits:2}).format(value) : money;
  const fragment = cloneTemplate('booking-details-template');
  const customer = data.customers?.find(item => item.id === booking.customerId);
  const values = { id:'#'+booking.id, status:booking.status, customer:customer?.name || booking.customerName || data.user?.name || 'Khách hàng', court:courtName(data,booking.courtId), date:formatDate(booking.date), time:`${booking.start} – ${booking.end}`, created:formatDate(booking.createdAt), payment:booking.paymentStatus, courtFee:displayMoney(booking.courtFee), serviceFee:displayMoney(booking.serviceFee), discount:'−'+displayMoney(booking.discount), total:displayMoney(booking.total) };
  $$('[data-booking-field]', fragment).forEach(node => {
    const key=node.dataset.bookingField;
    if (key==='status'||key==='payment') node.innerHTML=badge(values[key]); else node.textContent=values[key];
  });
  const phone=$('[data-booking-phone]',fragment);if(phone)phone.textContent=customer?.phone || booking.phone || data.user?.phone || '';
  $('[data-booking-note-block]',fragment).hidden=!booking.note;
  $('[data-booking-note]',fragment).textContent=booking.note||'';
  $('[data-booking-services]',fragment).hidden=!booking.services.length;
  $('[data-no-services]',fragment).hidden=Boolean(booking.services.length);
  $('[data-service-rows]',fragment).innerHTML=booking.services.map(item=>`<tr><td>${esc(data.services.find(service=>service.id===item.serviceId)?.name||item.serviceId)}</td><td>${item.quantity}</td><td>${displayMoney(item.unitPrice)}</td><td>${displayMoney(item.quantity*item.unitPrice)}</td></tr>`).join('');
  return fragment;
}
export function openBookingDetails(data, booking, refresh) {
  const customer=data.user.role==='customer';
  const content=cloneTemplate('booking-dialog-template');$('[data-booking-details]',content).append(bookingDetails(data,booking));
  const canCancel=['pending','confirmed'].includes(booking.status)&&booking.paymentStatus!=='paid'&&!data.invoices?.some(item=>item.bookingId===booking.id);
  $('[data-cancel]',content).hidden=!canCancel;$('[data-edit]',content).hidden=customer||!canCancel;
  $('[data-services]',content).hidden=customer||booking.status!=='in_use';
  $('[data-invoice]',content).hidden=customer||!['confirmed','in_use','completed'].includes(booking.status);
  const next={pending:'confirmed',confirmed:'in_use',in_use:'completed'}[booking.status];
  $$('[data-transition]',content).forEach(button=>button.hidden=customer||button.dataset.transition!==next);
  const dialog=modal(`Chi tiết đặt sân #${booking.id}`,content,{wide:true});
  $$('[data-transition]',dialog).forEach(button=>{button.onclick=async()=>{button.disabled=true;try{await request('booking.transition',{id:booking.id,status:button.dataset.transition});await refresh();dialog.close();toast('Đã cập nhật trạng thái đặt sân.');}catch(error){formError(dialog,error);button.disabled=false;}}});
  $('[data-cancel]',dialog).onclick=()=>confirmDialog('Hủy đặt sân?','Khung giờ sẽ được mở lại. Dịch vụ đã giữ chỗ được hoàn vào tồn kho. Khách hàng chỉ có thể hủy trước giờ chơi ít nhất 2 giờ.',async()=>{await request('booking.transition',{id:booking.id,status:'cancelled'});await refresh();dialog.close();toast('Đã hủy đặt sân.');},'Hủy đặt sân');
  $('[data-edit]',dialog).onclick=()=>{dialog.close();openBookingForm(data,refresh,booking)};
  $('[data-services]',dialog).onclick=()=>{dialog.close();openServices(data,booking,refresh)};
  $('[data-invoice]',dialog).onclick=async()=>{try{const invoice=await request('invoice.create',{bookingId:booking.id});const fresh=await request('read');await refresh();dialog.close();openInvoice(fresh,invoice,refresh);}catch(error){formError(dialog,error)}};
  return dialog;
}
export function openServices(data,booking,refresh){
  const dialog=modal(`Dịch vụ phát sinh · ${courtName(data,booking.courtId)}`,'services-form-template');
  $('[data-service-inputs]',dialog).innerHTML=serviceInputs(data,booking.services);
  $('#services-form',dialog).onsubmit=async event=>{event.preventDefault();try{await request('booking.services',{id:booking.id,services:getServiceValues(dialog)});await refresh();dialog.close();toast('Đã cập nhật dịch vụ và tổng tiền.');}catch(error){formError(dialog,error)}};
}
export function openPayment(data,invoice,refresh,previous){
  const dialog=modal('Xác nhận thanh toán mô phỏng','payment-form-template');
  $('[data-payment-label]',dialog).textContent=`Hóa đơn #${invoice.id} · ${personName(data,invoice.customerId)}`;
  $('[data-payment-total]',dialog).textContent=money(invoice.total);
  $('#payment-form',dialog).onsubmit=async event=>{
    event.preventDefault();const form=event.currentTarget,button=$('button:not([type="button"])',form);if(button.disabled)return;button.disabled=true;
    try{await request('payment.create',{invoiceId:invoice.id,method:new FormData(form).get('method')});await refresh();dialog.close();previous?.close();toast('Đã ghi nhận thanh toán mẫu.');}catch(error){formError(form,error);button.disabled=false;}
  };
}
export function openInvoice(data,invoice,refresh){
  const booking=data.bookings.find(item=>item.id===invoice.bookingId);
  const dialog=modal(`Hóa đơn #${invoice.id}`,'invoice-template',{wide:true});
  const values={customer:personName(data,invoice.customerId),employee:invoice.employee,bookingId:'#'+invoice.bookingId,status:invoice.status,courtFee:money(invoice.courtFee),serviceFee:money(invoice.serviceFee),discount:'−'+money(invoice.discount),total:money(invoice.total)};
  $$('[data-invoice-field]',dialog).forEach(node=>{const key=node.dataset.invoiceField;if(key==='status')node.innerHTML=badge(values[key]);else node.textContent=values[key]});
  $('[data-invoice-label]',dialog).textContent=`#${invoice.id} · ${formatDate(invoice.date)}`;
  $('[data-invoice-address]',dialog).textContent=`${data.settings.address} · ${data.settings.phone}`;
  $('[data-invoice-rows]',dialog).innerHTML=`<tr><td>${esc(courtName(data,booking?.courtId))}<small>${formatDate(booking?.date)} · ${esc(booking?.start)} – ${esc(booking?.end)}</small></td><td>${booking?Number(booking.end.slice(0,2))-Number(booking.start.slice(0,2)):1} giờ</td><td>${money(invoice.courtFee)}</td></tr>`+(invoice.services||[]).map(item=>`<tr><td>${esc(data.services.find(value=>value.id===item.serviceId)?.name||item.serviceId)}</td><td>${item.quantity}</td><td>${money(item.unitPrice*item.quantity)}</td></tr>`).join('');
  $('[data-print]',dialog).onclick=()=>window.print();
  $('[data-pay]',dialog).hidden=invoice.status==='paid';$('[data-pay]',dialog).onclick=()=>openPayment(data,invoice,refresh,dialog);
  applySettings(data.settings);return dialog;
}
