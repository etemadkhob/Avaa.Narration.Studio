// serve.js — سرور استاتیک + شبیه‌ساز /api برای توسعه و تست محلی (بدون وابستگی)
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.argv[2] || 8787);
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8',
};

// ---------- شبیه‌ساز /api (حافظه‌ای؛ فقط برای توسعه و تست محلی) ----------
const mem = { projects: new Map(), scenes: new Map() }; // scenes: projectId → آرایه

function send(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

function api(req, res, pathname) {
  const parts = pathname.split('/').filter(Boolean); // ['api', 'projects', id?]
  if (parts[1] === 'health') {
    return send(res, 200, { ok: true, service: 'avaa-mock', tables: ['projects', 'scenes', 'takes'] });
  }
  if (parts[1] !== 'projects') return send(res, 404, { ok: false, error: 'not_found' });
  const id = parts[2] ? decodeURIComponent(parts[2]) : null;

  if (req.method === 'GET' && !id) {
    const list = [...mem.projects.values()]
      .sort((a, b) => ((a.updated_at < b.updated_at) ? 1 : -1))
      .map(p => ({ ...p, scene_count: (mem.scenes.get(p.id) || []).length }));
    return send(res, 200, { ok: true, projects: list });
  }
  if (req.method === 'GET' && id) {
    const p = mem.projects.get(id);
    if (!p) return send(res, 404, { ok: false, error: 'not_found' });
    return send(res, 200, { ok: true, project: p, scenes: mem.scenes.get(id) || [] });
  }
  if (req.method === 'POST' && !id) {
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 20e6) req.destroy(); });
    req.on('end', () => {
      let j;
      try { j = JSON.parse(body || '{}'); } catch { return send(res, 400, { ok: false, error: 'invalid_json' }); }
      if (!j.id || !j.title || !String(j.title).trim()) {
        return send(res, 400, { ok: false, error: 'invalid_payload' });
      }
      const now = new Date().toISOString();
      const existing = mem.projects.get(String(j.id));
      const p = {
        id: String(j.id),
        title: String(j.title).slice(0, 200),
        description: String(j.description || '').slice(0, 2000),
        style: String(j.style || 'روایی').slice(0, 50),
        topic: String(j.topic || '').slice(0, 300),
        audience: String(j.audience || '').slice(0, 300),
        minutes: j.minutes == null ? null : Number(j.minutes),
        created_at: (existing && existing.created_at) || j.created_at || now,
        updated_at: j.updated_at || now,
      };
      mem.projects.set(p.id, p);
      const scenes = (Array.isArray(j.scenes) ? j.scenes : []).slice(0, 200).map((s, i) => ({
        id: String((s && s.id) || 'sc' + i),
        title: String((s && s.title) || '').slice(0, 300),
        narration_text: String((s && s.text) || ''),
        notes: String((s && s.notes) || ''),
        position: Number.isFinite(Number(s && s.position)) ? Number(s.position) : i,
        status: 'draft',
      }));
      mem.scenes.set(p.id, scenes);
      return send(res, 201, { ok: true, project: p, scenes: scenes.length });
    });
    return;
  }
  if (req.method === 'DELETE' && id) {
    mem.projects.delete(id);
    mem.scenes.delete(id);
    return send(res, 200, { ok: true, id });
  }
  return send(res, 405, { ok: false, error: 'method_not_allowed' });
}

http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.startsWith('/api/')) return api(req, res, p);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(PORT, () => console.log(`avaa on http://localhost:${PORT}/index.html`));
