// مدیریت پروژه‌ها روی Turso
// مسیرها: GET /api/projects (فهرست) — POST /api/projects (درج/به‌روزرسانی کامل پروژه + صحنه‌ها)
// همهٔ درخواست‌ها وقتی SYNC_KEY تنظیم شده باشد، سرآیند X-Sync-Key می‌خواهند.
import { pipeline, rowsOf, requireSyncKey, jsonOk, jsonErr, cellOf } from '../_lib.js';

const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

export async function onRequestGet({ env, request }) {
  const guard = requireSyncKey(env, request);
  if (guard) return guard;
  try {
    const r = await pipeline(env, [
      {
        sql:
          "select p.id, p.title, p.description, p.style, p.topic, p.updated_at, (select count(*) from scenes s where s.project_id = p.id) as scene_count from projects p order by p.updated_at desc limit 100",
      },
    ]);
    const projects = rowsOf(r[0]).map((row) => ({
      id: cellOf(row[0]),
      title: cellOf(row[1]),
      description: cellOf(row[2]),
      style: cellOf(row[3]),
      topic: cellOf(row[4]),
      updated_at: cellOf(row[5]),
      scene_count: cellOf(row[6]),
    }));
    return jsonOk({ ok: true, projects });
  } catch (e) {
    return jsonErr(String((e && e.message) || e), 502);
  }
}

export async function onRequestPost({ request, env }) {
  const guard = requireSyncKey(env, request);
  if (guard) return guard;
  let b;
  try {
    b = await request.json();
  } catch {
    return jsonErr('invalid_json', 400);
  }
  const id = String((b && b.id) || '');
  const title = String((b && b.title) || '').trim();
  if (!ID_RE.test(id)) return jsonErr('invalid_id', 400);
  if (!title || title.length > 200) return jsonErr('invalid_title', 400);
  const description = String((b && b.description) || '').slice(0, 2000);
  const style = String((b && b.style) || 'روایی').slice(0, 50);
  const topic = String((b && b.topic) || '').slice(0, 300);
  const audience = String((b && b.audience) || '').slice(0, 300);
  const minutes = b && b.minutes != null && Number.isFinite(Number(b.minutes)) ? Number(b.minutes) : null;
  const now = new Date().toISOString();
  const scenesIn = Array.isArray(b && b.scenes) ? b.scenes : [];
  if (scenesIn.length > 200) return jsonErr('too_many_scenes', 400);
  const scenes = scenesIn.map((s, i) => ({
    id: String((s && s.id) || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64) || 'sc' + i,
    title: String((s && s.title) || '').slice(0, 300),
    text: String((s && s.text) || '').slice(0, 100000),
    notes: String((s && s.notes) || '').slice(0, 5000),
    position: Number.isFinite(Number(s && s.position)) ? Math.max(0, Math.floor(Number(s.position))) : i,
  }));

  try {
    const projStmt = {
      sql:
        "insert into projects (id, title, description, style, topic, audience, minutes, created_at, updated_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?) on conflict(id) do update set title = excluded.title, description = excluded.description, style = excluded.style, topic = excluded.topic, audience = excluded.audience, minutes = excluded.minutes, updated_at = excluded.updated_at",
      args: [
        { type: 'text', value: id },
        { type: 'text', value: title },
        { type: 'text', value: description },
        { type: 'text', value: style },
        { type: 'text', value: topic },
        { type: 'text', value: audience },
        minutes == null ? { type: 'null' } : { type: 'float', value: minutes },
        { type: 'text', value: now },
        { type: 'text', value: now },
      ],
    };
    const stmts = [projStmt, { sql: 'delete from scenes where project_id = ?', args: [{ type: 'text', value: id }] }];
    for (const s of scenes) {
      stmts.push({
        sql:
          "insert into scenes (id, project_id, title, narration_text, notes, position, status, created_at, updated_at) values (?, ?, ?, ?, ?, ?, 'draft', ?, ?)",
        args: [
          { type: 'text', value: s.id },
          { type: 'text', value: id },
          { type: 'text', value: s.title },
          { type: 'text', value: s.text },
          { type: 'text', value: s.notes },
          { type: 'integer', value: String(s.position) },
          { type: 'text', value: now },
          { type: 'text', value: now },
        ],
      });
    }
    await pipeline(env, stmts);
    return jsonOk(
      {
        ok: true,
        project: { id, title, description, style, topic, audience, minutes, updated_at: now },
        scenes: scenes.length,
      },
      201
    );
  } catch (e) {
    return jsonErr(String((e && e.message) || e), 502);
  }
}
