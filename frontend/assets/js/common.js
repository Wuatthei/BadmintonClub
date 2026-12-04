import { request } from './api.js?v=html-20261202';
import { CONFIG, STATUS_LABELS } from './config.js?v=html-20261202';
export { localDate, shiftDate } from './mock-data.js';

export const ROOT = new URL('../../../', import.meta.url).pathname;
export const AUTH_EVENT_KEY = 'smash-club-auth-event-v1';
export const link = path => `${ROOT}${path}`;
export const asset = path => link(`frontend/assets/${path}`);
export const $ = (selector, parent = document) => parent.querySelector(selector);
export const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
export const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
export const money = value => new Intl.NumberFormat(CONFIG.LOCALE, { style: 'currency', currency: CONFIG.CURRENCY, maximumFractionDigits: 0 }).format(Number(value) || 0);
export const formatDate = value => value ? new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(value.length === 10 ? `${value}T12:00:00` : value)) : '—';
export const formatTime = value => new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(value));
export const initials = value => (value || 'SC').trim().split(/\s+/).slice(-2).map(item => item[0]).join('').toUpperCase();
export const badge = status => `<span class="badge ${esc(status)}"><span class="status-dot"></span>${esc(STATUS_LABELS[status] || status)}</span>`;
export const personName = (data, id) => data.customers?.find(item => item.id === id)?.name || 'Khách hàng';
export const courtName = (data, id) => data.courts.find(item => item.id === id)?.name || 'Sân đã ngừng';
export const avatar = user => user.avatar ? `<img class="avatar" src="${esc(user.avatar)}" alt="Ảnh đại diện">` : `<span class="avatar">${esc(initials(user.name))}</span>`;

const paths = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  court: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 12h18M8 4v16M16 4v16M8 8h8M8 16h8"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M7 14h2M15 14h2M7 17h2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  users: '<path d="M3 21v-2a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v2M17 4a4 4 0 0 1 0 8M21 21v-2a5 5 0 0 0-3-4"/><circle cx="9.5" cy="7" r="4"/>',
  user: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v2"/>',
  bag: '<rect x="4" y="7" width="16" height="14" rx="2"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  receipt: '<path d="M5 3h14v18l-3-2-4 2-4-2-3 2V3Z M8 7h8M8 11h8M8 15h4"/>',
  wallet: '<path d="M20 7H5a2 2 0 0 1 0-4h13v4M3 5v14a2 2 0 0 0 2 2h15V7M20 12h-5v5h5"/>',
  tag: '<path d="m3 12 9-9h8v8l-9 10-8-9Z"/><circle cx="16" cy="7" r="1"/>',
  chart: '<path d="M4 3v18h17M8 16v-5M13 16V7M18 16v-9"/>',
  settings: '<path d="m12 3 3 2 4 1 1 4 1 2-2 3-1 4-4 1-2 1-3-2-4-1-1-4-1-2 2-3 1-4 4-1 2-1Z"/><circle cx="12" cy="12" r="3"/>',
  logout: '<path d="M10 4H4v16h6M14 8l4 4-4 4M8 12h10"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M9 21h6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', close: '<path d="m6 6 12 12M6 18 18 6"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>', check: '<path d="m5 12 4 4L19 6"/>',
  edit: '<path d="m14 5 5 5M4 20l5-1L21 7l-5-5L4 14v6ZM12 20h9"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 16v5h16v-5"/>',
  print: '<path d="M7 8V3h10v5M7 17H3V8h18v9h-4M7 14h10v7H7v-7Z"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  phone: '<path d="m5 3 4 4-2 3c1 3 4 6 7 7l3-2 4 4-3 3C10 21 3 14 2 6l3-3Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
  shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/>',
  leaf: '<path d="M20 3c-1 12-4 16-10 16C0 19 5 6 20 3ZM5 21 16 9"/>',
};
export function icon(name, className = '') {
  return `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.court}</svg>`;
}

export function toast(message, type = 'success') {
  let container = $('#toasts');
  if (!container) { container = document.createElement('div'); container.id = 'toasts'; container.setAttribute('aria-live', 'polite'); document.body.append(container); }
  const item = document.createElement('div'); item.className = `toast ${type}`; item.textContent = message; container.append(item);
  setTimeout(() => item.remove(), 5000);
}





export function options(items, selected, placeholder = '') {
  return (placeholder ? `<option value="">${esc(placeholder)}</option>` : '') + items.map(item => {
    const value = typeof item === 'string' ? item : item.value ?? item.id;
    const text = typeof item === 'string' ? item : item.label ?? item.name;
    return `<option value="${esc(value)}" ${value === selected ? 'selected' : ''}>${esc(text)}</option>`;
  }).join('');
}
export function downloadCSV(filename, headers, rows) {
  const safe = value => {
    let text = String(value ?? '');
    if (/^[=+@\-\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  const blob = new Blob(['\ufeff' + [headers, ...rows].map(row => row.map(safe).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob); const anchor = document.createElement('a');
  anchor.href = url; anchor.download = filename; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function readImage(file) {
  if (!file || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 600000) throw new Error('Chọn ảnh PNG, JPG hoặc WebP nhỏ hơn 600 KB.');
  return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error('Không thể đọc ảnh.')); reader.readAsDataURL(file); });
}
export function imageSource(image) {
  return image?.startsWith('data:image/') ? image : asset(`images/${image || 'court-1.svg'}`);
}


// Chỉ xóa các khóa xác thực đã dùng trong dự án; giữ nguyên dữ liệu sân/đặt sân.
function clearStoredAuthentication() {
  for (const name of ['localStorage', 'sessionStorage']) {
    try {
      const storage = window[name];
      storage.removeItem(CONFIG.SESSION_KEY);
      const raw = storage.getItem(CONFIG.STORAGE_KEY);
      const data = raw ? JSON.parse(raw) : null;
      let changed = false;
      if (Array.isArray(data?.accounts)) {
        data.accounts.forEach(account => {
          if (!account || typeof account !== 'object') return;
          for (const field of ['password', 'password_hash', 'token']) {
            if (Object.hasOwn(account, field)) { delete account[field]; changed = true; }
          }
        });
      }
      if (changed) storage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(data));
    } catch { /* Trình duyệt chặn Storage không ngăn việc hủy phiên ở máy chủ. */ }
  }
  try { window.localStorage.setItem(AUTH_EVENT_KEY, String(Date.now())); } catch { /* Không lưu danh tính vào tín hiệu này. */ }
}

let logoutDialogOpen = false;
let logoutPending = false;
function bindLogout() {
  $$('.logout-button').forEach(button => { button.onclick = () => {
    if (logoutDialogOpen || logoutPending) return;
    logoutDialogOpen = true;
    const dialog = confirmDialog('Đăng xuất', 'Bạn có chắc chắn muốn đăng xuất không?', async () => {
      logoutPending = true;
      const buttons = $$('.logout-button');
      buttons.forEach(item => { item.disabled = true; });
      try {
        await request('logout');
        clearStoredAuthentication();
        location.replace(link('login.html'));
      } finally {
        logoutPending = false;
        buttons.forEach(item => { item.disabled = false; });
      }
    }, 'Đăng xuất');
    dialog.addEventListener('close', () => { logoutDialogOpen = false; }, { once: true });
  }; });
}
export async function guard(role) {
  const user = await request('session');
  if (!user) { location.replace(link(`login.html?next=${encodeURIComponent(location.pathname + location.search)}`)); return null; }
  if (role && user.role !== role) { location.replace(link(`frontend/${user.role}/${user.role === 'customer' ? 'courts' : 'dashboard'}.html`)); return null; }
  return user;
}
export function formError(form, error) { const target = $('.form-error', form); if (target) { target.textContent = error.message; target.scrollIntoView({ block: 'nearest' }); } else toast(error.message, 'error'); }

// Native date controls follow the browser locale. Keep an explicit Vietnamese
// display layer while retaining the native picker and keyboard accessibility.
function formatDateInputs() {
  $$('input[type="date"]').forEach(input => {
    if (!input.parentElement.classList.contains('date-input-wrap')) {
      const wrapper = document.createElement('span'); wrapper.className = 'date-input-wrap';
      input.before(wrapper); wrapper.append(input);
      const display = document.createElement('span'); display.className = 'date-input-display';
      display.setAttribute('aria-hidden', 'true'); wrapper.append(display);
    }
    input.nextElementSibling.textContent = input.value ? formatDate(input.value) : 'dd/mm/yyyy';
  });
}
const dateObserver = new MutationObserver(records => {
  if (records.some(record => [...record.addedNodes].some(node => node.nodeType === 1 && (node.matches?.('input[type="date"]') || node.querySelector?.('input[type="date"]'))))) formatDateInputs();
});
dateObserver.observe(document.body, { childList: true, subtree: true });
document.addEventListener('input', event => { if (event.target.matches('input[type="date"]')) formatDateInputs(); });
document.addEventListener('change', event => { if (event.target.matches('input[type="date"]')) formatDateInputs(); });
document.addEventListener('click', () => queueMicrotask(formatDateInputs));

export function cloneTemplate(id) {
  const template = document.getElementById(id);
  if (!(template instanceof HTMLTemplateElement)) throw new Error(`Thiếu mẫu HTML: ${id}`);
  return template.content.cloneNode(true);
}
let modalSequence = 0;
export function modal(title, template, options = {}) {
  const previous = document.activeElement;
  const fragment = cloneTemplate('modal-shell-template');
  const dialog = fragment.querySelector('dialog');
  dialog.classList.toggle('wide', Boolean(options.wide));
  const titleNode = dialog.querySelector('[data-modal-title]');
  titleNode.textContent = title; titleNode.id = `dialog-title-${++modalSequence}`;
  dialog.setAttribute('aria-labelledby', titleNode.id);
  dialog.querySelector('.modal-content').append(typeof template === 'string' ? cloneTemplate(template) : template);
  document.body.append(dialog);
  dialog.addEventListener('click', event => { if (event.target === dialog || event.target.closest('[data-close]')) dialog.close(); });
  dialog.addEventListener('close', () => { dialog.remove(); previous?.focus(); }, { once: true });
  dialog.showModal(); return dialog;
}
export function confirmDialog(title, message, onConfirm, label = 'Xác nhận') {
  const dialog = modal(title, 'confirm-template');
  $('[data-confirm-message]', dialog).textContent = message;
  const button = $('[data-confirm]', dialog); button.textContent = label;
  button.onclick = async () => {
    if (button.disabled) return;
    button.disabled = true;
    try { await onConfirm(); dialog.close(); }
    catch (error) { $('.form-error', dialog).textContent = error.message; button.disabled = false; }
  };
  return dialog;
}
export function empty(message = 'Chưa có dữ liệu phù hợp.', action = null) {
  const fragment = cloneTemplate('empty-template');
  fragment.querySelector('[data-empty-message]').textContent = message;
  const linkNode = fragment.querySelector('[data-empty-action]');
  if (action && typeof action === 'object') { linkNode.href = action.href; linkNode.textContent = action.label; linkNode.hidden = false; }
  return fragment.firstElementChild.outerHTML;
}
export function errorState(error) {
  const panel = $('#page-error');
  $('[data-error-message]', panel).textContent = error.message;
  panel.hidden = false;
  if ($('#app')) $('#app').hidden = true;
  $('#retry-page').onclick = () => location.reload();
}
export function bindShell(user, page) {
  $$('[data-user-name]').forEach(node => { node.textContent = user?.name || ''; });
  $$('[data-authenticated]').forEach(node => { node.hidden = !user; });
  $$('[data-guest]').forEach(node => { node.hidden = Boolean(user); });
  $$('[data-customer-link]').forEach(node => { node.hidden = user?.role !== 'customer'; });
  $$('[data-management-link]').forEach(node => {
    node.hidden = !user || user.role === 'customer';
    if (user && user.role !== 'customer') node.href = link(`frontend/${user.role}/dashboard.html`);
  });
  $$('[data-user-avatar]').forEach(node => { node.outerHTML = avatar(user || { name: '' }).replace('class="avatar"', 'class="avatar" data-user-avatar'); });
  const toggle = $('#sidebar-toggle');
  if (toggle) toggle.onclick = () => {
    document.body.classList.toggle('sidebar-collapsed');
    toggle.setAttribute('aria-expanded', String(window.matchMedia('(max-width: 760px)').matches === document.body.classList.contains('sidebar-collapsed')));
  };
  if ($('.sidebar-shade')) $('.sidebar-shade').onclick = () => { document.body.classList.remove('sidebar-collapsed'); toggle.setAttribute('aria-expanded', 'false'); };
  if ($('#global-search')) $('#global-search').onsubmit = event => { event.preventDefault(); location.href = link(`frontend/${user.role}/bookings.html?q=${encodeURIComponent(new FormData(event.currentTarget).get('q'))}`); };
  if ($('.mobile-nav-toggle')) $('.mobile-nav-toggle').onclick = event => { const open = document.body.classList.toggle('public-nav-open'); event.currentTarget.setAttribute('aria-expanded', String(open)); };
  if (toggle && window.matchMedia('(max-width: 760px)').matches) toggle.setAttribute('aria-expanded', 'false');
  bindLogout(); formatDateInputs();
}
export function applySettings(settings) {
  if (!settings) return;
  $$('.brand').forEach(brandNode => {
    brandNode.setAttribute('aria-label',`${settings.name || 'Smash Club'}, trang chủ`);
    const label = $('[data-brand-label]', brandNode);
    if (label) {
      const first = [...label.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
      if (first) first.textContent = settings.name === 'Smash Club' ? 'smash' : settings.name;
      const dot = $('.brand-dot', label); if (dot) dot.hidden = settings.name !== 'Smash Club';
    }
    const mark = $('.brand-mark', brandNode);
    if (settings.logo && mark) { mark.replaceChildren(); const image = document.createElement('img'); image.src = settings.logo; image.alt = ''; mark.append(image); }
  });
  $$('[data-setting-name]').forEach(node=>node.textContent=settings.name);
  $$('[data-map-address]').forEach(node=>node.textContent=`Minh họa vị trí · ${settings.address}`);
  const values = { address: settings.address, phone: settings.phone, email: settings.email, hours: `${settings.open} – ${settings.close}, mỗi ngày` };
  $$('[data-footer-contact]').forEach(node => {
    const symbol = node.querySelector('svg')?.cloneNode(true); node.replaceChildren(); if (symbol) node.append(symbol);
    node.append(document.createTextNode(' ' + values[node.dataset.footerContact]));
  });
}
