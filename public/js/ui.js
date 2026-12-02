// ui.js — ابزارهای رندر: عنصرساز، توست، مودال، قالب‌بندی فارسی

/** عنصرساز سبک: el('div', {class:'x', onclick:fn}, [children]) */
export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null) continue;
    if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'class') node.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
    else if (k === 'dataset') Object.entries(v).forEach(([dk, dv]) => node.dataset[dk] = dv);
    else if (k in node && ['value', 'checked', 'disabled', 'selected', 'placeholder', 'title', 'id', 'rows', 'min', 'max', 'step', 'type', 'dir', 'lang'].includes(k)) node[k] = v;
    else node.setAttribute(k, v);
  }
  (Array.isArray(children) ? children : [children]).forEach(c => {
    if (c == null || c === false) return;
    node.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  });
  return node;
}

/** تبدیل ارقام لاتین به فارسی برای نمایش */
export function fa(n) {
  return String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
}

export function fmtBytes(b) {
  if (!b) return '۰';
  if (b < 1024) return fa(b) + ' بایت';
  if (b < 1024 * 1024) return fa((b / 1024).toFixed(0)) + ' کیلوبایت';
  return fa((b / 1048576).toFixed(1)) + ' مگابایت';
}

export function fmtDuration(sec) {
  sec = Math.max(0, Math.round(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return fa(m) + ':' + fa(String(s).padStart(2, '0'));
}

export function fmtDate(ts) {
  try {
    return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(ts));
  } catch { return fa(new Date(ts).toLocaleString()); }
}

export function wordCount(t) {
  return (t || '').trim() ? (t.trim().split(/\s+/).length) : 0;
}

/** تخمین مدت نریشن فارسی: ~۲٫۳ کلمه در ثانیه */
export function estimateSeconds(text) {
  return wordCount(text) / 2.3;
}

// ---------- توست ----------
let toastHost = null;
function host() {
  if (!toastHost) toastHost = document.getElementById('toasts');
  return toastHost;
}
export function toast(msg, type = 'info', ms = 3400) {
  const box = el('div', { class: 'toast ' + type, role: 'status' }, msg);
  host().appendChild(box);
  setTimeout(() => { box.classList.add('out'); setTimeout(() => box.remove(), 350); }, ms);
}

// ---------- مودال ----------
export function modal({ title, sub, body, actions = [], onClose = null }) {
  closeModal();
  const back = el('div', { class: 'modal-back' });
  const inner = el('div', { class: 'modal' });
  inner.appendChild(el('h2', {}, title));
  if (sub) inner.appendChild(el('div', { class: 'm-sub' }, sub));
  inner.appendChild(body);
  if (actions.length) {
    const bar = el('div', { class: 'm-actions' });
    actions.forEach(a => bar.appendChild(a));
    inner.appendChild(bar);
  }
  back.appendChild(inner);
  back.addEventListener('mousedown', (e) => { if (e.target === back) closeModal(); });
  document.getElementById('modalRoot').appendChild(back);
  document.addEventListener('keydown', escClose);
  return { close: closeModal, root: inner };
}
let _currentBack = null;
function escClose(e) { if (e.key === 'Escape') closeModal(); }
export function closeModal() {
  document.querySelectorAll('.modal-back').forEach(m => m.remove());
  document.removeEventListener('keydown', escClose);
}

/** تأیید دو-دکمه‌ای با وعده */
export function confirmBox(title, text, okLabel = 'حذف') {
  return new Promise((resolve) => {
    const btnOk = el('button', { class: 'btn danger', onclick: () => { closeModal(); resolve(true); } }, okLabel);
    const btnCancel = el('button', { class: 'btn ghost', onclick: () => { closeModal(); resolve(false); } }, 'انصراف');
    modal({ title, sub: text, body: el('div'), actions: [btnCancel, btnOk] });
  });
}

/** فرار HTML برای رندر متن کاربر */
export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** موج‌نگار تزئینی بر اساس متن (نمایش استودیویی) */
export function drawWave(canvas, seedText = '') {
  const ctx = canvas.getContext('2d');
  const w = canvas.width = canvas.clientWidth * (window.devicePixelRatio || 1) || 300;
  const h = canvas.height = canvas.clientHeight * (window.devicePixelRatio || 1) || 60;
  let seed = 0;
  for (const ch of (seedText || 'avaa')) seed = (seed * 31 + ch.charCodeAt(0)) | 0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) | 0; return ((seed >>> 8) % 1000) / 1000; };
  const n = Math.max(24, Math.floor(w / 14));
  ctx.clearRect(0, 0, w, h);
  const mid = h / 2;
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, '#5b8cff'); g.addColorStop(1, '#22d3ee');
  ctx.fillStyle = g;
  const bw = w / n * 0.55, gap = w / n * 0.45;
  for (let i = 0; i < n; i++) {
    const env = Math.sin((i / n) * Math.PI);           // پوش سینوسی → موج طبیعی
    const bh = Math.max(3, (0.25 + rnd() * 0.75) * env * h * 0.9);
    const x = i * (bw + gap);
    const r = Math.min(bw / 2, 3);
    roundRect(ctx, x, mid - bh / 2, bw, bh, r);
  }
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

/** تقسیم متن به جمله‌های فارسی (نقطه، علامت سوال، تعجب، خط جدید) */
export function splitSentences(text) {
  const t = (text || '').replace(/\r/g, '').trim();
  if (!t) return [];
  const parts = t.split(/(?<=[.!?؟…])\s+|\n+/).map(s => s.trim()).filter(Boolean);
  // ادغام تکه‌های خیلی کوتاه با قبلی
  const out = [];
  for (const p of parts) {
    if (out.length && p.split(/\s+/).length < 3) out[out.length - 1] += ' ' + p;
    else out.push(p);
  }
  return out;
}
