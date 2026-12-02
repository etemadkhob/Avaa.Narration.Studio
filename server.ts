import 'dotenv/config';
import dns from 'node:dns/promises';
import net from 'node:net';
import express from 'express';
import path from 'path';
import { GoogleGenAI, ThinkingLevel, Type, type GenerateContentResponse } from '@google/genai';
import { PACE_DIRECTIVES, TONE_OPTIONS, VOICE_PROFILES } from './src/data/voices.ts';
import type {
  DeliveryToneId,
  GeminiVoiceName,
  PacePreset,
  ScriptRecommendation,
  SynthesizeDialogueRequest,
  SynthesizeSingleRequest,
  VoiceCategory,
  VoiceProfile,
} from './src/types/narration.ts';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '16mb' }));

// In-memory cache & in-flight deduplication for voice preview clips
const previewCache = new Map<string, string>();
const previewInFlight = new Map<string, Promise<{ audioBase64: string; modelUsed: string }>>();

const ALLOWED_GEMINI_VOICES: GeminiVoiceName[] = [
  'Aoede',
  'Kore',
  'Zephyr',
  'Leda',
  'Despina',
  'Charon',
  'Puck',
  'Fenrir',
  'Orus',
  'Callirrhoe',
  'Autonoe',
  'Vindemiatrix',
  'Pulcherrima',
  'Umbriel',
  'Algenib',
  'Rasalgethi',
  'Enceladus',
];

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/vnd.wave',
  'audio/ogg',
  'application/ogg',
  'audio/opus',
  'audio/webm',
  'audio/mp4',
  'audio/x-m4a',
  'audio/m4a',
  'audio/aac',
  'audio/x-aac',
  'audio/flac',
  'audio/x-flac',
  'audio/aiff',
  'audio/x-aiff',
  'audio/amr',
  'audio/3gpp',
  'audio/x-ms-wma',
]);

function getAiClient(apiVersion = 'v1beta'): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isPrivateOrBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (
      lower === '::' ||
      lower === '::1' ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('fe80')
    ) {
      return true;
    }
    if (lower.startsWith('::ffff:')) {
      return isPrivateOrBlockedIp(lower.slice(7));
    }
    return false;
  }
  return true;
}

async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('INVALID_URL');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('INVALID_URL_SCHEME');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    throw new Error('BLOCKED_URL_HOST');
  }

  if (net.isIP(host)) {
    if (isPrivateOrBlockedIp(host)) {
      throw new Error('BLOCKED_URL_HOST');
    }
    return parsed;
  }

  const records = await dns.lookup(host, { all: true });
  if (!records.length || records.some((r) => isPrivateOrBlockedIp(r.address))) {
    throw new Error('BLOCKED_URL_HOST');
  }

  return parsed;
}

async function safeFetchExternalUrl(
  rawUrl: string,
  maxBytes: number
): Promise<{ buffer: Buffer; contentType: string; finalUrl: string }> {
  let currentUrl = await assertSafePublicUrl(rawUrl);

  for (let hop = 0; hop < 3; hop++) {
    const response = await fetch(currentUrl.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
      headers: {
        'User-Agent': 'AvaaNarrationStudio/1.0',
      },
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        throw new Error('FETCH_REDIRECT_ERROR');
      }
      const nextUrl = new URL(location, currentUrl).toString();
      currentUrl = await assertSafePublicUrl(nextUrl);
      continue;
    }

    if (!response.ok) {
      throw new Error(`FETCH_HTTP_${response.status}`);
    }

    const contentLengthHeader = response.headers.get('content-length');
    if (contentLengthHeader && Number(contentLengthHeader) > maxBytes) {
      throw new Error('FETCH_TOO_LARGE');
    }

    const reader = response.body?.getReader();
    if (!reader) {
      const arr = new Uint8Array(await response.arrayBuffer());
      if (arr.byteLength > maxBytes) {
        throw new Error('FETCH_TOO_LARGE');
      }
      return {
        buffer: Buffer.from(arr),
        contentType: (response.headers.get('content-type') || '').toLowerCase(),
        finalUrl: currentUrl.toString(),
      };
    }

    const chunks: Buffer[] = [];
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel();
          throw new Error('FETCH_TOO_LARGE');
        }
        chunks.push(Buffer.from(value));
      }
    }

    return {
      buffer: Buffer.concat(chunks),
      contentType: (response.headers.get('content-type') || '').toLowerCase(),
      finalUrl: currentUrl.toString(),
    };
  }

  throw new Error('FETCH_TOO_MANY_REDIRECTS');
}

function normalizeAudioMimeType(rawMime: string, hint = ''): string {
  const base = rawMime.split(';')[0].trim().toLowerCase();
  if (base === 'audio/m4a' || base === 'audio/x-m4a') return 'audio/mp4';
  if (base === 'audio/x-wav' || base === 'audio/wave' || base === 'audio/vnd.wave') {
    return 'audio/wav';
  }
  if (base === 'audio/mp3') return 'audio/mpeg';
  if (base === 'audio/x-aac') return 'audio/aac';
  if (base === 'audio/x-flac') return 'audio/flac';
  if (base === 'audio/x-aiff') return 'audio/aiff';
  if (base === 'application/ogg') return 'audio/ogg';
  if (ALLOWED_AUDIO_MIMES.has(base)) return base;

  const cleanHint = hint.split('?')[0].split('#')[0].trim().toLowerCase();
  if (cleanHint.endsWith('.mp3')) return 'audio/mpeg';
  if (cleanHint.endsWith('.wav') || cleanHint.endsWith('.wave')) return 'audio/wav';
  if (cleanHint.endsWith('.ogg') || cleanHint.endsWith('.oga')) return 'audio/ogg';
  if (cleanHint.endsWith('.opus')) return 'audio/opus';
  if (cleanHint.endsWith('.m4a') || cleanHint.endsWith('.mp4')) return 'audio/mp4';
  if (cleanHint.endsWith('.aac')) return 'audio/aac';
  if (cleanHint.endsWith('.webm')) return 'audio/webm';
  if (cleanHint.endsWith('.flac')) return 'audio/flac';
  if (cleanHint.endsWith('.aiff') || cleanHint.endsWith('.aif')) return 'audio/aiff';
  if (cleanHint.endsWith('.amr')) return 'audio/amr';
  if (cleanHint.endsWith('.3gp')) return 'audio/3gpp';
  if (cleanHint.endsWith('.wma')) return 'audio/x-ms-wma';
  return '';
}

function extractReadableTextFromHtml(html: string): string {
  const withoutBlocks = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<(nav|footer|header|aside)[\s\S]*?<\/\1>/gi, ' ');

  const withLineBreaks = withoutBlocks
    .replace(/<\/(p|div|h1|h2|h3|h4|h5|h6|li|br|article|section|blockquote)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');

  const decoded = withLineBreaks
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&zwnj;/gi, '\u200c');

  return decoded
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line.length > 0)
    .join('\n\n')
    .slice(0, 12000)
    .trim();
}

function resolveVoiceProfile(
  voiceId: string,
  customVoice?: VoiceProfile
): VoiceProfile | null {
  const builtIn = VOICE_PROFILES.find((v) => v.id === voiceId);
  if (builtIn) return builtIn;

  if (customVoice && customVoice.id === voiceId) {
    const safeGeminiVoice: GeminiVoiceName = ALLOWED_GEMINI_VOICES.includes(
      customVoice.geminiVoice
    )
      ? customVoice.geminiVoice
      : 'Aoede';

    return {
      ...customVoice,
      geminiVoice: safeGeminiVoice,
      styleDirective: String(customVoice.styleDirective || '').slice(0, 800),
      previewText: String(customVoice.previewText || '').slice(0, 400),
      isCustom: true,
    };
  }
  return null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function safeParseModelJson<T>(rawText: string | undefined, fallback: T): T {
  if (!rawText) return fallback;
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim();
  }
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

function isRateLimitError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('429') ||
    msg.toLowerCase().includes('rate limit') ||
    msg.toLowerCase().includes('too many requests') ||
    msg.toLowerCase().includes('quota')
  );
}

function isTransientUpstreamError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    isRateLimitError(err) ||
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('overloaded') ||
    msg.includes('high demand') ||
    msg.includes('upstream_timeout') ||
    msg.includes('deadline_exceeded') ||
    msg.includes('timed out') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('fetch failed')
  );
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error('UPSTREAM_TIMEOUT')), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function extractRetryDelaySeconds(err: unknown): number | null {
  const msg = err instanceof Error ? err.message : String(err);
  const retryInMatch = msg.match(/retry in\s+(\d+(?:\.\d+)?)s/i);
  if (retryInMatch) {
    const secs = Number(retryInMatch[1]);
    if (!Number.isNaN(secs) && secs > 0) return secs;
  }
  const retryDelayMatch = msg.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i);
  if (retryDelayMatch) {
    const secs = Number(retryDelayMatch[1]);
    if (!Number.isNaN(secs) && secs > 0) return secs;
  }
  return null;
}

async function withGeminiRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (!isTransientUpstreamError(err) || attempt === maxRetries) {
        throw err;
      }
      const suggestedSecs = extractRetryDelaySeconds(err);
      // If upstream explicitly tells us to wait > 4s, bail out fast so caller can fall back to another model
      if (suggestedSecs !== null && suggestedSecs > 4) {
        throw err;
      }
      const baseMs =
        suggestedSecs !== null
          ? Math.min(3500, Math.ceil(suggestedSecs * 1000) + 200)
          : 700 * Math.pow(2, attempt);
      const jitterMs = Math.floor(Math.random() * 200);
      await sleep(baseMs + jitterMs);
    }
  }
  throw lastError;
}

function stripVocalBurstTagsForLiteTts(parts: TtsPartInput[]): TtsPartInput[] {
  return parts.map((p) => ({
    ...p,
    text: p.text
      .replace(/<\s*(breath|gasp)\s*>/gi, ' ... ')
      .replace(/<\s*laugh\s*>/gi, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim(),
  }));
}

async function generateContentWithModelFallback(
  primaryModel: string,
  fallbackModel: string | null,
  makeRequest: (model: string) => Promise<GenerateContentResponse>,
  timeoutMs = 18000
) {
  try {
    // When a fallback model exists, fail over quickly instead of retrying an overloaded primary
    const primaryRetries = fallbackModel && fallbackModel !== primaryModel ? 0 : 1;
    return await withGeminiRetry(
      () => withTimeout(makeRequest(primaryModel), timeoutMs),
      primaryRetries
    );
  } catch (err) {
    if (fallbackModel && fallbackModel !== primaryModel && isTransientUpstreamError(err)) {
      return await withGeminiRetry(
        () => withTimeout(makeRequest(fallbackModel), timeoutMs),
        1
      );
    }
    throw err;
  }
}

interface TtsPartInput {
  text: string;
  speechMetadata?: {
    speaker?: string;
    style?: string;
  };
}

async function generateTtsAudio(params: {
  model: string;
  parts: TtsPartInput[];
  speechConfig: Record<string, unknown>;
  fallbackModel?: string;
}): Promise<{ audioBase64: string; modelUsed: string }> {
  const invokeModel = async (targetModel: string, targetParts: TtsPartInput[]): Promise<string> => {
    const buildRequest = (parts: TtsPartInput[]) => ({
      model: targetModel,
      contents: [
        {
          role: 'user',
          parts,
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: params.speechConfig,
      },
    });

    try {
      const aiBeta = getAiClient('v1beta');
      const response = await aiBeta.models.generateContent(buildRequest(targetParts));
      return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data ?? '';
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('speechMetadata')) {
        try {
          const aiAlpha = getAiClient('v1alpha');
          const response = await aiAlpha.models.generateContent(buildRequest(targetParts));
          return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data ?? '';
        } catch (alphaErr) {
          const alphaMsg = alphaErr instanceof Error ? alphaErr.message : String(alphaErr);
          if (alphaMsg.includes('speechMetadata')) {
            const aiBeta = getAiClient('v1beta');
            const plainParts = targetParts.map((p) => {
              const style = p.speechMetadata?.style;
              return {
                text: style ? `[Voice direction: ${style}]\n${p.text}` : p.text,
              };
            });
            const response = await aiBeta.models.generateContent(buildRequest(plainParts));
            return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data ?? '';
          }
          throw alphaErr;
        }
      }
      throw err;
    }
  };

  try {
    const primaryRetries =
      params.fallbackModel && params.fallbackModel !== params.model ? 0 : 1;
    const audioBase64 = await withGeminiRetry(
      () => withTimeout(invokeModel(params.model, params.parts), 24000),
      primaryRetries
    );
    return { audioBase64, modelUsed: params.model };
  } catch (err) {
    if (
      params.fallbackModel &&
      params.fallbackModel !== params.model &&
      isTransientUpstreamError(err)
    ) {
      const fallbackParts =
        params.fallbackModel === 'gemini-3.8-flash-lite-tts'
          ? stripVocalBurstTagsForLiteTts(params.parts)
          : params.parts;
      const audioBase64 = await withGeminiRetry(
        () => withTimeout(invokeModel(params.fallbackModel!, fallbackParts), 24000),
        1
      );
      return { audioBase64, modelUsed: params.fallbackModel };
    }
    throw err;
  }
}

function concatenateWavBuffers(buffers: Buffer[]): Buffer {
  if (buffers.length === 0) {
    return Buffer.alloc(0);
  }
  if (buffers.length === 1) {
    return buffers[0];
  }

  const header = Buffer.from(buffers[0].subarray(0, 44));
  const pcmChunks = buffers.map((buf) => buf.subarray(44));
  const combinedPcm = Buffer.concat(pcmChunks);

  header.writeUInt32LE(36 + combinedPcm.length, 4);
  header.writeUInt32LE(combinedPcm.length, 40);

  return Buffer.concat([header, combinedPcm]);
}

function splitTextForTts(text: string, maxChunkLength = 4500): string[] {
  const normalized = text.trim();
  if (normalized.length <= maxChunkLength) {
    return [normalized];
  }

  const paragraphs = normalized.split(/\n+/).filter((p) => p.trim().length > 0);
  const chunks: string[] = [];
  let current = '';

  for (const para of paragraphs) {
    if (para.length > maxChunkLength) {
      if (current) {
        chunks.push(current.trim());
        current = '';
      }
      const sentences = para.split(/(?<=[.!؟?\n])\s+/);
      let sentenceBuffer = '';
      for (const sentence of sentences) {
        if ((sentenceBuffer + ' ' + sentence).length > maxChunkLength && sentenceBuffer) {
          chunks.push(sentenceBuffer.trim());
          sentenceBuffer = sentence;
        } else {
          sentenceBuffer = sentenceBuffer ? `${sentenceBuffer} ${sentence}` : sentence;
        }
      }
      if (sentenceBuffer.trim()) {
        chunks.push(sentenceBuffer.trim());
      }
      continue;
    }

    if ((current + '\n' + para).length > maxChunkLength && current) {
      chunks.push(current.trim());
      current = para;
    } else {
      current = current ? `${current}\n${para}` : para;
    }
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks;
}

function formatGeminiError(err: unknown): { status: number; message: string; code: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);

  if (rawMessage === 'MISSING_API_KEY') {
    return {
      status: 500,
      code: 'MISSING_API_KEY',
      message: 'کلید API تنظیم نشده است. لطفاً کلید GEMINI_API_KEY را در تنظیمات بررسی کنید.',
    };
  }

  if (rawMessage === 'INVALID_URL' || rawMessage === 'INVALID_URL_SCHEME') {
    return {
      status: 400,
      code: 'INVALID_URL',
      message: 'لینک واردشده معتبر نیست. لطفاً آدرس را با http:// یا https:// وارد کنید.',
    };
  }

  if (rawMessage === 'BLOCKED_URL_HOST') {
    return {
      status: 400,
      code: 'BLOCKED_URL_HOST',
      message: 'دسترسی به آدرس‌های داخلی یا خصوصی مجاز نیست. لطفاً یک لینک عمومی اینترنتی وارد کنید.',
    };
  }

  if (rawMessage === 'FETCH_TOO_LARGE') {
    return {
      status: 413,
      code: 'FETCH_TOO_LARGE',
      message: 'حجم فایل دریافتی از سقف مجاز (۱۰ مگابایت برای صوت / ۲ مگابایت برای متن) بیشتر است.',
    };
  }

  if (rawMessage.startsWith('FETCH_HTTP_')) {
    return {
      status: 502,
      code: 'FETCH_FAILED',
      message: `دریافت فایل از اینترنت ناموفق بود (${rawMessage.replace('FETCH_HTTP_', 'HTTP ')}).`,
    };
  }

  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('403')) {
    return {
      status: 403,
      code: 'API_KEY_ERROR',
      message: 'دسترسی کلید API معتبر نیست. لطفاً کلید خود را در بخش Settings > Secrets بررسی کنید.',
    };
  }

  if (isRateLimitError(err)) {
    const retrySecs = extractRetryDelaySeconds(err);
    const isDailyQuota = /perday|daily|rpd/i.test(rawMessage);
    if (isDailyQuota) {
      return {
        status: 429,
        code: 'QUOTA_EXCEEDED',
        message:
          'سقف مصرف روزانه رایگان این کلید API توسط سرویس گوگل موقتاً پر شده است. این محدودیت بدون نیاز به خرید پلن، هر ۲۴ ساعت (نیمه‌شب به وقت اقیانوس آرام) به‌طور خودکار بازنشانی می‌شود؛ همچنین در صورت داشتن کلید رایگان دیگر می‌توانید آن را در بخش Settings > Secrets جایگزین کنید.',
      };
    }
    const waitHint = retrySecs
      ? `لطفاً حدود ${Math.max(5, Math.ceil(retrySecs))} ثانیه صبر کرده و دوباره تلاش کنید.`
      : 'لطفاً چند ثانیه صبر کرده و دوباره تلاش کنید.';
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED',
      message: `محدودیت درخواست در دقیقه (Rate Limit) موقتاً پر شده است. ${waitHint}`,
    };
  }

  if (rawMessage === 'UPSTREAM_TIMEOUT') {
    return {
      status: 504,
      code: 'UPSTREAM_TIMEOUT',
      message: 'زمان پاسخ‌گویی سرویس هوش مصنوعی طولانی شد. لطفاً چند ثانیه بعد دوباره تلاش کنید.',
    };
  }

  const lowerMsg = rawMessage.toLowerCase();
  if (
    lowerMsg.includes('503') ||
    lowerMsg.includes('unavailable') ||
    lowerMsg.includes('overloaded') ||
    lowerMsg.includes('high demand')
  ) {
    return {
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
      message:
        'سرویس هوش مصنوعی در حال حاضر با ترافیک بالا روبه‌روست (High Demand). لطفاً چند ثانیه صبر کرده و دوباره تلاش کنید.',
    };
  }

  try {
    const parsed = JSON.parse(rawMessage) as { error?: { message?: string; code?: number } };
    if (parsed?.error?.message) {
      return {
        status: parsed.error.code && parsed.error.code >= 400 && parsed.error.code < 600 ? parsed.error.code : 500,
        code: 'SYNTHESIS_FAILED',
        message: parsed.error.message,
      };
    }
  } catch {
    // Non-JSON error message
  }

  return {
    status: 500,
    code: 'SYNTHESIS_FAILED',
    message: rawMessage || 'خطا در پردازش درخواست رخ داد.',
  };
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Analyze an uploaded, recorded, or URL-fetched audio sample to build a custom VoiceProfile
app.post('/api/voices/analyze-sample', async (req, res) => {
  try {
    const { audioBase64, mimeType, fileName, audioUrl, customName, preferredLang } = req.body as {
      audioBase64?: string;
      mimeType?: string;
      fileName?: string;
      audioUrl?: string;
      customName?: string;
      preferredLang?: 'auto' | 'fa' | 'en';
    };

    let resolvedBase64 = '';
    let resolvedMime = '';
    let sourceLabel = 'Uploaded Sample';

    if (audioUrl && audioUrl.trim()) {
      const fetched = await safeFetchExternalUrl(audioUrl.trim(), 10 * 1024 * 1024);
      const normMime = normalizeAudioMimeType(fetched.contentType, fetched.finalUrl);
      if (!normMime) {
        res.status(400).json({
          error: 'لینک ارسالی یک فایل صوتی معتبر (MP3, WAV, M4A, OGG, AAC, FLAC, OPUS) نیست.',
        });
        return;
      }
      resolvedBase64 = fetched.buffer.toString('base64');
      resolvedMime = normMime;
      sourceLabel = new URL(fetched.finalUrl).hostname;
    } else if (audioBase64) {
      const normMime = normalizeAudioMimeType(mimeType || '', fileName || '');
      if (!normMime) {
        res.status(400).json({
          error:
            'فرمت فایل صوتی پشتیبانی نمی‌شود. از MP3، WAV، M4A، OGG، AAC، FLAC، OPUS یا WebM استفاده کنید.',
        });
        return;
      }
      const estimatedBytes = Math.ceil((audioBase64.length * 3) / 4);
      if (estimatedBytes > 10 * 1024 * 1024) {
        res.status(413).json({ error: 'حداکثر حجم فایل صوتی ۱۰ مگابایت است.' });
        return;
      }
      resolvedBase64 = audioBase64;
      resolvedMime = normMime;
      if (fileName?.trim()) {
        sourceLabel = fileName.trim().slice(0, 60);
      }
    } else {
      res.status(400).json({ error: 'لطفاً یک فایل صوتی آپلود کنید یا لینک صوتی وارد نمایید.' });
      return;
    }

    const ai = getAiClient('v1beta');
    const analysisResponse = await generateContentWithModelFallback(
      'gemini-4-hydrogen',
      'gemini-3.1-flash-lite',
      (model) =>
        ai.models.generateContent({
          model,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: resolvedMime,
                  data: resolvedBase64,
                },
              },
              {
                text: `Analyze the speaker's voice in this audio sample carefully so we can recreate their exact vocal persona, tone, cadence, pitch range, warmth, and speaking rhythm in Text-to-Speech.
Available Gemini prebuilt voices to match closest acoustic timbre:
Female: Aoede (breezy/warm middle), Kore (firm/clear middle), Zephyr (bright/higher), Leda (soft/gentle), Despina (smooth/conversational), Callirrhoe (easy-going middle), Autonoe (bright middle), Vindemiatrix (gentle/refined), Pulcherrima (forward/broadcast).
Male: Charon (deep/informative), Puck (upbeat/energetic), Fenrir (excitable/passionate), Orus (firm/mature), Umbriel (easy-going lower-middle), Algenib (gravelly/cinematic bass), Rasalgethi (informative/news), Enceladus (breathy/intimate).

Preferred language hint from user: ${preferredLang || 'auto'}.
Return structured metadata including a rich English styleDirective describing pitch, pace, breathiness, emotional tone, pause rhythm, and accent/language delivery.`,
              },
            ],
          },
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                detectedLanguage: { type: Type.STRING, description: 'Either fa or en' },
                gender: { type: Type.STRING, description: 'Either female or male' },
                closestGeminiVoice: { type: Type.STRING, description: 'Exact prebuilt voice name from list' },
                category: { type: Type.STRING, description: 'One of: cinema, character, singer, podcast, documentary, commercial, news' },
                suggestedNameFa: { type: Type.STRING, description: 'Short Persian name for this voice persona' },
                suggestedNameEn: { type: Type.STRING, description: 'Short English name for this voice persona' },
                roleFa: { type: Type.STRING, description: '2-3 word Persian vocal role description' },
                roleEn: { type: Type.STRING, description: '2-3 word English vocal role description' },
                timbreFa: { type: Type.STRING, description: '2-3 word Persian timbre description' },
                timbreEn: { type: Type.STRING, description: '2-3 word English timbre description' },
                descriptionFa: { type: Type.STRING, description: '1 sentence Persian summary of tone & cadence' },
                descriptionEn: { type: Type.STRING, description: '1 sentence English summary of tone & cadence' },
                styleDirective: { type: Type.STRING, description: 'Detailed TTS voice persona instruction capturing exact tone, pitch, cadence, warmth, and pauses' },
                previewTextFa: { type: Type.STRING, description: 'Short natural Persian preview sentence matching this speaker vibe' },
                previewTextEn: { type: Type.STRING, description: 'Short natural English preview sentence matching this speaker vibe' },
              },
            },
          },
        })
    );

    const parsed = safeParseModelJson<Record<string, string>>(analysisResponse.text, {});

    const finalLang =
      preferredLang === 'fa' || preferredLang === 'en'
        ? preferredLang
        : parsed.detectedLanguage === 'en'
          ? 'en'
          : 'fa';

    const finalGender = parsed.gender === 'male' ? 'male' : 'female';
    const matchedVoice: GeminiVoiceName = ALLOWED_GEMINI_VOICES.includes(
      parsed.closestGeminiVoice as GeminiVoiceName
    )
      ? (parsed.closestGeminiVoice as GeminiVoiceName)
      : finalGender === 'male'
        ? 'Charon'
        : 'Aoede';

    const allowedCategories = [
      'cinema',
      'character',
      'singer',
      'podcast',
      'documentary',
      'commercial',
      'news',
    ] as const;
    const category = allowedCategories.includes(
      parsed.category as (typeof allowedCategories)[number]
    )
      ? (parsed.category as (typeof allowedCategories)[number])
      : 'podcast';

    const cleanName = (customName ?? '').trim();
    const nameFa = cleanName || parsed.suggestedNameFa || 'گوینده سفارشی';
    const nameEn = cleanName || parsed.suggestedNameEn || 'Custom Voice';

    const customProfile: VoiceProfile = {
      id: `custom-${Date.now()}`,
      geminiVoice: matchedVoice,
      language: finalLang,
      locale: finalLang === 'fa' ? 'fa-IR' : 'en-US',
      gender: finalGender,
      category,
      nameFa,
      nameEn,
      roleFa: parsed.roleFa || 'لحن سفارشی',
      roleEn: parsed.roleEn || 'Custom Persona',
      timbreFa: parsed.timbreFa || 'الهام‌گرفته از نمونه',
      timbreEn: parsed.timbreEn || 'Sample Matched',
      descriptionFa:
        parsed.descriptionFa || 'گوینده سفارشی ساخته‌شده بر اساس تحلیل لحن و بافت نمونه صوتی.',
      descriptionEn:
        parsed.descriptionEn || 'Custom narrator synthesized from analyzed audio tone and cadence.',
      styleDirective:
        parsed.styleDirective ||
        'Adopt a natural, expressive vocal persona matching the analyzed tone, warmth, and cadence.',
      previewText:
        finalLang === 'fa'
          ? parsed.previewTextFa ||
            `سلام، من ${nameFa} هستم؛ این صدا بر اساس لحن و ریتم نمونه صوتی شما ساخته شده است.`
          : parsed.previewTextEn ||
            `Hello, I'm ${nameEn}. My tone and pacing were modeled directly from your audio sample.`,
      isCustom: true,
      sourceNote: sourceLabel,
    };

    res.json({ voice: customProfile });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// Fetch script text from a public internet URL (HTML page, plain text, or audio file transcription)
app.post('/api/import/text-from-url', async (req, res) => {
  try {
    const { url } = req.body as { url?: string };
    if (!url || !url.trim()) {
      res.status(400).json({ error: 'لطفاً یک لینک اینترنتی وارد کنید.' });
      return;
    }

    const fetched = await safeFetchExternalUrl(url.trim(), 10 * 1024 * 1024);
    const audioMime = normalizeAudioMimeType(fetched.contentType, fetched.finalUrl);

    if (audioMime) {
      const ai = getAiClient('v1beta');
      const transcribeResp = await generateContentWithModelFallback(
        'gemini-3.5-transcribe',
        'gemini-3.1-flash-lite',
        (model) =>
          ai.models.generateContent({
            model,
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType: audioMime,
                    data: fetched.buffer.toString('base64'),
                  },
                },
                {
                  text: 'Transcribe the spoken audio accurately in its original language (Persian or English) with clean punctuation.',
                },
              ],
            },
          })
      );
      const text = (transcribeResp.text ?? '').trim().slice(0, 12000);
      if (!text) {
        res.status(422).json({ error: 'متنی از فایل صوتی استخراج نشد.' });
        return;
      }
      res.json({ text, sourceType: 'audio' });
      return;
    }

    if (fetched.buffer.byteLength > 2 * 1024 * 1024) {
      res.status(413).json({ error: 'حجم صفحه متنی نباید بیشتر از ۲ مگابایت باشد.' });
      return;
    }

    const rawText = fetched.buffer.toString('utf8');
    const isHtml =
      fetched.contentType.includes('text/html') ||
      fetched.contentType.includes('application/xhtml') ||
      /<html[\s>]/i.test(rawText.slice(0, 500));

    const extracted = isHtml
      ? extractReadableTextFromHtml(rawText)
      : rawText.trim().slice(0, 12000);

    if (!extracted) {
      res.status(422).json({ error: 'متن قابل استفاده‌ای در این لینک یافت نشد.' });
      return;
    }

    res.json({ text: extracted, sourceType: 'text' });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// Transcribe an uploaded audio file directly into script text
app.post('/api/import/transcribe-audio', async (req, res) => {
  try {
    const { audioBase64, mimeType, fileName } = req.body as {
      audioBase64?: string;
      mimeType?: string;
      fileName?: string;
    };

    if (!audioBase64) {
      res.status(400).json({ error: 'فایل صوتی معتبر ارسال نشده است.' });
      return;
    }

    const normMime = normalizeAudioMimeType(mimeType || '', fileName || '');
    if (!normMime) {
      res.status(400).json({
        error: 'فرمت فایل صوتی پشتیبانی نمی‌شود. از MP3، WAV، M4A، OGG، AAC، FLAC یا WebM استفاده کنید.',
      });
      return;
    }

    const estimatedBytes = Math.ceil((audioBase64.length * 3) / 4);
    if (estimatedBytes > 10 * 1024 * 1024) {
      res.status(413).json({ error: 'حداکثر حجم فایل صوتی ۱۰ مگابایت است.' });
      return;
    }

    const ai = getAiClient('v1beta');
    const response = await generateContentWithModelFallback(
      'gemini-3.5-transcribe',
      'gemini-3.1-flash-lite',
      (model) =>
        ai.models.generateContent({
          model,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: normMime,
                  data: audioBase64,
                },
              },
              {
                text: 'Transcribe the spoken audio accurately in its original language (Persian or English) with clean punctuation.',
              },
            ],
          },
        })
    );

    const text = (response.text ?? '').trim().slice(0, 12000);
    if (!text) {
      res.status(422).json({ error: 'متنی از فایل صوتی تشخیص داده نشد.' });
      return;
    }

    res.json({ text });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// Intelligently annotate a narration script with natural delivery cues (..., ،, <breath>, <laugh>, <gasp>)
app.post('/api/script/auto-cues', async (req, res) => {
  try {
    const { text, toneId, pace } = req.body as {
      text?: string;
      toneId?: DeliveryToneId;
      pace?: PacePreset;
    };

    const rawText = (text ?? '').trim();
    if (!rawText) {
      res.status(400).json({ error: 'لطفاً ابتدا متنی در ویرایشگر وارد کنید.' });
      return;
    }
    if (rawText.length > 12000) {
      res.status(400).json({ error: 'حداکثر طول متن ۱۲۰۰۰ کاراکتر است.' });
      return;
    }

    const toneObj = TONE_OPTIONS.find((t) => t.id === toneId);
    const paceObj = pace ? PACE_DIRECTIVES[pace] : undefined;
    const ai = getAiClient('v1beta');

    const annotateChunk = async (chunkText: string) => {
      const response = await generateContentWithModelFallback(
        'gemini-3.1-flash-lite',
        'gemini-4-hydrogen',
        (model) =>
          ai.models.generateContent({
            model,
            contents: `Original narration script:\n"""\n${chunkText}\n"""\n\nTarget tone: ${toneObj?.directive || 'natural expressive narration'}\nTarget pace: ${paceObj?.directive || 'balanced natural pacing'}`,
            config: {
              ...(model === 'gemini-4-hydrogen'
                ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                : {}),
              systemInstruction: `You are an expert bilingual (Persian and English) voice director for studio narration.
Insert expressive TTS performance cues naturally into the user's exact script so a voice actor reads it with human breath, cadence, and emotional weight.

STRICT RULES:
1. Preserve 100% of the original words, spelling, language, and meaning verbatim. NEVER translate, paraphrase, rewrite, add commentary words, or delete words.
2. Only insert these allowed cues where genuinely helpful:
   - "..." for meaningful dramatic or reflective pauses between thoughts or before key reveals.
   - "،" (in Persian) or "," (in English) only if a clause clearly needs a light breathing beat.
   - "<breath>" sparingly (1–3 times max per paragraph) before a heartfelt opening, heavy emotional shift, or long passage.
   - "<laugh>" ONLY if there is genuine warmth, humor, or lightheartedness in the text.
   - "<gasp>" ONLY if there is unmistakable astonishment or sudden dramatic shock in the text.
3. Keep cues tasteful and studio-grade—never clutter every sentence. Remove duplicate existing cues if redundant.
4. Return ONLY valid JSON with annotatedText and cueCount.`,
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  annotatedText: {
                    type: Type.STRING,
                    description: 'The exact original script enhanced cleanly with natural TTS delivery cues.',
                  },
                  cueCount: {
                    type: Type.INTEGER,
                    description: 'Approximate count of inserted or refined cues.',
                  },
                },
                required: ['annotatedText'],
              },
            },
          })
      );

      const parsed = safeParseModelJson<{ annotatedText?: string; cueCount?: number }>(
        response.text,
        {}
      );
      return {
        annotatedText: (parsed.annotatedText ?? '').trim(),
        cueCount: typeof parsed.cueCount === 'number' ? parsed.cueCount : 0,
      };
    };

    const chunks = splitTextForTts(rawText, 2400);
    const annotatedParts: string[] = [];
    let totalCueCount = 0;

    for (let i = 0; i < chunks.length; i += 2) {
      if (i > 0) {
        await sleep(200);
      }
      const pair = chunks.slice(i, i + 2);
      const results = await Promise.all(pair.map((chunk) => annotateChunk(chunk)));
      for (const r of results) {
        if (r.annotatedText) {
          annotatedParts.push(r.annotatedText);
          totalCueCount += r.cueCount;
        }
      }
    }

    const annotatedText = annotatedParts.join('\n\n').trim().slice(0, 12000);
    if (!annotatedText) {
      res.status(502).json({ error: 'امکان تنظیم نشانگرها برای این متن فراهم نشد.' });
      return;
    }

    res.json({
      annotatedText,
      cueCount: totalCueCount,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// Recommend ideal topic/genre, narrator voice, tone, and pace based on the script
app.post('/api/script/recommend', async (req, res) => {
  try {
    const { text, availableVoices } = req.body as {
      text?: string;
      availableVoices?: Array<{
        id: string;
        nameFa: string;
        nameEn: string;
        language: string;
        gender: string;
        category: string;
        roleFa: string;
        roleEn: string;
        timbreEn: string;
        isCustom?: boolean;
      }>;
    };

    const rawText = (text ?? '').trim();
    if (!rawText) {
      res.status(400).json({ error: 'لطفاً ابتدا متنی برای تحلیل وارد کنید.' });
      return;
    }
    if (rawText.length > 12000) {
      res.status(400).json({ error: 'حداکثر طول متن ۱۲۰۰۰ کاراکتر است.' });
      return;
    }

    const voiceRoster =
      Array.isArray(availableVoices) && availableVoices.length > 0
        ? availableVoices.slice(0, 120)
        : VOICE_PROFILES.map((v) => ({
            id: v.id,
            nameFa: v.nameFa,
            nameEn: v.nameEn,
            language: v.language,
            gender: v.gender,
            category: v.category,
            roleFa: v.roleFa,
            roleEn: v.roleEn,
            timbreEn: v.timbreEn,
            isCustom: false,
          }));

    const validVoiceIds = new Set(voiceRoster.map((v) => v.id));
    const validTones: DeliveryToneId[] = [
      'natural',
      'news',
      'storyteller',
      'commercial',
      'educational',
      'cinematic',
      'vocal',
      'calm',
    ];
    const validCategories: VoiceCategory[] = [
      'cinema',
      'character',
      'singer',
      'podcast',
      'documentary',
      'commercial',
      'news',
    ];
    const validPaces: PacePreset[] = ['slow', 'normal', 'brisk'];

    const sanitizePromptField = (val: unknown, maxLen = 60) =>
      String(val ?? '')
        .replace(/[\r\n]+/g, ' ')
        .trim()
        .slice(0, maxLen);

    const rosterSummary = voiceRoster
      .map(
        (v) =>
          `- id="${sanitizePromptField(v.id, 48)}" | lang=${sanitizePromptField(v.language, 8)} | gender=${sanitizePromptField(v.gender, 12)} | category=${sanitizePromptField(v.category, 24)} | role=${sanitizePromptField(v.roleEn, 60)} | timbre=${sanitizePromptField(v.timbreEn, 60)}${v.isCustom ? ' | CUSTOM_VOICE' : ''}`
      )
      .join('\n');

    const ai = getAiClient('v1beta');
    const response = await generateContentWithModelFallback(
      'gemini-4-hydrogen',
      'gemini-3.1-flash-lite',
      (model) =>
        ai.models.generateContent({
          model,
          contents: `Analyze this script and choose the best topic framing, narrator voice, alternative voices, tone, and pace.\n\nScript:\n"""\n${rawText.slice(0, 8000)}\n"""\n\nAvailable Voice Profiles:\n${rosterSummary}`,
          config: {
            ...(model === 'gemini-4-hydrogen'
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
            systemInstruction: `You are an expert audio producer and casting director for a bilingual Persian/English studio.
Pick voice IDs strictly from the provided Available Voice Profiles list matching the script language (prefer Persian voices for Persian text, English voices for English text, and match custom voices if explicitly tailored).
Pick category from: cinema, character, singer, podcast, documentary, commercial, news.
Pick recommendedToneId from: natural, news, storyteller, commercial, educational, cinematic, vocal, calm.
Pick recommendedPace from: slow, normal, brisk.
Write clear, natural Persian and English fields.`,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                topicFa: { type: Type.STRING, description: '2-5 word Persian topic/theme of the text' },
                topicEn: { type: Type.STRING, description: '2-5 word English topic/theme of the text' },
                category: { type: Type.STRING, description: 'One of: cinema, character, singer, podcast, documentary, commercial, news' },
                audienceFa: { type: Type.STRING, description: 'Short Persian description of best use case / audience' },
                audienceEn: { type: Type.STRING, description: 'Short English description of best use case / audience' },
                recommendedVoiceId: { type: Type.STRING, description: 'Exact id of best matching voice profile' },
                alternativeVoiceIds: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Up to 2 distinct alternative voice ids from the list',
                },
                recommendedToneId: { type: Type.STRING, description: 'Best tone id' },
                recommendedPace: { type: Type.STRING, description: 'slow, normal, or brisk' },
                recommendedStyleFa: { type: Type.STRING, description: 'Short Persian style/atmosphere label' },
                recommendedStyleEn: { type: Type.STRING, description: 'Short English style/atmosphere label' },
                reasoningFa: { type: Type.STRING, description: '1-2 crisp sentences in Persian explaining why this topic & voice fit' },
                reasoningEn: { type: Type.STRING, description: '1-2 crisp sentences in English explaining why this topic & voice fit' },
              },
              required: [
                'topicFa',
                'topicEn',
                'category',
                'audienceFa',
                'audienceEn',
                'recommendedVoiceId',
                'alternativeVoiceIds',
                'recommendedToneId',
                'recommendedPace',
                'reasoningFa',
                'reasoningEn',
              ],
            },
          },
        })
    );

    const raw = safeParseModelJson<Partial<ScriptRecommendation>>(response.text, {});
    const fallbackVoiceId = /[\u0600-\u06FF]/.test(rawText) ? 'fa-farid' : 'en-aria';

    const recommendedVoiceId =
      raw.recommendedVoiceId && validVoiceIds.has(raw.recommendedVoiceId)
        ? raw.recommendedVoiceId
        : fallbackVoiceId;

    const alternativeVoiceIds = Array.isArray(raw.alternativeVoiceIds)
      ? raw.alternativeVoiceIds
          .filter((id) => id !== recommendedVoiceId && validVoiceIds.has(id))
          .slice(0, 2)
      : [];

    const category: VoiceCategory =
      raw.category && validCategories.includes(raw.category)
        ? raw.category
        : 'podcast';

    const recommendedToneId: DeliveryToneId =
      raw.recommendedToneId && validTones.includes(raw.recommendedToneId)
        ? raw.recommendedToneId
        : 'natural';

    const recommendedPace: PacePreset =
      raw.recommendedPace && validPaces.includes(raw.recommendedPace)
        ? raw.recommendedPace
        : 'normal';

    const recommendation: ScriptRecommendation = {
      topicFa: raw.topicFa || 'روایت و محتوای صوتی',
      topicEn: raw.topicEn || 'Audio Narration',
      category,
      audienceFa: raw.audienceFa || 'مناسب پادکست، ویدئو و محتوای آموزشی',
      audienceEn: raw.audienceEn || 'Suitable for podcasts, video, and educational audio',
      recommendedVoiceId,
      alternativeVoiceIds,
      recommendedToneId,
      recommendedPace,
      recommendedStyleFa: raw.recommendedStyleFa || '',
      recommendedStyleEn: raw.recommendedStyleEn || '',
      reasoningFa: raw.reasoningFa || 'بر اساس ساختار، واژگان و حس متن انتخاب شده است.',
      reasoningEn: raw.reasoningEn || 'Selected based on the script structure, register, and emotional cadence.',
    };

    res.json({ recommendation });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

app.post('/api/tts/preview', async (req, res) => {
  try {
    const { voiceId, customVoice, customText } = req.body as {
      voiceId?: string;
      customVoice?: VoiceProfile;
      customText?: string;
    };
    const voice = voiceId ? resolveVoiceProfile(voiceId, customVoice) : null;
    if (!voice) {
      res.status(400).json({ error: 'صدای انتخاب‌شده معتبر نیست.' });
      return;
    }

    const cleanCustom =
      typeof customText === 'string' ? customText.trim().slice(0, 240) : '';
    const textToSpeak = cleanCustom || voice.previewText;
    // Use high-throughput gemini-3.8-flash-lite-tts by default for previews (supports speechMetadata.style),
    // and reserve gemini-3.8-flash-tts for custom Voice Design personas with automatic fallback to lite-tts.
    const primaryModel = voice.isCustom
      ? 'gemini-3.8-flash-tts'
      : 'gemini-3.8-flash-lite-tts';
    const fallbackModel = voice.isCustom
      ? 'gemini-3.8-flash-lite-tts'
      : 'gemini-3.8-flash-tts';

    const baseKey = voice.isCustom ? `${voice.id}:${voice.styleDirective}` : voice.id;
    const cacheKey = cleanCustom ? `${baseKey}::${cleanCustom}` : baseKey;
    const cached = previewCache.get(cacheKey);
    if (cached) {
      res.json({
        audioBase64: cached,
        mimeType: 'audio/wav',
        modelUsed: primaryModel,
      });
      return;
    }

    let pending = previewInFlight.get(cacheKey);
    if (!pending) {
      pending = generateTtsAudio({
        model: primaryModel,
        fallbackModel,
        parts: [
          {
            text: textToSpeak,
            speechMetadata: {
              style: voice.styleDirective,
            },
          },
        ],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: voice.geminiVoice,
            },
          },
        },
      }).finally(() => {
        previewInFlight.delete(cacheKey);
      });
      previewInFlight.set(cacheKey, pending);
    }

    const result = await pending;
    if (!result.audioBase64) {
      res.status(502).json({ error: 'خروجی صوتی از سرویس دریافت نشد.' });
      return;
    }

    if (previewCache.size >= 240) {
      const oldestKey = previewCache.keys().next().value;
      if (oldestKey) previewCache.delete(oldestKey);
    }
    previewCache.set(cacheKey, result.audioBase64);
    res.json({
      audioBase64: result.audioBase64,
      mimeType: 'audio/wav',
      modelUsed: result.modelUsed,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

app.post('/api/tts/synthesize', async (req, res) => {
  try {
    const body = req.body as SynthesizeSingleRequest | SynthesizeDialogueRequest;

    if (!body || (body.mode !== 'single' && body.mode !== 'dialogue')) {
      res.status(400).json({ error: 'درخواست نامعتبر است.' });
      return;
    }

    if (body.mode === 'single') {
      const text = (body.text ?? '').trim();
      if (!text) {
        res.status(400).json({ error: 'لطفاً متنی برای تبدیل به نریشن وارد کنید.' });
        return;
      }
      if (text.length > 12000) {
        res.status(400).json({ error: 'حداکثر طول متن در هر مرحله ۱۲۰۰۰ کاراکتر است.' });
        return;
      }

      const voice = resolveVoiceProfile(body.voiceId, body.customVoice);
      if (!voice) {
        res.status(400).json({ error: 'صدای انتخاب‌شده یافت نشد.' });
        return;
      }

      const tone = TONE_OPTIONS.find((t) => t.id === body.toneId);
      const pace = PACE_DIRECTIVES[body.pace] ?? PACE_DIRECTIVES.normal;

      const styleParts: string[] = [voice.styleDirective];
      if (body.languageHint === 'fa') {
        styleParts.push(
          'Primary script language is Persian (Farsi). Pronounce any embedded English terms naturally.'
        );
      } else if (body.languageHint === 'en') {
        styleParts.push('Primary script language is English.');
      } else {
        styleParts.push(
          'Read Persian (Farsi) and English segments naturally in their native pronunciation.'
        );
      }

      if (body.toneId === 'custom' && body.customStyle?.trim()) {
        styleParts.push(`Delivery style: ${body.customStyle.trim()}.`);
      } else if (tone?.directive) {
        styleParts.push(`Tone: ${tone.directive}.`);
      }

      styleParts.push(pace.directive);
      const combinedStyle = styleParts.join(' ');

      const chunks = splitTextForTts(text);
      const wavBuffers: Buffer[] = [];
      // Reserve flagship gemini-3.8-flash-tts for custom Voice Design or scripted vocal bursts (<breath>, <laugh>, <gasp>),
      // using high-throughput gemini-3.8-flash-lite-tts by default with cross-model fallback on rate limits.
      const requiresFlagshipTts =
        Boolean(voice.isCustom) ||
        body.toneId === 'custom' ||
        /<(breath|laugh|gasp)>/i.test(text);
      const primaryModel = requiresFlagshipTts
        ? 'gemini-3.8-flash-tts'
        : 'gemini-3.8-flash-lite-tts';
      const fallbackModel = requiresFlagshipTts
        ? 'gemini-3.8-flash-lite-tts'
        : 'gemini-3.8-flash-tts';

      let lastModelUsed = primaryModel;
      for (let i = 0; i < chunks.length; i++) {
        if (i > 0) {
          await sleep(300);
        }
        const chunk = chunks[i];
        const result = await generateTtsAudio({
          model: primaryModel,
          fallbackModel,
          parts: [
            {
              text: chunk,
              speechMetadata: {
                style: combinedStyle,
              },
            },
          ],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: voice.geminiVoice,
              },
            },
          },
        });

        if (!result.audioBase64) {
          res.status(502).json({
            error: 'مدل نتوانست برای بخشی از متن صدا تولید کند. لطفاً متن را بررسی کنید.',
          });
          return;
        }
        lastModelUsed = result.modelUsed;
        wavBuffers.push(Buffer.from(result.audioBase64, 'base64'));
      }

      const finalWav = concatenateWavBuffers(wavBuffers);
      res.json({
        audioBase64: finalWav.toString('base64'),
        mimeType: 'audio/wav',
        modelUsed: lastModelUsed,
      });
      return;
    }

    // Dual-speaker dialogue mode using gemini-3.8-flash-tts (with retry resilience)
    const validTurns = (body.turns ?? []).filter((t) => t.text && t.text.trim().length > 0);
    if (validTurns.length === 0) {
      res.status(400).json({ error: 'حداقل یک خط دیالوگ وارد کنید.' });
      return;
    }

    const totalLength = validTurns.reduce((sum, t) => sum + t.text.length, 0);
    if (totalLength > 10000) {
      res.status(400).json({ error: 'مجموع متن دیالوگ نباید بیشتر از ۱۰۰۰۰ کاراکتر باشد.' });
      return;
    }

    const voiceA = body.speakerA?.voiceId
      ? resolveVoiceProfile(body.speakerA.voiceId, body.speakerA.customVoice)
      : null;
    const voiceB = body.speakerB?.voiceId
      ? resolveVoiceProfile(body.speakerB.voiceId, body.speakerB.customVoice)
      : null;
    if (!voiceA || !voiceB) {
      res.status(400).json({ error: 'گوینده‌های دیالوگ را به درستی انتخاب کنید.' });
      return;
    }

    const speakerAKey = 'SpeakerA';
    const speakerBKey = 'SpeakerB';

    const toneA = TONE_OPTIONS.find((t) => t.id === body.speakerA.toneId);
    const toneB = TONE_OPTIONS.find((t) => t.id === body.speakerB.toneId);

    const styleA = `${voiceA.styleDirective} ${toneA?.directive ? `Tone: ${toneA.directive}.` : ''}`.trim();
    const styleB = `${voiceB.styleDirective} ${toneB?.directive ? `Tone: ${toneB.directive}.` : ''}`.trim();

    const parts: TtsPartInput[] = validTurns.map((turn) => {
      const isA = turn.speaker === 'A';
      const speakerKey = isA ? speakerAKey : speakerBKey;
      return {
        text: `${speakerKey}: ${turn.text.trim()}`,
        speechMetadata: {
          speaker: speakerKey,
          style: isA ? styleA : styleB,
        },
      };
    });

    const result = await generateTtsAudio({
      model: 'gemini-3.8-flash-tts',
      parts,
      speechConfig: {
        multiSpeakerVoiceConfig: {
          speakerVoiceConfigs: [
            {
              speaker: speakerAKey,
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: voiceA.geminiVoice },
              },
            },
            {
              speaker: speakerBKey,
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: voiceB.geminiVoice },
              },
            },
          ],
        },
      },
    });

    if (!result.audioBase64) {
      res.status(502).json({ error: 'خروجی صوتی دیالوگ دریافت نشد.' });
      return;
    }

    res.json({
      audioBase64: result.audioBase64,
      mimeType: 'audio/wav',
      modelUsed: result.modelUsed,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// Guarantee JSON responses for unknown /api routes and API errors (never HTML)
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'مسیر درخواست‌شده یافت نشد.' });
});

app.use(
  '/api',
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    const errObj = err as { type?: string; status?: number; message?: string };
    if (errObj?.type === 'entity.too.large' || errObj?.status === 413) {
      res.status(413).json({ error: 'حجم داده ارسالی بیش از سقف مجاز است.' });
      return;
    }
    if (err instanceof SyntaxError && errObj?.status === 400) {
      res.status(400).json({ error: 'فرمت JSON درخواست نامعتبر است.' });
      return;
    }
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
);

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Avaa Narration Studio running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
