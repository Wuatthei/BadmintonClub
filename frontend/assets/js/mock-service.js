import { CONFIG } from './config.js';
import { createMockData, localDate } from './mock-data.js?v=employees-20261203';

const clone = value => JSON.parse(JSON.stringify(value));
const fail = message => { throw new Error(message); };
let storageAvailable = true;
let volatileData;

// Nhận diện bộ seed cũ bằng đồng thời mã KH, điện thoại và email mẫu.
// Không xóa theo tên hoặc chỉ theo domain; giữ các hồ sơ người dùng tự nhập.
function removeSampleCustomers(data) {
  if (!Array.isArray(data?.customers)) return false;
  const customers = data.customers.filter(customer => {
    const match = /^KH(00[1-9]|01[0-2])$/.exec(customer?.id || '');
    if (!match) return true;
    const index = Number(match[1]);
    const phone = `09000000${String(index).padStart(2, '0')}`;
    const email = index === 1 ? 'customer@example.com' : `khach${index}@example.com`;
    return customer.phone !== phone || customer.email !== email;
  });
  if (customers.length === data.customers.length) return false;
  data.customers = customers;
  return true;
}
function removeSampleEmployees(data) {
  if (!Array.isArray(data?.employees)) return false;
  const employees = data.employees.filter(employee => {
    const index = employee?.id === 'NV001' ? 1 : employee?.id === 'NV002' ? 2 : 0;
    if (!index) return true;
    const phone = index === 1 ? '0900000091' : '0900000092';
    const email = index === 1 ? 'staff@example.com' : 'nhanvien2@example.com';
    return employee.phone !== phone || employee.email !== email;
  });
  if (employees.length === data.employees.length) return false;
  data.employees = employees;
  return true;
}
function cleanSessionSamples() {
  try {
    const value = sessionStorage.getItem(CONFIG.STORAGE_KEY);
    if (!value) return;
    const data = JSON.parse(value);
    const customersChanged = removeSampleCustomers(data);
    const employeesChanged = removeSampleEmployees(data);
    if (customersChanged || employeesChanged) sessionStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(data));
  } catch { /* Không đụng khóa xác thực hoặc thay thế kho SessionStorage không đọc được. */ }
}
function load() {
  cleanSessionSamples();
  if (!storageAvailable && volatileData) return clone(volatileData);
  try {
    const value = localStorage.getItem(CONFIG.STORAGE_KEY);
    const data = value ? JSON.parse(value) : null;
    if (data?.version === 1 && Array.isArray(data.bookings) && Array.isArray(data.accounts)) {
      const customersChanged = removeSampleCustomers(data);
      const employeesChanged = removeSampleEmployees(data);
      if (customersChanged || employeesChanged) persist(data);
      return data;
    }
  } catch { storageAvailable = false; }
  const data = createMockData();
  persist(data);
  return data;
}
function persist(data) {
  volatileData = clone(data);
  try { localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(data)); }
  catch { storageAvailable = false; }
}
function nextId(items, prefix) {
  return prefix + String(Math.max(0, ...items.map(item => Number(item.id.replace(/\D/g, '')) || 0)) + 1).padStart(4, '0');
}
// Danh tính này chỉ tồn tại trong bộ nhớ và được api.js lấy từ PHP Session.
// Dữ liệu role/accountId cũ trong LocalStorage không được dùng để xác thực.
let authenticatedUser = null;
function accountFor() { return authenticatedUser; }
function requireUser(data, roles = ['admin', 'staff', 'customer']) {
  const user = accountFor(data);
  if (!user || !roles.includes(user.role)) fail('Bạn không có quyền thực hiện thao tác này. Vui lòng đăng nhập lại.');
  return user;
}
function checkBooking(data, record, exceptId) {
  const court = data.courts.find(item => item.id === record.courtId);
  if (!court || court.status !== 'active') fail('Sân hiện không khả dụng. Vui lòng chọn sân khác.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(record.date) || Number.isNaN(Date.parse(record.date))) fail('Ngày sử dụng không hợp lệ.');
  if (record.date < localDate()) fail('Không thể đặt sân cho ngày trong quá khứ.');
  if (!/^\d{2}:00$/.test(record.start) || !/^\d{2}:00$/.test(record.end) || record.start < data.settings.open || record.end > data.settings.close || record.start >= record.end) fail(`Vui lòng chọn khung giờ nguyên tiếng từ ${data.settings.open} đến ${data.settings.close}, giờ kết thúc sau giờ bắt đầu.`);
  // Half-open intervals let adjacent reservations share a boundary without overlapping.
  if (data.bookings.some(item => item.id !== exceptId && item.status !== 'cancelled' && item.courtId === record.courtId && item.date === record.date && record.start < item.end && record.end > item.start)) fail('Khung giờ này đã được đặt. Vui lòng chọn thời gian khác.');
  return court;
}
function quote(data, record) {
  const court = data.courts.find(item => item.id === record.courtId);
  if (!court) fail('Vui lòng chọn sân.');
  const start = Number(record.start?.split(':')[0]);
  const end = Number(record.end?.split(':')[0]);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end || start < 6 || end > 23) fail('Khung giờ chưa hợp lệ.');
  const dayType = [0, 6].includes(new Date(`${record.date}T12:00:00`).getDay()) ? 'weekend' : 'weekday';
  let courtFee = 0;
  for (let hour = start; hour < end; hour++) {
    const time = `${String(hour).padStart(2, '0')}:00`;
    const rules = data.timeSlots.filter(rule => rule.status === 'active' && (rule.courtId === 'all' || rule.courtId === court.id) && (rule.dayType === 'all' || rule.dayType === dayType) && rule.start <= time && rule.end > time);
    const rule = rules.find(item => item.courtId === court.id) || rules[0];
    courtFee += rule ? rule.price + (rule.courtId === 'all' ? Math.max(0, court.price - 80000) : 0) : court.price;
  }
  const services = (record.services || []).filter(item => Number(item.quantity) > 0).map(item => {
    const service = data.services.find(value => value.id === item.serviceId);
    if (!service || service.status !== 'active') fail('Một dịch vụ đã ngừng hoạt động.');
    if (!Number.isInteger(Number(item.quantity)) || Number(item.quantity) > 999) fail('Số lượng dịch vụ không hợp lệ.');
    return { serviceId: service.id, quantity: Number(item.quantity), unitPrice: service.price };
  });
  if (new Set(services.map(item => item.serviceId)).size !== services.length) fail('Dịch vụ bị trùng.');
  const serviceFee = services.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  let discount = 0;
  if (record.promoCode?.trim()) {
    const promo = data.promotions.find(item => item.code.toLowerCase() === record.promoCode.trim().toLowerCase() && item.status === 'active');
    if (!promo || record.date < promo.startDate || record.date > promo.endDate) fail('Mã khuyến mãi không hợp lệ hoặc đã hết hạn.');
    discount = Math.min(courtFee, promo.type === 'percent' ? Math.round(courtFee * promo.value / 100) : promo.value);
  }
  return { courtFee, serviceFee, discount, total: courtFee + serviceFee - discount, services };
}
function reserveStock(data, oldItems, newItems) {
  for (const service of data.services) {
    const oldQuantity = oldItems.filter(item => item.serviceId === service.id).reduce((sum, item) => sum + item.quantity, 0);
    const newQuantity = newItems.filter(item => item.serviceId === service.id).reduce((sum, item) => sum + item.quantity, 0);
    if (newQuantity - oldQuantity > service.stock) fail(`Dịch vụ ${service.name} chỉ còn ${service.stock} sản phẩm.`);
    service.stock += oldQuantity - newQuantity;
  }
}
function createInvoice(data, booking, user) {
  if (booking.status === 'cancelled' || booking.status === 'pending') fail('Chỉ lập hóa đơn cho đơn đã xác nhận.');
  const found = data.invoices.find(item => item.bookingId === booking.id);
  if (found) return found;
  const invoice = { id: nextId(data.invoices, 'HD'), bookingId: booking.id, customerId: booking.customerId, courtFee: booking.courtFee, serviceFee: booking.serviceFee, discount: booking.discount, total: booking.total, date: localDate(), employee: user.name, status: 'issued', services: clone(booking.services) };
  data.invoices.push(invoice);
  return invoice;
}
const permissions = {
  courts: ['admin'], timeSlots: ['admin'], employees: ['admin'], services: ['admin'],
  promotions: ['admin'], customers: ['admin', 'staff'],
};

export const MockService = {
  async execute(action, payload = {}, sessionUser = null) {
    if (['login', 'session', 'logout'].includes(action)) fail('Xác thực phải được xử lý bởi API PHP.');
    authenticatedUser = sessionUser;
    const data = load();
    let result;
    if (action === 'read') {
      const user = accountFor(data);
      const publicData = { courts: data.courts, services: data.services, timeSlots: data.timeSlots, promotions: data.promotions, settings: data.settings, storageAvailable };
      if (!user) return clone({ ...publicData, bookings: data.bookings.filter(item => item.status !== 'cancelled').map(({ courtId, date, start, end, status }) => ({ courtId, date, start, end, status })) });
      const safeData = { ...data, accounts: undefined, user: { ...user, password: undefined }, storageAvailable };
      if (user.role === 'customer') return clone({ ...publicData, user: safeData.user, customers: data.customers.filter(item => item.id === user.personId), bookings: data.bookings.map(item => item.customerId === user.personId ? item : { courtId: item.courtId, date: item.date, start: item.start, end: item.end, status: item.status }).filter(item => item.status !== 'cancelled' || item.customerId === user.personId), invoices: data.invoices.filter(item => item.customerId === user.personId) });
      return clone(safeData);
    }
    if (action === 'quote') { return clone(quote(data, payload));
    } else if (action === 'save') {
      requireUser(data, permissions[payload.entity] || []);
      const items = data[payload.entity];
      if (!Array.isArray(items)) fail('Loại dữ liệu không hợp lệ.');
      const record = clone(payload.record);
      const old = items.find(item => item.id === record.id);
      if (record.name !== undefined && !record.name.trim()) fail('Vui lòng nhập tên.');
      for (const key of ['price', 'stock', 'value']) if (record[key] !== undefined && (!Number.isFinite(Number(record[key])) || Number(record[key]) < 0)) fail('Giá trị số phải lớn hơn hoặc bằng 0.');
      if (record.stock !== undefined && !Number.isInteger(record.stock)) fail('Số lượng tồn kho phải là số nguyên.');
      if (record.phone && !/^0\d{9}$/.test(record.phone)) fail('Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.');
      if (record.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email)) fail('Email không hợp lệ.');
      if (['customers', 'employees'].includes(payload.entity)) {
        if (items.some(item => item.id !== record.id && (item.email.toLowerCase() === record.email.toLowerCase() || item.phone === record.phone))) fail('Email hoặc số điện thoại đã được sử dụng.');
        if (data.accounts.some(item => item.personId !== record.id && item.email.toLowerCase() === record.email.toLowerCase())) fail('Email đã được sử dụng bởi tài khoản khác.');
      }
      if (payload.entity === 'timeSlots') {
        if (record.start >= record.end || record.start < '06:00' || record.end > '23:00') fail('Khung giờ phải nằm trong 06:00–23:00.');
        if (record.status === 'active' && items.some(item => item.id !== record.id && item.status === 'active' && item.courtId === record.courtId && (item.dayType === record.dayType || item.dayType === 'all' || record.dayType === 'all') && record.start < item.end && record.end > item.start)) fail('Quy tắc giá bị trùng khung giờ với quy tắc hiện có.');
      }
      if (payload.entity === 'promotions') {
        record.code = record.code.trim().toUpperCase();
        if (!record.code || items.some(item => item.id !== record.id && item.code === record.code)) fail('Mã khuyến mãi trống hoặc đã tồn tại.');
        if (record.startDate > record.endDate || (record.type === 'percent' && record.value > 100)) fail('Ngày áp dụng hoặc mức giảm phần trăm không hợp lệ.');
      }
      if (old) Object.assign(old, record);
      else { record.id = nextId(items, { courts: 'SAN', timeSlots: 'KG', customers: 'KH', employees: 'NV', services: 'DV', promotions: 'KM' }[payload.entity]); items.push(record); }
      if (['customers', 'employees'].includes(payload.entity)) {
        const linked = data.accounts.find(item => item.personId === record.id);
        if (linked) Object.assign(linked, { name: record.name, email: record.email, phone: record.phone });
      }
      result = record;
    } else if (action === 'remove') {
      requireUser(data, permissions[payload.entity] || []);
      if (!['courts', 'services'].includes(payload.entity)) fail('Dữ liệu này chỉ có thể ngừng hoạt động.');
      if (payload.entity === 'courts' && data.bookings.some(item => item.courtId === payload.id)) fail('Sân đã có lịch đặt. Hãy ngừng hoạt động thay vì xóa.');
      if (payload.entity === 'services' && data.bookings.some(item => item.services.some(service => service.serviceId === payload.id))) fail('Dịch vụ đã được sử dụng. Hãy ngừng hoạt động thay vì xóa.');
      data[payload.entity] = data[payload.entity].filter(item => item.id !== payload.id);
      result = true;
    } else if (action === 'booking.save') {
      const user = requireUser(data);
      const old = data.bookings.find(item => item.id === payload.id);
      if (old && !['pending', 'confirmed'].includes(old.status)) fail('Chỉ chỉnh sửa đơn đang chờ hoặc đã xác nhận.');
      if (old && (old.paymentStatus === 'paid' || data.invoices.some(item => item.bookingId === old.id))) fail('Đơn đã lập hóa đơn không thể thay đổi.');
      if (old && user.role === 'customer') fail('Vui lòng hủy và tạo lại nếu muốn đổi lịch.');
      const record = { ...payload, customerId: user.role === 'customer' ? user.personId : payload.customerId };
      if (!data.customers.some(item => item.id === record.customerId && item.status === 'active')) fail('Vui lòng chọn khách hàng đang hoạt động.');
      checkBooking(data, record, old?.id);
      const price = quote(data, record);
      reserveStock(data, old?.services || [], price.services);
      const booking = { ...old, ...record, ...price, id: old?.id || nextId(data.bookings, 'DS'), createdAt: old?.createdAt || new Date().toISOString(), status: old?.status || (user.role === 'customer' ? 'pending' : 'confirmed'), paymentStatus: 'unpaid', method: ['cash', 'bank'].includes(record.method) ? record.method : 'cash' };
      if (old) data.bookings[data.bookings.indexOf(old)] = booking; else data.bookings.push(booking);
      result = booking;
    } else if (action === 'booking.transition') {
      const user = requireUser(data);
      const booking = data.bookings.find(item => item.id === payload.id);
      if (!booking) fail('Không tìm thấy đơn đặt sân.');
      const allowed = { pending: ['confirmed', 'cancelled'], confirmed: ['in_use', 'cancelled'], in_use: ['completed'], completed: [], cancelled: [] };
      if (!allowed[booking.status].includes(payload.status)) fail('Không thể chuyển sang trạng thái này.');
      if (user.role === 'customer') {
        if (booking.customerId !== user.personId || payload.status !== 'cancelled') fail('Bạn không có quyền thay đổi đơn này.');
        if (new Date(`${booking.date}T${booking.start}:00`) - new Date() < 2 * 3600000) fail('Chỉ có thể hủy trước giờ chơi ít nhất 2 giờ.');
      }
      if (payload.status === 'cancelled') {
        if (booking.paymentStatus === 'paid' || data.invoices.some(item => item.bookingId === booking.id)) fail('Đơn đã lập hóa đơn không thể hủy trong bản mô phỏng.');
        reserveStock(data, booking.services, []);
      }
      if (payload.status === 'in_use' && booking.date > localDate()) fail('Chưa đến ngày sử dụng sân.');
      if (payload.status === 'in_use' && data.bookings.some(item => item.id !== booking.id && item.courtId === booking.courtId && item.status === 'in_use')) fail('Sân đang được sử dụng. Vui lòng trả sân cho lượt trước.');
      booking.status = payload.status;
      if (payload.status === 'completed') createInvoice(data, booking, user);
      result = booking;
    } else if (action === 'booking.services') {
      requireUser(data, ['admin', 'staff']);
      const booking = data.bookings.find(item => item.id === payload.id);
      if (!booking || booking.status !== 'in_use' || data.invoices.some(item => item.bookingId === booking.id)) fail('Chỉ thêm dịch vụ cho sân đang sử dụng và chưa lập hóa đơn.');
      const items = (payload.services || []).filter(item => item.quantity > 0).map(item => {
        const service = data.services.find(value => value.id === item.serviceId && value.status === 'active');
        if (!service || !Number.isInteger(item.quantity)) fail('Dịch vụ hoặc số lượng không hợp lệ.');
        return { ...item, unitPrice: booking.services.find(value => value.serviceId === item.serviceId)?.unitPrice ?? service.price };
      });
      reserveStock(data, booking.services, items);
      booking.services = items;
      booking.serviceFee = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
      booking.total = booking.courtFee + booking.serviceFee - booking.discount;
      result = booking;
    } else if (action === 'invoice.create') {
      const user = requireUser(data, ['admin', 'staff']);
      const booking = data.bookings.find(item => item.id === payload.bookingId);
      if (!booking) fail('Không tìm thấy đơn đặt sân.');
      result = createInvoice(data, booking, user);
    } else if (action === 'payment.create') {
      requireUser(data, ['admin', 'staff']);
      const invoice = data.invoices.find(item => item.id === payload.invoiceId);
      if (!invoice || invoice.status === 'paid') fail('Hóa đơn không tồn tại hoặc đã thanh toán.');
      if (!['cash', 'bank'].includes(payload.method)) fail('Phương thức thanh toán không hợp lệ.');
      const payment = { id: nextId(data.payments, 'GD'), invoiceId: invoice.id, customerId: invoice.customerId, amount: invoice.total, method: payload.method, time: new Date().toISOString(), status: 'success' };
      invoice.status = 'paid';
      const booking = data.bookings.find(item => item.id === invoice.bookingId);
      booking.paymentStatus = 'paid'; booking.method = payload.method;
      data.payments.push(payment);
      result = payment;
    } else if (action === 'profile.save') {
      const user = requireUser(data);
      if (!payload.name?.trim() || !/^0\d{9}$/.test(payload.phone) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) fail('Thông tin cá nhân chưa hợp lệ.');
      if (data.accounts.some(item => item.id !== user.id && item.email.toLowerCase() === payload.email.toLowerCase())) fail('Email đã được sử dụng.');
      const entity = user.role === 'customer' ? 'customers' : user.role === 'staff' ? 'employees' : null;
      if (entity && data[entity].some(item => item.id !== user.personId && (item.email.toLowerCase() === payload.email.toLowerCase() || item.phone === payload.phone))) fail('Email hoặc số điện thoại đã tồn tại.');
      const fields = { name: payload.name.trim(), phone: payload.phone, email: payload.email.toLowerCase(), avatar: payload.avatar || '' };
      Object.assign(user, fields);
      if (entity) Object.assign(data[entity].find(item => item.id === user.personId), fields);
      result = { ...user, password: undefined };
    } else if (action === 'password.change') {
      const user = requireUser(data);
      if (payload.current !== user.password) fail('Mật khẩu hiện tại không chính xác.');
      if (!payload.password || payload.password.length < 8) fail('Mật khẩu mới cần ít nhất 8 ký tự.');
      user.password = payload.password;
      result = true;
    } else if (action === 'settings.save') {
      requireUser(data, ['admin']);
      if (!payload.name?.trim() || payload.open < '06:00' || payload.close > '23:00' || payload.open >= payload.close || !/^\d{2}:00$/.test(payload.open) || !/^\d{2}:00$/.test(payload.close)) fail('Tên cơ sở và giờ hoạt động nguyên tiếng trong 06:00–23:00 phải hợp lệ.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email || '') || !/^0\d{9}$/.test((payload.phone || '').replace(/\s/g, ''))) fail('Email hoặc số điện thoại cơ sở chưa hợp lệ.');
      data.settings = { ...data.settings, ...payload };
      result = data.settings;
    } else if (action === 'reset') {
      requireUser(data, ['admin']);
      persist(createMockData()); return true;
    } else fail('Thao tác chưa được hỗ trợ.');
    persist(data);
    return clone(result);
  },
};
