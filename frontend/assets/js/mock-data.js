export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function shiftDate(value, amount) {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + amount);
  return localDate(date);
}

export function createMockData() {
  const today = localDate();
  // Không tự tạo hồ sơ khách hàng; tài khoản đăng ký thật nằm trong MySQL.
  const customers = [];
  const courts = Array.from({ length: 8 }, (_, index) => ({
    id: `SAN${String(index + 1).padStart(2, '0')}`, name: `Sân ${String(index + 1).padStart(2, '0')}`,
    type: index < 5 ? 'Tiêu chuẩn' : 'Cao cấp', price: index < 5 ? 80000 : 120000,
    description: index < 5 ? 'Mặt thảm PVC êm chân, ánh sáng chống chói và không gian thoáng mát.' : 'Không gian riêng, thảm thi đấu cao cấp, đèn LED và khu vực nghỉ riêng.',
    image: `court-${index % 3 + 1}.svg`, status: index === 6 ? 'maintenance' : index === 7 ? 'inactive' : 'active',
  }));
  const services = [
    ['Cho thuê vợt', 'Cho thuê', 30000, 30, 'racket'], ['Cầu lông', 'Dụng cụ', 25000, 150, 'shuttle'],
    ['Nước suối', 'Đồ uống', 10000, 180, 'water'], ['Nước thể thao', 'Đồ uống', 20000, 90, 'drink'],
    ['Cho thuê giày', 'Cho thuê', 40000, 20, 'shoe'], ['Khăn lạnh', 'Tiện ích', 5000, 200, 'towel'],
  ].map(([name, type, price, stock, image], index) => ({ id: `DV${String(index + 1).padStart(2, '0')}`, name, type, price, stock, image: `${image}.svg`, status: 'active' }));
  // Nhân viên được quản lý bằng users.role=staff, không tự sinh hồ sơ mẫu.
  const employees = [];
  // Tài khoản thật được xác thực ở MySQL, không tạo tài khoản/mật khẩu mẫu.
  const accounts = [];
  const timeSlots = [
    { id: 'KG01', courtId: 'all', start: '06:00', end: '17:00', dayType: 'weekday', price: 80000, status: 'active' },
    { id: 'KG02', courtId: 'all', start: '17:00', end: '23:00', dayType: 'weekday', price: 120000, status: 'active' },
    { id: 'KG03', courtId: 'all', start: '06:00', end: '23:00', dayType: 'weekend', price: 130000, status: 'active' },
  ];
  const bookings = [];
  const invoices = [];
  const payments = [];
  const slots = [[7, 9], [9, 11], [13, 15], [17, 19], [19, 21], [21, 23]];
  for (let day = -28; day <= 2; day++) {
    const date = shiftDate(today, day);
    const count = day === 0 ? 12 : day > 0 ? 5 : 4 + ((day + 28) % 5);
    for (let j = 0; j < count; j++) {
      const court = courts[j % 6];
      const [start, end] = slots[Math.floor(j / 6) + (day === 0 ? 3 : 0)];
      const status = day < 0 ? (j === 3 && day % 6 === 0 ? 'cancelled' : 'completed') : day > 0 ? (j % 2 ? 'pending' : 'confirmed') : ['in_use', 'in_use', 'confirmed', 'pending', 'confirmed', 'pending', 'confirmed', 'confirmed', 'pending', 'confirmed', 'pending', 'confirmed'][j];
      const dayType = [0, 6].includes(new Date(`${date}T12:00`).getDay()) ? 'weekend' : 'weekday';
      const rate = dayType === 'weekend' ? 130000 : start >= 17 ? 120000 : 80000;
      const courtFee = (rate + (court.type === 'Cao cấp' ? 40000 : 0)) * (end - start);
      const serviceItems = j % 3 === 0 && status !== 'cancelled' ? [{ serviceId: 'DV03', quantity: 2, unitPrice: 10000 }] : [];
      const serviceFee = serviceItems.length ? 20000 : 0;
      const id = `DS${String(bookings.length + 1).padStart(4, '0')}`;
      const booking = { id, isSample: true, customerId: `KH${String(j % 12 + 1).padStart(3, '0')}`, courtId: court.id, date, createdAt: `${shiftDate(date, -1)}T09:00:00`, start: `${String(start).padStart(2, '0')}:00`, end: `${String(end).padStart(2, '0')}:00`, status, services: serviceItems, courtFee, serviceFee, discount: 0, total: courtFee + serviceFee, paymentStatus: 'unpaid', method: j % 2 ? 'bank' : 'cash', note: '' };
      bookings.push(booking);
      if (status === 'completed') {
        const invoice = { id: `HD${String(invoices.length + 1).padStart(4, '0')}`, bookingId: id, customerId: booking.customerId, courtFee, serviceFee, discount: 0, total: booking.total, date, employee: 'Trần Minh Khang', status: j === 0 && day === -1 ? 'issued' : 'paid', services: serviceItems };
        invoices.push(invoice);
        if (invoice.status === 'paid') {
          booking.paymentStatus = 'paid';
          payments.push({ id: `GD${String(payments.length + 1).padStart(4, '0')}`, invoiceId: invoice.id, customerId: booking.customerId, amount: invoice.total, method: booking.method, time: `${date}T${booking.end}:00`, status: 'success' });
        }
      }
    }
  }
  // Base stock excludes historical usage; reserve items in seeded open bookings.
  bookings.filter(item => ['pending', 'confirmed', 'in_use'].includes(item.status)).forEach(booking => {
    booking.services.forEach(item => { services.find(service => service.id === item.serviceId).stock -= item.quantity; });
  });
  return { version: 1, accounts, customers, employees, courts, services, timeSlots, bookings, invoices, payments,
    promotions: [{ id: 'KM01', code: 'CHAO10', name: 'Chào sân mới, vui hết mình', type: 'percent', value: 10, startDate: shiftDate(today, -30), endDate: shiftDate(today, 60), status: 'active' }],
    settings: { name: 'Smash Club', address: 'Khu thể thao mẫu, TP. Hồ Chí Minh', phone: '0900 000 000', email: 'hello@example.com', open: '06:00', close: '23:00', logo: '', bookingPolicy: 'Đặt sân từ 1 giờ. Vui lòng đến trước 10 phút để nhận sân.', cancellationPolicy: 'Hủy miễn phí trước giờ chơi ít nhất 2 giờ đối với đơn chưa thanh toán.', bankInfo: 'Ngân hàng mô phỏng · SMASH CLUB · 0000 0000 0000' },
  };
}
