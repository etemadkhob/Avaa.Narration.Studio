// مدیریت یک پروژهٔ ابری
// مسیرها: GET /api/projects/:id (جزئیات + صحنه‌ها) — DELETE /api/projects/:id (حذف کامل)
import { pipeline, rowsOf, requireSyncKey, jsonOk, jsonErr, cellOf } from '../../_lib.js';

export async function onRequestGet({ env, request, params }) {
  const guard = requireSyncKey(env, request);
  if (guard) return guard;
  const id = String((params && params.id) || '');
  if (!id) return jsonErr('invalid_id', 400);
  try {
    const r1 = await pipeline(env, [
      {
        sql:
          'select id, title, description, style, topic, audience, minutes, created_at, updated_at from projects where id = ?',
        args: [{ type: 'text', value: id }],
      },
    ]);
    const projs = rowsOf(r1[0]);
    if (!projs.length) return jsonErr('not_found', 404);
    const p = projs[0];
    const r2 = await pipeline(env, [
      {
        sql:
          'select id, title, narration_text, notes, position, status from scenes where project_id = ? order by position',
        args: [{ type: 'text', value: id }],
      },
    ]);
    const scenes = rowsOf(r2[0]).map((row) => ({
      id: cellOf(row[0]),
      title: cellOf(row[1]),
      text: cellOf(row[2]),
      notes: cellOf(row[3]),
      position: cellOf(row[4]),
      status: cellOf(row[5]),
    }));
    return jsonOk({
      ok: true,
      project: {
        id: cellOf(p[0]),
        title: cellOf(p[1]),
        description: cellOf(p[2]),
        style: cellOf(p[3]),
        topic: cellOf(p[4]),
        audience: cellOf(p[5]),
        minutes: cellOf(p[6]),
        created_at: cellOf(p[7]),
        updated_at: cellOf(p[8]),
      },
      scenes,
    });
  } catch (e) {
    return jsonErr(String((e && e.message) || e), 502);
  }
}

export async function onRequestDelete({ env, request, params }) {
  const guard = requireSyncKey(env, request);
  if (guard) return guard;
  const id = String((params && params.id) || '');
  if (!id) return jsonErr('invalid_id', 400);
  try {
    await pipeline(env, [
      {
        sql: 'delete from takes where scene_id in (select id from scenes where project_id = ?)',
        args: [{ type: 'text', value: id }],
      },
      { sql: 'delete from scenes where project_id = ?', args: [{ type: 'text', value: id }] },
      { sql: 'delete from projects where id = ?', args: [{ type: 'text', value: id }] },
    ]);
    return jsonOk({ ok: true, id });
  } catch (e) {
    return jsonErr(String((e && e.message) || e), 502);
  }
}
