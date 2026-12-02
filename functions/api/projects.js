// مدیریت پروژه‌ها روی Turso
// مسیرها: GET /api/projects (فهرست) — POST /api/projects (ایجاد)
function dbBase(env) {
  return (env.TURSO_DATABASE_URL || '')
    .replace(/^libsql:\/\//, 'https://')
    .replace(/\/$/, '');
}

async function pipeline(env, stmts) {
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

function rowToProject(row) {
  const v = (i) => (row[i] && typeof row[i] === 'object' && 'value' in row[i]) ? row[i].value : row[i];
  return {
    id: v(0),
    title: v(1),
    description: v(2),
    style: v(3),
    created_at: v(4),
    updated_at: v(5),
  };
}

export async function onRequestGet({ env }) {
  try {
    const results = await pipeline(env, [
      {
        sql:
          'select id, title, description, style, created_at, updated_at from projects order by updated_at desc limit 100',
      },
    ]);
    const rows = (results[0].response.result.rows) || [];
    return Response.json({ ok: true, projects: rows.map(rowToProject) });
  } catch (e) {
    return Response.json({ ok: false, error: String((e && e.message) || e) }, { status: 502 });
  }
}

export async function onRequestPost({ request, env }) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ ok: false, error: 'invalid_json' }, { status: 400 });
    }
    const title = String((body && body.title) || '').trim();
    if (!title || title.length > 200) {
      return Response.json({ ok: false, error: 'invalid_title' }, { status: 400 });
    }
    const description = String((body && body.description) || '').slice(0, 2000);
    const style = String((body && body.style) || 'روایی').slice(0, 50);
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await pipeline(env, [
      {
        sql: 'insert into projects (id, title, description, style, created_at, updated_at) values (?, ?, ?, ?, ?, ?)',
        args: [
          { type: 'text', value: id },
          { type: 'text', value: title },
          { type: 'text', value: description },
          { type: 'text', value: style },
          { type: 'text', value: now },
          { type: 'text', value: now },
        ],
      },
    ]);
    return Response.json(
      { ok: true, project: { id, title, description, style, created_at: now, updated_at: now } },
      { status: 201 }
    );
  } catch (e) {
    return Response.json({ ok: false, error: String((e && e.message) || e) }, { status: 502 });
  }
}
