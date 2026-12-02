// cloud.js — همگام‌سازی اختیاری متن پروژه‌ها با پایگاه‌داده Turso از طریق توابع Pages
// کلاینت هرگز به Turso متصل نمی‌شود؛ فقط مسیرهای /api/ همین سایت.
// کلید همگام‌سازی در «تنظیمات» ذخیره می‌شود و با هر درخواست نوشتن/خواندن ابر ارسال می‌گردد.
import { DB } from './db.js';

const SETTING_KEY = 'syncKey';

async function authHeaders(extra = {}) {
  const key = (await getSyncKey()) || '';
  const h = { ...extra };
  if (key) h['X-Sync-Key'] = key;
  return h;
}

async function jfetch(url, opts = {}) {
  const res = await fetch(url, opts);
  let j = null;
  try { j = await res.json(); } catch { /* پاسخ غیر JSON */ }
  if (!res.ok) {
    const err = new Error((j && j.error) || 'http_' + res.status);
    err.status = res.status;
    throw err;
  }
  return j;
}

export async function getSyncKey() {
  return (await DB.getSetting(SETTING_KEY, '')) || '';
}

export async function setSyncKey(v) {
  return DB.setSetting(SETTING_KEY, String(v || '').trim());
}

export async function health() {
  return jfetch('/api/health');
}

export async function listProjects() {
  return jfetch('/api/projects', { headers: await authHeaders() });
}

export async function getProject(id) {
  return jfetch('/api/projects/' + encodeURIComponent(id), { headers: await authHeaders() });
}

export async function deleteProject(id) {
  return jfetch('/api/projects/' + encodeURIComponent(id), {
    method: 'DELETE',
    headers: await authHeaders(),
  });
}

/** ارسال پروژه + متن صحنه‌ها به ابر — با شناسهٔ محلی به‌صورت upsert */
export async function pushProject(p, scenes) {
  const body = {
    id: p.id,
    title: p.name || 'پروژه بی‌نام',
    description: p.desc || '',
    style: p.style || 'روایی',
    topic: p.topic || '',
    audience: p.audience || '',
    minutes: p.minutes || null,
    updated_at: new Date(p.updatedAt || Date.now()).toISOString(),
    scenes: (scenes || []).map((s, i) => ({
      id: s.id,
      title: s.title || '',
      text: s.text || '',
      notes: s.notes || '',
      position: typeof s.order === 'number' ? s.order : i,
      status: 'draft',
    })),
  };
  return jfetch('/api/projects', {
    method: 'POST',
    headers: await authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  });
}

/** بازیابی پروژه از ابر به دستگاه — upsert با همان شناسه (بدون نسخهٔ تکراری) */
export async function pullProject(id) {
  const j = await getProject(id);
  const cp = j.project;
  const cs = j.scenes || [];
  const now = Date.now();
  const local = {
    id: cp.id,
    name: cp.title || 'پروژه بی‌نام',
    desc: cp.description || '',
    topic: cp.topic || '',
    style: cp.style || 'روایی',
    audience: cp.audience || 'مخاطب عمومی',
    minutes: cp.minutes || 2,
    aiEngine: 'offline',
    createdAt: cp.created_at ? new Date(cp.created_at).getTime() : now,
    updatedAt: now,
  };
  await DB.putProject(local); // put با keyPath=id هم درج می‌کند هم به‌روزرسانی
  const oldScenes = await DB.getScenes(cp.id);
  for (const s of oldScenes) await DB.deleteScene(s.id);
  for (const s of cs) {
    await DB.putScene({
      id: s.id,
      projectId: cp.id,
      order: typeof s.position === 'number' ? s.position : 0,
      title: s.title || '',
      text: s.text || '',
      notes: s.notes || '',
      createdAt: now,
    });
  }
  return { project: local, scenes: cs.length };
}
