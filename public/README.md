# آوا — استودیوی نریشن | Avaa Narration Studio

استودیوی حرفه‌ای تولید نریشن فارسی: **اسکریپت‌نویس هوشمند بدون کلید API + استودیوی صدا + تله‌پرومپت + خروجی فایل** — کاملاً کلاینت‌ساید و آفلاین.

> جایگزین جمینای: هوش مصنوعی این برنامه دو موتور دارد و **هیچ‌کدام کلید API لازم ندارند**:
> 1. **موتور محلی آوا** (پیش‌فرض): ژنراتور بلاغی فارسی با قالب‌های نریشن + ویرایشگر قاعده‌محور (نیم‌فاصله، محاوره‌به‌معیار، نشانه‌گذاری، شکست جمله‌های بلند، خلاصه‌سازی). بدون شبکه، پاسخ در لحظه.
> 2. **LLM درون‌مرورگر** (اختیاری): مدل واقعی زبانی (Qwen2.5 / Llama 3.2) با [web-llm](https://github.com/mlc-ai/web-llm) نسخه‌ی پین‌شده `0.2.79` روی **WebGPU** مرورگر شما اجرا می‌شود. دانلود مدل یک‌بار است و پس از آن کش و آفلاین. صفر کلید API.

## قابلیت‌ها

- **پروژه‌ها**: ساخت/ویرایش/حذف پروژه‌های نریشن با سبک (روایی، آموزشی، تبلیغی، مستند، اخبار)، مخاطب و مدت هدف؛ ذخیره در IndexedDB.
- **متن‌نویس AI**: تولید اسکریپت کامل با ساختار (قلاب → بدنه → جمع‌بندی → CTA)، رئوس پیشنهادی، و **بهبود متن** در پنج حالت (پاک‌سازی، ادبی‌تر، ساده‌تر، تبلیغی‌تر، خلاصه) همراه گزارش تغییرات شمارشی و بازگردانی.
- **صحنه‌ها**: پاراگراف‌بندی خودکار، ترتیب‌دهی، ویرایش درجا، شمارش کلمه و مدت تخمینی.
- **استودیوی صدا**: خوانش TTS مرورگر (Web Speech — بدون کلید) با انتخاب صدا/سرعت/گام/بلندی و تله‌پرومپت هایلایت خط‌به‌خط؛ **ضبط صدای خودتان** از میکروفون با ذخیره‌ی محلی.
- **خروجی**: TXT، Markdown، SSML، JSON (پشتیبان کامل) و **WAV** (ادغام ضبط‌ها به ترتیب صحنه‌ها — تبدیل در مرورگر).
- **PWA نصب‌شدنی**: سرویس‌ورکر + مانیفست + آیکون‌ها؛ پس از اولین اجرا آفلاین کار می‌کند.

## اجرا در سیستم شما (بدون بیلد)

پیش‌نیاز فقط یک سرور استاتیک است (چون Service Worker روی `file://` کار نمی‌کند):

```bash
# گزینه ۱ — پایتون
cd avaa-narration-studio
python3 -m http.server 8787
# گزینه ۲ — اسکریپت آماده
bash start-linux.sh        # ویندوز: start-windows.bat
# گزینه ۳ — Node
node scripts/serve.js 8787
```

سپس باز کنید: `http://localhost:8787/index.html`
خروجی بیلد چیزی ندارد؛ همه‌چیز استاتیک است. برای انتشار، همین پوشه را روی هر هاست استاتیک (GitHub Pages، Cloudflare Pages و…) بگذارید.

## نصب به‌صورت اپ (PWA)

در Chrome/Edge روی دسکتاپ یا اندروید: منوی مرورگر → «Install app / نصب برنامه». نسخه‌ی iOS از «Add to Home Screen» پشتیبانی می‌کند (WebGPU/TTS محدودتر است).

## فعال‌سازی LLM درون‌مرورگر

نیازمندی‌ها: Chrome یا Edge نسخه‌ی ۱۱۳+ و WebGPU فعال (در ویندوز/لینوکس/مک پیش‌فرض روشن است).
تنظیمات (آیکون چرخ‌دنده) → انتخاب مدل → «بارگذاری و فعال‌سازی». مدل سبک پیشنهادی: Qwen2.5 0.5B (~۴۰۰MB).

## محدودیت‌های صادقانه

| موضوع | واقعیت |
|---|---|
| صدای TTS مرورگر | کیفیت به مرورگر/سیستم‌عامل وابسته است؛ در ویندوز صدای عصبی فارسی Microsoft Dariush/Dilara در Edge عالی است. **صدای TTS مرورگر به‌دلیل معماری امنیتی مرورگرها قابل استخراج به فایل نیست.** |
| خروجی WAV | فقط از **ضبط‌های تله‌پرومپت** (میکروفون شما) ساخته می‌شود، نه از TTS مرورگر. |
| WebLLM | نیازمند WebGPU و دانلود اولیه‌ی مدل؛ در مرورگر بدون WebGPU خودکار غیرفعال می‌شود و موتور محلی جایگزین می‌ماند. |
| موتور محلی آوا | مولد قالب‌محور است؛ برای متن‌های کاملاً بدیع از LLM مرورگر استفاده کنید. |
| APK/IPA | این پروژه وب‌اپ است؛ APK اندرویدی با WebView/PWA (مثلاً Bubblewrap) قابل ساخت است. |

## ساختار فایل

```
avaa-narration-studio/
├── index.html              پوسته SPA (RTL)
├── css/styles.css          تم تیره استودیویی
├── js/
│   ├── app.js              روتینگ و اتصال ماژول‌ها
│   ├── db.js               IndexedDB (پروژه/صحنه/ضبط/تنظیمات)
│   ├── ui.js               عنصرساز، مودال، توست، موج‌نگار
│   ├── tts.js              Web Speech + تله‌پرومپت + ضبط میکروفون
│   ├── exporter.js         TXT/MD/SSML/JSON/WAV (encode در مرورگر)
│   └── ai/
│       ├── engine.js       واسط سوییچ موتور
│       ├── offline.js      موتور محلی آوا (تولید + ویرایش قاعده‌محور)
│       └── webllm.js       WebLLM بدون کلید (پین: 0.2.79)
├── assets/fonts/           Vazirmatn v33.003 (bundled)
├── icons/                  PWA icons 192/512 + maskable
├── sw.js                   سرویس‌ورکر کش آفلاین
├── manifest.webmanifest
├── scripts/serve.js        سرور استاتیک جایگزین (Node)
└── start-windows.bat / start-linux.sh
```

## English summary

**Avaa Narration Studio** — a professional Persian narration studio: AI script writer **with no API key**, voice studio with browser TTS, teleprompter with local microphone recording, and full exports (TXT/MD/SSML/JSON/WAV). 100% client-side, offline-capable PWA. Two AI engines: an instant local rule-based Persian generator/editor (default) and an optional in-browser LLM via WebGPU ([web-llm@0.2.79](https://github.com/mlc-ai/web-llm), model cached after first download). Run with any static server: `python3 -m http.server 8787` → `http://localhost:8787/index.html`. No build step required. Honest limitations: browser TTS audio cannot be captured as a file (architectural); WAV export is built from your teleprompter recordings; WebLLM requires WebGPU (Chrome/Edge 113+).

## لایسنس / License

MIT
