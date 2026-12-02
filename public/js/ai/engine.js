// ai/engine.js — واسط انتخاب موتور هوش مصنوعی: آفلاین آوا (پیش‌فرض) یا WebLLM
// هر دو موتور بدون کلید API کار می‌کنند. fallback خودکار به موتور محلی در صورت خطا.
import { OfflineAI } from './offline.js';
import { WebLLMEngine } from './webllm.js';

const state = { current: 'offline' };

/** دستور کاربر برای تولید اسکریپت (مشترک بین دو موتور) */
export function buildPrompt(p) {
  const topic = (p.topic || '').trim();
  const style = p.style || 'روایی';
  const audience = p.audience || 'مخاطب عمومی';
  const minutes = p.minutes || 2;
  const kw = (p.keywords || '').trim();
  const tone = p.tone || 'طبیعی و صمیمی';
  const words = Math.round((minutes || 2) * 138);
  return (
    `یک اسکریپت نریشن فارسی بنویس.\n` +
    `موضوع: ${topic}\n` +
    `سبک: ${style}\n` +
    `مخاطب: ${audience}\n` +
    `مدت هدف: حدود ${minutes} دقیقه (حدود ${words} کلمه)\n` +
    `لحن: ${tone}\n` +
    (kw ? `کلیدواژه‌هایی که باید در متن بیایند: ${kw}\n` : '') +
    `متن نهایی را بدون عنوان و بدون توضیح اضافه، فقط به‌صورت پاراگراف‌های نریشن بده.`
  );
}

export const AI = {
  engines: { offline: OfflineAI, webllm: WebLLMEngine },
  get current() { return state.current; },

  setEngine(id) {
    if (id === 'webllm' && !WebLLMEngine.available()) return false;
    state.current = id;
    return true;
  },

  /** تولید اسکریپت؛ خطا را پرتاب می‌کند تا لایه‌ی UI با fallback تصمیم بگیرد */
  async generate(params) {
    if (state.current === 'webllm') {
      if (!WebLLMEngine.status.ready) throw new Error('مدل WebLLM هنوز بارگذاری نشده است.');
      const out = await WebLLMEngine.generate(buildPrompt(params), {
        temperature: params.temperature ?? 0.8,
        maxTokens: params.maxTokens ?? 1200,
      });
      return { text: out, engine: 'webllm', structure: ['تولید LLM'], words: out.split(/\s+/).length, seconds: Math.round(out.split(/\s+/).length / 2.3) };
    }
    const r = OfflineAI.generate(params);
    return { ...r, structure: r.structure };
  },

  /** بهبود متن: در حالت LLM از همان مدل استفاده می‌شود؛ در حالت آفلاین از ویرایشگر قاعده‌محور */
  async improve(text, mode, params = {}) {
    if (state.current === 'webllm' && WebLLMEngine.status.ready) {
      const modeFa = {
        clean: 'پاک‌سازی معیار (اصلاح نیم‌فاصله، محاوره‌به‌معیار، نشانه‌گذاری)',
        literary: 'ادبی‌تر و زیباتر با حفظ معنا',
        simple: 'ساده‌تر و کوتاه‌تر برای مخاطب عام',
        promo: 'تبلیغی‌تر و اثرگذارتر',
        shorten: 'خلاصه‌تر با حفظ پیام اصلی',
      }[mode] || 'پاک‌سازی معیار';
      const out = await WebLLMEngine.generate(
        `متن زیر را «${modeFa}» کن و فقط نسخه‌ی نهایی را بدون توضیح بده:\n\n---\n${text}\n---`,
        { temperature: 0.6, maxTokens: 1400 }
      );
      return { text: out, changes: [{ rule: 'بازنویسی با LLM', before: '(متن اصلی)', after: '(خروجی مدل)' }], stats: { wordsBefore: text.split(/\s+/).length, wordsAfter: out.split(/\s+/).length, total: 1 }, engine: 'webllm' };
    }
    return OfflineAI.improve(text, mode);
  },

  async ideas(topic) {
    if (state.current === 'webllm' && WebLLMEngine.status.ready) {
      const out = await WebLLMEngine.generate(
        `برای نریشن با موضوع «${topic}» شش رئوس مطالب (hook، مسئله، سه نکته، شاهد، چرخش قصه، دعوت به اقدام) به فارسی بنویس؛ فقط فهرست، بدون توضیح اضافه.`,
        { temperature: 0.9, maxTokens: 500 }
      );
      return { text: out, engine: 'webllm' };
    }
    return { text: OfflineAI.ideas(topic), engine: 'offline' };
  },
};
