// tts.js — صدای مرورگر (Web Speech API، بدون کلید) + ضبط صدای کاربر با تله‌پرومپت
// هایلایت خط‌به‌خط با رویداد boundary و صف جمله‌به‌جمله

const state = {
  voices: [],
  currentUtterance: null,
  playing: false,
  stopped: false,
  onLine: null,
  onWord: null,
  onEnd: null,
  queue: [],
};

function refreshVoices() {
  const list = (window.speechSynthesis?.getVoices?.() || []);
  // اولویت: فارسی → سایر زبان‌ها؛ صداهای محلی (بدون شبکه) اول هر گروه
  const score = v => {
    const local = v.localService ? 0 : 5;
    const fa = v.lang?.toLowerCase().startsWith('fa') ? 0 : (v.lang?.toLowerCase().startsWith('ar') ? 10 : 20);
    return fa + local;
  };
  state.voices = list.slice().sort((a, b) => score(a) - score(b));
}

export const TTS = {
  supported: () => 'speechSynthesis' in window,

  get voices() { return state.voices; },

  get playing() { return state.playing; },

  init() {
    if (!this.supported()) return;
    refreshVoices();
    window.speechSynthesis.onvoiceschanged = refreshVoices;
    // بعضی مرورگرها با تأخیر لیست را پر می‌کنند
    setTimeout(refreshVoices, 300);
    setTimeout(refreshVoices, 1200);
  },

  /** صدای فارسی پیش‌فرض یا اولین صدا */
  defaultVoice() {
    return state.voices.find(v => v.lang?.toLowerCase().startsWith('fa')) || state.voices[0] || null;
  },

  stop() {
    state.stopped = true;
    state.playing = false;
    state.queue = [];
    if (this.supported()) window.speechSynthesis.cancel();
    state.onLine?.(-1, null);
    state.onEnd?.(state.stopped);
  },

  /**
   * خوانش خط‌به‌خط یک آرایه از جمله‌ها.
   * @param {string[]} lines
   * @param {{voice?:SpeechSynthesisVoice|null, rate?:number, pitch?:number, volume?:number}} opts
   * @param {{onLine?:(idx:number,line:string)=>void, onWord?:(lineIdx:number,charIndex:number)=>void, onEnd?:(aborted:boolean)=>void}} cb
   */
  speakLines(lines, opts = {}, cb = {}) {
    if (!this.supported()) { cb.onEnd?.(true); return; }
    this.stop();
    state.stopped = false;
    state.onLine = cb.onLine || null;
    state.onWord = cb.onWord || null;
    state.onEnd = cb.onEnd || null;
    state.playing = true;
    const q = lines.slice();
    state.queue = q;

    const speakNext = () => {
      if (state.stopped) return;
      if (!q.length) {
        state.playing = false;
        state.onLine?.(-1, null);
        state.onEnd?.(false);
        return;
      }
      const idx = (lines.length - q.length);
      const line = q.shift();
      state.onLine?.(idx, line);
      const u = new SpeechSynthesisUtterance(line);
      if (opts.voice) u.voice = opts.voice;
      u.lang = opts.voice?.lang || 'fa-IR';
      u.rate = opts.rate ?? 1;
      u.pitch = opts.pitch ?? 1;
      u.volume = opts.volume ?? 1;
      u.onboundary = (e) => { if (e.name === 'word') state.onWord?.(idx, e.charIndex); };
      u.onend = () => setTimeout(speakNext, 120);
      u.onerror = () => setTimeout(speakNext, 120);
      state.currentUtterance = u;
      window.speechSynthesis.speak(u);
    };
    speakNext();
  },

  /** خوانش تکی یک متن (پیش‌نمایش سریع) */
  speakOnce(text, opts = {}) {
    if (!this.supported()) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (opts.voice) u.voice = opts.voice;
    u.lang = opts.voice?.lang || 'fa-IR';
    u.rate = opts.rate ?? 1; u.pitch = opts.pitch ?? 1; u.volume = opts.volume ?? 1;
    window.speechSynthesis.speak(u);
  },
};

// ---------- ضبط صدای کاربر (تله‌پرومپت) ----------
export const Recorder = {
  stream: null,
  media: null,
  chunks: [],
  startTime: 0,

  get recording() { return !!this.media && this.media.state === 'recording'; },

  /** شروع ضبط از میکروفون. خطا را پرتاب می‌کند (اجازه/دستگاه). */
  async start() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('این مرورگر از ضبط صدا پشتیبانی نمی‌کند؛ از Chrome یا Edge استفاده کنید.');
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    this.chunks = [];
    this.media = new MediaRecorder(this.stream, { mimeType: pickMime() });
    this.media.ondataavailable = (e) => { if (e.data.size) this.chunks.push(e.data); };
    this.media.start(250);
    this.startTime = Date.now();
    return true;
  },

  /** پایان ضبط؛ Blob صوتی + مدت (ثانیه) */
  async stop() {
    if (!this.media) return null;
    const done = new Promise((res) => { this.media.onstop = res; });
    try { this.media.stop(); } catch { /* already stopped */ }
    await done;
    this.stream?.getTracks().forEach(t => t.stop());
    const mime = this.media.mimeType || pickMime();
    const blob = new Blob(this.chunks, { type: mime });
    const duration = (Date.now() - this.startTime) / 1000;
    this.media = null; this.stream = null;
    return { blob, duration, mime };
  },
};

function pickMime() {
  for (const m of ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']) {
    if (window.MediaRecorder?.isTypeSupported?.(m)) return m;
  }
  return '';
}
