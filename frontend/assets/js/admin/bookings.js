import { request } from '../api.js?v=staff-bookings-20261203';
import { renderManagement } from './management.js?v=customer-booking-20261204';
import { openBookingForm } from './booking-actions.js?v=staff-bookings-20261203';
import { $, $$, modal, formError, toast, esc, icon, formatDate } from '../common.js?v=html-20261202';

export function bookingRecord(row) {
  return {...row, _databaseBooking:true, databaseId:row.id, id:row.booking_code,
    customerId:String(row.customer_id), courtId:String(row.court_id), date:row.booking_date,
    start:row.start_time.slice(0,5), end:row.end_time.slice(0,5), createdAt:row.created_at.replace(' ','T'),
    customerName:row.customer_name, courtName:row.court_name, phone:row.customer_phone,
    courtFee:Number(row.court_fee), serviceFee:Number(row.service_fee), discount:Number(row.discount),
    total:Number(row.total_amount), paymentStatus:row.payment_status, method:row.payment_method,
    note:row.note||'', services:[]};
}
let stopPrevious = () => {};
export async function initBookings(initialData) {
  stopPrevious();
  let active = true, pending = false, timer = null, warned = false;
  const table = await renderManagement(initialData,'bookings',{
    isActive: () => active,
    loadData: async data => {
      const [form,rows]=await Promise.all([request('booking.form'),request('bookings.list')]);
      return {...data,_databaseBookings:true,bookingRules:form.rules,bookings:rows.map(bookingRecord),
        courts:form.courts.map(court=>({...court,id:String(court.id),name:court.court_name})),
        customers:form.customers.map(user=>({...user,id:String(user.id),name:user.full_name,label:user.full_name+' · '+user.phone})),
        services:[],invoices:[],payments:[]};
    },
    recordBooking:bookingRecord,
    bookingActions:row=>`<div class="row-actions court-actions"><button class="button court-action" type="button" data-view="${esc(row.id)}" aria-label="Xem chi tiết ${esc(row.id)}" title="Xem">${icon('eye')}</button><button class="button court-action" type="button" data-booking-edit="${row.databaseId}" aria-label="Sửa ${esc(row.id)}" title="Sửa">${icon('edit')}</button><button class="button court-action" type="button" data-booking-delete="${row.databaseId}" aria-label="Xóa ${esc(row.id)}" title="Xóa">${icon('trash')}</button></div>`,
    bindBookingActions,
  });
  function schedule() { clearTimeout(timer); if (active && !document.hidden) timer=setTimeout(()=>{if(document.querySelector('dialog[open]'))schedule();else void refresh();},15000); }
  async function refresh() {
    if (!active || pending) return;
    pending=true; clearTimeout(timer);
    try { await table.refresh(); warned=false; }
    catch(error) { if(active){table.clear();$('#table-empty').innerHTML='';$('#result-count').textContent='Chưa thể tải lịch đặt sân.';if(!warned){toast(error.message,'error');warned=true;}} }
    finally {pending=false;schedule();}
  }
  function onFocus(){if(active&&!document.hidden&&!document.querySelector('dialog[open]'))void refresh();}
  function onVisibility(){if(document.hidden)clearTimeout(timer);else onFocus();}
  function onStorage(event){if(['smash-club-workflow-updated-v1','smash-club-invoices-updated-v1'].includes(event.key))onFocus();}
  function stop(){active=false;clearTimeout(timer);window.removeEventListener('focus',onFocus);window.removeEventListener('storage',onStorage);window.removeEventListener('pagehide',stop);document.removeEventListener('visibilitychange',onVisibility);}
  stopPrevious=stop;window.addEventListener('focus',onFocus);window.addEventListener('storage',onStorage);window.addEventListener('pagehide',stop);document.addEventListener('visibilitychange',onVisibility);schedule();
  return {refresh,stop};
}

function bindBookingActions(data, refresh) {
  $$('[data-booking-edit],[data-booking-delete]',$('#data-rows')).forEach(button=>{button.onclick=async()=>{
    if(button.disabled)return;
    const deleting=button.hasAttribute('data-booking-delete');
    const id=Number(deleting?button.dataset.bookingDelete:button.dataset.bookingEdit);
    button.disabled=true;
    try {
      const latest=await request('booking.detail',{id});
      const record=bookingRecord(latest);
      if(deleting) openDeleteBooking(record,latest,refresh);
      else openBookingForm(data,refresh,record);
    } catch(error) { toast(error.message,'error'); }
    finally { button.disabled=false; }
  };});
}
function openDeleteBooking(record, latest, refresh) {
  const dialog=modal('Xóa lịch đặt sân?', 'delete-booking-template');
  $('[data-delete-booking-code]',dialog).textContent=record.id;
  $('[data-delete-booking-info]',dialog).textContent=record.courtName+' · '+formatDate(record.date)+' · '+record.start+' – '+record.end;
  const button=$('[data-confirm]',dialog);let pending=false;
  dialog.addEventListener('cancel',event=>{if(pending)event.preventDefault();});
  dialog.addEventListener('click',event=>{if(pending && (event.target===dialog || event.target.closest('[data-close]'))){event.preventDefault();event.stopImmediatePropagation();}},true);
  button.onclick=async()=>{
    if(pending)return;pending=true;button.disabled=true;button.textContent='Đang xóa...';$('.form-error',dialog).textContent='';
    try {
      await request('booking.delete',{id:record.databaseId});
      dialog.close();toast('Xóa lịch đặt sân thành công!');
      try {await refresh(latest,true);}catch(error){toast('Đơn đã được xóa. Chưa tải lại được danh sách: '+error.message,'error');}
    } catch(error){formError(dialog,error);}
    finally {pending=false;button.disabled=false;button.textContent='Xác nhận xóa';}
  };
}
