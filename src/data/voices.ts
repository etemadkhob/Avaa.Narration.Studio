import type {
  DeliveryToneId,
  PacePreset,
  StudioThemeId,
  VoiceCategory,
  VoiceProfile,
} from '../types/narration.ts';

export interface StudioThemeOption {
  id: StudioThemeId;
  nameFa: string;
  nameEn: string;
  isDark: boolean;
  canvasSwatch: string;
  surfaceSwatch: string;
  accentSwatch: string;
}

export const STUDIO_THEMES: StudioThemeOption[] = [
  {
    id: 'daylight',
    nameFa: 'استودیو روشن',
    nameEn: 'Daylight',
    isDark: false,
    canvasSwatch: '#f8fafc',
    surfaceSwatch: '#ffffff',
    accentSwatch: '#0284c7',
  },
  {
    id: 'midnight',
    nameFa: 'استودیو شب',
    nameEn: 'Midnight',
    isDark: true,
    canvasSwatch: '#090d16',
    surfaceSwatch: '#111827',
    accentSwatch: '#38bdf8',
  },
  {
    id: 'editorial',
    nameFa: 'کاغذ گرم',
    nameEn: 'Warm Paper',
    isDark: false,
    canvasSwatch: '#faf8f5',
    surfaceSwatch: '#ffffff',
    accentSwatch: '#0f766e',
  },
  {
    id: 'graphite',
    nameFa: 'کابین صدا',
    nameEn: 'Graphite',
    isDark: true,
    canvasSwatch: '#131417',
    surfaceSwatch: '#1c1e23',
    accentSwatch: '#f59e0b',
  },
  {
    id: 'nordic',
    nameFa: 'مه سرد',
    nameEn: 'Nordic',
    isDark: false,
    canvasSwatch: '#eff3f8',
    surfaceSwatch: '#ffffff',
    accentSwatch: '#4f46e5',
  },
];

export const VOICE_PROFILES: VoiceProfile[] = [
  // Persian Voices (9 distinct Gemini neural voices)
  {
    id: 'fa-dilara',
    geminiVoice: 'Aoede',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'female',
    category: 'podcast',
    nameFa: 'دلارا',
    nameEn: 'Dilara',
    roleFa: 'گرم و روایتگر',
    roleEn: 'Warm Narrator',
    timbreFa: 'میانی و لطیف',
    timbreEn: 'Breezy Middle',
    descriptionFa: 'صدایی گرم، طبیعی و صمیمی؛ ایده‌آل برای پادکست، قصه‌گویی و محتوای فرهنگی.',
    descriptionEn: 'Warm, natural Persian female voice ideal for podcasts and storytelling.',
    styleDirective:
      'Speak fluent, natural standard Tehran Persian (Farsi) with warm clarity, relaxed phrasing, and authentic Persian intonation.',
    previewText:
      'سلام، من دلارا هستم. می‌توانم متن‌های فارسی شما را با لحنی گرم، صمیمی و کاملاً طبیعی به نریشن تبدیل کنم.',
  },
  {
    id: 'fa-sara',
    geminiVoice: 'Kore',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'female',
    category: 'news',
    nameFa: 'سارا',
    nameEn: 'Sara',
    roleFa: 'رسمی و خبری',
    roleEn: 'News & Corporate',
    timbreFa: 'محکم و شفاف',
    timbreEn: 'Firm Middle',
    descriptionFa: 'بیان دقیق، منسجم و حرفه‌ای برای گزارش‌های خبری، اطلاعیه‌ها و معرفی برند.',
    descriptionEn: 'Firm, articulate Persian female voice for news reports and corporate briefs.',
    styleDirective:
      'Speak fluent standard Persian (Farsi) like a poised, authoritative broadcast news presenter with crisp articulation.',
    previewText:
      'درود بر شما، من سارا هستم؛ آماده اجرای گزارش‌های خبری، بیانیه‌های رسمی و معرفی حرفه‌ای برندها با بیان دقیق.',
  },
  {
    id: 'fa-yasmin',
    geminiVoice: 'Zephyr',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'female',
    category: 'commercial',
    nameFa: 'یاسمین',
    nameEn: 'Yasmin',
    roleFa: 'جوان و درخشان',
    roleEn: 'Bright & Modern',
    timbreFa: 'زیر و پرطراوت',
    timbreEn: 'Bright Higher',
    descriptionFa: 'صدای پرانرژی و امروزی مناسب ریلز، استوری، آموزش آنلاین و ویدیوهای شبکه‌های اجتماعی.',
    descriptionEn: 'Bright, modern Persian female voice for social video, reels, and tutorials.',
    styleDirective:
      'Speak fluent contemporary Persian (Farsi) with a bright, upbeat, approachable tone suitable for modern video content.',
    previewText:
      'سلام به همگی! من یاسمین هستم؛ اگر دنبال صدای پرطراوت و امروزی برای ویدیوها و آموزش‌های خودتان هستید، انتخاب مناسبی هستم.',
  },
  {
    id: 'fa-niloufar',
    geminiVoice: 'Leda',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'female',
    category: 'documentary',
    nameFa: 'نیلوفر',
    nameEn: 'Niloufar',
    roleFa: 'آرام و ادبی',
    roleEn: 'Calm & Literary',
    timbreFa: 'ملایم و آرام‌بخش',
    timbreEn: 'Soft Middle',
    descriptionFa: 'لحن ملایم، شاعرانه و آرام‌بخش برای کتاب صوتی، شعرخوانی و فایل‌های مدیتیشن.',
    descriptionEn: 'Gentle, soothing Persian female voice for audiobooks, poetry, and meditation.',
    styleDirective:
      'Speak fluent standard Persian (Farsi) softly and poetically, with unhurried, soothing cadence and emotional nuance.',
    previewText:
      'در سکوت آرام شب، کلمات رنگ دیگری می‌گیرند. من نیلوفر هستم؛ همراه شما برای روایت داستان‌ها و کتاب‌های صوتی.',
  },
  {
    id: 'fa-parisa',
    geminiVoice: 'Despina',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'female',
    category: 'podcast',
    nameFa: 'پریسا',
    nameEn: 'Parisa',
    roleFa: 'محاوره‌ای و روان',
    roleEn: 'Conversational',
    timbreFa: 'طبیعی و متعادل',
    timbreEn: 'Smooth Middle',
    descriptionFa: 'بیان روان و دوستانه برای گفت‌وگوهای دوگوینده، پادکست‌های روزمره و راهنمای صوتی.',
    descriptionEn: 'Smooth conversational Persian female voice for dialogues and guides.',
    styleDirective:
      'Speak fluent natural Persian (Farsi) in a smooth, effortless conversational style with friendly warmth.',
    previewText:
      'سلام! من پریسا هستم و خیلی خوشحالم که می‌توانم در پادکست‌ها و راهنماهای صوتی کنار شما باشم.',
  },
  {
    id: 'fa-farid',
    geminiVoice: 'Charon',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'male',
    category: 'documentary',
    nameFa: 'فرید',
    nameEn: 'Farid',
    roleFa: 'عمیق و مستند',
    roleEn: 'Documentary',
    timbreFa: 'بم و آگاهی‌بخش',
    timbreEn: 'Informative Lower',
    descriptionFa: 'صدای بم، عمیق و مطمئن برای مستندهای علمی و طبیعت، تحلیل‌ها و روایت‌های سینمایی.',
    descriptionEn: 'Deep, calm Persian male voice crafted for documentaries and cinema.',
    styleDirective:
      'Speak fluent standard Persian (Farsi) with a rich, deep, grounded documentary narrator voice and measured pauses.',
    previewText:
      'سلام، فرید هستم. صدای من برای روایت‌های مستند، فیلم‌های کوتاه و کتاب‌های صوتی عمیق طراحی شده است.',
  },
  {
    id: 'fa-arash',
    geminiVoice: 'Puck',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'male',
    category: 'commercial',
    nameFa: 'آرش',
    nameEn: 'Arash',
    roleFa: 'پرانرژی و تبلیغاتی',
    roleEn: 'Upbeat Commercial',
    timbreFa: 'پویا و سریع',
    timbreEn: 'Upbeat Middle',
    descriptionFa: 'صدای پرشتاب و جذاب برای تیزرهای تبلیغاتی، معرفی اپلیکیشن و موشن‌گرافیک.',
    descriptionEn: 'Energetic, engaging Persian male voice for commercials and promos.',
    styleDirective:
      'Speak fluent standard Persian (Farsi) with bright, engaging, high-energy commercial enthusiasm and clear punch.',
    previewText:
      'سلام! من آرش هستم؛ آماده اجرای تیزرهای تبلیغاتی، موشن‌گرافیک و معرفی پرانرژی محصولات شما.',
  },
  {
    id: 'fa-kaveh',
    geminiVoice: 'Fenrir',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'male',
    category: 'commercial',
    nameFa: 'کاوه',
    nameEn: 'Kaveh',
    roleFa: 'پرشور و حماسی',
    roleEn: 'Epic & Dramatic',
    timbreFa: 'بم و مقتدر',
    timbreEn: 'Excitable Lower',
    descriptionFa: 'صدایی پرصلابت و تاثیرگذار برای تریلرها، روایت‌های تاریخی و ویدیوهای انگیزشی.',
    descriptionEn: 'Resonant, passionate Persian male voice for trailers and epic storytelling.',
    styleDirective:
      'Speak fluent standard Persian (Farsi) with a resonant, dramatic, passionate storytelling presence.',
    previewText:
      'درود، کاوه هستم. لحن مقتدر و پرشور من برای تریلرها، روایت‌های تاریخی و متون تاثیرگذار ساخته شده است.',
  },
  {
    id: 'fa-behzad',
    geminiVoice: 'Orus',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'male',
    category: 'news',
    nameFa: 'بهزاد',
    nameEn: 'Behzad',
    roleFa: 'متین و رسمی',
    roleEn: 'Formal Broadcast',
    timbreFa: 'پخته و سنجیده',
    timbreEn: 'Firm Lower-Middle',
    descriptionFa: 'صدای سنجیده و رسمی برای اخبار، گزارش‌های سازمانی، پادکست‌های اقتصادی و آموزشی.',
    descriptionEn: 'Mature, formal Persian male voice for news, finance, and institutional narration.',
    styleDirective:
      'Speak fluent standard Persian (Farsi) with a calm, measured, authoritative executive and broadcast tone.',
    previewText:
      'با درود، من بهزاد هستم؛ مناسب اجرای گزارش‌های تحلیلی، اخبار اقتصادی و محتوای رسمی سازمان‌ها.',
  },

  // English Voices (9 distinct Gemini neural voices)
  {
    id: 'en-aria',
    geminiVoice: 'Callirrhoe',
    language: 'en',
    locale: 'en-US',
    gender: 'female',
    category: 'podcast',
    nameFa: 'آریا (Aria)',
    nameEn: 'Aria',
    roleFa: 'گرم و گفت‌وگومحور',
    roleEn: 'Warm & Easy-going',
    timbreFa: 'میانی و طبیعی',
    timbreEn: 'Easy-going Middle',
    descriptionFa: 'صدای زن آمریکایی با بیان صمیمی و روان برای پادکست و داستان‌گویی.',
    descriptionEn: 'Warm, relaxed American English female voice for podcasts and narrative essays.',
    styleDirective:
      'Speak natural, easy-going American English with warm conversational phrasing and clear diction.',
    previewText:
      "Hello, I'm Aria. I bring a relaxed, authentic warmth to podcasts, audiobooks, and modern storytelling.",
  },
  {
    id: 'en-jenny',
    geminiVoice: 'Autonoe',
    language: 'en',
    locale: 'en-US',
    gender: 'female',
    category: 'commercial',
    nameFa: 'جنی (Jenny)',
    nameEn: 'Jenny',
    roleFa: 'شفاف و آموزشی',
    roleEn: 'Bright & Instructional',
    timbreFa: 'زیر و پرانرژی',
    timbreEn: 'Bright Middle',
    descriptionFa: 'مناسب ویدیوهای معرفی محصول، آموزش‌های نرم‌افزاری و ارائه استارتاپی.',
    descriptionEn: 'Bright, crisp American English female voice for product demos and tutorials.',
    styleDirective:
      'Speak clear, polished American English with bright, encouraging clarity suited for tutorials and product launches.',
    previewText:
      "Hi there, I'm Jenny. Use my voice for crisp product walkthroughs, onboarding guides, and lively explainers.",
  },
  {
    id: 'en-claire',
    geminiVoice: 'Vindemiatrix',
    language: 'en',
    locale: 'en-GB',
    gender: 'female',
    category: 'documentary',
    nameFa: 'کلر (Claire)',
    nameEn: 'Claire',
    roleFa: 'بریتانیایی و متین',
    roleEn: 'Gentle British',
    timbreFa: 'لطیف و باوقار',
    timbreEn: 'Gentle Middle',
    descriptionFa: 'لهجه بریتانیایی آرام و متین برای مستندهای هنری، موزه‌ها و کتاب‌های صوتی.',
    descriptionEn: 'Gentle, refined British English female voice for museum guides and audiobooks.',
    styleDirective:
      'Speak natural, refined British English with gentle warmth, poised rhythm, and literary elegance.',
    previewText:
      "Good day, I'm Claire. My calm British cadence works wonderfully for audiobooks, museum tours, and reflective essays.",
  },
  {
    id: 'en-elena',
    geminiVoice: 'Pulcherrima',
    language: 'en',
    locale: 'en-US',
    gender: 'female',
    category: 'news',
    nameFa: 'النا (Elena)',
    nameEn: 'Elena',
    roleFa: 'رسا و خبری',
    roleEn: 'Forward Broadcast',
    timbreFa: 'رسا و دقیق',
    timbreEn: 'Forward Middle',
    descriptionFa: 'صدای رسا و حرفه‌ای برای گزارش‌های خبری، پادکست‌های تحلیلی و کنفرانس‌ها.',
    descriptionEn: 'Articulate, forward American English female voice for news and executive briefings.',
    styleDirective:
      'Speak crisp, confident American English like a seasoned broadcast journalist and keynote narrator.',
    previewText:
      "Hello, I'm Elena. Count on clear, confident delivery for news briefings, keynotes, and documentary reporting.",
  },
  {
    id: 'en-guy',
    geminiVoice: 'Umbriel',
    language: 'en',
    locale: 'en-US',
    gender: 'male',
    category: 'podcast',
    nameFa: 'گای (Guy)',
    nameEn: 'Guy',
    roleFa: 'آرام و صمیمی',
    roleEn: 'Steady & Conversational',
    timbreFa: 'میانی و آرام',
    timbreEn: 'Easy-going Lower-Middle',
    descriptionFa: 'صدای مرد متین و راحت برای پادکست‌های گفت‌وگومحور و روایت‌های روزمره.',
    descriptionEn: 'Grounded, approachable English male voice for podcasts and thoughtful commentary.',
    styleDirective:
      'Speak natural American English with a calm, steady, conversational cadence and balanced pacing.',
    previewText:
      "Hey, I'm Guy. My steady, grounded delivery works seamlessly for podcasts, commentary, and reflective narration.",
  },
  {
    id: 'en-ryan',
    geminiVoice: 'Puck',
    language: 'en',
    locale: 'en-GB',
    gender: 'male',
    category: 'commercial',
    nameFa: 'رایان (Ryan)',
    nameEn: 'Ryan',
    roleFa: 'پرشتاب و پرانرژی',
    roleEn: 'Upbeat Promo',
    timbreFa: 'پرطراوت و جوان',
    timbreEn: 'Upbeat Middle',
    descriptionFa: 'صدای پرانرژی با لهجه بریتانیایی برای تبلیغات، تیزرها و ویدیوهای کوتاه.',
    descriptionEn: 'Lively, upbeat British English male voice for ads, promos, and social clips.',
    styleDirective:
      'Speak natural British English with energetic, upbeat host charisma and crisp emphasis.',
    previewText:
      "Hey everyone, I'm Ryan! Let's bring bright, engaging energy to your trailers, ads, and launch videos.",
  },
  {
    id: 'en-marcus',
    geminiVoice: 'Algenib',
    language: 'en',
    locale: 'en-US',
    gender: 'male',
    category: 'commercial',
    nameFa: 'مارکوس (Marcus)',
    nameEn: 'Marcus',
    roleFa: 'سینمایی و خش‌دار',
    roleEn: 'Gravelly Cinema',
    timbreFa: 'بم و سینمایی',
    timbreEn: 'Gravelly Lower',
    descriptionFa: 'صدای بم و سینمایی با بافت خاص برای تریلرهای فیلم، بازی‌ها و افتتاحیه‌ها.',
    descriptionEn: 'Deep, textured English male voice built for movie trailers and dramatic openers.',
    styleDirective:
      'Speak natural English with a deep, gravelly, commanding cinematic voiceover presence.',
    previewText:
      "Greetings, I'm Marcus. Ideal for dramatic trailers, game intros, and commanding cinematic voiceovers.",
  },
  {
    id: 'en-david',
    geminiVoice: 'Rasalgethi',
    language: 'en',
    locale: 'en-US',
    gender: 'male',
    category: 'news',
    nameFa: 'دیوید (David)',
    nameEn: 'David',
    roleFa: 'خبری و تحلیلی',
    roleEn: 'Informative Anchor',
    timbreFa: 'رسا و مستند',
    timbreEn: 'Informative Middle',
    descriptionFa: 'صدای استاندارد شبکه‌های خبری و علمی برای گزارش‌ها و دوره‌های آموزشی.',
    descriptionEn: 'Authoritative, informative English male voice for science explainers and news.',
    styleDirective:
      'Speak clear, authoritative American English with balanced news-desk cadence and precision.',
    previewText:
      "I'm David. Designed for informative briefings, science explainers, and structured educational courses.",
  },
  {
    id: 'en-leo',
    geminiVoice: 'Enceladus',
    language: 'en',
    locale: 'en-US',
    gender: 'male',
    category: 'documentary',
    nameFa: 'لئو (Leo)',
    nameEn: 'Leo',
    roleFa: 'نرم و صمیمی',
    roleEn: 'Intimate & Soft',
    timbreFa: 'نفس‌دار و آرام',
    timbreEn: 'Breathy Lower',
    descriptionFa: 'صدای نرم و نزدیک به میکروفون برای مدیتیشن، خواب و داستان‌های شبانه.',
    descriptionEn: 'Soft, intimate English male voice for sleep stories, mindfulness, and quiet prose.',
    styleDirective:
      'Speak softly in warm, intimate English with gentle pacing and calm breath control.',
    previewText:
      "Hello, I'm Leo. Slow down and let my quiet, close-mic delivery carry your mindfulness and bedtime stories.",
  },

  // Persian Cinema, Acting & Classic Dubbing Archetypes (6 expressive voices)
  {
    id: 'fa-dub-shahryar',
    geminiVoice: 'Charon',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'male',
    category: 'cinema',
    nameFa: 'شهریار (دوبله کلاسیک)',
    nameEn: 'Shahryar (Classic Dub)',
    roleFa: 'تیپ قهرمان سینمای طلایی',
    roleEn: 'Classic Dubbing Lead',
    timbreFa: 'پرحجم، مقتدر و مخملی',
    timbreEn: 'Resonant Heroic Baritone',
    descriptionFa:
      'الهام‌گرفته از صدای ماندگار دوبلورهای پیشکسوت سینمای ایران؛ باصلابت، پخته و گرم برای نقش‌های قهرمان و درام‌های تاریخی.',
    descriptionEn:
      'Inspired by legendary golden-era Iranian cinema dubbing masters; noble, commanding, and deeply resonant.',
    styleDirective:
      'Perform in fluent, theatrical standard Tehran Persian (Farsi) reminiscent of classic Iranian golden-era cinema dubbing leads: rich heroic baritone resonance, deliberate emotional gravitas, crisp consonants, and dramatic pauses.',
    previewText:
      'در این شهرِ بی‌تفاوت، تنها چیزی که برای ما مانده، قولی است که زیر آسمانِ شب به یکدیگر دادیم.',
  },
  {
    id: 'fa-dub-radmehr',
    geminiVoice: 'Algenib',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'male',
    category: 'cinema',
    nameFa: 'رادمهر (نوآر و تریلر)',
    nameEn: 'Radmehr (Noir Actor)',
    roleFa: 'تیپ کارآگاهی و ضدقهرمان',
    roleEn: 'Film Noir & Thriller',
    timbreFa: 'خش‌دار، بم و رازآلود',
    timbreEn: 'Smoky Gravelly Bass',
    descriptionFa:
      'صدای بم و اندکی خش‌دارِ بازیگران کارآگاهی و فیلم‌های جنایی؛ ایده‌آل برای مونولوگ‌های مرموز، تریلر و کتاب‌های معمایی.',
    descriptionEn:
      'Smoky, gravelly Persian male actor persona crafted for film noir monologues, thrillers, and dark mysteries.',
    styleDirective:
      'Perform in fluent Persian (Farsi) with a smoky, gravelly, low-pitched cinema actor tone: unhurried nocturnal delivery, subtle tension, and world-weary film-noir charisma.',
    previewText:
      'باران هنوز بند نیامده بود... اما من خوب می‌دانستم کسی که پشت آن در ایستاده، هرگز برای بخشش نیامده است.',
  },
  {
    id: 'fa-dub-mahtab',
    geminiVoice: 'Vindemiatrix',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'female',
    category: 'cinema',
    nameFa: 'مهتاب (ملودرام و سینما)',
    nameEn: 'Mahtab (Cinema Lead)',
    roleFa: 'تیپ بازیگر زن درام کلاسیک',
    roleEn: 'Classic Actress Persona',
    timbreFa: 'مخملی، احساسی و باوقار',
    timbreEn: 'Velvety Dramatic Alto',
    descriptionFa:
      'الهام‌گرفته از بانوان شاخص دوبلاژ و سینمای کلاسیک؛ لحنی عاطفی، باشخصیت و نفوذگر برای درام‌های عاشقانه و روایت‌های ادبی.',
    descriptionEn:
      'Evocative Persian female dramatic voice inspired by iconic classic cinema actresses and dubbing divas.',
    styleDirective:
      'Perform in fluent standard Tehran Persian (Farsi) like an acclaimed classic cinema actress and dubbing star: velvety alto warmth, delicate emotional tremor when expressive, poised phrasing, and lyrical grace.',
    previewText:
      'گاهی یک نگاهِ کوتاه، تمام ناگفته‌های سال‌های دوری را طوری روایت می‌کند که هیچ واژه‌ای توانش را ندارد.',
  },
  {
    id: 'fa-dub-sohrab',
    geminiVoice: 'Orus',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'male',
    category: 'cinema',
    nameFa: 'سهراب (تئاتری و حماسی)',
    nameEn: 'Sohrab (Theatrical Epic)',
    roleFa: 'تیپ راوی حماسی و تاریخی',
    roleEn: 'Stage & Historical Epic',
    timbreFa: 'استوار، تئاتری و پرطنین',
    timbreEn: 'Commanding Stage Voice',
    descriptionFa:
      'صدای صحنه‌محور و پرطنین مناسب آثار تاریخی، شاهنامه‌خوانی، نمایش‌های رادیویی و آنونس‌های فاخر.',
    descriptionEn:
      'Dignified theatrical Persian male voice suited for historical epics, stage plays, and grand narration.',
    styleDirective:
      'Perform in fluent, eloquent Persian (Farsi) with classical stage and radio-drama projection: majestic cadence, rhythmic poetic emphasis, and commanding vocal weight.',
    previewText:
      'تاریخ را نه شمشیرها، بلکه مردمانی می‌نویسند که در تاریک‌ترین لحظه‌ها بر عهد خود ایستادند.',
  },
  {
    id: 'fa-dub-taraneh',
    geminiVoice: 'Zephyr',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'female',
    category: 'character',
    nameFa: 'ترانه (انیمیشن و کمدی)',
    nameEn: 'Taraneh (Animation Dub)',
    roleFa: 'تیپ کاراکترهای شاد و فانتزی',
    roleEn: 'Animated & Playful Lead',
    timbreFa: 'درخشان، بازیگوش و پویا',
    timbreEn: 'Animated & Expressive',
    descriptionFa:
      'صدای پرانرژی، شیرین و انعطاف‌پذیر برای دوبله انیمیشن، شخصیت‌های جوان، قصه‌گویی کودک و نوجوان و کمدی.',
    descriptionEn:
      'Lively, expressive Persian voice tailored for animated heroines, comedy dubbing, and playful characters.',
    styleDirective:
      'Perform in fluent, animated Persian (Farsi) like a charismatic animation and comedy voice actress: sparkling energy, playful pitch bends, lively smile in the voice, and expressive pacing.',
    previewText:
      'صبر کن ببینم! یعنی واقعاً فکر کردی بدون نقشه من می‌توانی از این قلعه اسرارآمیز سر در بیاوری؟',
  },
  {
    id: 'fa-dub-mazyar',
    geminiVoice: 'Puck',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'male',
    category: 'character',
    nameFa: 'مازیار (کاراکتر و طنز)',
    nameEn: 'Mazyar (Comic Dub)',
    roleFa: 'تیپ دوبله کمدی و پویانمایی',
    roleEn: 'Comedy & Cartoon Actor',
    timbreFa: 'شوخ‌طبع، تندوتیز و نمایشی',
    timbreEn: 'Witty Theatrical Tenor',
    descriptionFa:
      'تیپ محبوب کاراکترهای شوخ و ماجراجو در دوبله انیمیشن و فیلم‌های کمدی؛ بسیار جان‌دار و مخاطب‌پسند.',
    descriptionEn:
      'Energetic, witty Persian male character voice crafted for animated sidekicks, comedy films, and reels.',
    styleDirective:
      'Perform in lively, expressive Persian (Farsi) like a beloved comedy and cartoon dubbing actor: quick comedic timing, animated inflections, playful enthusiasm, and clear character personality.',
    previewText:
      'خیالتان راحت باشد! همه چیز کاملاً تحت کنترل است... البته اگر این قطعه کوچک را برعکس نبسته باشیم!',
  },

  // Hollywood & World Cinema / Iconic Actor Style Archetypes (6 expressive voices)
  {
    id: 'en-cin-arthur',
    geminiVoice: 'Umbriel',
    language: 'en',
    locale: 'en-US',
    gender: 'male',
    category: 'cinema',
    nameFa: 'آرتور (راوی حکیم هالیوود)',
    nameEn: 'Arthur (Wise Cinema)',
    roleFa: 'تیپ راوی حکیم و درام سینما',
    roleEn: 'Wise Hollywood Narrator',
    timbreFa: 'آرام، پرطمأنینه و عمیق',
    timbreEn: 'Soulful Deep Baritone',
    descriptionFa:
      'صدایی عمیق، آرامش‌بخش و خردمندانه به سبک راویان محبوب درام‌های کلاسیک و مستندهای بزرگ هالیوود.',
    descriptionEn:
      'Soulful, reassuring, grandfatherly Hollywood narrator archetype for cinema reflections and big-screen stories.',
    styleDirective:
      'Speak American English with soulful, unhurried cinematic wisdom: warm low-baritone depth, comforting authority, effortless pause timing, and heartfelt sincerity.',
    previewText:
      'Every life leaves a quiet echo behind... and sometimes, all it takes is one honest story to hear it again.',
  },
  {
    id: 'en-cin-victor',
    geminiVoice: 'Fenrir',
    language: 'en',
    locale: 'en-US',
    gender: 'male',
    category: 'cinema',
    nameFa: 'ویکتور (تریلر و اکشن)',
    nameEn: 'Victor (Epic Trailer)',
    roleFa: 'تیپ آنونس فیلم‌های بزرگ',
    roleEn: 'Blockbuster Trailer Voice',
    timbreFa: 'کوبنده، حماسی و سینمایی',
    timbreEn: 'Thunderous Cinema Voice',
    descriptionFa:
      'صدای حماسی و پرتنش مخصوص تریلرهای سینمایی، معرفی بازی‌های ویدیویی و افتتاحیه رویدادهای بزرگ.',
    descriptionEn:
      'Dramatic, larger-than-life blockbuster movie trailer voiceover with intense build-up and impact.',
    styleDirective:
      'Perform in dramatic American English like an iconic blockbuster movie trailer voice actor: intense low chest resonance, suspenseful beats, and powerful cinematic climax.',
    previewText:
      'In a world where silence speaks louder than truth... one voice will rise to rewrite the ending.',
  },
  {
    id: 'en-cin-scarlett',
    geminiVoice: 'Aoede',
    language: 'en',
    locale: 'en-US',
    gender: 'female',
    category: 'cinema',
    nameFa: 'اسکارلت (ستاره درام سینما)',
    nameEn: 'Scarlett (Cinema Star)',
    roleFa: 'تیپ بازیگر کاریزماتیک هالیوود',
    roleEn: 'Charismatic Screen Lead',
    timbreFa: 'گرم، گیرا و خوش‌ریتم',
    timbreEn: 'Sultry Warm Mezzosoprano',
    descriptionFa:
      'صدای گیرا، شیک و پرجذبه بازیگران زن سینمای مدرن؛ مناسب مونولوگ‌های درام، تیزر برندهای لوکس و پادکست‌های سینمایی.',
    descriptionEn:
      'Confident, warm, charismatic modern film-actress voice for dramatic monologues and luxury brand spots.',
    styleDirective:
      'Speak American English like a poised, charismatic screen actress: smooth smoky warmth, intimate microphone presence, subtle wry charm, and natural emotional depth.',
    previewText:
      "You don't need the whole room to listen. You only need the one person who finally understands.",
  },
  {
    id: 'en-cin-edward',
    geminiVoice: 'Rasalgethi',
    language: 'en',
    locale: 'en-GB',
    gender: 'male',
    category: 'cinema',
    nameFa: 'سِر ادوارد (مستند حیات‌وحش)',
    nameEn: 'Sir Edward (Nature Cinema)',
    roleFa: 'تیپ راوی فاخر مستند بریتانیایی',
    roleEn: 'Prestige Nature Narrator',
    timbreFa: 'بریتانیایی، موقر و شگفت‌زده',
    timbreEn: 'Reverent British RP',
    descriptionFa:
      'الهام‌گرفته از سبک راویان افسانه‌ای مستندهای حیات‌وحش و نجوم بریتانیا؛ با لحنی سرشار از شگفتی و وقار.',
    descriptionEn:
      'Reverent, awe-inspired British natural-history narrator style ideal for planetarium and nature films.',
    styleDirective:
      'Speak refined British English like a venerable natural-history documentary legend: quiet awe, crisp diction, gentle hushed wonder, and rhythmic storytelling.',
    previewText:
      'Across the frozen ridge at dawn, a single footstep signals that winter has finally begun to yield.',
  },
  {
    id: 'en-char-luna',
    geminiVoice: 'Leda',
    language: 'en',
    locale: 'en-US',
    gender: 'female',
    category: 'character',
    nameFa: 'لونا (انیمیشن و فانتزی)',
    nameEn: 'Luna (Fantasy Animation)',
    roleFa: 'تیپ پرنسس و قصه‌گوی فانتزی',
    roleEn: 'Fantasy & Animated Heroine',
    timbreFa: 'جادویی، لطیف و رویایی',
    timbreEn: 'Lyrical Enchanting Voice',
    descriptionFa:
      'صدای جادویی، سرزنده و قصه‌گو الهام‌گرفته از انیمیشن‌های کلاسیک فانتزی؛ فوق‌العاده برای بازی‌ها و داستان‌های تخیلی.',
    descriptionEn:
      'Enchanting, lyrical character voice inspired by classic animated fairy tales and fantasy adventures.',
    styleDirective:
      'Perform in expressive American English like an animated fantasy film heroine: bright wonder, musical phrasing, gentle emotional warmth, and storybook magic.',
    previewText:
      'Look closely at the lantern light—every spark remembers the wish that carried it here.',
  },
  {
    id: 'en-char-nathan',
    geminiVoice: 'Enceladus',
    language: 'en',
    locale: 'en-US',
    gender: 'male',
    category: 'character',
    nameFa: 'نیتن (رازآلود و بازی ویدیویی)',
    nameEn: 'Nathan (Thriller & Game)',
    roleFa: 'تیپ نقش مرموز و نزدیک به میکروفون',
    roleEn: 'Close-Mic Thriller Actor',
    timbreFa: 'نفس‌دار، پرتنش و واقعی',
    timbreEn: 'Intense Breathy Tenor',
    descriptionFa:
      'اجرای نزدیک به میکروفون و سینمایی برای بازی‌های داستان‌محور، پادکست‌های جنایی و روایت‌های اول‌شخص پرتنش.',
    descriptionEn:
      'Intense, close-mic dramatic acting persona for story-driven video games and suspense podcasts.',
    styleDirective:
      'Perform in hushed, intense close-mic American English like a dramatic video-game and thriller actor: subtle breath control, realistic grit, and gripping intimacy.',
    previewText:
      'Keep your voice low. If they trace this frequency back to us, we only get one chance to move.',
  },

  // Additional Cinema, Acting & Classic Dubbing Archetypes (completing 7 Female & 7 Male in Cinema, 7 Female & 7 Male in Character)
  {
    id: 'fa-dub-shahrzad',
    geminiVoice: 'Aoede',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'female',
    category: 'cinema',
    nameFa: 'شهرزاد (دوبله اشرافی و درام)',
    nameEn: 'Shahrzad (Noble Dub)',
    roleFa: 'تیپ بانوی اول فیلم‌های کلاسیک',
    roleEn: 'Royal & Period Dubbing',
    timbreFa: 'پرانعطاف، باوقار و مخملی',
    timbreEn: 'Regal Velvety Middle',
    descriptionFa:
      'الهام‌گرفته از بانوان پیشکسوت دوبله در فیلم‌های تاریخی و درام‌های فاخر؛ سرشار از متانت، قدرت و لطافت اشرافی.',
    descriptionEn:
      'Regal Persian female dubbing archetype suited for period dramas, historical epics, and queenly roles.',
    styleDirective:
      'Perform in eloquent, regal Tehran Persian (Farsi) reminiscent of classic Iranian historical-drama dubbing queens: poised velvet warmth, stately rhythm, and commanding emotional clarity.',
    previewText:
      'در این قصرِ سنگی، دیوارها بیش از آدم‌ها رازهای ما را به یاد دارند و روزی همه را فاش خواهند کرد.',
  },
  {
    id: 'fa-dub-sogand',
    geminiVoice: 'Kore',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'female',
    category: 'cinema',
    nameFa: 'سوگند (درام اجتماعی و معمایی)',
    nameEn: 'Sogand (Social Drama)',
    roleFa: 'تیپ بازیگر زن سینمای رئال',
    roleEn: 'Realist Film Actress',
    timbreFa: 'جدی، نافذ و رئالیستی',
    timbreEn: 'Crisp Intense Middle',
    descriptionFa:
      'صدای واقعی، محکم و نافذ بازیگران زن سینمای اجتماعی و درام‌های دادگاهی؛ ایده‌آل برای دیالوگ‌های پرتنش و عمیق.',
    descriptionEn:
      'Sharp, realistic Persian actress persona built for courtroom dramas, social cinema, and investigative thrillers.',
    styleDirective:
      'Perform in grounded, emotionally charged modern Tehran Persian (Farsi) like a contemporary realist cinema lead: firm diction, honest dramatic tension, and piercing clarity.',
    previewText:
      'فکر نکن سکوت من به معنای فراموشی است؛ من فقط منتظر لحظه‌ای بودم که حقیقت را رو در رو بشنوی.',
  },
  {
    id: 'fa-dub-bahareh',
    geminiVoice: 'Leda',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'female',
    category: 'cinema',
    nameFa: 'بهاره (دوبله عاشقانه و شاعرانه)',
    nameEn: 'Bahareh (Romantic Dub)',
    roleFa: 'تیپ ملودرام و راوی نامه‌های فیلم',
    roleEn: 'Romantic Cinema Lead',
    timbreFa: 'نرم، لطیف و رویایی',
    timbreEn: 'Tender Lyrical Soft',
    descriptionFa:
      'صدای نرم و سرشار از لطافت برای صحنه‌های رمانتیک، خوانش نامه‌های فیلم و روایت‌های خاطره‌انگیز سینما.',
    descriptionEn:
      'Soft, tender Persian dubbing actress persona made for romantic letters, tearful reflections, and lyrical cinema.',
    styleDirective:
      'Perform in tender, poetic Persian (Farsi) like a classic romantic-drama dubbing heroine: gentle breathy warmth, delicate emotional pauses, and heartfelt vulnerability.',
    previewText:
      'اگر روزی این نامه به دستت رسید، بدان در تمام آن غروب‌های بارانی هنوز چشم‌انتظار صدای قدم‌هایت بودم.',
  },
  {
    id: 'fa-dub-jamshid',
    geminiVoice: 'Umbriel',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'male',
    category: 'cinema',
    nameFa: 'جمشید (دوبله پخته و رئال)',
    nameEn: 'Jamshid (Veteran Actor)',
    roleFa: 'تیپ پدر خانواده و درام کلاسیک',
    roleEn: 'Seasoned Drama Actor',
    timbreFa: 'گرم، پخته و پدرانه',
    timbreEn: 'Mature Warm Baritone',
    descriptionFa:
      'صدای جاافتاده، صمیمی و پرحس بازیگران پیشکسوت سینمای ایران؛ مناسب نقش‌های پدری، مرشد و دیالوگ‌های ماندگار.',
    descriptionEn:
      'Wise, grounded veteran Persian actor archetype ideal for father figures, mentors, and deeply human drama.',
    styleDirective:
      'Perform in seasoned, soulful Tehran Persian (Farsi) like a beloved veteran Iranian cinema actor: warm paternal gravity, unhurried wisdom, and lived-in emotional honesty.',
    previewText:
      'آدم‌ها همیشه با صدای بلند اشتباه نمی‌کنند پسرم؛ بعضی تصمیم‌های آرام، یک عمر راه را عوض می‌کنند.',
  },
  {
    id: 'en-cin-meryl',
    geminiVoice: 'Vindemiatrix',
    language: 'en',
    locale: 'en-GB',
    gender: 'female',
    category: 'cinema',
    nameFa: 'اِولین (درام کلاسیک بریتانیایی)',
    nameEn: 'Evelyn (Prestige Drama)',
    roleFa: 'تیپ بازیگر برنده اسکار و تئاتر',
    roleEn: 'Prestige Stage & Film',
    timbreFa: 'باصلابت، دقیق و اشرافی',
    timbreEn: 'Refined Dramatic Alto',
    descriptionFa:
      'لهجه انگلیسی کلاسیک و اجرای تئاتری پرشکوه برای فیلم‌های تاریخی، درام‌های خانوادگی و مونولوگ‌های فاخرا.',
    descriptionEn:
      'Refined British stage-and-screen actress archetype with razor-sharp wit, dignity, and emotional gravitas.',
    styleDirective:
      'Perform in poised British RP English like an acclaimed classical stage and prestige-cinema actress: nuanced irony, crystalline articulation, and commanding quiet authority.',
    previewText:
      'Empires rarely fall to outside armies; they unravel softly around the dinner table, one unspoken truth at a time.',
  },
  {
    id: 'en-cin-zoe',
    geminiVoice: 'Pulcherrima',
    language: 'en',
    locale: 'en-US',
    gender: 'female',
    category: 'cinema',
    nameFa: 'زویی (اکشن و علمی‌تخیلی)',
    nameEn: 'Zoe (Sci-Fi & Action)',
    roleFa: 'تیپ قهرمان زن اکشن و تریلر',
    roleEn: 'Action & Sci-Fi Heroine',
    timbreFa: 'جسور، قاطع و مدرن',
    timbreEn: 'Bold Commanding Lead',
    descriptionFa:
      'صدای قاطع، پرانرژی و مطمئن قهرمانان زن فیلم‌های اکشن، علمی‌تخیلی و نریشن آنونس‌های مدرن هالیوود.',
    descriptionEn:
      'Fearless, commanding American film heroine voice built for sci-fi briefings, action leads, and sleek trailers.',
    styleDirective:
      'Perform in bold, resolute American English like an action-thriller and sci-fi film protagonist: crisp command, adrenaline-focused poise, and unwavering determination.',
    previewText:
      'The signal only holds for forty seconds. Lock the coordinates now, or none of us make it past orbit.',
  },

  // Additional Character, Acting & Animation Voices (reaching 7 Female & 7 Male in Character)
  {
    id: 'fa-char-golnar',
    geminiVoice: 'Despina',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'female',
    category: 'character',
    nameFa: 'گلنار (کودک بازیگوش و کارتون)',
    nameEn: 'Golnar (Playful Kid Dub)',
    roleFa: 'تیپ کودک و ماجراجوی انیمیشن',
    roleEn: 'Animated Kid Adventurer',
    timbreFa: 'شیرین، کنجکاو و پرهیجان',
    timbreEn: 'Bubbly Youthful Voice',
    descriptionFa:
      'صدای شیرین، کنجکاو و پرشوق شخصیت‌های کودک و نوجوان در انیمیشن‌ها، کتاب‌های کودک و بازی‌های فکری.',
    descriptionEn:
      'Cheerful, curious Persian animated-kid character persona full of wonder for cartoons and children stories.',
    styleDirective:
      'Perform in bright, youthful, expressive Persian (Farsi) like an animated child heroine: wide-eyed curiosity, bouncy energy, innocent excitement, and clear storytelling.',
    previewText:
      'وای نگاه کن! پشت این درختِ کهنسال یه درِ کوچیکِ طلایی پنهان شده که صدای جیرجیرک می‌ده!',
  },
  {
    id: 'fa-char-katayoun',
    geminiVoice: 'Kore',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'female',
    category: 'character',
    nameFa: 'کتایون (ملکه مرموز و آنتاگونیست)',
    nameEn: 'Katayoun (Dark Queen)',
    roleFa: 'تیپ ملکه برفی و کاراکتر منفی',
    roleEn: 'Mystic Queen & Villain',
    timbreFa: 'سرد، مرموز و مسلط',
    timbreEn: 'Icy Commanding Alto',
    descriptionFa:
      'تیپ جذاب ملکه‌های مقتدر، جادوگران و شخصیت‌های خاکستری یا منفی در انیمیشن و بازی‌های ویدیویی.',
    descriptionEn:
      'Calculating, aristocratic Persian female villain and sorceress persona for fantasy games and animations.',
    styleDirective:
      'Perform in cool, calculating, theatrical Persian (Farsi) like an iconic animated sorceress or dark queen: measured icy elegance, subtle menace, and dramatic condescension.',
    previewText:
      'چه جالب... هنوز فکر می‌کنی کلید این طلسم دست کسی است که جرات عبور از سایه مرا داشته باشد؟',
  },
  {
    id: 'fa-char-mahsa',
    geminiVoice: 'Callirrhoe',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'female',
    category: 'character',
    nameFa: 'مهسا (کمدی سیت‌کام و ویدئو)',
    nameEn: 'Mahsa (Sitcom & Comedy)',
    roleFa: 'تیپ کاراکتر شوخ و امروزی',
    roleEn: 'Witty Comedy Character',
    timbreFa: 'سریع، طناز و خودمونی',
    timbreEn: 'Snappy Comedic Timing',
    descriptionFa:
      'اجرای بانمک، سریع و طنازانه برای دوبله کمدی‌های مدرن، سیت‌کام، ریلزهای داستانی و کاراکترهای شیطون.',
    descriptionEn:
      'Snappy, sarcastic-warm Persian female comedy character tailored for sitcom dubbing, sketches, and reels.',
    styleDirective:
      'Perform in lively, witty contemporary Tehran Persian (Farsi) like a sharp sitcom comedy actress: expressive eye-roll cadence, playful sarcasm, and quick comic beats.',
    previewText:
      'باورم نمی‌شه! یعنی کل این دو ساعت دنبال عینک آفتابیت می‌گشتی و تمام مدت روی سر خودت بود؟',
  },
  {
    id: 'en-char-morgana',
    geminiVoice: 'Autonoe',
    language: 'en',
    locale: 'en-GB',
    gender: 'female',
    category: 'character',
    nameFa: 'مورگانا (جادوگر فانتزی و بازی)',
    nameEn: 'Morgana (Fantasy Witch)',
    roleFa: 'تیپ فانتزی تیره و نقش‌آفرینی',
    roleEn: 'Dark Fantasy & RPG Voice',
    timbreFa: 'رمزآلود، نمایشی و کشیده',
    timbreEn: 'Enchanted Theatrical Voice',
    descriptionFa:
      'صدای مرموز و نمایشی برای شخصیت‌های فانتزی، جادوگران و دیالوگ‌های حماسی بازی‌های RPG انگلیسی.',
    descriptionEn:
      'Bewitching, theatrical British fantasy character voice crafted for dark sorceresses and RPG quests.',
    styleDirective:
      'Perform in dramatic British English like an enchanted fantasy sorceress in an animated film or RPG: silken menace, melodic arrogance, and hypnotic mystery.',
    previewText:
      'Bargains struck beneath a crescent moon always carry a price... and tonight, dear traveler, yours comes due.',
  },
  {
    id: 'en-char-daisy',
    geminiVoice: 'Zephyr',
    language: 'en',
    locale: 'en-US',
    gender: 'female',
    category: 'character',
    nameFa: 'دیزی (قهرمان پرهیجان انیمیشن)',
    nameEn: 'Daisy (Sparky Heroine)',
    roleFa: 'تیپ نوجوان پرجنب‌وجوش پویانمایی',
    roleEn: 'Energetic Cartoon Lead',
    timbreFa: 'شاداب، پرانرژی و سریع',
    timbreEn: 'Sparkling High Energy',
    descriptionFa:
      'صدای پرهیاهو، مثبت و دوست‌داشتنی شخصیت‌های ماجراجو در کارتون‌های خانوادگی و بازی‌های شاد.',
    descriptionEn:
      'Upbeat, hyper-expressive American animated heroine voice full of spark, optimism, and adventure.',
    styleDirective:
      'Perform in bubbly, energetic American English like a cheerful modern cartoon protagonist: fast enthusiastic bursts, bright smiles, and animated delight.',
    previewText:
      'Wait—did that compass just spin backward? Okay, grab your backpack, because our shortcut just got way cooler!',
  },
  {
    id: 'fa-char-piruz',
    geminiVoice: 'Fenrir',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'male',
    category: 'character',
    nameFa: 'پیروز (پهلوان و رستم انیمیشن)',
    nameEn: 'Piruz (Mythic Champion)',
    roleFa: 'تیپ پهلوان اسطوره‌ای و قهرمان بازی',
    roleEn: 'Mythic Warrior Hero',
    timbreFa: 'ستبر، کوبنده و پرغرور',
    timbreEn: 'Mighty Booming Hero',
    descriptionFa:
      'صدای ستبر و حماسه‌ساز برای شخصیت‌های پهلوانی، جنگجویان بازی‌های ایرانی و انیمیشن‌های اسطوره‌ای.',
    descriptionEn:
      'Thunderous Persian warrior-champion persona for mythic animations, heroic games, and epic battles.',
    styleDirective:
      'Perform in booming, fearless Persian (Farsi) like a legendary mythic champion in an epic animation: chest resonance, triumphant pride, and heroic roar energy.',
    previewText:
      'تا زمانی که شمشیر راستی در دست ماست، هیچ سپاهِ تاریکی جرات نزدیک شدن به این مرز را نخواهد داشت!',
  },
  {
    id: 'fa-char-khosro',
    geminiVoice: 'Charon',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'male',
    category: 'character',
    nameFa: 'خسرو (پدربزرگ دانا و کیمیاگر)',
    nameEn: 'Khosro (Wise Old Sage)',
    roleFa: 'تیپ پیرمرد مهربان و قصه‌گوی کهن',
    roleEn: 'Elderly Sage & Storyteller',
    timbreFa: 'کهنسال، نرم و حکیمانه',
    timbreEn: 'Aged Gentle Baritone',
    descriptionFa:
      'صدای پیرمردهای دانا، استادان افسانه‌ای و پدربزرگ‌های قصه‌گو در انیمیشن‌ها و نمایش‌های رادیویی.',
    descriptionEn:
      'Gentle, elderly Persian sage and grandfather character archetype rich with folktale warmth and mystery.',
    styleDirective:
      'Perform in unhurried, kindly aged Persian (Farsi) like a wise elderly mentor or village storyteller: warm gravelly softness, gentle chuckles, and reflective sage pacing.',
    previewText:
      'بنشین کنار آتش پسرم... قصه این انگشتر از زمانی شروع می‌شود که هنوز کوه‌ها نامی نداشتند.',
  },
  {
    id: 'fa-char-nima',
    geminiVoice: 'Enceladus',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'male',
    category: 'character',
    nameFa: 'نیما (سایه، جاسوس و معما)',
    nameEn: 'Nima (Stealth & Mystery)',
    roleFa: 'تیپ کاراکتر سایه و بازی ترسناک',
    roleEn: 'Stealth Rogue Character',
    timbreFa: 'نفس‌دار، نجواگونه و مرموز',
    timbreEn: 'Whispery Tense Tenor',
    descriptionFa:
      'صدای نزدیک به میکروفون و دلهره‌آور برای شخصیت‌های مخفی‌کار، بازی‌های معمایی و روایت‌های تاریک.',
    descriptionEn:
      'Hushed, stealthy Persian character voice crafted for undercover agents, dark mysteries, and game narration.',
    styleDirective:
      'Perform in hushed, taut close-mic Persian (Farsi) like a stealth thriller character speaking over comms: controlled breathiness, urgent calm, and razor focus.',
    previewText:
      'چراغ‌ها را خاموش نگه دار... دوربین طبقه سوم تا ده ثانیه دیگر می‌چرخد و فقط همان یک فرصت را داریم.',
  },
  {
    id: 'en-char-barnabas',
    geminiVoice: 'Algenib',
    language: 'en',
    locale: 'en-GB',
    gender: 'male',
    category: 'character',
    nameFa: 'بارناباس (کاپیتان دزد دریایی)',
    nameEn: 'Barnabas (Pirate Captain)',
    roleFa: 'تیپ دزد دریایی و شخصیت فانتزی خشن',
    roleEn: 'Gruff Pirate & Giant',
    timbreFa: 'خش‌دار، بم و پرهیبت',
    timbreEn: 'Gruff Gravelly Roar',
    descriptionFa:
      'صدای خشن، بامزه و پرهیبت کاپیتان‌های دریایی، دورف‌ها و غول‌های مهربان در انیمیشن و بازی‌ها.',
    descriptionEn:
      'Booming, salty sea-captain and fantasy-dwarf character voice full of gravelly swagger and humor.',
    styleDirective:
      'Perform in gruff, boisterous British-accented English like a roguish animated pirate captain: gravelly swagger, hearty theatrical energy, and salty charm.',
    previewText:
      'Steady the helm, you scoundrels! Yon storm clouds hide more gold than any coward dares to sail through!',
  },
  {
    id: 'en-char-felix',
    geminiVoice: 'Puck',
    language: 'en',
    locale: 'en-US',
    gender: 'male',
    category: 'character',
    nameFa: 'فلیکس (مخترع شوخ و دیوانه)',
    nameEn: 'Felix (Zany Inventor)',
    roleFa: 'تیپ دانشمند عجیب و کاراکتر کمدی',
    roleEn: 'Eccentric Comedy Genius',
    timbreFa: 'سریع، بازیگوش و پرهیجان',
    timbreEn: 'Zany Fast Tenor',
    descriptionFa:
      'صدای پرشتاب، پرانرژی و کمدی مخترع‌های حواس‌پرت، ربات‌های بانمک و شخصیت‌های پرحرف انیمیشن.',
    descriptionEn:
      'Hyper-enthusiastic, eccentric cartoon inventor and comic-relief voice with brisk comedic delivery.',
    styleDirective:
      'Perform in rapid, eccentric American English like a manic animated inventor: excited pitch jumps, breathless enthusiasm, and delightful comic chaos.',
    previewText:
      'Aha! Do not touch the purple lever—Wait, did you just touch it? Brilliant, now we test gravity upside down!',
  },

  // Singers & Vocalist Personas (7 Female & 7 Male — Persian & English)
  {
    id: 'fa-sing-delkash',
    geminiVoice: 'Aoede',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'female',
    category: 'singer',
    nameFa: 'دلکش (آواز سنتی و تصنیف اصیل)',
    nameEn: 'Delkash (Persian Classical Vocal)',
    roleFa: 'خواننده آواز اصیل و دستگاهی',
    roleEn: 'Classical Persian Vocalist',
    timbreFa: 'پرطنین، گرم و تحریردار',
    timbreEn: 'Rich Lyrical Alto',
    descriptionFa:
      'الهام‌گرفته از بانوان آواز اصیل ایران؛ اجرای شاعرانه و آوازی تصنیف‌ها، غزل و ترانه‌های کلاسیک با کشش و حس عمیق.',
    descriptionEn:
      'Soulful Persian traditional vocalist archetype performing poetic tasnif lyrics with expressive cadence and warmth.',
    styleDirective:
      'Deliver Persian (Farsi) lyrics with the lyrical musicality, poetic meter, sustained vowel resonance, and heartfelt longing of a classic Iranian avaz and tasnif singer.',
    previewText:
      'امشب در سر شوری دارم... در دل آرزوی نوری دارم... ای مرغ سحر، بخوان که شب در گذر است.',
  },
  {
    id: 'fa-sing-parastoo',
    geminiVoice: 'Despina',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'female',
    category: 'singer',
    nameFa: 'پرستو (خواننده پاپ و بالاد)',
    nameEn: 'Parastoo (Persian Pop Ballad)',
    roleFa: 'خواننده پاپ احساسی و مدرن',
    roleEn: 'Modern Pop Ballad Singer',
    timbreFa: 'لطیف، امروزی و ملودیک',
    timbreEn: 'Smooth Melodic Pop',
    descriptionFa:
      'صدای گرم و مدرن خوانندگان پاپ فارسی؛ ایده‌آل برای اجرای ترانه‌های عاشقانه، دکلمه ترانه و ملودی‌های احساسی.',
    descriptionEn:
      'Contemporary Persian pop vocalist persona crafted for heartfelt ballads, choruses, and poetic songwriting.',
    styleDirective:
      'Deliver Persian (Farsi) lyrics with smooth, intimate modern pop-ballad phrasing, gentle melodic flow, airy emotion, and musical rhythm.',
    previewText:
      'با تو هر جاده به دریا می‌رسد... با تو این قلبِ تنها می‌تپد... بمان که بی تو باران هم غریب است.',
  },
  {
    id: 'fa-sing-shirin',
    geminiVoice: 'Vindemiatrix',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'female',
    category: 'singer',
    nameFa: 'شیرین (سوپرانو و تئاتر موزیکال)',
    nameEn: 'Shirin (Soprano & Musical)',
    roleFa: 'خواننده اپرا، اپرت و صحنه‌ای',
    roleEn: 'Soprano & Musical Theater',
    timbreFa: 'شفاف، اوج‌دار و کلاسیک',
    timbreEn: 'Soaring Clear Soprano',
    descriptionFa:
      'صدای سوپرانو و صحنه‌ای مناسب قطعات تئاتر موزیکال، اپرا، موسیقی فیلم و سرودهای فاخر.',
    descriptionEn:
      'Luminous soprano vocalist style tailored for musical theater, orchestral film themes, and lyrical stage pieces.',
    styleDirective:
      'Deliver Persian (Farsi) lyrics with soaring classical soprano elegance, musical theater projection, crystalline diction, and graceful rhythmic sustain.',
    previewText:
      'بر فراز ابرها، آوازی نو طلوع می‌کند... صدایی از جنس نور که تمام سکوت شب را می‌شکافد.',
  },
  {
    id: 'fa-sing-nava',
    geminiVoice: 'Leda',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'female',
    category: 'singer',
    nameFa: 'نوا (ایندی، فولک و لالایی آکوستیک)',
    nameEn: 'Nava (Indie Folk & Lullaby)',
    roleFa: 'خواننده آکوستیک و لالایی‌خوان',
    roleEn: 'Acoustic Indie Vocalist',
    timbreFa: 'نفس‌دار، نجواگونه و شاعرانه',
    timbreEn: 'Intimate Breathy Folk',
    descriptionFa:
      'صدای صمیمی و مخملین برای ترانه‌های ایندی، موسیقی آکوستیک، لالایی و همخوانی آرام با گیتار یا پیانو.',
    descriptionEn:
      'Soft, intimate Persian acoustic-folk vocalist ideal for lullabies, indie poetry, and stripped-back songs.',
    styleDirective:
      'Deliver Persian (Farsi) lyrics softly like an intimate indie-folk singer accompanied by acoustic guitar: tender breath, gentle lullaby sway, and fragile warmth.',
    previewText:
      'لالایی بگو برای بادِ پاییزی... که برگ‌های خسته آرام بخوابند... تا صبحِ روشنِ بهار.',
  },
  {
    id: 'en-sing-celine',
    geminiVoice: 'Pulcherrima',
    language: 'en',
    locale: 'en-US',
    gender: 'female',
    category: 'singer',
    nameFa: 'سلین (دیوای پاپ و بالاد قدرتمند)',
    nameEn: 'Celine (Power Ballad Diva)',
    roleFa: 'خواننده بالادهای حماسی و پاپ',
    roleEn: 'Power Ballad Pop Diva',
    timbreFa: 'پرحجم، اوج‌گیر و احساسی',
    timbreEn: 'Powerhouse Pop Soprano',
    descriptionFa:
      'صدای پرقدرت و اوج‌گیر برای ترانه‌های بالاد صحنه‌ای، کورس‌های حماسی و موسیقی فیلم‌های عاشقانه.',
    descriptionEn:
      'Soaring powerhouse pop-ballad vocalist built for anthemic choruses, dramatic swells, and stage finales.',
    styleDirective:
      'Perform English lyrics like a passionate powerhouse pop-ballad diva: rich chest-to-head resonance, sweeping dramatic phrasing, and emotional vibrato cadence.',
    previewText:
      'Hold on to the light across the ocean... even when the night forgets our names, our song will still remain.',
  },
  {
    id: 'en-sing-lena',
    geminiVoice: 'Callirrhoe',
    language: 'en',
    locale: 'en-US',
    gender: 'female',
    category: 'singer',
    nameFa: 'لنا (جاز شبانه، سول و آراندبی)',
    nameEn: 'Lena (Jazz, Soul & R&B)',
    roleFa: 'خواننده کلاب جاز و سول',
    roleEn: 'Velvet Jazz & Neo-Soul',
    timbreFa: 'گرم، دودآلود و ملودیک',
    timbreEn: 'Sultry Velvet Soul',
    descriptionFa:
      'صدای گرم و خوش‌حس جاز و R&B مناسب ترانه‌های شبانه، سول مدرن و اجراهای صمیمی کلاب.',
    descriptionEn:
      'Smooth, smoky neo-soul and late-night jazz lounge vocalist with effortless groove and expressive phrasing.',
    styleDirective:
      'Perform English lyrics like a velvet late-night jazz and neo-soul singer: laid-back pocket groove, smoky warmth, smooth melodic phrasing, and soulful intimacy.',
    previewText:
      'Midnight rain taps softly on the window glass... pour another melody and let the slow blues pass.',
  },
  {
    id: 'en-sing-aurora',
    geminiVoice: 'Zephyr',
    language: 'en',
    locale: 'en-US',
    gender: 'female',
    category: 'singer',
    nameFa: 'آئورا (فولک، کانتری و آکوستیک)',
    nameEn: 'Aurora (Folk & Country)',
    roleFa: 'خواننده کانتری و فولک قصه‌گو',
    roleEn: 'Bright Folk & Country Singer',
    timbreFa: 'درخشان، چابک و دلنشین',
    timbreEn: 'Bright Acoustic Lyricist',
    descriptionFa:
      'صدای شفاف و خوش‌ریتم برای ترانه‌های فولک، کانتری داستان‌گو و قطعات شاد آکوستیک.',
    descriptionEn:
      'Crisp, heartfelt country and acoustic folk storyteller vocalist with bright melody and natural charm.',
    styleDirective:
      'Perform English lyrics like an acoustic country-folk singer-songwriter: bright melodic warmth, rhythmic strumming feel, and sunny open-road storytelling.',
    previewText:
      'Silver highway stretching toward the morning sun... singing out the miles until the long road is done.',
  },
  {
    id: 'fa-sing-homayoun',
    geminiVoice: 'Charon',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'male',
    category: 'singer',
    nameFa: 'همایون (آواز اصیل و مقام ایرانی)',
    nameEn: 'Homayoun (Persian Maestro)',
    roleFa: 'استاد آواز سنتی و غزل‌خوانی',
    roleEn: 'Classical Persian Maestro',
    timbreFa: 'بم، پرحس و آوازی',
    timbreEn: 'Deep Classical Baritone',
    descriptionFa:
      'الهام‌گرفته از بزرگان آواز سنتی ایران؛ صدای عمیق و پرشور برای خوانش غزل‌های حافظ و مولانا و تصنیف‌های فاخر.',
    descriptionEn:
      'Deep, reverent traditional Persian vocalist persona crafted for classical ghazal chanting and Persian avaz.',
    styleDirective:
      'Deliver Persian (Farsi) classical verse and lyrics like a revered Iranian traditional avaz maestro: resonant deep baritone, soulful emotional swells, poetic Persian rhythm, and dignified sustain.',
    previewText:
      'بشنو از نی چون حکایت می‌کند... از جدایی‌ها شکایت می‌کند... تا جهان باقی است آوازِ عشق پاینده باد.',
  },
  {
    id: 'fa-sing-siavash',
    geminiVoice: 'Algenib',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'male',
    category: 'singer',
    nameFa: 'سیاوش (راک، تلفیقی و باریتون)',
    nameEn: 'Siavash (Persian Rock & Fusion)',
    roleFa: 'خواننده راک و موسیقی تلفیقی',
    roleEn: 'Rock & Fusion Vocalist',
    timbreFa: 'خش‌دار، بم و پرصلابت',
    timbreEn: 'Gritty Passionate Baritone',
    descriptionFa:
      'صدای بم و خش‌دار خوانندگان راک و تلفیقی فارسی؛ پر از انرژی دراماتیک برای ترانه‌های عمیق و حماسی.',
    descriptionEn:
      'Raw, gravelly Persian rock and fusion baritone built for emotional anthems and poetic ballads.',
    styleDirective:
      'Deliver Persian (Farsi) lyrics with gritty, passionate Persian rock-ballad intensity: smoky gravelly weight, dramatic conviction, and brooding acoustic-rock rhythm.',
    previewText:
      'در هیاهوی این شهرِ خاکستری... هنوز صدای طوفان در سینه ما بیدار است... ما از خاکستر برمی‌خیزیم.',
  },
  {
    id: 'fa-sing-pooya',
    geminiVoice: 'Puck',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'male',
    category: 'singer',
    nameFa: 'پویا (پاپ مدرن و ریتمیک)',
    nameEn: 'Pooya (Upbeat Persian Pop)',
    roleFa: 'خواننده پاپ شاد و پرریتم',
    roleEn: 'Modern Pop & Dance Singer',
    timbreFa: 'شاداب، روشن و پرریتم',
    timbreEn: 'Upbeat Pop Tenor',
    descriptionFa:
      'صدای شاد، جوان و ریتمیک خوانندگان پاپ امروزی؛ مناسب اجرای ترانه‌های پرتحرک، جینگل‌های آوازی و کورس‌های پرانرژی.',
    descriptionEn:
      'Energetic contemporary Persian pop tenor tailored for upbeat choruses, rhythmic hooks, and jingles.',
    styleDirective:
      'Deliver Persian (Farsi) lyrics with upbeat contemporary pop-star charisma, bright rhythmic bounce, catchy chorus energy, and youthful polish.',
    previewText:
      'بیا امشب ستاره بچینیم از آسمان... با ریتم باران بخندیم و بخوانیم تا سپیده‌دم!',
  },
  {
    id: 'fa-sing-arman',
    geminiVoice: 'Fenrir',
    language: 'fa',
    locale: 'fa-IR',
    gender: 'male',
    category: 'singer',
    nameFa: 'آرمان (رپ، هیپ‌هاپ و اسپوکن‌ورد)',
    nameEn: 'Arman (Persian Rap & Flow)',
    roleFa: 'رپر و خواننده موزون ریتمیک',
    roleEn: 'Hip-Hop & Spoken Word',
    timbreFa: 'کوبنده، قاطع و سریع',
    timbreEn: 'Punchy Rhythmic Flow',
    descriptionFa:
      'اجرای کوبنده با ریتم و قافیه‌پردازی دقیق برای رپ فارسی، هیپ‌هاپ، دکلمه موزون و موزیک‌های اعتراضی یا انگیزشی.',
    descriptionEn:
      'Tight, percussive Persian rap and rhythmic spoken-word artist delivering sharp cadence and lyrical punch.',
    styleDirective:
      'Deliver Persian (Farsi) bars with crisp hip-hop and spoken-word rhythmic flow: percussive consonants, locked tempo cadence, confident street poise, and sharp rhyme emphasis.',
    previewText:
      'خط به خط می‌نویسم از دلِ تاریکی تا نور... ریتمِ نبضِ شهر توی این بیت‌ها می‌کوبه بی‌توقف و پرشور!',
  },
  {
    id: 'en-sing-frank',
    geminiVoice: 'Umbriel',
    language: 'en',
    locale: 'en-US',
    gender: 'male',
    category: 'singer',
    nameFa: 'فرانک (جاز کلاسیک و کرونر)',
    nameEn: 'Frank (Classic Jazz Crooner)',
    roleFa: 'خواننده جاز کلاسیک و سوئینگ',
    roleEn: 'Big-Band Jazz Crooner',
    timbreFa: 'بم، مخملی و شیک',
    timbreEn: 'Velvet Swing Baritone',
    descriptionFa:
      'الهام‌گرفته از خوانندگان افسانه‌ای جاز و سوئینگ؛ صدایی شیک، گرم و رمانتیک برای ترانه‌های کلاسیک و آواز شبانه.',
    descriptionEn:
      'Debonair mid-century jazz crooner persona with velvet phrasing, swing timing, and effortless lounge charm.',
    styleDirective:
      'Perform English lyrics like a classic big-band jazz crooner: smooth velvet baritone, relaxed swing phrasing, debonair charm, and romantic musical warmth.',
    previewText:
      'Fly me softly past the silver moon tonight... where the brass plays low and every star shines bright.',
  },
  {
    id: 'en-sing-julian',
    geminiVoice: 'Algenib',
    language: 'en',
    locale: 'en-US',
    gender: 'male',
    category: 'singer',
    nameFa: 'جولیان (راک، بلوز و آلترناتیو)',
    nameEn: 'Julian (Rock & Blues Grit)',
    roleFa: 'خواننده بلوز و راک کلاسیک',
    roleEn: 'Classic Rock & Blues Vocalist',
    timbreFa: 'خش‌دار، رگ‌دار و پرقدرت',
    timbreEn: 'Gritty Blues-Rock Raspy',
    descriptionFa:
      'صدای پرهیبت و خش‌دار خوانندگان بلوز و راک؛ ایده‌آل برای بالادهای گیتارمحور و ترانه‌های پرشور جاده‌ای.',
    descriptionEn:
      'Soulful, raspy blues-rock singer packing raw grit, chest power, and anthemic road-song emotion.',
    styleDirective:
      'Perform English lyrics like a gritty classic rock and blues vocalist: raw raspy chest power, soulful blues bends in cadence, and electric stage energy.',
    previewText:
      'Thunder rolls down the dusty canyon road... singing out the truth that this heavy heart has carried for miles.',
  },
  {
    id: 'en-sing-oliver',
    geminiVoice: 'Rasalgethi',
    language: 'en',
    locale: 'en-GB',
    gender: 'male',
    category: 'singer',
    nameFa: 'الیور (تنور اپرا و برادوی)',
    nameEn: 'Oliver (Classical Tenor)',
    roleFa: 'خواننده اپرا و تئاتر موزیکال',
    roleEn: 'Opera & Broadway Tenor',
    timbreFa: 'پرحجم، شفاف و صحنه‌ای',
    timbreEn: 'Theatrical Classical Tenor',
    descriptionFa:
      'صدای تنور نمایشی برای تئاترهای موزیکال برادوی و وست‌اند، قطعات اپرایی و بالادهای ارکسترال.',
    descriptionEn:
      'Resonant British-trained classical tenor built for Broadway showstoppers, operatic drama, and choral themes.',
    styleDirective:
      'Perform English lyrics with grand Broadway and classical tenor projection: lyrical sustain, noble theatrical phrasing, clear diction, and dramatic crescendo.',
    previewText:
      'Let the curtain rise upon this golden stage... as one clear voice rings bravely out across the age.',
  },
];

export const VOICE_CATEGORY_LABELS: Record<
  'all' | VoiceCategory,
  { fa: string; en: string }
> = {
  all: { fa: 'همه سبک‌ها', en: 'All Categories' },
  cinema: { fa: 'سینما، فیلم و دوبلاژ', en: 'Cinema & Dubbing' },
  character: { fa: 'تیپ بازیگری و انیمیشن', en: 'Acting & Animation' },
  singer: { fa: 'خوانندگان و آواز', en: 'Singers & Vocals' },
  podcast: { fa: 'پادکست و گفتگو', en: 'Podcast' },
  documentary: { fa: 'مستند و کتاب صوتی', en: 'Documentary & Book' },
  commercial: { fa: 'تبلیغات و تیزر', en: 'Commercial & Video' },
  news: { fa: 'خبری و رسمی', en: 'News & Formal' },
};

export interface ToneOption {
  id: DeliveryToneId;
  labelFa: string;
  labelEn: string;
  directive: string;
}

export const TONE_OPTIONS: ToneOption[] = [
  {
    id: 'natural',
    labelFa: 'طبیعی و متعادل',
    labelEn: 'Natural',
    directive: 'natural, authentic, well-paced conversational delivery',
  },
  {
    id: 'news',
    labelFa: 'رسمی و خبری',
    labelEn: 'News Anchor',
    directive: 'crisp, objective, professional broadcast anchor delivery',
  },
  {
    id: 'storyteller',
    labelFa: 'داستانی و احساسی',
    labelEn: 'Storyteller',
    directive: 'expressive, evocative audiobook storyteller delivery with emotional warmth',
  },
  {
    id: 'commercial',
    labelFa: 'تبلیغاتی و پرانرژی',
    labelEn: 'Commercial',
    directive: 'bright, persuasive, high-energy commercial voiceover',
  },
  {
    id: 'educational',
    labelFa: 'آموزشی و شفاف',
    labelEn: 'Educational',
    directive: 'clear, patient, engaging instructional delivery highlighting key concepts',
  },
  {
    id: 'cinematic',
    labelFa: 'سینمایی و تاثیرگذار',
    labelEn: 'Cinematic',
    directive: 'dramatic, resonant, cinematic trailer delivery with deliberate gravity',
  },
  {
    id: 'vocal',
    labelFa: 'آوازی و ریتمیک',
    labelEn: 'Vocal & Lyrical',
    directive: 'melodic, lyrical, rhythmic vocal performance with musical cadence, expressive phrasing, and sustained tonal warmth',
  },
  {
    id: 'calm',
    labelFa: 'آرام و مدیتیشن',
    labelEn: 'Calm & Mindful',
    directive: 'gentle, soothing, unhurried meditative delivery',
  },
  {
    id: 'custom',
    labelFa: 'طراحی لحن سفارشی',
    labelEn: 'Custom Persona',
    directive: '',
  },
];

export const PACE_DIRECTIVES: Record<
  PacePreset,
  { labelFa: string; labelEn: string; directive: string; wpm: number }
> = {
  slow: {
    labelFa: 'شمرده (آهسته)',
    labelEn: 'Slow',
    directive: 'Speak at a deliberate, slower, unhurried pace with clear pauses between sentences.',
    wpm: 110,
  },
  normal: {
    labelFa: 'متعادل (استاندارد)',
    labelEn: 'Normal',
    directive: 'Maintain a natural, comfortable speaking pace.',
    wpm: 145,
  },
  brisk: {
    labelFa: 'پویا (سریع)',
    labelEn: 'Brisk',
    directive: 'Speak at a brisk, dynamic, energetic pace.',
    wpm: 180,
  },
};

export interface SampleScript {
  id: string;
  language: 'fa' | 'en' | 'bilingual';
  titleFa: string;
  titleEn: string;
  recommendedVoiceId: string;
  toneId: DeliveryToneId;
  text: string;
}

export const SAMPLE_SCRIPTS: SampleScript[] = [
  {
    id: 'sample-fa-doc',
    language: 'fa',
    titleFa: 'مستند طبیعت و کویر',
    titleEn: 'Persian Documentary',
    recommendedVoiceId: 'fa-farid',
    toneId: 'storyteller',
    text: 'در سکوت بی‌پایان کویر، وقتی آخرین پرتوهای خورشید پشت تپه‌های شنی فرو می‌رود، آسمان چهره‌ای دیگر نشان می‌دهد. هزاران ستاره آرام‌آرام از دل تاریکی سر برمی‌آورند و داستانی کهن را برای زمین روایت می‌کنند.',
  },
  {
    id: 'sample-fa-ad',
    language: 'fa',
    titleFa: 'تیزر معرفی محصول',
    titleEn: 'Persian Product Ad',
    recommendedVoiceId: 'fa-arash',
    toneId: 'commercial',
    text: 'وقت آن رسیده که ایده‌های خود را بدون محدودیت به صدا تبدیل کنید! با آوا استودیو، تنها در چند ثانیه متن‌های فارسی و انگلیسی را با کیفیت استودیویی بشنوید و خروجی آماده انتشار دریافت کنید.',
  },
  {
    id: 'sample-en-podcast',
    language: 'en',
    titleFa: 'افتتاحیه پادکست انگلیسی',
    titleEn: 'English Podcast Intro',
    recommendedVoiceId: 'en-aria',
    toneId: 'natural',
    text: 'Welcome back to Soundcraft Weekly. Today we are exploring how bilingual storytelling bridges cultures, and why the human cadence behind every word still matters more than ever.',
  },
  {
    id: 'sample-bilingual',
    language: 'bilingual',
    titleFa: 'متن ترکیبی (فارسی + انگلیسی)',
    titleEn: 'Bilingual Mixed Script',
    recommendedVoiceId: 'fa-dilara',
    toneId: 'educational',
    text: 'در دنیای امروز، فناوری‌های نوینی مانند Neural Speech Synthesis تحولی بزرگ در تولید محتوای صوتی و پادکست ایجاد کرده‌اند و به تولیدکنندگان امکان می‌دهند با کیفیت استودیویی داستان‌های خود را روایت کنند.',
  },
  {
    id: 'sample-fa-cinema',
    language: 'fa',
    titleFa: 'دیالوگ سینمای نوآر',
    titleEn: 'Cinema Noir Line',
    recommendedVoiceId: 'fa-dub-shahryar',
    toneId: 'cinematic',
    text: '<breath> شبِ بلندی بود... اما من خوب می‌دانستم کسی که پشت آن در ایستاده، هرگز برای بخشش نیامده است.',
  },
  {
    id: 'sample-fa-vocal',
    language: 'fa',
    titleFa: 'ترانه و آواز کلاسیک',
    titleEn: 'Lyrical Song Sample',
    recommendedVoiceId: 'fa-sing-delkash',
    toneId: 'vocal',
    text: 'ای مرغ سحر، بخوان که شب در گذر است... امشب در سر شوری دارم، در دل آرزوی نوری دارم.',
  },
];

export const SAMPLE_DIALOGUE = {
  speakerAName: 'دلارا',
  speakerBName: 'Guy',
  turns: [
    {
      id: 't1',
      speaker: 'A' as const,
      text: 'سلام! امروز می‌خواهیم درباره تجربه ساخت محتوای دوزبانه برای مخاطبان جهانی صحبت کنیم.',
    },
    {
      id: 't2',
      speaker: 'B' as const,
      text: 'That sounds great! Switching smoothly between Persian and English opens up a whole new audience for creators.',
    },
    {
      id: 't3',
      speaker: 'A' as const,
      text: 'دقیقاً، وقتی لحن و کیفیت صدا طبیعی باشد، پیام خیلی عمیق‌تر منتقل می‌شود.',
    },
  ],
};
