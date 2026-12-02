# استقرار «آوا»

راهنمای استقرار پروژه روی **Cloudflare Pages** با پایگاه‌دادهٔ **Turso** و مخزن **GitHub**.

## معماری

- کلاینت: PWA ایستا در `public/` — کاملاً آفلاین، بدون هیچ کلید API
- سرور: توابع Pages در `functions/api/` — تنها محل دسترسی به Turso
- پایگاه‌داده: Turso (libsql) با اسکیمای `projects` / `scenes` / `takes`

```
مرورگر  ──(HTTPS ایستا)──▶  Cloudflare Pages (public/)
مرورگر  ──(/api/*)──▶  توابع Pages  ──(Bearer secret)──▶  Turso
```

اسرار فقط سمت سرور هستند؛ کلاینت هرگز به پایگاه‌داده متصل نمی‌شود.

## پیش‌نیازها

- Node.js 18 به بالا
- توکن‌ها فقط به‌صورت متغیر محیطی (هرگز در کد یا مخزن قرار نگیرند):
  - `GH_TOKEN` — انتشار در گیت‌هاب
  - `CF_API_TOKEN` — استقرار در کلودفلر (دسترسی Pages:Edit)
  - `TURSO_URL` و `TURSO_TOKEN` — دسترسی به پایگاه‌داده

## گام‌های استقرار

```bash
# ۱) اسکیمای پایگاه‌داده (idempotent)
python3 scripts/turso_init.py

# ۲) ساخت پروژه Pages و تنظیم اسرار
export CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=...
npx wrangler pages secret put TURSO_DATABASE_URL --project-name avaa-narration-studio
npx wrangler pages secret put TURSO_AUTH_TOKEN --project-name avaa-narration-studio

# ۳) انتشار
cd repo-avaa
npx wrangler pages deploy public --project-name avaa-narration-studio --branch main
```

آدرس زنده: `https://avaa-narration-studio.pages.dev`

## API سرور

| مسیر | روش | توضیح |
| --- | --- | --- |
| `/api/health` | GET | سلامت اتصال + فهرست جدول‌ها |
| `/api/projects` | GET | فهرست ۱۰۰ پروژهٔ آخر |
| `/api/projects` | POST | ایجاد پروژه با `{title, description?, style?}` |

## اسکیمای پایگاه‌داده

- `projects(id, title, description, style, created_at, updated_at)`
- `scenes(id, project_id, title, narration_text, position, status, created_at, updated_at)`
- `takes(id, scene_id, duration_sec, size_bytes, mime, created_at)`

## به‌روزرسانی سایت

```bash
git pull && npx wrangler pages deploy public --project-name avaa-narration-studio --branch main
```

## نکات امنیتی

- اسرار فقط با `wrangler pages secret put` تنظیم می‌شوند و در کد جای ندارند.
- هر توکنی که در گفتگو یا ایمیل به اشتراک گذاشته شده را پس از استقرار، از پنل مربوطه «چرخش» (rotate) کنید.
- سرویس‌ورکر مسیرهای `/api/*` را کش نمی‌کند تا پاسخ‌های زنده همیشه تازه باشند.
