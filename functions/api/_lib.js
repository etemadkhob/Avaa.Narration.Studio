// کتابخانهٔ مشترک توابع Pages آوا (فایل‌های _* به‌عنوان مسیر شناخته نمی‌شوند)
export function dbBase(env) {
  return (env.TURSO_DATABASE_URL || '')
    .replace(/^libsql:\/\//, 'https://')
    .replace(/\/$/, '');
}

export function cellOf(c) {
  return (c && typeof c === 'object' && 'value' in c) ? c.value : c;
}

export function rowsOf(res0) {
  return ((res0 && res0.response && res0.response.result && res0.response.result.rows) || []);
}

export async function pipeline(env, stmts) {
  const base = dbBase(env);
  if (!base || !env.TURSO_AUTH_TOKEN) throw new Error('secrets_not_set');
  const requests = stmts.map((s) => {
    const st = { sql: s.sql };
    if (s.args) st.args = s.args;
    return { type: 'execute', stmt: st };
  });
  requests.push({ type: 'close' });
  const r = await fetch(base + '/v2/pipeline', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + env.TURSO_AUTH_TOKEN,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ requests }),
  });
  if (!r.ok) throw new Error('db_http_' + r.status);
  const j = await r.json();
  const err = (j.results || []).find((x) => x.type === 'error');
  if (err) throw new Error('db_error');
  return j.results;
}

/** اگر SYNC_KEY تنظیم شده باشد، همهٔ درخواست‌های /api/projects* کلید می‌خواهند */
export function requireSyncKey(env, request) {
  if (!env.SYNC_KEY) return null;
  const k = request.headers.get('x-sync-key') || '';
  if (k === env.SYNC_KEY) return null;
  return Response.json({ ok: false, error: 'unauthorized' }, { status: 401 });
}

export function jsonOk(data, status = 200) {
  return Response.json(data, { status });
}

export function jsonErr(error, status = 400, extra = {}) {
  return Response.json({ ok: false, error, ...extra }, { status });
}
