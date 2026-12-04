import { request } from './api.js?v=html-20261202';
import { $, avatar, formError, toast, readImage } from './common.js?v=html-20261202';

export function renderProfile(data, customer = false) {
  const user = data.user;
  let currentAvatar = user.avatar || '';
  $('#profile-avatar').innerHTML = avatar(user); $('[data-profile-name]').textContent = user.name; for(const key of ['name','phone','email']) $('#profile-form').elements[key].value=user[key]||'';
  $('#avatar-file').onchange = async event => {
    if (!event.target.files[0]) return;
    try { currentAvatar = await readImage(event.target.files[0]); $('#profile-avatar').innerHTML = avatar({ ...user, avatar: currentAvatar }); }
    catch (error) { toast(error.message, 'error'); }
  };
  $('#profile-form').onsubmit = async event => {
    event.preventDefault(); const form = event.currentTarget; const button = $('button', form); button.disabled = true;
    try {
      const updated = await request('profile.save', { ...Object.fromEntries(new FormData(form)), avatar: currentAvatar });
      $('.profile-summary h2').textContent = updated.name;
      document.querySelectorAll('.account-copy').forEach(item => { item.textContent = updated.name; });
      document.querySelectorAll('.account-menu summary>.avatar').forEach(item => { item.outerHTML = avatar(updated); });
      $('.form-error', form).textContent = ''; toast('Đã cập nhật thông tin cá nhân.');
    }
    catch (error) { formError(form, error); } finally { button.disabled = false; }
  };
  $('#password-form').onsubmit = async event => {
    event.preventDefault(); const form = event.currentTarget; const values = Object.fromEntries(new FormData(form));
    if (values.password !== values.confirm) return formError(form, new Error('Mật khẩu xác nhận chưa khớp.'));
    try { await request('password.change', values); form.reset(); $('.form-error', form).textContent = ''; toast('Đã cập nhật mật khẩu mẫu.'); }
    catch (error) { formError(form, error); }
  };
}
