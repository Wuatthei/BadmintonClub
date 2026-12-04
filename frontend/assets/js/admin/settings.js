import { request } from '../api.js?v=html-20261202';
import { $, toast, formError, confirmDialog, readImage } from '../common.js?v=html-20261202';

export function renderSettings(data) {
  let logo = data.settings.logo || '';
  const fields = [['name', 'Tên cơ sở'], ['address', 'Địa chỉ'], ['phone', 'Số điện thoại'], ['email', 'Email', 'email'], ['open', 'Giờ mở cửa', 'time'], ['close', 'Giờ đóng cửa', 'time'], ['bookingPolicy', 'Chính sách đặt sân', 'textarea'], ['cancellationPolicy', 'Chính sách hủy sân', 'textarea'], ['bankInfo', 'Thông tin thanh toán', 'textarea']];
  const settingsForm=$('#settings-form'); for(const field of fields){ const input=settingsForm.elements[field[0]]; if(input) input.value=data.settings[field[0]]||''; } $('#logo-preview').hidden=!logo; if(logo) $('#logo-preview').src=logo;
  $('#settings-logo').onchange = async event => { if (!event.target.files[0]) return; try { logo = await readImage(event.target.files[0]); $('#logo-preview').src = logo; $('#logo-preview').hidden = false; } catch (error) { toast(error.message, 'error'); } };
  $('#settings-form').onsubmit = async event => { event.preventDefault(); const form = event.currentTarget; try { await request('settings.save', { ...Object.fromEntries(new FormData(form)), logo }); $('.form-error', form).textContent = ''; toast('Đã lưu cài đặt hệ thống.'); } catch (error) { formError(form, error); } };
  $('#reset-data').onclick = () => confirmDialog('Khôi phục toàn bộ dữ liệu mẫu?', 'Thao tác chỉ ảnh hưởng dữ liệu Smash Club trên trình duyệt này và không thể hoàn tác.', async () => { await request('reset'); location.reload(); }, 'Khôi phục');
}
