import { request } from '../api.js?v=staff-customers-20261204';
import { renderManagement } from './management.js?v=staff-customers-20261204';
import { $, $$, modal, formError, toast, esc, icon, formatDate } from '../common.js?v=html-20261202';

import { STATUS_LABELS } from '../config.js';

export const customerRecord = row => ({
  ...row, _databaseCustomer: true, databaseId: row.id, id: String(row.id),
  name: row.full_name, joined: row.created_at?.split(' ')[0] || '', avatar: '',
  bookingCount: row.booking_count, spending: Number(row.total_spending),
});

export async function initCustomers(initialData) {
  return renderManagement(initialData, 'customers', {
    loadData: async data => ({ ...data, _databaseCustomers: true, customers: (await request('customers.list')).map(customerRecord) }),
    createCustomer: openCreateCustomerForm,
    recordCustomer: customerRecord,
    customerActions, bindCustomerActions,
  });
}

export function openCreateCustomerForm(onCreated) {
  const dialog = modal('Thêm khách hàng', 'create-customer-template');
  const form = $('#create-customer-form', dialog), submit = $('[type=submit]', form);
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
      if (Object.values(payload).some(value => value.includes('\0'))) throw new Error('Thông tin khách hàng không hợp lệ.');
      if ([...payload.password].length < 8 || new TextEncoder().encode(payload.password).length > 72) throw new Error('Mật khẩu cần ít nhất 8 ký tự và không vượt quá 72 byte UTF-8.');
      if (payload.password !== payload.confirm_password) throw new Error('Xác nhận mật khẩu không khớp.');
      if (!['active', 'inactive', 'blocked'].includes(payload.status)) throw new Error('Trạng thái tài khoản không hợp lệ.');
      pending = true; submit.disabled = true; submit.textContent = 'Đang thêm khách hàng...'; form.setAttribute('aria-busy', 'true');
      const customer = await request('customer.create', payload);
      // Không giữ mật khẩu trong form hoặc Storage sau khi server đã lưu thành công.
      form.reset(); dialog.close(); toast('Thêm khách hàng thành công!');
      try { await onCreated(customer); }
      catch (error) { toast('Khách hàng đã được lưu. Chưa cập nhật được danh sách: ' + error.message, 'error'); }
    } catch (error) { formError(form, error); }
    finally {
      pending = false; submit.disabled = false; form.removeAttribute('aria-busy');
      submit.replaceChildren(...submitNodes.map(node => node.cloneNode(true)));
    }
  };
  return dialog;
}

export function customerActions(row) {
  const label = row.status === 'inactive' ? 'Đã ngừng hoạt động' : row.status === 'blocked' ? 'Tài khoản đã khóa' : 'Ngừng hoạt động';
  return `<div class="row-actions"><button type="button" class="icon-button" data-view="${esc(row.id)}" aria-label="Xem chi tiết ${esc(row.id)}" title="Xem chi tiết">${icon('eye')}</button><button type="button" class="icon-button" data-customer-edit="${row.databaseId}" aria-label="Sửa khách hàng ${esc(row.id)}" title="Sửa">${icon('edit')}</button><button type="button" class="icon-button" data-customer-deactivate="${row.databaseId}" aria-label="${label} ${esc(row.id)}" title="${label}" ${row.status === 'active' ? '' : 'disabled'}>${icon('shield')}</button></div>`;
}

function bindCustomerActions(data, onSaved) {
  $$('[data-customer-edit],[data-customer-deactivate]', $('#data-rows')).forEach(button => {
    button.onclick = async () => {
      if (button.disabled) return;
      const editing = button.hasAttribute('data-customer-edit');
      const id = Number(editing ? button.dataset.customerEdit : button.dataset.customerDeactivate);
      button.disabled = true;
      try {
        const latest = await request('customer.detail', { id });
        if (editing) openEditCustomerForm(latest, onSaved);
        else if (latest.status === 'active') openDeactivateCustomerConfirm(latest, onSaved);
        else {
          toast(latest.status === 'inactive' ? 'Khách hàng đã ngừng hoạt động.' : 'Tài khoản khách hàng đang bị khóa.', 'error');
          await onSaved(latest);
        }
      } catch (error) { toast(error.message, 'error'); }
      finally { button.disabled = false; }
    };
  });
}

function lockCustomerDialog(dialog, isPending) {
  dialog.addEventListener('cancel', event => { if (isPending()) event.preventDefault(); });
  dialog.addEventListener('click', event => {
    if (isPending() && (event.target === dialog || event.target.closest('[data-close]'))) {
      event.preventDefault(); event.stopImmediatePropagation();
    }
  }, true);
}

export function openEditCustomerForm(customer, onSaved) {
  const dialog = modal(`Sửa khách hàng · ${customer.id}`, 'edit-customer-template');
  const form = $('#edit-customer-form', dialog), submit = $('[type=submit]', form);
  const original = { full_name: customer.full_name, phone: customer.phone, email: customer.email };
  for (const key of Object.keys(original)) form.elements[key].value = original[key];
  form.elements.joined.value = formatDate(customer.created_at?.split(' ')[0] || '');
  form.elements.account_status.value = STATUS_LABELS[customer.status];
  let pending = false;
  lockCustomerDialog(dialog, () => pending);
  form.onsubmit = async event => {
    event.preventDefault();
    if (pending) return;
    $('.form-error', form).textContent = '';
    try {
      const fields = form.elements;
      const payload = { id: customer.id, full_name: fields.full_name.value.trim(), phone: fields.phone.value.trim(), email: fields.email.value.trim(), original };
      if (!payload.full_name || [...payload.full_name].length > 100) throw new Error('Họ và tên là bắt buộc, tối đa 100 ký tự.');
      if (!/^0[0-9]{9}$/.test(payload.phone)) throw new Error('Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.');
      if ([...payload.email].length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) throw new Error('Email không hợp lệ.');
      if ([payload.full_name, payload.phone, payload.email].some(value => value.includes('\0'))) throw new Error('Thông tin khách hàng không hợp lệ.');
      pending = true; submit.disabled = true; submit.textContent = 'Đang lưu...'; form.setAttribute('aria-busy', 'true');
      const saved = await request('customer.update', payload);
      dialog.close(); toast('Cập nhật khách hàng thành công!');
      try { await onSaved(saved); }
      catch (error) { toast('Thông tin đã được lưu. Chưa cập nhật được danh sách: ' + error.message, 'error'); }
    } catch (error) { formError(form, error); }
    finally {
      pending = false; submit.disabled = false; submit.textContent = 'Lưu thay đổi'; form.removeAttribute('aria-busy');
    }
  };
  return dialog;
}

export function openDeactivateCustomerConfirm(customer, onSaved) {
  const dialog = modal('Ngừng hoạt động khách hàng?', 'deactivate-customer-template');
  $('[data-deactivate-customer]', dialog).textContent = customer.full_name + ' · ' + customer.phone + ' · ' + customer.email;
  const submit = $('[data-confirm]', dialog);
  let pending = false;
  lockCustomerDialog(dialog, () => pending);
  submit.onclick = async () => {
    if (pending) return;
    pending = true; submit.disabled = true; submit.textContent = 'Đang xử lý...'; $('.form-error', dialog).textContent = '';
    try {
      const saved = await request('customer.deactivate', { id: customer.id });
      dialog.close(); toast('Đã ngừng hoạt động khách hàng.');
      try { await onSaved(saved); }
      catch (error) { toast('Tài khoản đã ngừng hoạt động. Chưa cập nhật được danh sách: ' + error.message, 'error'); }
    } catch (error) { formError(dialog, error); }
    finally { pending = false; submit.disabled = false; submit.textContent = 'Ngừng hoạt động'; }
  };
  return dialog;
}
