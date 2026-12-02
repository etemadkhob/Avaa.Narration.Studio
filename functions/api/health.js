// سلامت سرویس: بررسی اتصال سرور به Turso و فهرست جدول‌ها
// مسیر: GET /api/health
export async function onRequestGet({ env }) {
  const base = (env.TURSO_DATABASE_URL || '')
    .replace(/^libsql:\/\//, 'https://')
    .replace(/\/$/, '');
  if (!base || !env.TURSO_AUTH_TOKEN) {
    return Response.json({ ok: false, error: 'secrets_not_set' }, { status: 500 });
  }
  try {
    const r = await fetch(base + '/v2/pipeline', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + env.TURSO_AUTH_TOKEN,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: [
          {
            type: 'execute',
            stmt: { sql: "select name from sqlite_master where type='table' order by name" },
          },
          { type: 'close' },
        ],
      }),
    });
    if (!r.ok) {
      return Response.json({ ok: false, error: 'db_http_' + r.status }, { status: 502 });
    }
    const j = await r.json();
    const first = j && j.results && j.results[0];
    if (!first || first.type === 'error') {
      return Response.json({ ok: false, error: 'db_error' }, { status: 502 });
    }
    const rows = (first.response && first.response.result && first.response.result.rows) || [];
    const tables = rows.map(
      (row) => (row[0] && typeof row[0] === 'object' && 'value' in row[0]) ? row[0].value : row[0]
    );
    return Response.json({ ok: true, service: 'avaa-narration-studio', tables });
  } catch (e) {
    return Response.json({ ok: false, error: String((e && e.message) || e) }, { status: 502 });
  }
}
