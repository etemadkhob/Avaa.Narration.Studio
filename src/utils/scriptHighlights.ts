export type HighlightKind = 'plain' | 'emphasis' | 'pause';

export interface ScriptHighlightSegment {
  text: string;
  kind: HighlightKind;
}

export interface ScriptHighlightStats {
  emphasisCount: number;
  pauseCount: number;
}

const FA_PAUSE_WORDS = new Set([
  'اما',
  'ولی',
  'زیرا',
  'بنابراین',
  'البته',
  'مثلا',
  'مثلاً',
  'گاهی',
  'اگرچه',
  'هرچند',
  'سرانجام',
  'درنهایت',
  'خلاصه',
  'شاید',
  'انگار',
  'گویا',
  'درواقع',
  'بااینحال',
  'بهرحال',
  'علاوهبراین',
]);

const EN_PAUSE_WORDS = new Set([
  'however',
  'nevertheless',
  'meanwhile',
  'therefore',
  'moreover',
  'furthermore',
  'although',
  'instead',
  'finally',
  'perhaps',
  'honestly',
  'listen',
  'wait',
  'remember',
]);

const FA_EMPHASIS_WORDS = new Set([
  'بسیار',
  'خیلی',
  'فوقالعاده',
  'شگفتانگیز',
  'بینظیر',
  'بیپایان',
  'کاملا',
  'کاملاً',
  'حتما',
  'حتماً',
  'قطعا',
  'قطعاً',
  'مطمئنا',
  'مطمئناً',
  'هرگز',
  'هیچگاه',
  'هیچوقت',
  'هیچکس',
  'همیشه',
  'همه',
  'تمام',
  'تنها',
  'فقط',
  'واقعا',
  'واقعاً',
  'اصلا',
  'اصلاً',
  'بیتردید',
  'ناگهان',
  'فورا',
  'فوراً',
  'امروز',
  'اکنون',
  'حالا',
  'هماکنون',
  'حقیقت',
  'سرنوشت',
  'راز',
  'تغییر',
  'تحول',
  'بزرگ',
  'مهم',
  'ضروری',
  'حیاتی',
  'اولین',
  'نخستین',
  'آخرین',
  'بهترین',
  'بدترین',
  'بیشترین',
  'کمترین',
  'خطر',
  'نجات',
  'پیروزی',
  'آزادی',
  'عشق',
  'امید',
  'سکوت',
  'تاریکی',
  'طوفان',
  'فریاد',
  'معجزه',
  'باورنکردنی',
  'اسرارآمیز',
  'فراموشنشدنی',
  'جادویی',
  'بیمحدودیت',
]);

const EN_EMPHASIS_WORDS = new Set([
  'never',
  'always',
  'every',
  'only',
  'truly',
  'actually',
  'literally',
  'completely',
  'absolutely',
  'definitely',
  'certainly',
  'incredible',
  'extraordinary',
  'unbelievable',
  'essential',
  'critical',
  'crucial',
  'vital',
  'massive',
  'ultimate',
  'secret',
  'truth',
  'silence',
  'storm',
  'freedom',
  'hope',
  'destiny',
  'change',
  'power',
  'now',
  'today',
  'tonight',
  'forever',
  'miracle',
  'urgent',
  'warning',
  'suddenly',
  'unforgettable',
  'best',
  'worst',
  'greatest',
  'largest',
  'highest',
  'deepest',
  'darkest',
  'brightest',
  'first',
  'last',
  'impossible',
  'must',
]);

function normalizePersianLookup(word: string): string {
  return word
    .replace(/[\u200c\u064b-\u065f\u0670]/g, '')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک');
}

function classifyWordToken(token: string): HighlightKind {
  // Numbers, years, prices, percentages
  if (/^\p{N}+(?:[.,/٫]\p{N}+)*[٪%]?$/u.test(token)) {
    return 'emphasis';
  }

  // English uppercase emphasis words (e.g., NOW, NEVER, TRUTH, AI)
  if (/^[A-Z]{2,}$/.test(token)) {
    return 'emphasis';
  }

  const lowerAscii = token.toLowerCase();
  if (EN_PAUSE_WORDS.has(lowerAscii)) {
    return 'pause';
  }
  if (EN_EMPHASIS_WORDS.has(lowerAscii)) {
    return 'emphasis';
  }

  const normalizedFa = normalizePersianLookup(token);
  if (FA_PAUSE_WORDS.has(normalizedFa)) {
    return 'pause';
  }
  if (FA_EMPHASIS_WORDS.has(normalizedFa)) {
    return 'emphasis';
  }

  // Persian superlatives ending in ترین (e.g., مهم‌ترین، زیباترین، تاریک‌ترین)
  if (normalizedFa.length >= 5 && normalizedFa.endsWith('ترین') && /^[\u0600-\u06FF]+$/.test(normalizedFa)) {
    return 'emphasis';
  }

  return 'plain';
}

const TOKENIZER_REGEX =
  /(<(?:breath|gasp|pause)>|<laugh>|\.{2,}|…|[،؛—–]|\.(?=\s|$)|,(?=\s|$)|[!؟]+|«[^»\n]{1,60}»|\*[^*\n]{1,40}\*|\p{N}+(?:[.,/٫]\p{N}+)*[٪%]?|\p{L}[\p{L}\p{N}\u200c\u064b-\u065f\u0670]*(?:['’-][\p{L}\p{N}\u200c]+)*)/giu;

export function analyzeScriptHighlights(text: string): {
  segments: ScriptHighlightSegment[];
  stats: ScriptHighlightStats;
} {
  if (!text) {
    return {
      segments: [],
      stats: { emphasisCount: 0, pauseCount: 0 },
    };
  }

  const segments: ScriptHighlightSegment[] = [];
  let emphasisCount = 0;
  let pauseCount = 0;
  let lastIndex = 0;

  const pushSegment = (segmentText: string, kind: HighlightKind) => {
    if (!segmentText) return;
    if (kind === 'emphasis') emphasisCount += 1;
    if (kind === 'pause') pauseCount += 1;

    const prev = segments[segments.length - 1];
    if (prev && prev.kind === kind && kind === 'plain') {
      prev.text += segmentText;
    } else {
      segments.push({ text: segmentText, kind });
    }
  };

  TOKENIZER_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = TOKENIZER_REGEX.exec(text)) !== null) {
    const start = match.index;
    const token = match[0];

    if (start > lastIndex) {
      pushSegment(text.slice(lastIndex, start), 'plain');
    }

    let kind: HighlightKind = 'plain';
    const lowerToken = token.toLowerCase();

    if (
      lowerToken === '<breath>' ||
      lowerToken === '<gasp>' ||
      lowerToken === '<pause>' ||
      token === '…' ||
      /^\.{2,}$/.test(token) ||
      /^[،؛—–.,]$/.test(token)
    ) {
      kind = 'pause';
    } else if (
      lowerToken === '<laugh>' ||
      /^[!؟]+$/.test(token) ||
      (token.startsWith('«') && token.endsWith('»')) ||
      (token.startsWith('*') && token.endsWith('*'))
    ) {
      kind = 'emphasis';
    } else {
      kind = classifyWordToken(token);
    }

    pushSegment(token, kind);
    lastIndex = start + token.length;
  }

  if (lastIndex < text.length) {
    pushSegment(text.slice(lastIndex), 'plain');
  }

  return {
    segments,
    stats: { emphasisCount, pauseCount },
  };
}
