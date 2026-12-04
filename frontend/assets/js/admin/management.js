import { request } from '../api.js?v=invoices-20261203';
import { STATUS_LABELS, CONFIG } from '../config.js?v=html-20261202';
import { $, $$, esc, icon, modal, options, money, formatDate, formatTime, badge, personName, courtName, localDate, formError, toast, confirmDialog, empty, imageSource, readImage, avatar, link } from '../common.js?v=html-20261202';
import { openBookingForm, openBookingDetails, openInvoice, bookingDetails } from './booking-actions.js?v=booking-edit-20261203';

const field = (key, label, type = 'text', extra = {}) => ({ key, label, type, ...extra });
const col = (key, label, render) => ({ key, label, render });
const states = ['active', 'inactive'];
const statusField = (values = states) => field('status', 'Trạng thái', 'select', { options: values.map(value => ({ value, label: STATUS_LABELS[value] })) });
const courtMoney = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 2 });
const courtImageSource = row => row._databaseCourt ? row.image ? link(row.image) : imageSource() : imageSource(row.image);
const priceColumn = col('price', 'Đơn giá', row => `<span class="amount">${money(row.price)}</span>`);
const registry = {
  courts: {
    entity: 'courts', title: 'Sân cầu lông', description: 'Không gian tốt, trải nghiệm tốt. Quản lý hệ thống sân của bạn.', singular: 'sân', prefix: 'SAN', removable: true,
    columns: [col('id', 'Mã sân', row => esc(row.court_code || row.id)), col('name', 'Tên sân', row => `<div class="table-person"><img class="table-thumb" src="${esc(courtImageSource(row))}" alt="${esc(row.name)}"><span class="table-primary">${esc(row.name)}</span></div>`), col('type', 'Loại sân'), col('price', 'Đơn giá', row => `<span class="amount">${row._databaseCourt ? courtMoney.format(row.price) : money(row.price)}</span>`), col('description', 'Mô tả', row => `<span title="${esc(row.description)}">${esc(row.description.slice(0, 40))}…</span>`), col('status', 'Trạng thái', row => badge(row.status))],
    fields: [field('name', 'Tên sân'), field('type', 'Loại sân', 'select', { options: ['Tiêu chuẩn', 'Cao cấp'] }), field('price', 'Giá cơ bản / giờ (VNĐ)', 'number', { min: 0 }), statusField(['active', 'inactive', 'maintenance']), field('description', 'Mô tả', 'textarea'), field('image', 'Hình ảnh', 'image')],
    defaults: { type: 'Tiêu chuẩn', price: 80000, status: 'active', image: 'court-1.svg', description: '' },
  },
  'time-slots': {
    entity: 'timeSlots', title: 'Khung giờ & giá thuê', description: 'Thiết lập giá theo sân, giờ cao điểm và ngày trong tuần.', singular: 'khung giờ',
    columns: [col('id', 'Mã khung giờ'), col('courtId', 'Sân áp dụng', (row, data) => row.courtId === 'all' ? 'Tất cả sân' : esc(courtName(data, row.courtId))), col('start', 'Bắt đầu'), col('end', 'Kết thúc'), col('dayType', 'Loại ngày', row => STATUS_LABELS[row.dayType]), priceColumn, col('status', 'Trạng thái', row => badge(row.status))],
    fields: [field('courtId', 'Sân áp dụng', 'court'), field('start', 'Giờ bắt đầu', 'hour'), field('end', 'Giờ kết thúc', 'hour'), field('dayType', 'Loại ngày', 'select', { options: ['weekday', 'weekend', 'all'].map(value => ({ value, label: STATUS_LABELS[value] })) }), field('price', 'Giá / giờ (VNĐ)', 'number', { min: 0 }), statusField()],
    defaults: { courtId: 'all', start: '06:00', end: '07:00', dayType: 'weekday', price: 80000, status: 'active' },
  },
  customers: {
    entity: 'customers', title: 'Khách hàng', description: 'Kết nối cộng đồng yêu cầu lông và chăm sóc từng trải nghiệm.', singular: 'khách hàng', toggle: true,
    columns: [col('id', 'Mã khách hàng'), col('name', 'Họ và tên', row => `<div class="table-person">${avatar(row)}<span class="table-primary">${esc(row.name)}</span></div>`), col('phone', 'Số điện thoại'), col('email', 'Email'), col('joined', 'Ngày đăng ký', row => formatDate(row.joined)), col('bookingCount', 'Lượt đặt'), col('spending', 'Tổng chi tiêu', row => money(row.spending)), col('status', 'Tài khoản', row => badge(row.status))],
    fields: [field('name', 'Họ và tên'), field('phone', 'Số điện thoại', 'tel'), field('email', 'Email', 'email'), field('joined', 'Ngày đăng ký', 'date'), statusField()], defaults: { joined: localDate(), status: 'active' },
  },
  employees: {
    entity: 'employees', title: 'Nhân viên', description: 'Đội ngũ tận tâm tạo nên những buổi chơi trọn vẹn.', singular: 'nhân viên', toggle: true,
    columns: [col('id', 'Mã nhân viên'), col('name', 'Họ và tên'), col('phone', 'Số điện thoại'), col('email', 'Email'), col('position', 'Chức vụ'), col('joined', 'Ngày tạo tài khoản', row => formatDate(row.joined)), col('status', 'Trạng thái', row => badge(row.status))],
    fields: [field('name', 'Họ và tên'), field('phone', 'Số điện thoại', 'tel'), field('email', 'Email', 'email'), field('position', 'Chức vụ', 'select', { options: ['Lễ tân', 'Vận hành sân', 'Quản lý ca'] }), field('joined', 'Ngày vào làm', 'date'), statusField()], defaults: { position: 'Lễ tân', joined: localDate(), status: 'active' },
  },
  services: {
    entity: 'services', title: 'Dịch vụ & tiện ích', description: 'Từ cây vợt đến chai nước, sẵn sàng cho mọi nhu cầu trên sân.', singular: 'dịch vụ', removable: true,
    columns: [col('id', 'Mã dịch vụ'), col('name', 'Dịch vụ', row => `<div class="table-person"><img class="table-thumb" src="${imageSource(row.image)}" alt="${esc(row.name)}"><strong>${esc(row.name)}</strong></div>`), col('type', 'Loại dịch vụ'), priceColumn, col('stock', 'Số lượng còn'), col('status', 'Trạng thái', row => badge(row.status))],
    fields: [field('name', 'Tên dịch vụ'), field('type', 'Loại dịch vụ', 'select', { options: ['Cho thuê', 'Dụng cụ', 'Đồ uống', 'Tiện ích'] }), field('price', 'Đơn giá (VNĐ)', 'number', { min: 0 }), field('stock', 'Số lượng còn', 'number', { min: 0, step: 1 }), statusField(), field('image', 'Hình ảnh', 'image')], defaults: { type: 'Tiện ích', price: 10000, stock: 50, status: 'active', image: 'water.svg' },
  },
  promotions: {
    entity: 'promotions', title: 'Khuyến mãi', description: 'Thêm động lực ra sân với những ưu đãi dành cho thành viên.', singular: 'khuyến mãi', toggle: true,
    columns: [col('code', 'Mã khuyến mãi'), col('name', 'Tên chương trình'), col('type', 'Loại giảm', row => STATUS_LABELS[row.type]), col('value', 'Giá trị', row => row.type === 'percent' ? `${row.value}%` : money(row.value)), col('startDate', 'Từ ngày', row => formatDate(row.startDate)), col('endDate', 'Đến ngày', row => formatDate(row.endDate)), col('status', 'Trạng thái', row => badge(row.status))],
    fields: [field('code', 'Mã khuyến mãi'), field('name', 'Tên chương trình'), field('type', 'Loại giảm giá', 'select', { options: [{ value: 'percent', label: 'Phần trăm tiền sân' }, { value: 'fixed', label: 'Số tiền cố định' }] }), field('value', 'Giá trị giảm', 'number', { min: 0 }), field('startDate', 'Ngày bắt đầu', 'date'), field('endDate', 'Ngày kết thúc', 'date'), statusField()], defaults: { type: 'percent', value: 10, startDate: localDate(), endDate: localDate(), status: 'active' },
  },
  bookings: {
    entity: 'bookings', title: 'Quản lý đặt sân', description: 'Mọi cuộc hẹn trên sân, trong một không gian quản lý.', singular: 'đặt sân', booking: true,
    columns: [col('id', 'Mã đặt sân', row => `<strong class="table-id">#${esc(row.id)}</strong>`), col('customerName', 'Khách hàng', row => `<span class="table-primary">${esc(row.customerName)}</span><small>${esc(row.phone)}</small>`), col('courtName', 'Sân'), col('createdAt', 'Ngày đặt', row => formatDate(row.createdAt)), col('date', 'Ngày sử dụng', row => formatDate(row.date)), col('start', 'Khung giờ', row => `${esc(row.start)} – ${esc(row.end)}`), col('total', 'Tổng tiền', row => row._databaseBooking ? courtMoney.format(row.total) : money(row.total)), col('status', 'Trạng thái', row => badge(row.status)), col('paymentStatus', 'Thanh toán', row => badge(row.paymentStatus))],
  },
  invoices: {
    entity: 'invoices', title: 'Hóa đơn', description: 'Theo dõi chi phí, in hóa đơn và ghi nhận thanh toán tại quầy.', singular: 'hóa đơn', readOnly: true,
    columns: [col('id', 'Mã hóa đơn'), col('bookingId', 'Mã đặt sân'), col('customerName', 'Khách hàng'), col('courtFee', 'Tiền sân', row => row._databaseInvoice ? courtMoney.format(row.courtFee) : money(row.courtFee)), col('serviceFee', 'Dịch vụ', row => row._databaseInvoice ? courtMoney.format(row.serviceFee) : money(row.serviceFee)), col('discount', 'Giảm giá', row => row._databaseInvoice ? courtMoney.format(row.discount) : money(row.discount)), col('total', 'Tổng cộng', row => row._databaseInvoice ? courtMoney.format(row.total) : money(row.total)), col('date', 'Ngày lập', row => formatDate(row.date)), col('employee', 'Người lập'), col('status', 'Trạng thái', row => badge(row.status))],
  },
  payments: {
    entity: 'payments', title: 'Thanh toán', description: 'Đối soát các giao dịch tiền mặt và chuyển khoản mô phỏng.', singular: 'giao dịch', readOnly: true,
    columns: [col('id', 'Mã giao dịch'), col('invoiceId', 'Hóa đơn'), col('customerName', 'Khách hàng'), col('amount', 'Số tiền', row => money(row.amount)), col('method', 'Phương thức', row => STATUS_LABELS[row.method]), col('time', 'Thời gian', row => `${formatTime(row.time)} · ${formatDate(row.time)}`), col('status', 'Trạng thái', row => badge(row.status))],
  },
};
const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();

export async function renderManagement(initialData, page, hooks = {}) {
  const schema = { ...registry[page], ...hooks.schema }; let data = initialData;
  if (hooks.loadData) data = await hooks.loadData(data);
  else if (hooks.load) data = { ...initialData, courts: await hooks.load() };
  const params = new URLSearchParams(location.search);
  const state = { query: params.get('q') || '', status: params.get('status') || '', courtId: '', type: '', date: '', sort: hooks.defaultSort || (page === 'bookings' ? 'date' : 'id'), direction: -1, page: 1 };
  let refreshGeneration = 0;
  const refresh = async (saved, deleted = false) => {
    const generation = ++refreshGeneration;
    if (saved && hooks.recordInvoice) {
      const record = hooks.recordInvoice(saved);
      data.invoices = [record, ...data.invoices.filter(item => item.id !== record.id)];
      renderRows();
    }
    if (saved && hooks.recordBooking) {
      if(deleted) data.bookings=data.bookings.filter(item=>item.databaseId!==saved.id);
      else {
        const record=hooks.recordBooking(saved);
        data.bookings=[record,...data.bookings.filter(item=>item.id!==record.id)];
      }
      renderRows();
    }
    let latest;
    try { latest = hooks.loadData ? await hooks.loadData(data) : hooks.load ? { ...data, courts: await hooks.load() } : await request('read'); }
    catch(error) { if(generation !== refreshGeneration || hooks.isActive && !hooks.isActive())return; throw error; }
    if(generation !== refreshGeneration || hooks.isActive && !hooks.isActive())return;
    data = latest;
    renderRows();
  };
  $('#table-search').value=state.query; $('#filter-status').value=state.status; if(schema.booking) $('#filter-court').innerHTML=options(data.courts,'','Tất cả sân');
  function enrichedRows() {
    // Chỉ gỡ lịch mẫu tự sinh khỏi bảng Admin; đơn nhập thủ công và các trang khác được giữ.
    // Bản LocalStorage cũ chưa có isSample dùng createdAt không múi giờ do bộ seed tạo.
    const hideSamples = !data._databaseBookings && page === 'bookings' && data.user?.role === 'admin' && CONFIG.USE_MOCK_DATA;
    const records = hideSamples ? data[schema.entity].filter(item => item.isSample !== true && !(item.isSample === undefined && /^\d{4}-\d{2}-\d{2}T09:00:00$/.test(item.createdAt || ''))) : data[schema.entity];
    return records.map(item => ({ ...item, customerName: item._databaseBooking || item._databaseInvoice || item._databasePayment ? item.customerName : personName(data, item.customerId), courtName: item._databaseBooking || item._databasePayment ? item.courtName : courtName(data, item.courtId), phone: item.phone || data.customers.find(customer => customer.id === item.customerId)?.phone || '', ...(page === 'customers' && !data._databaseCustomers ? { bookingCount: data.bookings.filter(booking => booking.customerId === item.id).length, spending: data.invoices.filter(invoice => invoice.customerId === item.id && invoice.status === 'paid').reduce((sum, invoice) => sum + invoice.total, 0) } : {}) }));
  }
  function renderRows() {
    if (hooks.isActive && !hooks.isActive()) return;
    if (hooks.renderStats) hooks.renderStats(data.courts);
    const records = enrichedRows();
    let rows = records.filter(row => (!state.query || normalize([...schema.columns.map(column => row[column.key]), row.court_code || ''].join(' ')).includes(normalize(state.query))) && (!state.status || row.status === state.status) && (!state.courtId || row.courtId === state.courtId) && (!state.date || row.date === state.date) && (!state.type || row.court_type === state.type));
    rows.sort((a, b) => (typeof a[state.sort] === 'number' || ((data._databaseCustomers || data._databaseEmployees) && state.sort === 'id') ? Number(a[state.sort]) - Number(b[state.sort]) : String(a[state.sort] ?? '').localeCompare(String(b[state.sort] ?? ''), 'vi')) * state.direction);
    const count = rows.length; const pages = Math.max(1, Math.ceil(count / CONFIG.PAGE_SIZE)); state.page = Math.min(state.page, pages);
    const shown = rows.slice((state.page - 1) * CONFIG.PAGE_SIZE, state.page * CONFIG.PAGE_SIZE);
    $('#data-rows').innerHTML = shown.map(row => `<tr>${schema.columns.map(column => `<td>${column.render ? column.render(row, data) : esc(row[column.key])}</td>`).join('')}<td>${row._databasePayment ? hooks.paymentActions(row) : row._databaseInvoice ? hooks.invoiceActions(row) : row._databaseEmployee ? hooks.employeeActions(row) : row._databaseCustomer ? hooks.customerActions(row) : row._databaseBooking ? hooks.bookingActions(row) : row._databaseCourt ? hooks.actions(row) : `<div class="row-actions"><button class="icon-button" data-view="${esc(row.id)}" aria-label="Xem chi tiết ${esc(row.id)}" title="Xem chi tiết">${icon('eye')}</button>${!schema.readOnly ? `${!schema.booking || ['pending', 'confirmed'].includes(row.status) ? `<button class="icon-button" data-edit="${esc(row.id)}" aria-label="Chỉnh sửa ${esc(row.id)}" title="Chỉnh sửa">${icon('edit')}</button>` : ''}${schema.removable ? `<button class="icon-button danger" data-delete="${esc(row.id)}" aria-label="Xóa ${esc(row.id)}" title="Xóa">${icon('trash')}</button>` : ''}${schema.toggle ? `<button class="icon-button" data-toggle="${esc(row.id)}" aria-label="${row.status === 'active' ? 'Ngừng hoạt động' : 'Kích hoạt'} ${esc(row.id)}" title="${row.status === 'active' ? 'Ngừng hoạt động' : 'Kích hoạt'}">${icon(row.status === 'active' ? 'shield' : 'check')}</button>` : ''}` : ''}</div>`}</td></tr>`).join('');
    $('#table-empty').innerHTML = count ? '' : empty(page === 'payments' && data._databasePayments && !records.length ? 'Chưa có dữ liệu thanh toán trong hệ thống.' : page === 'invoices' && !records.length ? 'Chưa có hóa đơn nào trong hệ thống.' : page === 'employees' && !records.length ? 'Chưa có nhân viên nào trong hệ thống.' : page === 'customers' && !records.length ? 'Chưa có khách hàng nào trong hệ thống.' : page === 'bookings' && !records.length ? 'Chưa có dữ liệu đặt sân.' : 'Thử đổi từ khóa hoặc xóa bộ lọc để xem thêm kết quả.');
    $('#result-count').textContent = count ? `Hiển thị ${(state.page - 1) * CONFIG.PAGE_SIZE + 1}–${Math.min(state.page * CONFIG.PAGE_SIZE, count)} trong ${count} ${schema.singular}` : '0 kết quả';
    const visiblePages = [...new Set([1, Math.max(1, state.page - 1), state.page, Math.min(pages, state.page + 1), pages])];
    $('#pagination').innerHTML = `<button class="page-button" data-page="${state.page - 1}" ${state.page === 1 ? 'disabled' : ''} aria-label="Trang trước">‹</button>${visiblePages.map(number => `<button class="page-button ${number === state.page ? 'active' : ''}" data-page="${number}" ${number === state.page ? 'aria-current="page"' : ''}>${number}</button>`).join('')}<button class="page-button" data-page="${state.page + 1}" ${state.page === pages ? 'disabled' : ''} aria-label="Trang sau">›</button>`;
    $$('[data-page]', $('#pagination')).forEach(button => { button.onclick = () => { state.page = Number(button.dataset.page); renderRows(); }; });
    if (hooks.bindActions) hooks.bindActions(data.courts, refresh, applyCourtChange);
    if (hooks.bindBookingActions) hooks.bindBookingActions(data,refresh);
    if (hooks.bindCustomerActions) hooks.bindCustomerActions(data,applyCustomerChange);
    if (hooks.bindEmployeeActions) hooks.bindEmployeeActions(data,applyEmployeeChange);
    if (hooks.bindInvoiceActions) hooks.bindInvoiceActions(data);
    if (hooks.bindPaymentActions) hooks.bindPaymentActions(data);
    $$('[data-view]').forEach(button => { button.onclick = () => showDetails(data[schema.entity].find(row => row.id === button.dataset.view)); });
    $$('[data-edit]').forEach(button => { button.onclick = () => openForm(data[schema.entity].find(row => row.id === button.dataset.edit)); });
    $$('[data-delete]').forEach(button => { button.onclick = () => confirmDialog(`Xóa ${schema.singular}?`, 'Thao tác sẽ xóa bản ghi khỏi dữ liệu mẫu. Bản ghi đã phát sinh giao dịch được giữ lại để bảo toàn lịch sử.', async () => { await request('remove', { entity: schema.entity, id: button.dataset.delete }); await refresh(); toast('Đã xóa dữ liệu mẫu.'); }, 'Xóa dữ liệu'); });
    $$('[data-toggle]').forEach(button => { button.onclick = () => {
      const record = data[schema.entity].find(row => row.id === button.dataset.toggle);
      confirmDialog(record.status === 'active' ? 'Ngừng hoạt động?' : 'Kích hoạt lại?', 'Trạng thái được lưu trên trình duyệt và áp dụng cho các giao diện liên quan.', async () => { await request('save', { entity: schema.entity, record: { ...record, status: record.status === 'active' ? 'inactive' : 'active' } }); await refresh(); toast('Đã cập nhật trạng thái.'); });
    }; });
    $$('[data-sort]').forEach(button => { button.parentElement.setAttribute('aria-sort', state.sort === button.dataset.sort ? state.direction === 1 ? 'ascending' : 'descending' : 'none'); });
  }
  async function applyEmployeeChange(employee) {
    const saved = hooks.recordEmployee(employee);
    data.employees = data.employees.map(item => item.id === saved.id ? saved : item);
    renderRows();
    try { await refresh(); }
    catch (error) { toast('Thao tác đã lưu. Chưa tải lại được danh sách nhân viên: ' + error.message, 'error'); }
  }
  async function applyCustomerChange(customer) {
    const saved = hooks.recordCustomer(customer);
    data.customers = data.customers.map(item => item.id === saved.id ? saved : item);
    renderRows();
    try { await refresh(); }
    catch (error) { toast('Thao tác đã lưu. Chưa tải lại được danh sách khách hàng: ' + error.message, 'error'); }
  }
  async function applyCourtChange(court, deleted = false) {
    // Chỉ cập nhật UI sau response thành công; refresh lỗi không làm gửi ghi lần hai.
    data.courts = deleted ? data.courts.filter(item => item.id !== court.id) : data.courts.map(item => item.id === court.id ? hooks.record(court) : item);
    renderRows();
    try { await refresh(); }
    catch (error) { toast('Thao tác đã lưu. Chưa tải lại được danh sách: ' + error.message, 'error'); }
  }
  function showDetails(record) {
    if (record._databaseBooking) return modal(`Chi tiết đặt sân #${record.id}`, bookingDetails(data,record), {wide:true});
    if (schema.booking) return openBookingDetails(data, record, refresh);
    if (page === 'invoices') return openInvoice(data, record, refresh);
    const row = enrichedRows().find(item => item.id === record.id);
    const dialog = modal(`Chi tiết ${schema.singular} · ${record.id}`, 'record-details-template');
    const details=$('[data-record-details]',dialog);
    if(record.image){const image=document.createElement('img');image.className='span-2 record-detail-image';image.src=imageSource(record.image);image.alt=record.name;details.append(image);}
    for(const column of schema.columns){const item=document.createElement('div'),label=document.createElement('span'),value=document.createElement('strong');label.textContent=column.label;if(column.key==='name'||column.key==='description')value.textContent=row[column.key];else if(column.render)value.innerHTML=column.render(row,data);else value.textContent=row[column.key]??'';item.append(label,value);details.append(item);}
  }
  function openForm(existing) {
    if (hooks.createEmployee && !existing) return hooks.createEmployee(async employee => {
      const saved = hooks.recordEmployee(employee);
      data.employees = [saved, ...data.employees.filter(item => item.id !== saved.id)];
      state.query = ''; state.status = ''; state.page = 1;
      $('#table-search').value = ''; $('#filter-status').value = '';
      renderRows();
      try { await refresh(); }
      catch (error) { toast('Nhân viên đã được lưu. Chưa tải lại được danh sách: ' + error.message, 'error'); }
    });
    if (hooks.createCustomer && !existing) return hooks.createCustomer(async customer => {
      const saved = hooks.recordCustomer(customer);
      data.customers = [saved, ...data.customers.filter(item => item.id !== saved.id)];
      state.query = ''; state.status = ''; state.page = 1;
      $('#table-search').value = ''; $('#filter-status').value = '';
      renderRows();
      try { await refresh(); }
      catch (error) { toast('Khách hàng đã được lưu. Chưa tải lại được danh sách: ' + error.message, 'error'); }
    });
    if (hooks.create && !existing) return hooks.create(async court => {
      const saved = hooks.record(court);
      data.courts = [saved, ...data.courts.filter(item => item.id !== saved.id)];
      state.query = ''; state.status = ''; state.type = ''; state.page = 1;
      $('#table-search').value = ''; $('#filter-status').value = ''; if ($('#filter-type')) $('#filter-type').value = '';
      renderRows();
      try { await refresh(); }
      catch (error) { toast('Sân đã được lưu. Chưa tải lại được danh sách: ' + error.message, 'error'); }
    });
    if (schema.booking) return openBookingForm(data, refresh, existing);
    const record = { ...schema.defaults, ...existing }; let image = record.image;
    const dialog = modal(`${existing ? 'Chỉnh sửa' : 'Thêm'} ${schema.singular}`, 'record-form-template');
    const form = $('#record-form', dialog);
    for(const field of schema.fields){const input=form.elements[field.key]; if(!input||field.type==='image')continue; if(field.type==='court') input.innerHTML=options([{id:'all',name:'Tất cả sân'},...data.courts],record[field.key]); input.value=record[field.key]??'';}
    const imageInput = $('[type=file]', form);
    if (imageInput) imageInput.onchange = async event => { if (!event.target.files[0]) return; try { image = await readImage(event.target.files[0]); } catch (error) { formError(form, error); } };
    form.onsubmit = async event => {
      event.preventDefault(); const button = $('[type=submit]', form); button.disabled = true;
      const values = Object.fromEntries(new FormData(form));
      schema.fields.filter(item => item.type === 'number').forEach(item => values[item.key] = Number(values[item.key]));
      if (imageInput) values.image = image;
      try { await request('save', { entity: schema.entity, record: { ...record, ...values } }); await refresh(); dialog.close(); toast('Đã lưu thông tin.'); }
      catch (error) { formError(form, error); button.disabled = false; }
    };
  }
  $('#table-search').oninput = event => { state.query = event.target.value; state.page = 1; renderRows(); };
  $('#filter-status').onchange = event => { state.status = event.target.value; state.page = 1; renderRows(); };
  if ($('#filter-type')) $('#filter-type').onchange = event => { state.type = event.target.value; state.page = 1; renderRows(); };
  if (schema.booking) {
    $('#filter-court').onchange = event => { state.courtId = event.target.value; state.page = 1; renderRows(); };
    $('#filter-date').onchange = event => { state.date = event.target.value; state.page = 1; renderRows(); };
  }
  $('#clear-filter').onclick = () => { state.query = ''; state.status = ''; state.date = ''; state.courtId = ''; state.type = ''; state.page = 1; $('#table-search').value = ''; $$('.table-filters select,.table-filters input').forEach(input => input.value = ''); renderRows(); };
  $$('[data-sort]').forEach(button => { button.onclick = () => { state.direction = state.sort === button.dataset.sort ? -state.direction : 1; state.sort = button.dataset.sort; renderRows(); }; });
  if ($('#add-record')) $('#add-record').onclick = () => openForm();
  if ($('#create-invoice')) $('#create-invoice').onclick = () => {
    if (hooks.createInvoice) return hooks.createInvoice(async invoice => {
      const saved = hooks.recordInvoice(invoice);
      data.invoices = [saved, ...data.invoices.filter(item => item.id !== saved.id)];
      state.query = ''; state.status = ''; state.page = 1;
      $('#table-search').value = ''; $('#filter-status').value = '';
      renderRows();
      try { await refresh(); }
      catch (error) { toast('Hóa đơn đã được lưu. Chưa tải lại được danh sách: ' + error.message, 'error'); }
    });
    const eligible = data.bookings.filter(booking => ['confirmed', 'in_use', 'completed'].includes(booking.status) && !data.invoices.some(invoice => invoice.bookingId === booking.id));
    const dialog = modal('Lập hóa đơn từ đặt sân', 'invoice-create-template');
    $('#invoice-form',dialog).elements.bookingId.innerHTML=options(eligible.map(booking=>({value:booking.id,label:`#${booking.id} · ${personName(data,booking.customerId)} · ${courtName(data,booking.courtId)} · ${formatDate(booking.date)}`})),'','Chọn đơn đặt sân'); $('button', $('#invoice-form',dialog)).disabled=!eligible.length;
    $('#invoice-form', dialog).onsubmit = async event => { event.preventDefault(); try { const invoice = await request('invoice.create', Object.fromEntries(new FormData(event.currentTarget))); await refresh(); dialog.close(); openInvoice(data, invoice, refresh); } catch (error) { formError(dialog, error); } };
  };
  renderRows();
  return { refresh, clear: () => { data = { ...data, [schema.entity]: [] }; renderRows(); } };
}
