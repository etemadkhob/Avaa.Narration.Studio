import type { UILanguage } from '../types/narration.ts';

function isHtmlLikeResponse(text: string): boolean {
  const trimmed = text.trimStart().toLowerCase();
  return (
    trimmed.startsWith('<!doctype') ||
    trimmed.startsWith('<html') ||
    trimmed.startsWith('<head') ||
    trimmed.startsWith('<body') ||
    trimmed.startsWith('<')
  );
}

function formatHttpFallbackError(
  status: number,
  isHtml: boolean,
  uiLang: UILanguage
): string {
  if (status === 413) {
    return uiLang === 'fa'
      ? 'حجم درخواست یا فایل ارسالی از سقف مجاز بیشتر است.'
      : 'The uploaded payload exceeds the allowed size limit.';
  }
  if (status === 429) {
    return uiLang === 'fa'
      ? 'محدودیت تعداد درخواست موقتاً پر شده است. لطفاً چند ثانیه صبر کرده و دوباره تلاش کنید.'
      : 'Rate limit temporarily reached. Please wait a few seconds and try again.';
  }
  if (status === 408 || status === 504) {
    return uiLang === 'fa'
      ? 'زمان پردازش درخواست طولانی شد و به پایان رسید. لطفاً دوباره تلاش کنید.'
      : 'The request timed out on the server. Please try again.';
  }
  if (status === 502 || status === 503) {
    return uiLang === 'fa'
      ? 'سرور موقتاً در حال به‌روزرسانی یا شلوغ است. لطفاً چند ثانیه دیگر دوباره تلاش کنید.'
      : 'The server is temporarily busy or restarting. Please try again in a few seconds.';
  }
  if (isHtml) {
    return uiLang === 'fa'
      ? 'پاسخ غیرمنتظره‌ای از سرور دریافت شد (احتمالاً زمان پردازش طولانی شده یا سرور در حال راه‌اندازی بوده است). لطفاً دوباره تلاش کنید.'
      : 'Received an unexpected non-JSON server response (timeout or restart). Please try again.';
  }
  return uiLang === 'fa'
    ? `خطای سرور (کد ${status}). لطفاً دوباره تلاش کنید.`
    : `Server error (HTTP ${status}). Please try again.`;
}

export async function postApiJson<TResponse>(
  url: string,
  payload: unknown,
  uiLang: UILanguage = 'fa'
): Promise<TResponse> {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const rawText = await res.text();
  const trimmed = rawText.trim();
  const htmlLike = isHtmlLikeResponse(trimmed);

  let parsed: (TResponse & { error?: string }) | null = null;
  if (trimmed && !htmlLike) {
    try {
      parsed = JSON.parse(trimmed) as TResponse & { error?: string };
    } catch {
      parsed = null;
    }
  }

  if (!res.ok) {
    throw new Error(
      parsed?.error || formatHttpFallbackError(res.status, htmlLike, uiLang)
    );
  }

  if (!parsed) {
    throw new Error(formatHttpFallbackError(res.status || 502, htmlLike, uiLang));
  }

  return parsed;
}

export function splitScriptIntoParagraphBatches(
  text: string,
  maxChars = 3200
): string[] {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) {
    return [text];
  }

  const paragraphs = text.split(/\n{2,}/);
  const batches: string[] = [];
  let current = '';

  for (const para of paragraphs) {
    if (para.length > maxChars) {
      if (current.trim()) {
        batches.push(current);
        current = '';
      }
      const lines = para.split(/\n/);
      let lineBuf = '';
      for (const line of lines) {
        if ((lineBuf + '\n' + line).length > maxChars && lineBuf) {
          batches.push(lineBuf);
          lineBuf = line;
        } else {
          lineBuf = lineBuf ? `${lineBuf}\n${line}` : line;
        }
      }
      if (lineBuf) {
        batches.push(lineBuf);
      }
      continue;
    }

    const candidate = current ? `${current}\n\n${para}` : para;
    if (candidate.length > maxChars && current) {
      batches.push(current);
      current = para;
    } else {
      current = candidate;
    }
  }

  if (current) {
    batches.push(current);
  }

  return batches.length > 0 ? batches : [text];
}
