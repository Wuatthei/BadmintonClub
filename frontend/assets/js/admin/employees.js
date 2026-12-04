import { request } from '../api.js?v=employees-20261203';
import { renderManagement } from './management.js?v=employees-20261203';
import { $, $$, modal, formError, toast, esc, icon, formatDate } from '../common.js?v=html-20261202';

import { STATUS_LABELS } from '../config.js';

export const employeeRecord = row => ({
  ...row, _databaseEmployee: true, databaseId: row.id, id: String(row.id),
  name: row.full_name, joined: row.created_at?.split(' ')[0] || '', position: 'Nhân viên', avatar: '',
});

export async function initEmployees(initialData) {
  return renderManagement(initialData, 'employees', {
    loadData: async data => ({ ...data, _databaseEmployees: true, employees: (await request('employees.list')).map(employeeRecord) }),
    createEmployee: openCreateEmployeeForm,
    recordEmployee: employeeRecord,
    employeeActions, bindEmployeeActions,
  });
}

export function openCreateEmployeeForm(onCreated) {
  const dialog = modal('Thêm nhân viên', 'create-employee-template');
  const form = $('#create-employee-form', dialog), submit = $('[type=submit]', form);
  const submitNodes = [...submit.childNodes].map(node => node.cloneNode(true));
  let pending = false;
  dialog.addEventListener('cancel', event => { if (pending) event.preventDefault(); });
  dialog.addEventListener('click', event => {
    if (pending && (event.target === dialog || event.target.closest('[data-close]'))) {
      event.preventDefault(); event.stopImmediatePropagation();
    }
  }, true);
  form.onsubmit = async event => {
    event.preventDefault();
    if (pending) return;
    $('.form-error', form).textContent = '';
    try {
      const fields = form.elements;
      const payload = {
        full_name: fields.full_name.value.trim(), phone: fields.phone.value.trim(), email: fields.email.value.trim(),
        password: fields.password.value, confirm_password: fields.confirm_password.value, status: fields.status.value,
      };
      if (!payload.full_name || [...payload.full_name].length > 100) throw new Error('Họ và tên là bắt buộc, tối đa 100 ký tự.');
      if (!/^0[0-9]{9}$/.test(payload.phone)) throw new Error('Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.');
      if ([...payload.email].length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) throw new Error('Email không hợp lệ.');
      if (Object.values(payload).some(value => value.includes('\0'))) throw new Error('Thông tin nhân viên không hợp lệ.');
      if ([...payload.password].length < 8 || new TextEncoder().encode(payload.password).length > 72) throw new Error('Mật khẩu cần ít nhất 8 ký tự và không vượt quá 72 byte UTF-8.');
      if (payload.password !== payload.confirm_password) throw new Error('Xác nhận mật khẩu không khớp.');
      if (!['active', 'inactive', 'blocked'].includes(payload.status)) throw new Error('Trạng thái tài khoản không hợp lệ.');
      pending = true; submit.disabled = true; submit.textContent = 'Đang thêm nhân viên...'; form.setAttribute('aria-busy', 'true');
      const employee = await request('employee.create', payload);
      // Không giữ mật khẩu trong form hoặc Storage sau khi server đã lưu thành công.
      form.reset(); dialog.close(); toast('Thêm nhân viên thành công!');
      try { await onCreated(employee); }
      catch (error) { toast('Nhân viên đã được lưu. Chưa cập nhật được danh sách: ' + error.message, 'error'); }
    } catch (error) { formError(form, error); }
    finally {
      pending = false; submit.disabled = false; form.removeAttribute('aria-busy');
      submit.replaceChildren(...submitNodes.map(node => node.cloneNode(true)));
    }
  };
  return dialog;
}

export function employeeActions(row) {
  const label = row.status === 'active' ? 'Ngừng hoạt động' : row.status === 'inactive' ? 'Kích hoạt lại' : 'Tài khoản đã khóa';
  return `<div class="row-actions">${[['view','eye','Xem chi tiết'],['edit','edit','Sửa'],['status',row.status === 'active' ? 'shield' : 'check',label]].map(([action,symbol,title]) => `<button type="button" class="icon-button" data-employee-action="${action}" data-id="${row.databaseId}" aria-label="${title} nhân viên ${esc(row.id)}" title="${title}" ${action === 'status' && row.status === 'blocked' ? 'disabled' : ''}>${icon(symbol)}</button>`).join('')}</div>`;
}

function bindEmployeeActions(data, onSaved) {
  $$('[data-employee-action]', $('#data-rows')).forEach(button => {
    button.onclick = async () => {
      if (button.disabled) return;
      button.disabled = true;
      try {
        const latest = await request('employee.detail', { id: Number(button.dataset.id) });
        if (button.dataset.employeeAction === 'view') openEmployeeDetails(latest);
        else if (button.dataset.employeeAction === 'edit') openEditEmployeeForm(latest, onSaved);
        else if (['active','inactive'].includes(latest.status)) openEmployeeStatusConfirm(latest, onSaved);
        else { toast('Tài khoản nhân viên đang bị khóa.', 'error'); await onSaved(latest); }
      } catch (error) { toast(error.message, 'error'); }
      finally { button.disabled = false; }
    };
  });
}

export function openEmployeeDetails(employee) {
  const dialog = modal(`Chi tiết nhân viên · ${employee.id}`, 'view-employee-template');
  const values = { ...employee, position: 'Nhân viên', created_at: formatDate(employee.created_at?.split(' ')[0] || ''), status: STATUS_LABELS[employee.status] };
  $$('[data-employee-field]', dialog).forEach(node => { node.textContent = values[node.dataset.employeeField] ?? '—'; });
  return dialog;
}

function lockEmployeeDialog(dialog, isPending) {
  dialog.addEventListener('cancel', event => { if (isPending()) event.preventDefault(); });
  dialog.addEventListener('click', event => {
    if (isPending() && (event.target === dialog || event.target.closest('[data-close]'))) {
      event.preventDefault(); event.stopImmediatePropagation();
    }
  }, true);
}

export function openEditEmployeeForm(employee, onSaved) {
  const dialog = modal(`Sửa nhân viên · ${employee.id}`, 'edit-employee-template');
  const form = $('#edit-employee-form', dialog), submit = $('[type=submit]', form);
  const original = { full_name: employee.full_name, phone: employee.phone, email: employee.email };
  for (const key of Object.keys(original)) form.elements[key].value = original[key];
  form.elements.joined.value = formatDate(employee.created_at?.split(' ')[0] || '');
  form.elements.account_status.value = STATUS_LABELS[employee.status];
  let pending = false;
  lockEmployeeDialog(dialog, () => pending);
  form.onsubmit = async event => {
    event.preventDefault();
    if (pending) return;
    $('.form-error', form).textContent = '';
    try {
      const fields = form.elements;
      const payload = { id: employee.id, full_name: fields.full_name.value.trim(), phone: fields.phone.value.trim(), email: fields.email.value.trim(), original };
      if (!payload.full_name || [...payload.full_name].length > 100) throw new Error('Họ và tên là bắt buộc, tối đa 100 ký tự.');
      if (!/^0[0-9]{9}$/.test(payload.phone)) throw new Error('Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.');
      if ([...payload.email].length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) throw new Error('Email không hợp lệ.');
      if ([payload.full_name, payload.phone, payload.email].some(value => value.includes('\0'))) throw new Error('Thông tin nhân viên không hợp lệ.');
      pending = true; submit.disabled = true; submit.textContent = 'Đang lưu...'; form.setAttribute('aria-busy', 'true');
      const saved = await request('employee.update', payload);
      dialog.close(); toast('Cập nhật nhân viên thành công!');
      try { await onSaved(saved); }
      catch (error) { toast('Thông tin đã được lưu. Chưa cập nhật được danh sách: ' + error.message, 'error'); }
    } catch (error) { formError(form, error); }
    finally {
      pending = false; submit.disabled = false; submit.textContent = 'Lưu thay đổi'; form.removeAttribute('aria-busy');
    }
  };
  return dialog;
}

export function openEmployeeStatusConfirm(employee, onSaved) {
  const activating = employee.status === 'inactive';
  const label = activating ? 'Kích hoạt lại' : 'Ngừng hoạt động';
  const dialog = modal(`${label} nhân viên?`, 'employee-status-template');
  $('[data-employee-identity]', dialog).textContent = employee.full_name + ' · ' + employee.phone + ' · ' + employee.email;
  $('[data-employee-status-description]', dialog).textContent = activating ? 'Nhân viên sẽ được đăng nhập lại để tiếp tục công việc.' : 'Nhân viên sẽ không thể đăng nhập. Lịch sử xử lý đặt sân và giao dịch được giữ nguyên.';
  const submit = $('[data-confirm]', dialog);
  submit.textContent = label;
  let pending = false;
  lockEmployeeDialog(dialog, () => pending);
  submit.onclick = async () => {
    if (pending) return;
    pending = true; submit.disabled = true; submit.textContent = 'Đang xử lý...'; $('.form-error', dialog).textContent = '';
    try {
      const saved = await request('employee.status', { id: employee.id, status: activating ? 'active' : 'inactive', expected_status: employee.status });
      dialog.close(); toast(activating ? 'Đã kích hoạt tài khoản nhân viên.' : 'Đã ngừng hoạt động nhân viên.');
      try { await onSaved(saved); }
      catch (error) { toast('Trạng thái đã được lưu. Chưa cập nhật được danh sách: ' + error.message, 'error'); }
    } catch (error) { formError(dialog, error); }
    finally { pending = false; submit.disabled = false; submit.textContent = label; }
  };
  return dialog;
}
