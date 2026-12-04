import { request } from '../api.js?v=courts-20261203';
import { $, $$, modal, formError, toast, icon, esc, link, formatDate } from '../common.js?v=html-20261202';
import { STATUS_LABELS } from '../config.js';
import { renderManagement } from './management.js?v=courts-20261203';
const courtRecord = court => ({ ...court, _databaseCourt:true, image:courtImageUrl(court.image)?court.image:null, name:court.court_name, type:court.court_type==='premium'?'Cao cấp':'Tiêu chuẩn', price:Number(court.price), description:court.description||'' });
export async function initCourts(data) {
  return renderManagement(data,'courts',{load:async()=>(await request('courts.list')).map(courtRecord),record:courtRecord,create:openCreateCourtForm,actions:courtActions,bindActions:bindCourtActions,renderStats:renderCourtStats});
}
// Thêm sân thật dùng lại modal và các thành phần biểu mẫu hiện hành.
export function openCreateCourtForm(onCreated) {
  const dialog = modal('Thêm sân cầu lông', 'create-court-template');
  const form = $('#create-court-form', dialog);
  const submit = $('[type=submit]', form);
  let pending = false;
  const submitNodes=[...submit.childNodes].map(node=>node.cloneNode(true));
  dialog.addEventListener('cancel', event => { if (pending) event.preventDefault(); });
  dialog.addEventListener('click', event => {
    if (pending && (event.target === dialog || event.target.closest('[data-close]'))) { event.preventDefault(); event.stopImmediatePropagation(); }
  }, true);
  form.onsubmit = async event => {
    event.preventDefault();
    if (pending) return;
    $('.form-error', form).textContent = '';
    try {
      const fields = form.elements;
      const code = fields.court_code.value.trim().toUpperCase();
      const name = fields.court_name.value.trim();
      const price = fields.price.value.trim();
      const description = fields.description.value.trim();
      if (!code || [...code].length > 20 || code.includes('\0')) throw new Error('Mã sân là bắt buộc và không được vượt quá 20 ký tự.');
      if (!name || [...name].length > 100 || name.includes('\0')) throw new Error('Tên sân là bắt buộc và không được vượt quá 100 ký tự.');
      if (!['standard', 'premium'].includes(fields.court_type.value)) throw new Error('Loại sân không hợp lệ.');
      if (!['active', 'maintenance', 'inactive'].includes(fields.status.value)) throw new Error('Trạng thái sân không hợp lệ.');
      if (!/^[0-9]+(?:\.[0-9]{1,2})?$/.test(price) || (price.split('.')[0].replace(/^0+/, '') || '0').length > 10) throw new Error('Đơn giá từ 0 đến 9999999999.99 VNĐ, tối đa hai chữ số thập phân.');
      if (description.includes('\0') || new TextEncoder().encode(description).length > 65535) throw new Error('Mô tả không hợp lệ hoặc vượt quá 65535 byte UTF-8.');
      const image = fields.image.files[0];
      if (image && (!/\.(jpe?g|png|webp)$/i.test(image.name) || !['image/jpeg', 'image/png', 'image/webp'].includes(image.type) || image.size === 0)) throw new Error('Chọn hình ảnh JPG, JPEG, PNG hoặc WEBP hợp lệ.');
      if (image && image.size > 5 * 1024 * 1024) throw new Error('Hình ảnh không được vượt quá 5 MB.');
      const payload = new FormData(form);
      payload.set('court_code', code); payload.set('court_name', name);
      payload.set('price', price); payload.set('description', description);
      if (!image) payload.delete('image');
      pending = true; submit.disabled = true; form.setAttribute('aria-busy', 'true'); submit.textContent = 'Đang thêm sân...';
      const court = await request('court.create', payload);
      await onCreated(court);
      form.reset(); dialog.close(); toast('Thêm sân cầu lông thành công!');
    } catch (error) { formError(form, error); }
    finally {
      pending = false; submit.disabled = false; form.removeAttribute('aria-busy'); submit.replaceChildren(...submitNodes.map(node=>node.cloneNode(true)));
    }
  };
  return dialog;
}


const currency = new Intl.NumberFormat('vi-VN', { style:'currency', currency:'VND', maximumFractionDigits:2 });
// Ảnh chỉ nhận đường dẫn nội bộ thuộc khu vực upload hoặc assets của dự án.
export function courtImageUrl(image) {
  if (typeof image !== 'string' || !/^(?:backend\/uploads\/courts\/court_[a-f0-9]{32}\.(?:jpg|png|webp)|frontend\/assets\/images\/[a-zA-Z0-9_/-]+\.(?:svg|jpg|jpeg|png|webp))$/.test(image) || image.includes('..')) return null;
  return link(image);
}
function courtActions(court) {
  return `<div class="row-actions court-actions">${[['view','eye','Xem'],['edit','edit','Sửa'],['delete','trash','Xóa']].map(([action,symbol,label]) => `<button type="button" class="button court-action court-${action}" data-court-action="${action}" data-id="${court.id}" aria-label="${label} sân ${esc(court.court_code)}" title="${label}">${icon(symbol)}</button>`).join('')}</div>`;
}
function renderCourtStats(courts) {
  $('[data-court-count="total"]').textContent = courts.length;
  for (const status of ['active','maintenance','inactive']) $('[data-court-count="'+status+'"]').textContent = courts.filter(court=>court.status===status).length;
}
function lockDialog(dialog, isPending) {
  dialog.addEventListener('cancel', event => { if (isPending()) event.preventDefault(); });
  dialog.addEventListener('click', event => {
    if (isPending() && (event.target === dialog || event.target.closest('[data-close]'))) { event.preventDefault(); event.stopImmediatePropagation(); }
  }, true);
}
function showCourtImage(container, court) {
  const url = courtImageUrl(court.image);
  container.hidden = !url;
  const image = $('img', container);
  image.alt = court.court_name;
  if (url) image.src = url;
  image.onerror = () => { container.hidden = true; };
}
function dateTime(value) {
  if (!value) return '—';
  const parts = value.split(' ');
  return formatDate(parts[0]) + (parts[1] ? ' ' + parts[1] : '');
}
function viewCourt(court) {
  const dialog = modal('Chi tiết sân cầu lông', 'view-court-template');
  const values = {...court, court_type:court.court_type==='premium'?'Cao cấp':'Tiêu chuẩn', price:currency.format(court.price), status:STATUS_LABELS[court.status], description:court.description||'Không có mô tả', created_at:dateTime(court.created_at), updated_at:dateTime(court.updated_at)};
  $$('[data-court-field]', dialog).forEach(node => { node.textContent = values[node.dataset.courtField] ?? '—'; });
  showCourtImage($('[data-court-image]', dialog), court);
}
function editCourt(court, apply) {
  const dialog = modal('Chỉnh sửa sân cầu lông', 'edit-court-template');
  const form = $('form', dialog), submit = $('[type=submit]', form);
  for (const key of ['id','court_code','court_name','court_type','price','description','status']) form.elements[key].value = court[key] ?? '';
  showCourtImage($('[data-court-image]', dialog), court);
  let pending = false, previewUrl = null;
  lockDialog(dialog, () => pending);
  form.elements.image.onchange = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    const file = form.elements.image.files[0];
    const container = $('[data-court-image]', dialog);
    if (!file) { showCourtImage(container, court); return; }
    if (file.size > 5*1024*1024 || !['image/jpeg','image/png','image/webp'].includes(file.type)) { formError(form,new Error('Chọn ảnh JPG, JPEG, PNG hoặc WEBP tối đa 5 MB.')); return; }
    previewUrl = URL.createObjectURL(file); $('img', container).src = previewUrl; container.hidden = false;
  };
  dialog.addEventListener('close', () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, {once:true});
  form.onsubmit = async event => {
    event.preventDefault();
    if (pending) return;
    $('.form-error', form).textContent = '';
    try {
      const fields = form.elements;
      const code = fields.court_code.value.trim().toUpperCase(), name = fields.court_name.value.trim(), price = fields.price.value.trim(), description = fields.description.value.trim();
      if (!/^[1-9][0-9]*$/.test(fields.id.value)) throw new Error('ID sân không hợp lệ.');
      if (!code || [...code].length > 20 || code.includes('\0')) throw new Error('Mã sân là bắt buộc và không được vượt quá 20 ký tự.');
      if (!name || [...name].length > 100 || name.includes('\0')) throw new Error('Tên sân là bắt buộc và không được vượt quá 100 ký tự.');
      if (!['standard','premium'].includes(fields.court_type.value)) throw new Error('Loại sân không hợp lệ.');
      if (!['active','maintenance','inactive'].includes(fields.status.value)) throw new Error('Trạng thái sân không hợp lệ.');
      if (!/^[0-9]+(?:\.[0-9]{1,2})?$/.test(price) || (price.split('.')[0].replace(/^0+/, '') || '0').length > 10) throw new Error('Đơn giá từ 0 đến 9999999999.99 VNĐ, tối đa hai chữ số thập phân.');
      if (description.includes('\0') || new TextEncoder().encode(description).length > 65535) throw new Error('Mô tả không hợp lệ hoặc vượt quá 65535 byte UTF-8.');
      const image = fields.image.files[0];
      if (image && (!/\.(jpe?g|png|webp)$/i.test(image.name) || !['image/jpeg','image/png','image/webp'].includes(image.type) || image.size===0)) throw new Error('Chọn hình ảnh JPG, JPEG, PNG hoặc WEBP hợp lệ.');
      if (image && image.size>5*1024*1024) throw new Error('Hình ảnh không được vượt quá 5 MB.');
      const payload = new FormData(form);
      payload.set('court_code',code); payload.set('court_name',name); payload.set('price',price); payload.set('description',description);
      if (!image) payload.delete('image');
      pending = true; submit.disabled = true; submit.textContent = 'Đang lưu...'; form.setAttribute('aria-busy','true');
      const saved = await request('court.update',payload);
      dialog.close();
      await apply(saved);
      toast('Cập nhật thông tin sân thành công!');
    } catch (error) { formError(form,error); }
    finally { pending=false; submit.disabled=false; submit.textContent='Lưu thay đổi'; form.removeAttribute('aria-busy'); }
  };
}
function deleteCourt(court, apply) {
  const dialog = modal('Xóa sân cầu lông?', 'delete-court-template');
  $('[data-delete-court-name]',dialog).textContent = court.court_code + ' - ' + court.court_name;
  const button = $('[data-confirm]',dialog);
  let pending = false;
  lockDialog(dialog,()=>pending);
  button.onclick = async () => {
    if (pending) return;
    pending=true; button.disabled=true; button.textContent='Đang xóa...';
    $('.form-error',dialog).textContent='';
    try {
      await request('court.delete',{id:court.id});
      dialog.close();
      await apply(court,true);
      toast('Xóa sân cầu lông thành công!');
    } catch (error) { formError(dialog,error); }
    finally { pending=false; button.disabled=false; button.textContent='Xác nhận xóa'; }
  };
}
function bindCourtActions(courts, refresh, apply) {
  $$('[data-court-action]',$('#data-rows')).forEach(button => { button.onclick = async () => {
    if (button.disabled) return;
    const id = Number(button.dataset.id), action = button.dataset.courtAction;
    const court = courts.find(item=>item.id===id);
    if (!court) return;
    if (action==='delete') return deleteCourt(court,apply);
    button.disabled=true;
    try {
      const latest = await request('court.detail',{id});
      if (action==='view') viewCourt(latest); else editCourt(latest,apply);
    } catch (error) { toast(error.message,'error'); }
    finally { button.disabled=false; }
  }; });
}
