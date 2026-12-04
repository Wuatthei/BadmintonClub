import { request } from './api.js?v=html-20261202';
import { $, $$, link, formError, toast } from './common.js?v=html-20261202';

const page = document.body.dataset.page;
const register = page === 'register';
const login = page === 'login';
const forgot = page === 'forgot-password';
// Cấu trúc form và giao diện đã được viết trực tiếp trong HTML.
$$('.password-toggle').forEach(button => { button.onclick = () => { const input = $('input', button.parentElement); input.type = input.type === 'password' ? 'text' : 'password'; button.setAttribute('aria-label', input.type === 'password' ? 'Hiện mật khẩu' : 'Ẩn mật khẩu'); }; });
if ($('#terms-button')) $('#terms-button').onclick = async () => {
  const { modal } = await import('./common.js?v=html-20261202');
  modal('Điều khoản sử dụng', 'terms-template');
};
// Kiểm tra phía trình duyệt để phản hồi sớm; API vẫn xác thực lại toàn bộ dữ liệu.
function registrationPayload(form) {
  const payload = {
    full_name: form.elements.full_name.value.trim(),
    phone: form.elements.phone.value.trim(),
    email: form.elements.email.value.trim(),
    password: form.elements.password.value,
    confirm_password: form.elements.confirm_password.value,
    terms_accepted: form.elements.terms_accepted.checked,
  };
  if (!payload.full_name) throw new Error('Họ và tên không được để trống.');
  if ([...payload.full_name].length > 100) throw new Error('Họ và tên không được vượt quá 100 ký tự.');
  if (!/^0[0-9]{9}$/.test(payload.phone)) throw new Error('Số điện thoại phải gồm 10 chữ số và bắt đầu bằng số 0.');
  if (payload.email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) throw new Error('Email không hợp lệ hoặc vượt quá 255 ký tự.');
  if ([...payload.password].length < 8) throw new Error('Mật khẩu phải có ít nhất 8 ký tự.');
  if (payload.password.includes('\0') || new TextEncoder().encode(payload.password).length > 72) throw new Error('Mật khẩu không được chứa ký tự NUL hoặc vượt quá 72 byte UTF-8.');
  if (!payload.confirm_password || payload.password !== payload.confirm_password) throw new Error('Xác nhận mật khẩu không khớp.');
  if (!payload.terms_accepted) throw new Error('Bạn phải đồng ý với điều khoản sử dụng.');
  return payload;
}

function loginPayload(form) {
  const email = form.elements.email.value.trim();
  const password = form.elements.password.value;
  if (!email || !password) throw new Error('Vui lòng nhập đầy đủ email và mật khẩu.');
  if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Địa chỉ email không hợp lệ.');
  return { email, password };
}

$('#auth-form').onsubmit = async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const submit = $('[type=submit]', form);
  if (submit.disabled) return;
  $('.form-error', form).textContent = '';
  const status = $('#register-status', form);
  if (status) { status.hidden = true; status.textContent = ''; }
  let payload;
  try {
    payload = register ? registrationPayload(form) : login ? loginPayload(form) : Object.fromEntries(new FormData(form));
  } catch (error) { return formError(form, error); }
  const submitText = submit.textContent;
  submit.disabled = true;
  form.setAttribute('aria-busy', 'true');
  if (register || login) submit.textContent = register ? 'Đang đăng ký...' : 'Đang đăng nhập...';
  try {
    if (forgot) {
      form.hidden = true; $('#forgot-email').textContent = payload.email; $('#forgot-success').hidden = false;
    } else if (register) {
      const result = await request('register', payload);
      form.reset();
      // Đăng ký không tạo phiên và không lưu mật khẩu vào bộ nhớ trình duyệt.
      $$('.password-field input', form).forEach(input => { input.type = 'password'; });
      $$('.password-toggle', form).forEach(button => button.setAttribute('aria-label', 'Hiện mật khẩu'));
      status.textContent = result.message;
      status.hidden = false;
      toast(result.message);
    } else {
      const user = await request('login', payload);
      // Chỉ dùng vai trò do PHP xác thực; bỏ qua mọi URL next hoặc role từ client.
      const destinations = {
        admin: link('frontend/admin/dashboard.html'),
        staff: link('frontend/staff/dashboard.html'),
        customer: link('frontend/customer/courts.html'),
      };
      const destination = destinations[user.role];
      if (!destination) throw new Error('Vai trò tài khoản không được hỗ trợ.');
      location.href = destination;
    }
  } catch (error) { formError(form, error); }
  finally {
    submit.disabled = false;
    submit.textContent = submitText;
    form.removeAttribute('aria-busy');
  }
};

$('.auth-story>small').textContent = '© '+new Date().getFullYear()+' Smash Club · Chạm sân, chạm đam mê.';
