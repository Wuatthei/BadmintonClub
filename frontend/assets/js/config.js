export const CONFIG = Object.freeze({
  USE_MOCK_DATA: true,
  API_BASE_URL: '/badminton-management/backend/api',
  CURRENCY: 'VND',
  LOCALE: 'vi-VN',
  STORAGE_KEY: 'smash-club-data-v1',
  SESSION_KEY: 'smash-club-session-v1',
  PAGE_SIZE: 8,
});

export const BOOKING_STATUS = {
  pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', in_use: 'Đang sử dụng',
  completed: 'Đã hoàn thành', cancelled: 'Đã hủy',
};
export const STATUS_LABELS = {
  ...BOOKING_STATUS, active: 'Đang hoạt động', inactive: 'Ngừng hoạt động', blocked: 'Đã khóa',
  maintenance: 'Đang bảo trì', paid: 'Đã thanh toán', unpaid: 'Chưa thanh toán',
  issued: 'Chờ thanh toán', success: 'Thành công', percent: 'Phần trăm', fixed: 'Số tiền',
  cash: 'Tiền mặt', bank: 'Chuyển khoản', weekday: 'Ngày thường', weekend: 'Cuối tuần', all: 'Tất cả các ngày',
};
