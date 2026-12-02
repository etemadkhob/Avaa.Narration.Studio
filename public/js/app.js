// app.js — آوا: روتینگ و اتصال همه‌ی ماژول‌ها (تک‌روتر hash-based)
import { DB } from './db.js';
import { AI } from './ai/engine.js';
import { WebLLMEngine } from './ai/webllm.js';
import { TTS, Recorder } from './tts.js';
import { Exporter } from './exporter.js';
import * as Cloud from './cloud.js';
import { el, toast, modal, closeModal, confirmBox, fa, fmtBytes, fmtDuration, fmtDate, wordCount, estimateSeconds, drawWave, splitSentences } from './ui.js';

const state = {
  project: null,
  scenes: [],
  recordings: [],
  draft: '',
  lastDraft: '',
  engineUsed: null,
  voicesReady: false,
  selectedSceneId: null,
  playing: false,
  recording: false,
};

const $ = sel => document.querySelector(sel);
const views = ['projects', 'writer', 'scenes', 'studio', 'export'];

// ---------- روتینگ ----------
function go(view) {
  if (!views.includes(view)) view = 'projects';
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === view));
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.dataset.view === view));
  const needsProject = view !== 'projects';
  $('#projectbar').classList.toggle('hidden', !needsProject || !state.project);
  location.hash = '#/' + view;
  render(view);
  $('#main').scrollTop = 0;
}

function render(view) {
  ({ projects: renderProjects, writer: renderWriter, scenes: renderScenes, studio: renderStudio, export: renderExport }[view] || renderProjects)();
}

document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => go(t.dataset.view)));
$('#brandHome').addEventListener('click', () => go('projects'));
$('#btnBackProjects').addEventListener('click', () => go('projects'));
window.addEventListener('hashchange', () => {
  const v = location.hash.replace('#/', '');
  if (!views.includes(v)) return;
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === v));
});

function setEngineBadge() {
  const b = $('#engineBadge');
  const s = WebLLMEngine.status;
  b.className = 'badge engine';
  if (AI.current === 'webllm') {
    if (s.loading) { b.classList.add('loading'); b.textContent = 'در حال بارگذاری مدل…'; }
    else if (s.ready) { b.classList.add('llm'); b.textContent = 'LLM مرورگر: ' + modelShort(s.modelId); }
    else { b.textContent = 'LLM مرورگر — مدل آماده نیست'; }
  } else {
    b.textContent = 'موتور محلی آوا';
  }
}
function modelShort(id) { return (id || '').replace('-q4f16_1-MLC', '').replace(/-Instruct$/, ''); }

function status(msg) { $('#statusLeft').textContent = msg; }

async function saveProject() {
  if (state.project) await DB.putProject(state.project);
}
function projStat() {
  const w = state.scenes.reduce((s, x) => s + wordCount(x.text), 0);
  $('#projName').textContent = state.project?.name || '—';
  $('#projStat').textContent = state.project ? `${fa(state.scenes.length)} صحنه · ${fa(w)} کلمه · ~${fmtDuration(estimateSeconds(state.scenes.map(s => s.text).join(' ')))}` : '—';
}

// ---------- نمای پروژه‌ها ----------
async function renderProjects() {
  const v = $('#view-projects');
  const projects = await DB.getProjects();
  const head = el('div', { class: 'page-head' }, [
    el('div', {}, [
      el('h1', {}, 'پروژه‌های نریشن'),
      el('p', {}, 'هر پروژه یک اثر نریشن است: اسکریپت، صحنه‌ها، صدا و خروجی.'),
    ]),
    el('div', { class: 'row wrap' }, [
      el('button', { class: 'btn ghost big cloud-pull', onclick: () => openCloudModal() }, 'دریافت از ابر'),
      el('button', { class: 'btn primary big', onclick: () => openProjectModal() }, '+ پروژه جدید'),
    ]),
  ]);
  const box = el('div', { class: 'grid projects' });
  if (!projects.length) {
    v.replaceChildren(head, el('div', { class: 'empty' }, [
      el('div', { class: 'big' }, '🎙'),
      el('div', {}, 'هنوز پروژه‌ای ندارید. اولین نریشن‌تان را بسازید — همه‌چیز محلی و بدون کلید API است.'),
      el('button', { class: 'btn primary', onclick: () => openProjectModal() }, 'ساخت اولین پروژه'),
    ]));
    return;
  }
  for (const p of projects) {
    const scenes = await DB.getScenes(p.id);
    const words = scenes.reduce((s, x) => s + wordCount(x.text), 0);
    const card = el('div', { class: 'proj-card' }, [
      el('canvas', { class: 'mini-wave' }),
      el('div', { class: 'p-title', onclick: () => openProject(p.id) }, p.name),
      el('div', { class: 'p-desc' }, p.desc || p.topic || 'بدون توضیح'),
      el('div', { class: 'row wrap' }, [
        el('span', { class: 'style-chip' }, p.style),
        el('span', { class: 'muted' }, `${fa(scenes.length)} صحنه · ${fa(words)} کلمه`),
      ]),
      el('div', { class: 'p-foot' }, [
        el('span', {}, fmtDate(p.updatedAt)),
        el('button', { class: 'btn sm ghost cloud-save', onclick: () => cloudPush(p) }, 'ذخیرهٔ ابری'),
        el('button', { class: 'btn sm ghost', style: { marginInlineStart: 'auto' }, onclick: () => openProject(p.id) }, 'ادامه کار'),
      ]),
      el('button', { class: 'del', title: 'حذف پروژه', onclick: async (e) => {
        e.stopPropagation();
        if (await confirmBox('حذف پروژه', `«${p.name}» با همه‌ی صحنه‌ها و ضبط‌ها حذف می‌شود. مطمئنید؟`)) {
          await DB.deleteProject(p.id);
          toast('پروژه حذف شد', 'ok');
          renderProjects();
        }
      } }, '✕'),
    ]);
    box.appendChild(card);
    requestAnimationFrame(() => drawWave(card.querySelector('canvas'), p.name + p.id));
  }
  v.replaceChildren(head, box);
}

function openProjectModal(existing = null) {
  let selStyle = existing?.style || 'روایی';
  const styles = ['روایی', 'آموزشی', 'تبلیغی', 'مستند', 'اخبار'];
  const body = el('div', {}, [
    field('نام پروژه', inp(existing?.name || '', 'مثلاً: معرفی محصول ابر آوا')),
    field('موضوع نریشن', inp(existing?.topic || '', 'درباره‌ی چه چیزی حرف می‌زنیم؟'), true),
    field('توضیح کوتاه', inp(existing?.desc || '', 'اختیاری')),
    el('div', { class: 'field' }, [
      el('label', {}, 'سبک روایت'),
      (() => {
        const seg = el('div', { class: 'seg' });
        styles.forEach(s => {
          const b = el('button', { type: 'button', class: s === selStyle ? 'sel' : '', onclick: (e) => {
            selStyle = s;
            seg.querySelectorAll('button').forEach(x => x.classList.remove('sel'));
            e.currentTarget.classList.add('sel');
          } }, s);
          seg.appendChild(b);
        });
        return seg;
      })(),
    ]),
    el('div', { class: 'row' }, [
      el('div', { style: { flex: '1' } }, field('مخاطب', inp(existing?.audience || 'مخاطب عمومی', ''))),
      el('div', { style: { width: '120px' } }, (() => {
        const f = field('مدت (دقیقه)', el('input', { type: 'number', min: '0.5', max: '15', step: '0.5', value: existing?.minutes || 2 }));
        return f;
      })()),
    ]),
  ]);
  const [iName] = body.querySelectorAll('input');
  const iTopic = body.querySelectorAll('input')[1];
  const iDesc = body.querySelectorAll('input')[2];
  const iAud = body.querySelectorAll('input')[3];
  const iMin = body.querySelector('input[type=number]');
  const btnOk = el('button', { class: 'btn primary', onclick: async () => {
    if (!iName.value.trim()) { toast('نام پروژه لازم است', 'warn'); iName.focus(); return; }
    const data = { name: iName.value.trim(), topic: iTopic.value.trim(), desc: iDesc.value.trim(), style: selStyle, audience: iAud.value.trim() || 'مخاطب عمومی', minutes: Number(iMin.value) || 2 };
    let p;
    if (existing) { Object.assign(existing, data); p = await DB.putProject(existing); }
    else p = await DB.addProject(data);
    closeModal();
    await loadProject(p.id);
    go('writer');
    toast(existing ? 'پروژه به‌روز شد' : 'پروژه ساخته شد — حالا اسکریپت بنویسید', 'ok');
  } }, existing ? 'ذخیره' : 'ساخت پروژه');
  modal({
    title: existing ? 'ویرایش پروژه' : 'پروژه‌ی جدید',
    sub: 'این مشخصات برای مولد اسکریپت استفاده می‌شود.',
    body, actions: [el('button', { class: 'btn ghost', onclick: closeModal }, 'انصراف'), btnOk],
  });
  iName.focus();
}
const inp = (val, ph) => el('input', { type: 'text', value: val || '', placeholder: ph || '' });
function field(label, ctrl, req = false) {
  return el('div', { class: 'field' }, [el('label', {}, [label + ' ', req ? el('span', { class: 'req' }, '*') : null]), ctrl]);
}

// ---------- همگام‌سازی ابری (اختیاری؛ متن‌ها روی Turso) ----------
async function cloudPush(p) {
  try {
    const scenes = await DB.getScenes(p.id);
    const r = await Cloud.pushProject(p, scenes);
    toast(`«${r.project.title}» روی ابر ذخیره شد (${fa(r.scenes)} صحنه)`, 'ok');
  } catch (e) {
    if (e.status === 401) toast('کلید همگام‌سازی لازم است — از «تنظیمات» واردش کنید', 'warn');
    else toast('ذخیرهٔ ابری ناموفق: ' + e.message, 'err');
  }
}

async function cloudRestore(id, onDone) {
  try {
    const r = await Cloud.pullProject(id);
    toast(`«${r.project.name}» بازیابی شد (${fa(r.scenes)} صحنه)`, 'ok');
    if (onDone) onDone();
  } catch (e) {
    toast('بازیابی ناموفق: ' + (e.status === 401 ? 'کلید همگام‌سازی نادرست است' : e.message), 'err');
  }
}

async function openCloudModal() {
  const list = el('div', {}, [el('div', { class: 'hint' }, 'در حال دریافت فهرست ابر…')]);
  modal({
    title: 'پروژه‌های روی ابر (Turso)',
    sub: 'بازیابی متن پروژه‌ها روی این دستگاه؛ ضبط‌های صوتی فقط محلی می‌مانند.',
    body: list,
    actions: [el('button', { class: 'btn primary', onclick: closeModal }, 'بستن')],
  });
  let j;
  try {
    j = await Cloud.listProjects();
  } catch (e) {
    list.replaceChildren(el('div', { class: 'warn-box' }, e.status === 401
      ? 'کلید همگام‌سازی لازم است — از «تنظیمات» واردش کنید.'
      : 'دریافت فهرست ناموفق: ' + e.message));
    return;
  }
  if (!j.projects.length) {
    list.replaceChildren(el('div', { class: 'hint' }, 'روی ابر هنوز پروژه‌ای نیست — با دکمهٔ «ذخیرهٔ ابری» روی هر پروژه شروع کنید.'));
    return;
  }
  const row = (cp) => el('div', { class: 'card tight cloud-row', style: { marginBottom: '10px' } }, [
    el('div', { class: 'row wrap' }, [
      el('strong', {}, cp.title),
      el('span', { class: 'style-chip' }, cp.style || '—'),
      el('span', { class: 'muted' }, `${fa(cp.scene_count || 0)} صحنه · ${fmtDate(cp.updated_at ? new Date(cp.updated_at).getTime() : Date.now())}`),
    ]),
    el('div', { class: 'row wrap', style: { marginTop: '8px' } }, [
      el('button', { class: 'btn sm primary cloud-restore', onclick: async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true;
        await cloudRestore(cp.id, renderProjects);
        btn.disabled = false;
      } }, 'بازیابی'),
      el('button', { class: 'btn sm danger cloud-delete', onclick: async (e) => {
        const btn = e.currentTarget;
        if (!(await confirmBox('حذف از ابر', `«${cp.title}» از پایگاه‌دادهٔ ابر حذف می‌شود (نسخهٔ محلی می‌ماند).`))) return;
        btn.disabled = true;
        try {
          await Cloud.deleteProject(cp.id);
          toast('از ابر حذف شد', 'ok');
          openCloudModal(); // باز-render فهرست
        } catch (err) {
          toast('حذف ناموفق: ' + (err.status === 401 ? 'کلید همگام‌سازی نادرست است' : err.message), 'err');
          btn.disabled = false;
        }
      } }, 'حذف از ابر'),
    ]),
  ]);
  list.replaceChildren(...j.projects.map(row));
}

async function openProject(id) {
  await loadProject(id);
  go('writer');
}

async function loadProject(id) {
  state.project = await DB.getProject(id);
  state.scenes = await DB.getScenes(id);
  state.recordings = await DB.getRecordings(id);
  state.selectedSceneId = state.scenes[0]?.id || null;
  projStat();
  await DB.setSetting('lastProject', id);
}

// ---------- نمای متن‌نویس AI ----------
function renderWriter() {
  const v = $('#view-writer');
  if (!state.project) { v.replaceChildren(noProject()); return; }
  const p = state.project;

  // --- ستون راست: تنظیمات موتور و پارامترها ---
  const engineCards = el('div', {});
  buildEngineCards(engineCards);

  const iTopic = el('input', { type: 'text', value: p.topic || '', placeholder: 'موضوع نریشن' });
  const iAud = el('input', { type: 'text', value: p.audience || 'مخاطب عمومی', placeholder: 'مخاطب' });
  const iMin = el('input', { type: 'number', min: '0.5', max: '15', step: '0.5', value: p.minutes || 2 });
  const iKw = el('input', { type: 'text', value: '', placeholder: 'مثلاً: هوش مصنوعی، صدای فارسی' });
  let selTone = 'طبیعی و صمیمی';
  const toneSeg = seg(['طبیعی و صمیمی', 'رسمی', 'پرانرژی', 'آرام و مستند'], v2 => selTone = v2, selTone);

  const btnGen = el('button', { class: 'btn primary big', id: 'btnGenerate', onclick: onGenerate }, 'تولید اسکریپت');
  const btnIdeas = el('button', { class: 'btn', onclick: onIdeas }, 'رئوس پیشنهادی');
  const prog = el('div', { class: 'progress hidden' }, [el('div', { style: { width: '0%' } })]);
  const progTxt = el('div', { class: 'hint hidden' });

  const left = el('div', { class: 'card' }, [
    el('h2', {}, 'موتور هوش مصنوعی', el('span', { class: 'tag' }, 'هر دو بدون کلید API')),
    engineCards,
    el('h2', { style: { marginTop: '16px' } }, 'پارامترهای اسکریپت'),
    field('موضوع', iTopic, true),
    el('div', { class: 'row' }, [
      el('div', { style: { flex: '1' } }, field('مخاطب', iAud)),
      el('div', { style: { width: '110px' } }, field('مدت (دقیقه)', iMin)),
    ]),
    field('کلیدواژه‌ها (اختیاری)', iKw),
    el('div', { class: 'field' }, [el('label', {}, 'لحن'), toneSeg]),
    el('div', { class: 'ai-actions' }, [btnGen, btnIdeas]),
    prog, progTxt,
  ]);

  // --- ستون چپ: پیش‌نویس + بهبود ---
  const draft = el('textarea', { id: 'draftArea', rows: '16', placeholder: 'خروجی تولید اینجا ظاهر می‌شود؛ یا متن خودتان را بنویسید و با ابزارهای پایین بهبود دهید…' });
  draft.addEventListener('input', () => { state.draft = draft.value; updateDraftMeta(); });
  const meta = el('div', { class: 'draft-meta' });
  const changeBox = el('div', { class: 'changes hidden' });
  const ideasBox = el('div', { class: 'card tight hidden', style: { marginTop: '12px', fontSize: '13px' } });

  let selMode = 'clean';
  const modeSeg = seg([
    ['clean', 'پاک‌سازی'], ['literary', 'ادبی‌تر'], ['simple', 'ساده‌تر'], ['promo', 'تبلیغی‌تر'], ['shorten', 'خلاصه'],
  ], v2 => selMode = v2, 'clean');
  const btnUndo = el('button', { class: 'btn ghost', id: 'btnUndo', disabled: true, onclick: () => {
    if (!state.lastDraft) return;
    draft.value = state.lastDraft; state.draft = state.lastDraft; updateDraftMeta(); toast('بازگردانی شد', 'ok');
  } }, 'بازگردانی');
  const btnImprove = el('button', { class: 'btn ok', id: 'btnImprove', onclick: async () => {
    if (!draft.value.trim()) { toast('متن خالی است', 'warn'); return; }
    btnImprove.disabled = true; status('در حال بهبود متن…');
    try {
      const r = await AI.improve(draft.value, selMode, { topic: state.project.topic });
      state.lastDraft = draft.value;
      draft.value = r.text; state.draft = r.text;
      btnUndo.disabled = false;
      updateDraftMeta();
      changeBox.replaceChildren(el('h2', {}, `گزارش ویرایش — ${fa(r.stats.total)} مورد`), ...(r.changes.slice(0, 12).map((c, i) =>
        el('div', { class: 'change-item' }, [el('span', { class: 'c-num' }, fa(i + 1)), el('span', {}, [c.rule + ': ', el('del', {}, c.before), ' → ', el('ins', {}, c.after)])])
      )), el('div', { class: 'hint' }, `کلمات: ${fa(r.stats.wordsBefore)} → ${fa(r.stats.wordsAfter)}`));
      changeBox.classList.remove('hidden');
      status('متن بهبود یافت');
    } catch (e) { toast('خطا در بهبود متن: ' + e.message, 'err'); }
    btnImprove.disabled = false;
  } }, 'اعمال بهبود');

  const btnToScenes = el('button', { class: 'btn primary', id: 'btnToScenes', onclick: async () => {
    const text = draft.value.trim();
    if (!text) { toast('پیش‌نویس خالی است', 'warn'); return; }
    const paras = text.split(/\n{2,}/).map(x => x.trim()).filter(Boolean);
    for (const [i, para] of paras.entries()) {
      const first = para.split(/(?<=[.؟!…])\s+/)[0] || ('صحنه ' + (i + 1));
      await DB.addScene(state.project.id, { title: first.split(/\s+/).slice(0, 6).join(' '), text: para });
    }
    await loadProject(state.project.id);
    toast(`${fa(paras.length)} صحنه افزوده شد`, 'ok');
    go('scenes');
  } }, 'افزودن به صحنه‌ها');
  const btnFromScenes = el('button', { class: 'btn ghost', onclick: () => {
    if (!state.scenes.length) { toast('صحنه‌ای وجود ندارد', 'warn'); return; }
    draft.value = state.scenes.map(s => s.text).join('\n\n');
    state.draft = draft.value; updateDraftMeta(); toast('متن صحنه‌ها بارگذاری شد', 'ok');
  } }, 'از صحنه‌ها بیار');

  const right = el('div', { class: 'card' }, [
    el('div', { class: 'page-head', style: { marginBottom: '10px' } }, [
      el('h2', { style: { margin: 0 } }, 'پیش‌نویس اسکریپت'),
      el('div', { class: 'row' }, [btnUndo, btnFromScenes]),
    ]),
    el('div', { class: 'draft-area' }, [draft]),
    meta,
    changeBox,
    ideasBox,
    el('div', { class: 'ai-actions' }, [btnImprove, btnToScenes]),
  ]);

  v.replaceChildren(el('div', { class: 'writer-layout' }, [left, right]));

  draft.value = state.draft || '';
  updateDraftMeta();

  function updateDraftMeta() {
    const w = wordCount(draft.value);
    meta.replaceChildren(
      el('span', {}, ['کلمه: ', el('b', {}, fa(w))]),
      el('span', {}, ['مدت تخمینی: ', el('b', {}, fmtDuration(estimateSeconds(draft.value)))]),
      state.engineUsed ? el('span', {}, ['موتور: ', el('b', {}, state.engineUsed === 'webllm' ? 'LLM مرورگر' : 'محلی آوا')]) : null,
    );
  }

  async function onGenerate() {
    const topic = iTopic.value.trim();
    if (!topic) { toast('موضوع را بنویسید', 'warn'); iTopic.focus(); return; }
    state.project.topic = topic; state.project.audience = iAud.value.trim(); state.project.minutes = Number(iMin.value) || 2;
    await saveProject();
    btnGen.disabled = true; prog.classList.remove('hidden'); progTxt.classList.remove('hidden');
    const setProg = (txt, pct) => { prog.firstElementChild.style.width = pct + '%'; progTxt.textContent = txt; };
    try {
      if (AI.current === 'webllm' && !WebLLMEngine.status.ready) {
        toast('مدل LLM آماده نیست؛ با موتور محلی آوا تولید می‌کنیم', 'warn');
        AI.setEngine('offline'); setEngineBadge(); buildEngineCards(engineCards);
      }
      setProg(AI.current === 'webllm' ? 'مدل در حال فکر کردن…' : 'در حال ساخت اسکریپت…', 30);
      const r = await AI.generate({
        topic, style: state.project.style, audience: state.project.audience,
        minutes: state.project.minutes, keywords: iKw.value, tone: selTone,
      });
      state.lastDraft = draft.value || '';
      draft.value = r.text; state.draft = r.text;
      state.engineUsed = r.engine;
      btnUndo.disabled = false;
      updateDraftMeta();
      changeBox.classList.add('hidden');
      setProg('آماده', 100);
      status(`اسکریپت ساخته شد (${fa(r.words)} کلمه)`);
    } catch (e) {
      setProg('خطا — بازگشت به موتور محلی', 0);
      toast('موتور انتخابی خطا داد: ' + e.message, 'err');
      AI.setEngine('offline'); setEngineBadge(); buildEngineCards(engineCards);
      const r = OfflineFallback();
      state.lastDraft = draft.value || '';
      draft.value = r.text; state.draft = r.text; state.engineUsed = 'offline';
      updateDraftMeta();
    }
    btnGen.disabled = false;
    function OfflineFallback() {
      return AI.engines.offline.generate({ topic, style: state.project.style, audience: state.project.audience, minutes: state.project.minutes, keywords: iKw.value });
    }
  }

  async function onIdeas() {
    if (!iTopic.value.trim()) { toast('موضوع را بنویسید', 'warn'); return; }
    ideasBox.classList.remove('hidden');
    ideasBox.textContent = 'در حال ساخت رئوس…';
    try {
      const r = await AI.ideas(iTopic.value.trim());
      ideasBox.replaceChildren(el('h2', {}, 'رئوس پیشنهادی'), el('div', { style: { whiteSpace: 'pre-line' } }, r.text));
    } catch (e) { ideasBox.replaceChildren(el('div', { class: 'err-box' }, 'خطا: ' + e.message)); }
  }
}

function buildEngineCards(host) {
  host.replaceChildren();
  const cur = AI.current;
  const llmOk = WebLLMEngine.available();
  const llmReady = WebLLMEngine.status.ready;
  const cOff = el('div', { class: 'engine-card' + (cur === 'offline' ? ' sel' : ''), onclick: () => {
    AI.setEngine('offline'); setEngineBadge(); buildEngineCards(host); toast('موتور محلی آوا فعال است', 'ok');
  } }, [
    el('div', { class: 'e-head' }, [
      el('span', { class: 'e-name' }, 'موتور محلی آوا'),
      el('span', { class: 'e-badge ok' }, 'فوری · آفلاین'),
    ]),
    el('div', { class: 'e-desc' }, 'ژنراتور بلاغی فارسی + ویرایشگر قاعده‌محور. بدون شبکه، بدون دانلود، پاسخ در لحظه.'),
  ]);
  const cLlm = el('div', { class: 'engine-card' + (cur === 'webllm' ? ' sel' : '') + (llmOk ? '' : ' off'), onclick: async () => {
    if (!llmOk) { toast('مرورگر شما WebGPU ندارد؛ موتور محلی همچنان در دسترس است', 'warn'); return; }
    if (!llmReady) { openSettings(); toast('ابتدا مدل را از تنظیمات بارگذاری کنید', 'warn'); return; }
    AI.setEngine('webllm'); setEngineBadge(); buildEngineCards(host); toast('LLM مرورگر فعال شد', 'ok');
  } }, [
    el('div', { class: 'e-head' }, [
      el('span', { class: 'e-name' }, 'LLM درون‌مرورگر'),
      el('span', { class: 'e-badge ' + (llmOk ? (llmReady ? 'ok' : '') : 'off') }, llmOk ? (llmReady ? 'مدل آماده' : 'نیاز به بارگذاری مدل') : 'بدون WebGPU'),
    ]),
    el('div', { class: 'e-desc' }, 'مدل زبانی واقعی (Qwen/Llama) که کاملاً روی کارت گرافیک مرورگر شما اجرا می‌شود — بدون کلید API؛ دانلود مدل یک‌بار است.'),
  ]);
  host.append(cOff, cLlm);
}

function seg(options, onChange, initial) {
  const box = el('div', { class: 'seg' });
  options.forEach(opt => {
    const label = typeof opt === 'string' ? opt : opt[1];
    const val = typeof opt === 'string' ? opt : opt[0];
    const b = el('button', { type: 'button', class: val === initial ? 'sel' : '', onclick: (e) => {
      box.querySelectorAll('button').forEach(x => x.classList.remove('sel'));
      e.currentTarget.classList.add('sel');
      onChange(val);
    } }, label);
    box.appendChild(b);
  });
  return box;
}

function noProject() {
  return el('div', { class: 'empty' }, [
    el('div', { class: 'big' }, '📁'),
    el('div', {}, 'پروژه‌ای انتخاب نشده است. از «پروژه‌ها» یکی را باز کنید یا بسازید.'),
    el('button', { class: 'btn primary', onclick: () => go('projects') }, 'رفتن به پروژه‌ها'),
  ]);
}

// ---------- نمای صحنه‌ها ----------
async function renderScenes() {
  const v = $('#view-scenes');
  if (!state.project) { v.replaceChildren(noProject()); return; }
  state.scenes = await DB.getScenes(state.project.id);
  const head = el('div', { class: 'page-head' }, [
    el('div', {}, [
      el('h1', {}, 'صحنه‌ها'),
      el('p', {}, 'هر پاراگراف یک صحنه است؛ ترتیب را با فلش‌ها تغییر دهید.'),
    ]),
    el('button', { class: 'btn', onclick: () => openProjectModal(state.project) }, 'ویرایش مشخصات'),
  ]);
  const list = el('div', { class: 'scene-list' });
  if (!state.scenes.length) {
    list.appendChild(el('div', { class: 'empty' }, [
      el('div', { class: 'big' }, '🎬'),
      el('div', {}, 'صحنه‌ای ندارید. از «متن‌نویس AI» اسکریپت بسازید و «افزودن به صحنه‌ها» را بزنید، یا صحنه‌ی دستی اضافه کنید.'),
    ]));
  }
  state.scenes.forEach((sc, idx) => {
    const ta = el('textarea', { rows: '4' });
    ta.value = sc.text;
    ta.addEventListener('input', async () => { sc.text = ta.value; await DB.putScene(sc); projStat(); });
    const card = el('div', { class: 'scene-card' }, [
      el('div', { class: 's-head' }, [
        el('span', { class: 's-idx' }, fa(idx + 1)),
        el('input', { type: 'text', value: sc.title, style: { flex: '1', background: 'transparent', border: 'none', fontWeight: '700', fontSize: '14px' }, onchange: async (e) => { sc.title = e.target.value; await DB.putScene(sc); } }),
        el('div', { class: 's-tools' }, [
          el('button', { title: 'جابه‌جایی بالا', onclick: () => moveScene(idx, -1) }, '↑'),
          el('button', { title: 'جابه‌جایی پایین', onclick: () => moveScene(idx, +1) }, '↓'),
          el('button', { title: 'پیش‌نمایش صدا', onclick: () => { TTS.speakOnce(sc.text.slice(0, 160), voiceOpts()); } }, '🔊'),
          el('button', { title: 'حذف صحنه', onclick: async () => {
            if (await confirmBox('حذف صحنه', `«${sc.title}» حذف شود؟`)) {
              await DB.deleteScene(sc.id);
              await loadProject(state.project.id);
              renderScenes(); projStat();
            }
          } }, '✕'),
        ]),
      ]),
      ta,
      el('div', { class: 's-foot' }, [
        el('span', {}, fa(wordCount(sc.text)) + ' کلمه'),
        el('span', {}, '~' + fmtDuration(estimateSeconds(sc.text))),
        sc.notes ? el('span', {}, 'یادداشت: ' + sc.notes) : null,
      ]),
    ]);
    list.appendChild(card);
  });
  const add = el('button', { class: 'scene-add', onclick: async () => {
    await DB.addScene(state.project.id, { title: 'صحنه‌ی جدید', text: '' });
    await loadProject(state.project.id);
    renderScenes(); projStat();
  } }, '+ افزودن صحنه‌ی دستی');
  v.replaceChildren(head, list, add);

  async function moveScene(idx, dir) {
    const ids = state.scenes.map(s => s.id);
    const j = idx + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[idx], ids[j]] = [ids[j], ids[idx]];
    await DB.reorderScenes(state.project.id, ids);
    await loadProject(state.project.id);
    renderScenes();
  }
}

// ---------- نمای استودیوی صدا ----------
function voiceOpts() {
  const voiceSel = $('#voiceSelect');
  const voice = voiceSel ? TTS.voices[Number(voiceSel.value)] : TTS.defaultVoice();
  return {
    voice,
    rate: Number($('#rateRange')?.value || 1),
    pitch: Number($('#pitchRange')?.value || 1),
    volume: Number($('#volRange')?.value || 1),
  };
}

async function renderStudio() {
  const v = $('#view-studio');
  if (!state.project) { v.replaceChildren(noProject()); return; }
  state.recordings = await DB.getRecordings(state.project.id);
  state.scenes = await DB.getScenes(state.project.id);
  TTS.init();

  // ستون راست: صدای مرورگر
  const voiceSel = el('select', { id: 'voiceSelect' });
  const fillVoices = () => {
    voiceSel.replaceChildren();
    if (!TTS.voices.length) {
      voiceSel.appendChild(el('option', {}, 'صدایی یافت نشد'));
      return false;
    }
    TTS.voices.forEach((vo, i) => {
      const fa = vo.lang?.toLowerCase().startsWith('fa');
      voiceSel.appendChild(el('option', { value: String(i) }, `${fa ? '★ ' : ''}${vo.name} — ${vo.lang}${vo.localService ? ' (محلی)' : ''}`));
    });
    const defIdx = TTS.voices.findIndex(x => x.lang?.toLowerCase().startsWith('fa'));
    voiceSel.value = String(defIdx >= 0 ? defIdx : 0);
    return true;
  };
  const hasVoices = fillVoices();
  const voiceNote = hasVoices
    ? el('div', { class: 'hint' }, 'صدای ★ فارسی است. صداهای عصبی Edge (Microsoft … Online Natural) کیفیت بالاتری دارند.')
    : el('div', { class: 'warn-box', id: 'voiceWarn' }, 'این مرورگر صدایی برای خوانش نداد. Chrome یا Edge را امتحان کنید؛ در ویندوز صدای «Microsoft Dariush/Dilara Online» عصبی و فارسی است.');

  const rateRange = slider('سرعت', 0.6, 1.5, 0.05, 1, 'rateRange');
  const pitchRange = slider('گام', 0.6, 1.4, 0.05, 1, 'pitchRange');
  const volRange = slider('بلندی', 0.1, 1, 0.05, 1, 'volRange');

  const sceneSel = el('select', { id: 'sceneSel', onchange: () => { state.selectedSceneId = sceneSel.value; renderTeleprompter(); } });
  state.scenes.forEach(s => sceneSel.appendChild(el('option', { value: s.id }, s.title)));
  if (state.selectedSceneId) sceneSel.value = state.selectedSceneId;
  if (!state.selectedSceneId && state.scenes[0]) { state.selectedSceneId = state.scenes[0].id; }

  const tele = el('div', { class: 'teleprompter', id: 'teleprompter' });
  const wave = el('canvas', { class: 'vu' });

  const btnPlay = el('button', { class: 'btn primary', id: 'btnPlay', onclick: () => {
    if (!TTS.supported()) { toast('مرورگر از خوانش صوتی پشتیبانی نمی‌کند', 'err'); return; }
    if (!TTS.voices.length) { toast('صدایی برای خوانش یافت نشد — از Chrome/Edge استفاده کنید', 'warn'); return; }
    const sc = currentScene();
    if (!sc?.text?.trim()) { toast('صحنه‌ی خالی', 'warn'); return; }
    const lines = splitSentences(sc.text);
    TTS.speakLines(lines, voiceOpts(), {
      onLine: (i) => markLine(i),
      onEnd: () => { status('خوانش پایان یافت'); },
    });
    status('در حال خوانش…');
  } }, '▶ پخش TTS');
  const btnStop = el('button', { class: 'btn danger', onclick: () => { TTS.stop(); markLine(-1); status('متوقف شد'); } }, '■ توقف');

  function markLine(i) {
    tele.querySelectorAll('.t-line').forEach((n, k) => n.classList.toggle('current', k === i));
    const cur = tele.querySelectorAll('.t-line')[i];
    cur?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function renderTeleprompter() {
    const sc = currentScene();
    const lines = splitSentences(sc?.text || '');
    tele.replaceChildren(...(lines.length ? lines.map(l => el('div', { class: 't-line' }, l)) : [el('div', { class: 'muted' }, 'صحنه‌ی خالی')]));
    requestAnimationFrame(() => drawWave(wave, sc?.id || ''));
  }
  function currentScene() { return state.scenes.find(s => s.id === state.selectedSceneId) || state.scenes[0]; }
  renderTeleprompter();

  // ستون چپ: ضبط تله‌پرومپت
  const btnRec = el('button', { class: 'btn danger big', id: 'btnRec', onclick: toggleRec }, '● شروع ضبط');
  const recHint = el('div', { class: 'hint' }, 'با تله‌پرومپت متن را با صدای خودتان بخوانید؛ ضبط محلی ذخیره می‌شود و خروجی WAV می‌گیرید.');
  const recList = el('div', { class: 'rec-list', id: 'recList' });

  const left = el('div', { class: 'card' }, [
    el('h2', {}, 'ضبط صدای شما', el('span', { class: 'tag' }, 'میکروفون · محلی')),
    field('صحنه', sceneSel),
    recHint,
    el('div', { class: 'transport' }, [btnRec]),
    el('h2', { style: { marginTop: '16px' } }, 'ضبط‌های این پروژه'),
    recList,
  ]);
  renderRecList();

  const right = el('div', { class: 'card' }, [
    el('h2', {}, 'صدای مرورگر (TTS بدون کلید)'),
    voiceSel,
    voiceNote,
    el('div', { style: { marginTop: '12px' } }, rateRange, pitchRange, volRange),
    el('div', { style: { marginTop: '10px' } }, wave),
    field('صحنه برای تله‌پرومپت', sceneSelClone()),
    tele,
    el('div', { class: 'transport' }, [btnPlay, btnStop]),
  ]);
  // دو نسخه از select نمی‌شود داشت؛ select را به ستون راست منتقل و در چپ یک دکمه‌ی شمارنده
  v.replaceChildren(el('div', { class: 'studio-layout' }, [left, right]));

  function sceneSelClone() {
    const w = el('div', { class: 'hint' }, `صحنه‌ی فعلی: «${currentScene()?.title || '—'}» — از پنل سمت راست انتخاب کنید`);
    return w;
  }

  async function toggleRec() {
    if (!state.recording) {
      try {
        await Recorder.start();
        state.recording = true;
        btnRec.textContent = '■ پایان ضبط و ذخیره';
        btnRec.classList.remove('danger'); btnRec.classList.add('primary');
        status('در حال ضبط… تله‌پرومپت را بخوانید');
      } catch (e) {
        toast('ضبط شروع نشد: ' + (e.message || 'اجازه‌ی میکروفون داده نشد'), 'err');
      }
    } else {
      const r = await Recorder.stop();
      state.recording = false;
      btnRec.textContent = '● شروع ضبط';
      btnRec.classList.add('danger'); btnRec.classList.remove('primary');
      if (r && r.blob.size) {
        const rec = await DB.addRecording(state.project.id, state.selectedSceneId, r.blob, r.duration);
        state.recordings = await DB.getRecordings(state.project.id);
        renderRecList();
        toast(`ضبط ذخیره شد (${fmtDuration(r.duration)})`, 'ok');
      } else toast('صدایی ضبط نشد', 'warn');
      status('آماده');
    }
  }

  function renderRecList() {
    recList.replaceChildren();
    if (!state.recordings.length) {
      recList.appendChild(el('div', { class: 'muted', style: { fontSize: '12.5px' } }, 'هنوز ضبطی نیست.'));
      return;
    }
    for (const rec of state.recordings) {
      const url = URL.createObjectURL(rec.blob);
      const sc = state.scenes.find(s => s.id === rec.sceneId);
      const item = el('div', { class: 'rec-item' }, [
        el('span', { style: { minWidth: '110px' } }, (sc?.title || 'بدون صحنه').slice(0, 14)),
        el('audio', { controls: true, src: url }),
        el('button', { class: 'btn sm', title: 'دانلود WAV', onclick: async () => {
          try { await Exporter.downloadWav(rec.blob, (sc?.title || 'rec')); toast('WAV آماده شد', 'ok'); }
          catch (e) { Exporter.audio(rec.blob, (sc?.title || 'rec')); toast('تبدیل WAV ممکن نشد؛ نسخه‌ی اصلی دانلود شد', 'warn'); }
        } }, 'WAV'),
        el('button', { class: 'btn sm danger', onclick: async () => {
          await DB.deleteRecording(rec.id);
          state.recordings = await DB.getRecordings(state.project.id);
          renderRecList();
        } }, '✕'),
      ]);
      recList.appendChild(item);
    }
  }
}

function slider(label, min, max, step, val, id) {
  const out = el('span', { class: 'val num' }, fa(val.toFixed(2)));
  const r = el('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(val), id });
  r.addEventListener('input', () => out.textContent = fa(Number(r.value).toFixed(2)));
  return el('div', { class: 'slider-row' }, [el('label', {}, label), r, out]);
}

// ---------- نمای خروجی ----------
function renderExport() {
  const v = $('#view-export');
  if (!state.project) { v.replaceChildren(noProject()); return; }
  const p = state.project;
  const cards = [
    ['📝', 'متن (TXT)', 'اسکریپت کامل با عنوان صحنه‌ها — مناسب زیرنویس و ویرایش.', () => Exporter.txt(p, state.scenes)],
    ['📄', 'مارک‌داون (MD)', 'سند ساخت‌یافته برای گیت‌هاب و مستندسازی.', () => Exporter.md(p, state.scenes)],
    ['🗣', 'SSML', 'زبان نشانه‌گذاری گفتار برای موتورهای TTS سازگار.', () => Exporter.ssml(p, state.scenes)],
    ['💾', 'پروژه (JSON)', 'پشتیبان کامل: مشخصات، صحنه‌ها و اطلاعات ضبط‌ها.', () => Exporter.json(p, state.scenes, state.recordings.map(r => ({ sceneId: r.sceneId, duration: r.duration, createdAt: r.createdAt })))],
    ['🎧', 'صوت کامل (WAV)', 'ادغام همه‌ی ضبط‌های تله‌پرومپت به ترتیب صحنه‌ها در یک فایل WAV.', exportFullWav],
  ];
  const grid = el('div', { class: 'export-grid' });
  for (const [icon, title, desc, fn] of cards) {
    grid.appendChild(el('div', { class: 'export-card' }, [
      el('div', { class: 'x-icon' }, icon),
      el('h3', {}, title),
      el('p', {}, desc),
      el('button', { class: 'btn primary', onclick: fn }, 'دریافت خروجی'),
    ]));
  }
  v.replaceChildren(el('div', { class: 'page-head' }, [
    el('div', {}, [
      el('h1', {}, 'خروجی‌ها'),
      el('p', {}, `پروژه «${p.name}» — ${fa(state.scenes.length)} صحنه · ${fa(state.recordings.length)} ضبط`),
    ]),
  ]), grid, el('div', { class: 'hint', style: { marginTop: '14px' } },
    'توجه صادقانه: صدای TTS مرورگر (Web Speech) به‌دلیل معماری امنیتی مرورگرها قابل استخراج به فایل نیست؛ خروجی WAV از ضبط‌های تله‌پرومپت ساخته می‌شود که با میکروفون خودتان گرفته‌اید.'));

  async function exportFullWav() {
    const recs = state.scenes
      .map(s => state.recordings.filter(r => r.sceneId === s.id).sort((a, b) => a.createdAt - b.createdAt)[0])
      .filter(Boolean);
    if (!recs.length) { toast('ابتدا با تله‌پرومپت ضبط بگیرید', 'warn'); return; }
    status('در حال ساخت WAV…');
    try {
      const wav = await mergeWav(recs.map(r => r.blob), 0.4);
      Exporter.downloadBlob(new Blob([wav], { type: 'audio/wav' }), `${(p.name || 'avaa').replace(/\s+/g, '-')}.wav`);
      status('WAV آماده شد'); toast('فایل صوتی کامل ساخته شد', 'ok');
    } catch (e) { toast('ساخت WAV ناموفق بود: ' + e.message, 'err'); status('آماده'); }
  }
}

/** ادغام چند Blob صوتی در یک AudioBuffer و خروجی WAV */
async function mergeWav(blobs, gapSec = 0.4) {
  const { encodeWav } = await import('./exporter.js');
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC();
  let buffers = [];
  try {
    for (const b of blobs) buffers.push(await ctx.decodeAudioData(await b.arrayBuffer()));
  } finally { ctx.close(); }
  const sr = buffers[0].sampleRate;
  const gap = Math.round(gapSec * sr);
  const total = buffers.reduce((s, x) => s + x.length, 0) + gap * Math.max(0, buffers.length - 1);
  const off = new OfflineAudioContext(2, total, sr);
  let at = 0;
  for (const buf of buffers) {
    const src = off.createBufferSource();
    src.buffer = buf;
    src.connect(off.destination);
    src.start(at / sr);
    at += buf.length + gap;
  }
  const rendered = await off.startRendering();
  return encodeWav(rendered);
}

// ---------- تنظیمات ----------
async function openSettings() {
  const body = el('div', {});
  const llmOk = WebLLMEngine.available();

  const modelSel = el('select', { id: 'modelSelect' });
  modelSel.appendChild(el('option', {}, 'در حال دریافت فهرست مدل‌ها…'));
  WebLLMEngine.listModels().then(models => {
    modelSel.replaceChildren();
    (models.length ? models : WebLLMEngine.listModelsSync?.() || []).forEach((m, i) =>
      modelSel.appendChild(el('option', { value: m.id, selected: i === 0 }, m.label)));
    if (!models.length) modelSel.appendChild(el('option', { value: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC' }, 'Qwen2.5 0.5B — سبک'));
  });

  const prog = el('div', { class: 'progress hidden' }, [el('div', { style: { width: '0%' } })]);
  const progTxt = el('div', { class: 'hint' }, llmOk
    ? 'دانلود مدل فقط یک‌بار است و پس از آن کش می‌شود و آفلاین کار می‌کند.'
    : 'مرورگر شما WebGPU ندارد (Chrome/Edge ۱۱۳+ یا فعال‌سازی سخت‌افزاری). موتور محلی آوا همچنان کامل کار می‌کند.');
  const btnLoad = el('button', { class: 'btn primary', onclick: async () => {
    if (!llmOk) { toast('WebGPU در این مرورگر موجود نیست', 'warn'); return; }
    btnLoad.disabled = true; prog.classList.remove('hidden');
    AI.setEngine('webllm');
    try {
      await WebLLMEngine.load(modelSel.value, (txt, pct) => {
        prog.firstElementChild.style.width = pct + '%';
        progTxt.textContent = txt;
      });
      AI.setEngine('webllm');
      setEngineBadge();
      toast('مدل بارگذاری شد — LLM مرورگر فعال است', 'ok');
    } catch (e) {
      AI.setEngine('offline'); setEngineBadge();
      toast('بارگذاری مدل ناموفق: ' + e.message, 'err');
    }
    btnLoad.disabled = false;
  } }, 'بارگذاری و فعال‌سازی');
  const btnUnload = el('button', { class: 'btn ghost', onclick: async () => {
    await WebLLMEngine.unload();
    AI.setEngine('offline'); setEngineBadge();
    toast('مدل از حافظه آزاد شد', 'ok');
  } }, 'آزادسازی حافظه مدل');

  const aiCard = el('div', { class: 'card tight' }, [
    el('h2', {}, 'هوش مصنوعی (بدون کلید API)'),
    el('div', { class: 'row wrap' }, [modelSel]),
    el('div', { class: 'row wrap', style: { marginTop: '10px' } }, [btnLoad, btnUnload]),
    prog, progTxt,
  ]);

  const keyInput = el('input', { type: 'password', value: await Cloud.getSyncKey(), placeholder: 'کلید همگام‌سازی ابر', dir: 'ltr', style: { minWidth: '220px' } });
  const cloudStat = el('div', { class: 'hint' }, 'بررسی اتصال ابر…');
  Cloud.health().then((h) => { cloudStat.textContent = 'اتصال ابر سالم — جدول‌ها: ' + (h.tables || []).join('، '); }).catch(() => { cloudStat.textContent = 'اتصال ابر در دسترس نیست؛ برنامه آفلاین کار می‌کند.'; });
  const cloudCard = el('div', { class: 'card tight', style: { marginTop: '14px' } }, [
    el('h2', {}, 'همگام‌سازی ابری (اختیاری)'),
    el('div', { class: 'hint' }, 'متن پروژه‌ها و صحنه‌ها روی پایگاه‌داده Turso ذخیره/بازیابی می‌شود؛ ضبط‌های صوتی همیشه روی همین دستگاه می‌مانند. کلید همگام‌سازی را از مدیر استقرار بگیرید.'),
    el('div', { class: 'row wrap', style: { marginTop: '8px' } }, [
      keyInput,
      el('button', { class: 'btn primary', onclick: async () => { await Cloud.setSyncKey(keyInput.value); toast('کلید همگام‌سازی ذخیره شد', 'ok'); } }, 'ذخیرهٔ کلید'),
    ]),
    cloudStat,
  ]);

  const btnWipe = el('button', { class: 'btn danger', onclick: async () => {
    if (!(await confirmBox('پاک‌سازی کامل', 'همه‌ی پروژه‌ها، صحنه‌ها و ضبط‌ها برای همیشه حذف می‌شوند. مطمئنید؟', 'پاک کن'))) return;
    const names = ['projects', 'scenes', 'recordings'];
    for (const n of names) await DB.dbClear?.(n);
    indexedDB.deleteDatabase('avaa-db');
    toast('همه‌ی داده‌ها پاک شد — صفحه را نوسازی کنید', 'ok');
    setTimeout(() => location.reload(), 900);
  } }, 'پاک‌سازی کامل داده‌ها');
  const dataCard = el('div', { class: 'card tight', style: { marginTop: '14px' } }, [
    el('h2', {}, 'داده‌ها'), el('div', { class: 'hint' }, 'پیش‌فرض همه‌چیز محلی است (IndexedDB). همگام‌سازی ابری اختیاری است و فقط متن‌ها را منتقل می‌کند.'), btnWipe,
  ]);

  body.append(aiCard, cloudCard, dataCard);
  modal({ title: 'تنظیمات آوا', sub: 'موتور AI، مدل و داده‌ها', body, actions: [el('button', { class: 'btn primary', onclick: closeModal }, 'بستن')] });
}
$('#btnSettings').addEventListener('click', openSettings);

// ---------- راه‌اندازی ----------
async function boot() {
  TTS.init();
  setEngineBadge();
  await seedIfFirstRun();
  const last = await DB.getSetting('lastProject');
  if (last) {
    const p = await DB.getProject(last);
    if (p) { state.project = p; state.scenes = await DB.getScenes(p.id); state.selectedSceneId = state.scenes[0]?.id || null; projStat(); }
  }
  const startView = (location.hash.replace('#/', '') || 'projects');
  go(views.includes(startView) ? startView : 'projects');
}

async function seedIfFirstRun() {
  const seeded = await DB.getSetting('seeded');
  if (seeded) return;
  await DB.setSetting('seeded', true);
  const p = await DB.addProject({
    name: 'نمونه — معرفی آوا',
    topic: 'استودیوی نریشن آوا و تولید صدای فارسی',
    desc: 'پروژه‌ی نمونه برای شروع؛ بازش کنید و از متن‌نویس AI استفاده کنید.',
    style: 'آموزشی', audience: 'سازندگان محتوای فارسی', minutes: 1.5,
  });
  const { OfflineAI } = await import('./ai/offline.js');
  const r = OfflineAI.generate({ topic: p.topic, style: 'آموزشی', audience: p.audience, minutes: 1.5, seed: 42 });
  const paras = r.text.split(/\n{2,}/);
  for (const para of paras) await DB.addScene(p.id, { text: para, title: para.split(/\s+/).slice(0, 5).join(' ') });
}

boot();
