import { request } from './api.js?v=payments-read-20261203';
import { $, $$, guard, bindShell, applySettings, errorState, toast, AUTH_EVENT_KEY } from './common.js?v=html-20261202';
import { CONFIG } from './config.js?v=html-20261202';

// HTML đã chứa sẵn giao diện. app.js chỉ xác thực, lấy dữ liệu và nối bộ xử lý trang.
const protectedPages=['booking','booking-confirmation','my-bookings','booking-detail','profile'];
function requiresSession(){const {role,page}=document.body.dataset;return role==='admin'||role==='staff'||protectedPages.includes(page)}
async function boot(){
  const {page,role}=document.body.dataset;
  const user=role==='admin'||role==='staff'?await guard(role):protectedPages.includes(page)?await guard('customer'):await request('session');
  if(requiresSession()&&!user)return false;
  $('#page-error').hidden=true;$('#page-content').hidden=false;
  const realCustomerBooking=role==='customer'&&['booking','my-bookings','booking-detail','booking-confirmation'].includes(page);
  const realAdminDashboard=role==='admin'&&page==='dashboard';
  const data=realCustomerBooking||realAdminDashboard?{user,settings:{},storageAvailable:true}:await request('read');
  bindShell(user,page);if(!realCustomerBooking&&!realAdminDashboard)applySettings(data.settings);
  if(role==='admin'||role==='staff'){
    if(page==='courts'){const module=await import('./admin/courts.js?v=courts-20261203');await module.initCourts(data);}
    else if(page==='invoices'){const module=await import('./admin/invoices.js?v=staff-invoices-20261204');await module.initInvoices(data);}
    else if(page==='payments' && role==='admin'){const module=await import('./admin/payments.js?v=payments-read-20261203');await module.initPayments(data);}
    else if(page==='employees' && role==='admin'){const module=await import('./admin/employees.js?v=employees-20261203');await module.initEmployees(data);}
    else if(page==='customers'){const module=await import('./admin/customers.js?v=staff-customers-20261204');await module.initCustomers(data);}
    else if(page==='bookings'){const module=await import('./admin/bookings.js?v=customer-booking-20261204');await module.initBookings(data);}
    else if(page==='dashboard'&&role==='admin'){const module=await import('./admin/overview.js?v=admin-dashboard-20261204');await module.initAdminDashboard(data);}
    else if(page==='dashboard'){const module=await import('./admin/dashboard.js?v=html-20261202');await module.renderDashboard(data);}
    else if(page==='booking-calendar' && role==='admin'){const module=await import('./admin/booking-calendar.js?v=calendar-20261203');await module.initAdminCalendar(data);}
    else if(page==='booking-calendar'){const module=await import('./admin/booking-calendar.js?v=staff-booking-create-20261203');await module.initStaffCalendar(data);}
    else if(page==='reports'){const module=await import('./admin/reports.js?v=html-20261202');module.renderReports(data);}
    else if(page==='settings'){const module=await import('./admin/settings.js?v=html-20261202');module.renderSettings(data);}
    else if(page==='profile'){const module=await import('./profile.js?v=html-20261202');module.renderProfile(data);}
    else if(['check-in','check-out'].includes(page)){const module=await import('./staff/workflows.js?v=staff-checkin-cancel-20261204');await module.renderWorkflow(data,page);}
    else{const module=await import('./admin/management.js?v=customers-20261203');await module.renderManagement(data,page);}
  }else if(page==='profile'){const module=await import('./profile.js?v=html-20261202');module.renderProfile(data,true);}
  else if(page==='booking'){const module=await import('./customer/booking.js?v=customer-booking-20261204');await module.renderBooking(data);}
  else if(['my-bookings','booking-detail','booking-confirmation'].includes(page)){const module=await import('./customer/bookings.js?v=customer-booking-20261204');await module.initCustomerBookings(data,page);}
  else{const module=await import('./customer/pages.js?v=customer-booking-20261204');await module.renderCustomerPage(data,page);}
  $$('.admin-footer>span:first-child,.footer-bottom>span:first-child').forEach(node=>{node.textContent=node.textContent.replace('© —',`© ${new Date().getFullYear()}`)});
  $('#app').hidden=false;
  if(!data.storageAvailable&&!(role==='customer'&&page==='court-detail')&&page!=='courts'&&!(role==='staff'&&['booking-calendar','bookings','customers','invoices','check-in','check-out'].includes(page))&&!(['customers','employees','booking-calendar','invoices','payments'].includes(page)&&role==='admin'))toast('Trình duyệt chặn lưu dữ liệu. Thay đổi có thể mất khi tải lại trang.','error');
  return true;
}
let checkPromise=null;
async function revalidate(){
  if(checkPromise)return checkPromise;
  $('#app').hidden=true;
  checkPromise=boot().catch(errorState);
  try{return await checkPromise}finally{checkPromise=null}
}
boot().catch(errorState);
window.addEventListener('pagehide',()=>{if(requiresSession())$('#app').hidden=true});
window.addEventListener('pageshow',event=>{if(event.persisted)revalidate()});
window.addEventListener('storage',event=>{if([CONFIG.SESSION_KEY,AUTH_EVENT_KEY].includes(event.key))revalidate();else if(event.key===CONFIG.STORAGE_KEY)location.reload()});
