// ai/webllm.js — موتور LLM درون‌مرورگر (بدون کلید API)
// اجرای واقعی مدل زبانی روی WebGPU با کتابخانه‌ی @mlc-ai/web-llm (نسخه‌ی پین‌شده).
// دانلود مدل یک‌بار انجام و در حافظه‌ی مرورگر کش می‌شود؛ پس از آن کاملاً آفلاین.

const WEBLLM_URL = 'https://esm.run/@mlc-ai/web-llm@0.2.79'; // پین‌شده

const MODEL_LABELS = [
  { id: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC', label: 'Qwen2.5 0.5B — سبک (~۴۰۰MB)' },
  { id: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC', label: 'Qwen2.5 1.5B — متعادل (~۱GB)' },
  { id: 'Llama-3.2-1B-Instruct-q4f16_1-MLC', label: 'Llama 3.2 1B — متعادل (~۸۸۰MB)' },
  { id: 'Qwen2.5-3B-Instruct-q4f16_1-MLC', label: 'Qwen2.5 3B — پیشرفته (~۲GB)' },
];

const state = {
  module: null,
  engine: null,
  loading: false,
  modelId: null,
  lastError: null,
};

export const WebLLMEngine = {
  id: 'webllm',
  name: 'LLM درون‌مرورگر (WebGPU)',
  tag: 'بدون کلید · WebGPU',

  /** آیا مرورگر WebGPU دارد؟ */
  available() {
    return typeof navigator !== 'undefined' && !!navigator.gpu;
  },

  /** فهرست مدل‌های از پیش‌ساخته با برچسب فارسی؛ فقط مدل‌های موجود در نسخه‌ی فعلی */
  async listModels() {
    if (!state.module) {
      try { state.module = await import(WEBLLM_URL); } catch (e) { state.lastError = e; return MODEL_LABELS; }
    }
    const cfg = state.module?.prebuiltAppConfig;
    if (!cfg?.model_list) return MODEL_LABELS;
    const ids = new Set(cfg.model_list.map(m => m.model_id));
    return MODEL_LABELS.filter(m => ids.has(m.id));
  },

  /**
   * بارگذاری/دانلود مدل. onProgress(text, pct) هر گام صدا می‌شود.
   */
  async load(modelId, onProgress = () => {}) {
    if (!this.available()) throw new Error('مرورگر شما WebGPU ندارد؛ از Chrome یا Edge نسخه‌ی ۱۱۳ به بعد استفاده کنید یا با موتور محلی آوا کار کنید.');
    state.loading = true; state.lastError = null;
    try {
      onProgress('در حال بارگذاری کتابخانه…', 4);
      if (!state.module) state.module = await import(WEBLLM_URL);
      const { CreateMLCEngine } = state.module;
      onProgress('آغاز دانلود مدل (یک‌بار؛ سپس آفلاین)…', 8);
      state.engine = await CreateMLCEngine(modelId, {
        initProgressCallback: (r) => {
          // r.progress بین ۰ تا ۱، r.text گزارش متنی
          const pct = Math.max(8, Math.min(99, Math.round((r.progress || 0) * 100)));
          onProgress(r.text || 'در حال آماده‌سازی…', pct);
        },
      });
      state.modelId = modelId;
      onProgress('مدل آماده است', 100);
      return true;
    } catch (e) {
      state.lastError = e;
      state.engine = null; state.modelId = null;
      throw e;
    } finally {
      state.loading = false;
    }
  },

  get status() {
    return { ready: !!state.engine, loading: state.loading, modelId: state.modelId, error: state.lastError?.message || null };
  },

  /**
   * تولید متن با دستور سیستمی نریشن‌نویس.
   * @param {string} userPrompt
   * @param {{temperature?:number, maxTokens?:number}} opts
   */
  async generate(userPrompt, opts = {}) {
    if (!state.engine) throw new Error('مدل هنوز بارگذاری نشده است.');
    const temperature = opts.temperature ?? 0.8;
    const max_tokens = opts.maxTokens ?? 1200;
    const res = await state.engine.chat.completions.create({
      messages: [
        {
          role: 'system',
          content:
            'تو «نریشن‌نویس آوا» هستی؛ یک نریشن‌نویس حرفه‌ای فارسی برای ویدیو و مستند. ' +
            'قواعد: (۱) فقط فارسی معیار و روان بنویس؛ (۲) نیم‌فاصله درست به کار ببر (می‌شود، کتاب‌ها)؛ ' +
            '(۳) جمله‌ها را برای خوانش صوتی کوتاه نگه دار (حداکثر ۲۲ کلمه)؛ ' +
            '(۴) ساختار: قلاب جذاب، بدنه‌ی منطقی با گذار طبیعی، جمع‌بندی و دعوت به اقدام؛ ' +
            '(۵) پاراگراف‌ها را با یک خط خالی جدا کن؛ (۶) هیچ توضیح اضافه، عنوان مارک‌داون یا ایموجی ننویس — فقط متن نریشن.',
        },
        { role: 'user', content: userPrompt },
      ],
      temperature,
      max_tokens,
      stream: false,
    });
    return (res?.choices?.[0]?.message?.content || '').trim();
  },

  async unload() {
    if (state.engine?.unload) { try { await state.engine.unload(); } catch { /* بی‌ضرر */ } }
    state.engine = null; state.modelId = null;
  },
};
