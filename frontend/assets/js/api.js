import { CONFIG } from './config.js';
import { MockService } from './mock-service.js?v=employees-20261203';

// One action maps to one future PHP file. Views only depend on this interface.
const endpoints = {
  'admin.dashboard': 'get_admin_dashboard.php',
  'staff.dashboard': 'get_staff_dashboard.php',
  'customer.booking.form': 'get_customer_booking_form.php', 'customer.booking.quote': 'quote_customer_booking.php',
  'customer.booking.create': 'create_customer_booking.php', 'customer.bookings.list': 'get_customer_bookings.php',
  'customer.booking.detail': 'get_customer_booking.php', 'customer.booking.cancel': 'cancel_customer_booking.php',
  'public.courts': 'get_public_courts.php', 'public.courtAvailability': 'get_public_court_availability.php',
  'staff.cancelBooking': 'cancel_booking.php', 'staff.workflow': 'get_staff_workflow.php', 'staff.checkin': 'check_in_booking.php', 'staff.checkout': 'check_out_booking.php',
  'admin.payments.list': 'get_payments.php', 'admin.payment.detail': 'get_payment_detail.php',
  'admin.invoice.pay': 'confirm_invoice_payment.php',
  'admin.invoice.create': 'create_invoice.php', 'admin.invoices.list': 'get_invoices.php',
  'admin.invoice.detail': 'get_invoice_detail.php', 'admin.invoice.form': 'get_invoice_form_data.php',
  'calendar.read': 'get_booking_calendar.php',
  'employee.create': 'create_employee.php', 'employees.list': 'get_employees.php', 'employee.detail': 'get_employee_detail.php',
  'employee.update': 'update_employee.php', 'employee.status': 'change_employee_status.php',
  'customer.detail': 'get_customer_detail.php', 'customer.update': 'update_customer.php', 'customer.deactivate': 'deactivate_customer.php',
  'customer.create': 'create_customer.php', 'customers.list': 'get_customers.php',
  'booking.detail': 'get_booking_detail.php', 'booking.update': 'update_booking.php', 'booking.delete': 'delete_booking.php',
  'booking.create': 'create_booking.php', 'bookings.list': 'get_bookings.php', 'booking.form': 'get_booking_form_data.php',
  'court.detail': 'get_court_detail.php', 'court.update': 'update_court.php', 'court.delete': 'delete_court.php',
  'court.create': 'create_court.php', 'courts.list': 'get_courts.php',
  read: 'system/bootstrap.php', session: 'login.php', login: 'login.php',
  logout: 'logout.php', register: 'register.php', quote: 'bookings/quote.php',
  'booking.save': 'bookings/save.php', 'booking.transition': 'bookings/change_status.php',
  'booking.services': 'bookings/update_services.php', 'invoice.create': 'invoices/create.php',
  'payment.create': 'payments/create.php', 'profile.save': 'auth/update_profile.php',
  'password.change': 'auth/change_password.php', 'settings.save': 'settings/update.php',
};
export async function request(action, payload = {}) {
  // Danh tính luôn được xác thực bằng PHP, kể cả khi dữ liệu nghiệp vụ còn là mẫu.
  const isStaffDashboardRead = action === 'staff.dashboard';
  const isDashboardRead = isStaffDashboardRead || action === 'admin.dashboard';
  const isOwnBookingForm = action === 'customer.booking.form';
  const isOwnBookingQuote = action === 'customer.booking.quote';
  const isOwnBookingCreate = action === 'customer.booking.create';
  const isOwnBookingList = action === 'customer.bookings.list';
  const isOwnBookingDetail = action === 'customer.booking.detail';
  const isOwnBookingCancel = action === 'customer.booking.cancel';
  const isOwnBookingRead = isOwnBookingForm || isOwnBookingList || isOwnBookingDetail;
  const isOwnBookingWrite = isOwnBookingCreate || isOwnBookingCancel;
  const isOwnBookingRequest = isOwnBookingRead || isOwnBookingWrite || isOwnBookingQuote;
  const isPublicCourts = action === 'public.courts';
  const isPublicAvailability = action === 'public.courtAvailability';
  const isPublicCourtRead = isPublicCourts || isPublicAvailability;
  const isWorkflowRead = action === 'staff.workflow';
  const isWorkflowCancel = action === 'staff.cancelBooking';
  const isWorkflowMutation = isWorkflowCancel || action === 'staff.checkin' || action === 'staff.checkout';
  const isPaymentList = action === 'admin.payments.list';
  const isPaymentDetail = action === 'admin.payment.detail';
  const isPaymentRead = isPaymentList || isPaymentDetail;
  const isInvoiceCreation = action === 'admin.invoice.create';
  const isInvoicePayment = action === 'admin.invoice.pay';
  const isInvoiceList = action === 'admin.invoices.list';
  const isInvoiceDetail = action === 'admin.invoice.detail';
  const isInvoiceForm = action === 'admin.invoice.form';
  const isInvoiceRead = isInvoiceList || isInvoiceDetail || isInvoiceForm;
  const isCalendarRead = action === 'calendar.read';
  const isEmployeeList = action === 'employees.list';
  const isEmployeeDetail = action === 'employee.detail';
  const isEmployeeRead = isEmployeeList || isEmployeeDetail;
  const isEmployeeMutation = ['employee.create', 'employee.update', 'employee.status'].includes(action);
  const isCustomerCreation = action === 'customer.create';
  const isCustomerList = action === 'customers.list';
  const isCustomerDetail = action === 'customer.detail';
  const isCustomerMutation = isCustomerCreation || action === 'customer.update' || action === 'customer.deactivate';
  const isCustomerRead = isCustomerList || isCustomerDetail;
  const isBookingUpdate = action === 'booking.update';
  const isBookingDelete = action === 'booking.delete';
  const isBookingDetail = action === 'booking.detail';
  const isBookingCreation = action === 'booking.create';
  const isBookingRead = action === 'bookings.list' || action === 'booking.form' || isBookingDetail;
  const isRegistration = action === 'register';
  const isAuthentication = action === 'login' || action === 'session';
  const isLogout = action === 'logout';
  const isCourtCreation = action === 'court.create';
  const isCourtDetail = action === 'court.detail';
  const isCourtUpdate = action === 'court.update';
  const isCourtDelete = action === 'court.delete';
  const isCourtUpload = isCourtCreation || isCourtUpdate;
  const isCourtList = action === 'courts.list';
  const isRealRequest = isDashboardRead || isOwnBookingRequest || isPublicCourtRead || isWorkflowRead || isWorkflowMutation || isPaymentRead || isInvoicePayment || isInvoiceCreation || isInvoiceRead || isCalendarRead || isEmployeeMutation || isEmployeeRead || isCustomerMutation || isCustomerRead || isBookingUpdate || isBookingDelete || isBookingCreation || isBookingRead || isRegistration || isAuthentication || isLogout || isCourtCreation || isCourtList || isCourtDetail || isCourtUpdate || isCourtDelete;
  if (isCourtUpload && !(payload instanceof FormData)) throw new Error('Dữ liệu sân phải dùng FormData.');
  if (!isRealRequest && CONFIG.USE_MOCK_DATA) {
    return MockService.execute(action, payload, await request('session'));
  }
  const entityNames = { timeSlots: 'time_slots' };
  const entity = entityNames[payload.entity] || payload.entity;
  const endpoint = ['save', 'remove'].includes(action)
    ? `${entity}/${action === 'remove' ? 'delete' : payload.record?.id ? 'update' : 'create'}.php`
    : endpoints[action];
  if (!endpoint) throw new Error('Thao tác chưa được cấu hình API.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), isCourtUpload ? 30000 : 15000);
  try {
    const url = isRealRequest
      ? new URL(`../../../backend/api/${endpoint}`, import.meta.url).href
      : `${CONFIG.API_BASE_URL}/${endpoint}`;
    const target = new URL(url, location.origin);
    if (isOwnBookingDetail) target.searchParams.set('id', payload.id);
    if (isPublicAvailability) { target.searchParams.set('id', payload.id); if (payload.date !== undefined) target.searchParams.set('date', payload.date); }
    if (isWorkflowRead) target.searchParams.set('stage', payload.stage);
    if (isPaymentDetail) target.searchParams.set('booking_id', payload.booking_id);
    if (isInvoiceDetail || isEmployeeDetail || isCustomerDetail || isCourtDetail || isCourtDelete || isBookingDetail || isBookingDelete) target.searchParams.set('id', payload.id);
    if (isCalendarRead && payload.date !== undefined) target.searchParams.set('date', payload.date);
    const response = await fetch(target.href, {
      method: isCourtDelete || isBookingDelete ? 'DELETE' : isDashboardRead || isOwnBookingRead || isPublicCourtRead || isWorkflowRead || isPaymentRead || isInvoiceRead || isCalendarRead || isEmployeeRead || isCustomerRead || isCourtList || isCourtDetail || isBookingRead ? 'GET' : 'POST', credentials: 'same-origin', signal: controller.signal, cache: 'no-store',
      headers: isOwnBookingWrite || isOwnBookingQuote || isWorkflowMutation || isInvoicePayment || isInvoiceCreation || isEmployeeMutation || isCustomerMutation || isBookingCreation || isBookingUpdate ? { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' } : isDashboardRead || isOwnBookingRead || isPublicCourtRead || isWorkflowRead || isPaymentRead || isInvoiceRead || isCalendarRead || isEmployeeRead || isCustomerRead || isBookingRead || isBookingDelete ? { 'X-Requested-With': 'XMLHttpRequest' } : isLogout || isCourtUpload || isCourtList || isCourtDetail || isCourtDelete ? { 'X-Requested-With': 'XMLHttpRequest' } : { 'Content-Type': 'application/json' },
      body: isDashboardRead || isOwnBookingRead || isPublicCourtRead || isWorkflowRead || isPaymentRead || isInvoiceRead || isCalendarRead || isEmployeeRead || isCustomerRead || isBookingDelete || isBookingRead || isLogout || isCourtList || isCourtDetail || isCourtDelete ? undefined : isCourtUpload ? payload : JSON.stringify(action === 'session' ? { action: 'session' } : payload),
    });
    let result;
    try { result = await response.json(); }
    catch { throw new Error('Máy chủ trả về phản hồi không hợp lệ. Vui lòng thử lại sau.'); }
    if (!response.ok || !result || result.success === false || (isRealRequest && result.success !== true)) {
      const error = new Error(result?.message || 'Không thể xử lý yêu cầu.');
      error.status = response.status;
      throw error;
    }
    if (isDashboardRead) {
      const data = result.data, count = value => Number.isSafeInteger(value) && value >= 0, amount = value => typeof value === 'string' && /^[0-9]+\.[0-9]{2}$/.test(value);
      const keys = ['today_bookings','today_total','today_pending','today_cancelled','booked_seconds_today','total_courts','active_courts','in_use_courts','available_courts','unavailable_courts',...(isStaffDashboardRead ? ['today_completed','week_bookings','period_bookings'] : ['total_customers','excluded_payments'])];
      const points = isStaffDashboardRead ? data?.booking_points : data?.revenue_points;
      const validPoints = Array.isArray(points) && points.length === 30 && points.every((point,i,all) => point && typeof point.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(point.date) && (isStaffDashboardRead ? count(point.count) : amount(point.amount)) && (!i || Date.parse(point.date+'T00:00:00Z') - Date.parse(all[i-1].date+'T00:00:00Z') === 86400000)) && points[29].date === data?.date;
      if (!data || typeof data.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data.date) || !Number.isFinite(Date.parse(data.generated_at)) || !data.summary || !keys.every(key => count(data.summary[key])) || !validPoints
        || (!isStaffDashboardRead && (data.revenue_basis !== 'paid_invoice_updated_at' || !['today_revenue','month_revenue','week_revenue','period_revenue'].every(key => amount(data.summary[key]))))
        || (isStaffDashboardRead && (data.summary.week_bookings !== points.slice(-7).reduce((sum,p) => sum+p.count,0) || data.summary.period_bookings !== points.reduce((sum,p) => sum+p.count,0) || data.summary.today_bookings !== points[29].count || data.summary.today_pending + data.summary.today_completed > data.summary.today_bookings))
        || data.summary.in_use_courts + data.summary.available_courts + data.summary.unavailable_courts !== data.summary.total_courts || data.summary.today_bookings + data.summary.today_cancelled !== data.summary.today_total
        || !Array.isArray(data.today_bookings) || data.today_bookings.length > 6 || !data.today_bookings.every(row => row && count(row.id) && row.id > 0 && row.booking_date === data.date && ['booking_code','start_time','end_time','customer_name','court_name'].every(key => typeof row[key] === 'string') && ['pending','confirmed','in_use','completed','cancelled'].includes(row.status))
        || !Array.isArray(data.courts) || data.courts.length !== data.summary.total_courts || !data.courts.every(row => row && count(row.id) && row.id > 0 && typeof row.court_name === 'string' && typeof row.court_code === 'string' && ['standard','premium'].includes(row.court_type) && ['active','maintenance','inactive'].includes(row.status) && ['active','in_use','maintenance','inactive'].includes(row.operational_status) && (row.current_booking === null || row.current_booking && Number.isInteger(row.current_booking.id) && typeof row.current_booking.booking_date === 'string' && typeof row.current_booking.start_time === 'string' && typeof row.current_booking.end_time === 'string'))) throw new Error('Dữ liệu tổng quan trả về không hợp lệ.');
    }
    if (isOwnBookingRequest) {
      const data = result.data, amount = value => typeof value === 'string' && /^[0-9]+\.[0-9]{2}$/.test(value);
      const validRules = rules => rules && rules.open === '06:00' && rules.close === '23:00' && rules.cancel_before_hours === 2 && typeof rules.today === 'string' && Number.isFinite(Date.parse(rules.now));
      const validBooking = row => row && ['id','customer_id','court_id'].every(key => Number.isInteger(row[key]) && row[key] > 0)
        && ['booking_code','booking_date','start_time','end_time','created_at','updated_at','customer_name','customer_phone','court_code','court_name','cancel_reason'].every(key => typeof row[key] === 'string')
        && ['standard','premium'].includes(row.court_type) && ['pending','confirmed','in_use','completed','cancelled'].includes(row.status) && ['unpaid','paid'].includes(row.payment_status) && ['cash','bank'].includes(row.payment_method)
        && ['court_fee','service_fee','discount','total_amount'].every(key => amount(row[key])) && typeof row.can_cancel === 'boolean'
        && (row.invoice_id === null || Number.isInteger(row.invoice_id) && row.invoice_id > 0) && (row.invoice_code === null || typeof row.invoice_code === 'string') && (row.invoice_status === null || ['issued','paid'].includes(row.invoice_status));
      if (isOwnBookingForm) {
        if (!data || !data.customer || !Number.isInteger(data.customer.id) || data.customer.id < 1 || !['full_name','phone','email'].every(key => typeof data.customer[key] === 'string') || !Array.isArray(data.courts)
          || !data.courts.every(row => row && Number.isInteger(row.id) && row.id > 0 && typeof row.court_name === 'string' && typeof row.court_code === 'string' && ['standard','premium'].includes(row.court_type) && row.status === 'active' && amount(row.price)) || !validRules(data.rules)) throw new Error('Thông tin đặt sân trả về không hợp lệ.');
      } else if (isOwnBookingQuote) {
        if (!data || data.court_id !== Number(payload.court_id) || data.booking_date !== payload.booking_date || data.start_time !== payload.start_time+':00' || data.end_time !== payload.end_time+':00'
          || !['court_fee','service_fee','discount','total_amount','hourly_price'].every(key => amount(data[key])) || data.service_fee !== '0.00' || data.discount !== '0.00' || data.total_amount !== data.court_fee || !validRules(data.rules)) throw new Error('Báo giá đặt sân trả về không hợp lệ.');
      } else if (isOwnBookingList ? !Array.isArray(data) || !data.every(validBooking) : !validBooking(data) || (isOwnBookingDetail && data.id !== Number(payload.id)) || (isOwnBookingCancel && (data.id !== Number(payload.booking_id) || data.status !== 'cancelled')) || (isOwnBookingCreate && data.invoice_id === null)) throw new Error('Thông tin đơn đặt sân trả về không hợp lệ.');
      if (isOwnBookingWrite) {
        try { window.localStorage.setItem('smash-club-workflow-updated-v1', `${Date.now()}:${data.id}`); window.localStorage.setItem('smash-club-invoices-updated-v1', `${Date.now()}:${data.invoice_id || data.id}`); } catch { /* Dữ liệu vẫn đọc từ API khi Storage bị chặn. */ }
      }
    }
    if (isPublicCourts) {
      const valid = row => row && Number.isInteger(row.id) && row.id > 0 && typeof row.court_code === 'string' && typeof row.court_name === 'string'
        && ['standard','premium'].includes(row.court_type) && ['active','maintenance','inactive'].includes(row.status)
        && typeof row.price === 'string' && /^[0-9]+\.[0-9]{2}$/.test(row.price) && (row.image === null || typeof row.image === 'string') && (row.description === null || typeof row.description === 'string');
      if (!Array.isArray(result.data) || !result.data.every(valid) || new Set(result.data.map(row => row.id)).size !== result.data.length) throw new Error('Danh sách sân trả về không hợp lệ.');
    }
    if (isPublicAvailability) {
      const data = result.data;
      if (!data || data.court_id !== Number(payload.id) || typeof data.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data.date) || (payload.date !== undefined && data.date !== payload.date)
        || !['active','maintenance','inactive'].includes(data.court_status) || !Array.isArray(data.busy) || !data.busy.every(row => row && typeof row.start_time === 'string' && typeof row.end_time === 'string' && /^(?:[01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/.test(row.start_time) && /^(?:(?:[01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]|24:00:00)$/.test(row.end_time) && row.start_time < row.end_time)
        || !data.rules || !/^\d{4}-\d{2}-\d{2}$/.test(data.rules.today) || data.rules.open !== '06:00' || data.rules.close !== '23:00') throw new Error('Khung giờ sân trả về không hợp lệ.');
    }
    if (isWorkflowRead) {
      const data = result.data;
      const valid = row => row && Number.isInteger(row.id) && row.id > 0 && typeof row.booking_code === 'string'
        && Number.isInteger(row.customer_id) && Number.isInteger(row.court_id) && typeof row.customer_name === 'string' && typeof row.customer_phone === 'string'
        && ['court_name','court_code','booking_date','start_time','end_time','created_at'].every(key => typeof row[key] === 'string')
        && row.status === (payload.stage === 'check-in' ? 'confirmed' : 'in_use') && ['unpaid','paid'].includes(row.payment_status)
        && ['cash','bank'].includes(row.payment_method) && ['active','inactive','maintenance'].includes(row.court_status)
        && typeof row.can_process === 'boolean' && typeof row.unavailable_reason === 'string'
        && ['court_fee','service_fee','discount','total_amount'].every(key => typeof row[key] === 'string' && /^[0-9]+\.[0-9]{2}$/.test(row[key]));
      if (!data || data.stage !== payload.stage || !Array.isArray(data.bookings) || !data.bookings.every(valid)
        || new Set(data.bookings.map(row => row.id)).size !== data.bookings.length || !data.rules || typeof data.rules.today !== 'string' || !Number.isFinite(Date.parse(data.rules.now))) throw new Error('Danh sách nhận/trả sân không hợp lệ.');
    }
    if (isWorkflowMutation) {
      if (!result.data || !Number.isInteger(result.data.id) || result.data.id !== payload.booking_id || typeof result.data.booking_code !== 'string'
        || result.data.status !== (isWorkflowCancel ? 'cancelled' : action === 'staff.checkin' ? 'in_use' : 'completed')) throw new Error('Thông tin nhận/trả sân không hợp lệ.');
      try { window.localStorage.setItem('smash-club-workflow-updated-v1', `${Date.now()}:${result.data.id}`); } catch { /* Danh sách vẫn đồng bộ qua polling. */ }
    }
    if (isPaymentRead) {
      const validPayment = row => row && ['booking_id','customer_id','court_id'].every(key => Number.isInteger(row[key]) && row[key] > 0)
        && ['booking_code','customer_name','customer_phone','court_code','court_name','booking_date','start_time','end_time','booking_created_at','booking_updated_at','updated_at'].every(key => typeof row[key] === 'string')
        && ['pending','confirmed','in_use','completed','cancelled'].includes(row.booking_status) && ['paid','unpaid'].includes(row.booking_payment_status)
        && ['cash','bank'].includes(row.payment_method) && ['cash','bank'].includes(row.booking_payment_method)
        && ['paid','unpaid','cancelled','inconsistent'].includes(row.status)
        && ['court_fee','service_fee','discount','total_amount','booking_total_amount'].every(key => typeof row[key] === 'string' && /^[0-9]+\.[0-9]{2}$/.test(row[key]))
        && (row.invoice_id === null ? ['invoice_code','invoice_status','invoice_payment_method','invoice_total_amount','invoice_issued_at','invoice_updated_at'].every(key => row[key] === null)
          : Number.isInteger(row.invoice_id) && row.invoice_id > 0 && typeof row.invoice_code === 'string' && ['issued','paid'].includes(row.invoice_status)
            && ['cash','bank'].includes(row.invoice_payment_method) && typeof row.invoice_total_amount === 'string' && /^[0-9]+\.[0-9]{2}$/.test(row.invoice_total_amount)
            && typeof row.invoice_issued_at === 'string' && typeof row.invoice_updated_at === 'string');
      if (isPaymentList ? !Array.isArray(result.data) || !result.data.every(validPayment) || new Set(result.data.map(row => row.booking_id)).size !== result.data.length
        : !validPayment(result.data) || result.data.booking_id !== payload.booking_id) throw new Error('Thông tin thanh toán trả về không hợp lệ.');
    }
    if (isInvoicePayment || isInvoiceCreation || isInvoiceList || isInvoiceDetail) {
      const validInvoice = row => row && Number.isInteger(row.id) && row.id > 0 && Number.isInteger(row.booking_id) && row.booking_id > 0
        && Number.isInteger(row.customer_id) && Number.isInteger(row.court_id) && Number.isInteger(row.issued_by)
        && ['invoice_code','booking_code','customer_name','customer_phone','court_code','court_name','booking_date','start_time','end_time','issuer_name','issued_at'].every(key => typeof row[key] === 'string')
        && ['issued','paid'].includes(row.status) && ['cash','bank'].includes(row.payment_method)
        && ['court_fee','service_fee','discount','total_amount'].every(key => typeof row[key] === 'string' && /^[0-9]+(?:\.[0-9]+)?$/.test(row[key]));
      if (isInvoiceList ? !Array.isArray(result.data) || !result.data.every(validInvoice) : !validInvoice(result.data)) throw new Error('Thông tin hóa đơn trả về không hợp lệ.');
    }
    if (isInvoiceForm && !Array.isArray(result.data)) throw new Error('Danh sách đơn để lập hóa đơn không hợp lệ.');
    if (isCalendarRead) {
      const data = result.data, day = value => typeof value === 'string' && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value);
      const validCourt = row => row && Number.isInteger(row.id) && row.id > 0 && typeof row.court_code === 'string' && typeof row.court_name === 'string'
        && ['standard', 'premium'].includes(row.court_type) && ['active', 'maintenance', 'inactive'].includes(row.status) && Number.isFinite(Number(row.price));
      const validBooking = row => row && Number.isInteger(row.id) && row.id > 0 && typeof row.booking_code === 'string'
        && Number.isInteger(row.court_id) && Number.isInteger(row.customer_id) && row.booking_date === data.date
        && typeof row.start_time === 'string' && typeof row.end_time === 'string' && typeof row.created_at === 'string'
        && typeof row.customer_name === 'string' && typeof row.customer_phone === 'string' && ['pending', 'confirmed', 'in_use', 'completed'].includes(row.status)
        && ['unpaid', 'paid'].includes(row.payment_status) && ['cash', 'bank'].includes(row.payment_method)
        && ['court_fee','service_fee','discount','total_amount'].every(key => typeof row[key] === 'string' && /^[0-9]+(?:\.[0-9]+)?$/.test(row[key]));
      if (!data || !day(data.date) || (payload.date !== undefined && data.date !== payload.date)
        || !Array.isArray(data.courts) || !data.courts.every(validCourt) || new Set(data.courts.map(row => row.id)).size !== data.courts.length
        || !Array.isArray(data.bookings) || !data.bookings.every(validBooking) || new Set(data.bookings.map(row => row.id)).size !== data.bookings.length
        || data.bookings.some(row => !data.courts.some(court => court.id === row.court_id)) || !data.rules || !day(data.rules.today)
        || !/^[0-9]{2}:[0-9]{2}$/.test(data.rules.open) || !/^[0-9]{2}:[0-9]{2}$/.test(data.rules.close) || !Number.isFinite(Date.parse(data.rules.now))) {
        throw new Error('Máy chủ trả về lịch đặt sân không hợp lệ.');
      }
    }
    if (isEmployeeMutation || isEmployeeRead) {
      const validEmployee = row => row && Number.isInteger(row.id) && row.id > 0 && row.role === 'staff'
        && typeof row.full_name === 'string' && typeof row.phone === 'string' && typeof row.email === 'string'
        && ['active', 'inactive', 'blocked'].includes(row.status) && (row.created_at === null || typeof row.created_at === 'string');
      if (isEmployeeList ? !Array.isArray(result.data) || !result.data.every(validEmployee) : !validEmployee(result.data)) {
        throw new Error('Máy chủ trả về thông tin nhân viên không hợp lệ.');
      }
    }
    if (isCustomerMutation || isCustomerRead) {
      const validCustomer = row => row && Number.isInteger(row.id) && row.id > 0 && row.role === 'customer'
        && typeof row.full_name === 'string' && typeof row.phone === 'string' && typeof row.email === 'string'
        && ['active', 'inactive', 'blocked'].includes(row.status) && (row.created_at === null || typeof row.created_at === 'string')
        && Number.isInteger(row.booking_count) && row.booking_count >= 0
        && typeof row.total_spending === 'string' && /^[0-9]+(?:\.[0-9]+)?$/.test(row.total_spending);
      if (isCustomerList ? !Array.isArray(result.data) || !result.data.every(validCustomer) : !validCustomer(result.data)) {
        throw new Error('Máy chủ trả về thông tin khách hàng không hợp lệ.');
      }
    }
    if (isAuthentication) {
      if (action === 'session' && result.data === null) return null;
      const user = result.data;
      if (!user || !['admin', 'staff', 'customer'].includes(user.role) || !Number.isInteger(user.id) || typeof user.full_name !== 'string') {
        throw new Error('Thông tin phiên đăng nhập không hợp lệ.');
      }
      return { ...user, name: user.full_name, avatar: '', personId: null, status: 'active' };
    }
    if ((isCourtCreation || isCourtDetail || isCourtUpdate) && (!result.data || !Number.isInteger(result.data.id) || result.data.id < 1 || typeof result.data.court_code !== 'string')) {
      throw new Error('Máy chủ trả về thông tin sân không hợp lệ.');
    }
    if (isCourtList && (!Array.isArray(result.data) || result.data.some(court => !court || !Number.isInteger(court.id) || court.id < 1 || typeof court.court_code !== 'string' || typeof court.court_name !== 'string'))) {
      throw new Error('Máy chủ trả về danh sách sân không hợp lệ.');
    }
    if ((isBookingCreation || isBookingUpdate || isBookingDetail) && (!result.data || !Number.isInteger(result.data.id) || typeof result.data.booking_code !== 'string')) throw new Error('Thông tin lịch đặt sân trả về không hợp lệ.');
    if (action === 'bookings.list' && !Array.isArray(result.data)) throw new Error('Danh sách lịch đặt sân không hợp lệ.');
    if (action === 'booking.form' && (!result.data || !Array.isArray(result.data.customers) || !Array.isArray(result.data.courts) || !result.data.rules)) throw new Error('Thông tin tạo lịch không hợp lệ.');
    if (isWorkflowCancel || isInvoicePayment || isInvoiceCreation || (action === 'staff.checkout' && result.data?.invoice_id) || (isBookingCreation && result.data?.invoice_id)) {
      try { window.localStorage.setItem('smash-club-invoices-updated-v1', `${Date.now()}:${result.data.invoice_id || result.data.id}`); } catch { /* Polling vẫn đồng bộ khi Storage bị chặn. */ }
    }
    return isRegistration || isLogout || isCourtDelete || isBookingDelete ? result : result.data;
  } catch (error) {
    if (error.name === 'AbortError') throw new Error(isOwnBookingWrite || isWorkflowMutation || isInvoicePayment || isInvoiceCreation || isEmployeeMutation || isCustomerMutation || isCourtUpload || isCourtDelete || isBookingCreation || isBookingUpdate || isBookingDelete ? 'Yêu cầu quá thời gian chờ. Thao tác có thể đã được lưu; hãy tải lại danh sách trước khi thử lại.' : 'Yêu cầu quá thời gian chờ. Vui lòng thử lại.');
    if (isRealRequest && error instanceof TypeError) throw new Error('Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối và thử lại.');
    throw error;
  } finally { clearTimeout(timeout); }
}
