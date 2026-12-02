// db.js — لایه داده آوا: IndexedDB با نسخه‌گذاری و CRUD کامل
const DB_NAME = 'avaa-db';
const DB_VERSION = 1;

let _db = null;

function open() {
  if (_db) return Promise.resolve(_db);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = req.result;
      if (!db.objectStoreNames.contains('projects')) {
        const s = db.createObjectStore('projects', { keyPath: 'id' });
        s.createIndex('updatedAt', 'updatedAt');
      }
      if (!db.objectStoreNames.contains('scenes')) {
        const s = db.createObjectStore('scenes', { keyPath: 'id' });
        s.createIndex('projectId', 'projectId');
      }
      if (!db.objectStoreNames.contains('recordings')) {
        const s = db.createObjectStore('recordings', { keyPath: 'id' });
        s.createIndex('projectId', 'projectId');
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'key' });
      }
    };
    req.onsuccess = () => { _db = req.result; resolve(_db); };
    req.onerror = () => reject(req.error || new Error('IndexDB باز نشد'));
  });
}

function tx(store, mode = 'readonly') {
  return open().then(db => db.transaction(store, mode).objectStore(store));
}

function reqToPromise(req) {
  return new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
}

const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const DB = {
  uid,

  // ---------- پروژه‌ها ----------
  async addProject(data) {
    const now = Date.now();
    const p = {
      id: uid(),
      name: data.name || 'پروژه بی‌نام',
      desc: data.desc || '',
      topic: data.topic || '',
      style: data.style || 'روایی',
      audience: data.audience || 'مخاطب عمومی',
      minutes: data.minutes || 2,
      createdAt: now,
      updatedAt: now,
      aiEngine: data.aiEngine || 'offline',
    };
    await tx('projects', 'readwrite').then(s => s.add(p));
    return p;
  },

  async getProjects() {
    const all = await tx('projects').then(s => s.getAll()).then(reqToPromise);
    return all.sort((a, b) => b.updatedAt - a.updatedAt);
  },

  async getProject(id) {
    return tx('projects').then(s => s.get(id)).then(reqToPromise);
  },

  async putProject(p) {
    p.updatedAt = Date.now();
    await tx('projects', 'readwrite').then(s => s.put(p));
    return p;
  },

  async deleteProject(id) {
    // حذف آبشاری: صحنه‌ها و ضبط‌ها
    const scenes = await tx('scenes').then(s => s.index('projectId').getAll(id)).then(reqToPromise);
    const recs = await tx('recordings').then(s => s.index('projectId').getAll(id)).then(reqToPromise);
    const t = await open().then(db => db.transaction(['projects', 'scenes', 'recordings'], 'readwrite'));
    const sp = t.objectStore('projects'), ss = t.objectStore('scenes'), sr = t.objectStore('recordings');
    sp.delete(id);
    scenes.forEach(sc => ss.delete(sc.id));
    recs.forEach(rc => sr.delete(rc.id));
    return new Promise((res, rej) => { t.oncomplete = res; t.onerror = () => rej(t.error); });
  },

  // ---------- صحنه‌ها ----------
  async addScene(projectId, data) {
    const order = await tx('scenes')
      .then(s => s.index('projectId').getAll(projectId)).then(reqToPromise)
      .then(list => list.length);
    const sc = {
      id: uid(),
      projectId,
      order,
      title: data.title || `صحنه ${order + 1}`,
      text: data.text || '',
      notes: data.notes || '',
      createdAt: Date.now(),
    };
    await tx('scenes', 'readwrite').then(s => s.add(sc));
    return sc;
  },

  async getScenes(projectId) {
    const list = await tx('scenes')
      .then(s => s.index('projectId').getAll(projectId)).then(reqToPromise);
    return list.sort((a, b) => a.order - b.order);
  },

  async putScene(sc) {
    await tx('scenes', 'readwrite').then(s => s.put(sc));
    return sc;
  },

  async deleteScene(id) {
    await tx('scenes', 'readwrite').then(s => s.delete(id));
  },

  /** ترتیب دوباره بر اساس آرایه‌ی idها */
  async reorderScenes(projectId, orderedIds) {
    const list = await tx('scenes')
      .then(s => s.index('projectId').getAll(projectId)).then(reqToPromise);
    const t = await open().then(db => db.transaction('scenes', 'readwrite'));
    const st = t.objectStore('scenes');
    orderedIds.forEach((id, i) => {
      const sc = list.find(x => x.id === id);
      if (sc) { sc.order = i; st.put(sc); }
    });
    return new Promise((res, rej) => { t.oncomplete = res; t.onerror = () => rej(t.error); });
  },

  // ---------- ضبط‌های صوتی ----------
  async addRecording(projectId, sceneId, blob, duration) {
    const rec = {
      id: uid(),
      projectId,
      sceneId: sceneId || null,
      blob,
      duration: duration || 0,
      mime: blob.type || 'audio/webm',
      createdAt: Date.now(),
    };
    await tx('recordings', 'readwrite').then(s => s.add(rec));
    return rec;
  },

  async getRecordings(projectId) {
    const list = await tx('recordings')
      .then(s => s.index('projectId').getAll(projectId)).then(reqToPromise);
    return list.sort((a, b) => b.createdAt - a.createdAt);
  },

  async deleteRecording(id) {
    await tx('recordings', 'readwrite').then(s => s.delete(id));
  },

  // ---------- تنظیمات ----------
  async getSetting(key, fallback = null) {
    const v = await tx('settings').then(s => s.get(key)).then(reqToPromise);
    return v ? v.value : fallback;
  },

  async setSetting(key, value) {
    await tx('settings', 'readwrite').then(s => s.put({ key, value }));
    return value;
  },
};
