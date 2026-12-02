import type { UILanguage } from '../types/narration.ts';

export interface CopyStrings {
  brand: string;
  navStudio: string;
  navVoices: string;
  navHistory: string;
  newProject: string;
  heroTitle: string;
  heroSubtitle: string;
  modeSingle: string;
  modeDialogue: string;
  themeLabel: string;
  scriptSectionTitle: string;
  scriptPlaceholder: string;
  dirAuto: string;
  dirRtl: string;
  dirLtr: string;
  samplesLabel: string;
  cuesLabel: string;
  cuePause: string;
  cueShortPause: string;
  cueBreath: string;
  cueLaugh: string;
  charCountUnit: string;
  wordCountUnit: string;
  estDurationLabel: string;
  clearText: string;
  voiceFilterAll: string;
  voiceFilterFa: string;
  voiceFilterEn: string;
  genderAll: string;
  genderFemale: string;
  genderMale: string;
  favoritesOnly: string;
  voiceSearchPlaceholder: string;
  noVoicesMatched: string;
  voiceSectionTitle: string;
  selectedVoiceLabel: string;
  previewVoice: string;
  playingPreview: string;
  langPersian: string;
  langEnglish: string;
  langBilingual: string;
  toneLabel: string;
  customStyleLabel: string;
  customStylePlaceholder: string;
  paceLabel: string;
  scriptLangHintLabel: string;
  hintAuto: string;
  hintFa: string;
  hintEn: string;
  generateBtn: string;
  generatingBtn: string;
  dialogueSpeakerA: string;
  dialogueSpeakerB: string;
  dialogueSpeakerNamePlaceholder: string;
  dialogueAddTurn: string;
  dialogueLoadSample: string;
  dialogueTurnPlaceholder: string;
  outputSectionTitle: string;
  outputEmptyTitle: string;
  outputEmptyBody: string;
  playbackSpeedLabel: string;
  volumeLabel: string;
  loopLabel: string;
  downloadWav: string;
  playAudio: string;
  pauseAudio: string;
  stopAudio: string;
  historySectionTitle: string;
  historySearchPlaceholder: string;
  historyEmptyTitle: string;
  historyEmptyBody: string;
  historyPlay: string;
  historyDownload: string;
  historyDelete: string;
  historyClearAll: string;
  useVoiceBtn: string;
  voiceLibraryTitle: string;
  voiceLibrarySubtitle: string;
  errorEmptyText: string;
  customVoiceTitle: string;
  customVoiceSubtitle: string;
  customVoiceNameLabel: string;
  customVoiceNamePlaceholder: string;
  customVoiceSourceUpload: string;
  customVoiceSourceUrl: string;
  customVoiceSourceMic: string;
  customVoiceUrlPlaceholder: string;
  customVoiceDropHint: string;
  customVoiceStartMic: string;
  customVoiceStopMic: string;
  customVoiceAnalyzeBtn: string;
  customVoiceAnalyzing: string;
  customVoiceBadge: string;
  customVoiceDelete: string;
  importBarToggle: string;
  importUrlPlaceholder: string;
  importFromWebBtn: string;
  importFromAudioBtn: string;
  importingLabel: string;
  navVideoAudio: string;
  videoExtractorTitle: string;
  videoExtractorSubtitle: string;
  videoDropHint: string;
  videoExtracting: string;
  videoExtractBtn: string;
  videoExtractedReady: string;
  videoSendToScript: string;
  videoSendToVoiceBank: string;
  micInputSelectLabel: string;
  micDefaultDevice: string;
  micPauseBtn: string;
  micResumeBtn: string;
  micResetBtn: string;
  micReadyStatus: string;
  micRecordingStatus: string;
  micPausedStatus: string;
  micUseForScriptBtn: string;
  paceSlowShort: string;
  paceNormalShort: string;
  paceBriskShort: string;
  autoCuesBtn: string;
  autoCuesLoading: string;
  undoAutoCuesBtn: string;
  advisorTitle: string;
  advisorSubtitle: string;
  advisorAnalyzeBtn: string;
  advisorAnalyzing: string;
  advisorEmptyHint: string;
  advisorTopicLabel: string;
  advisorAudienceLabel: string;
  advisorPrimaryVoiceLabel: string;
  advisorAltVoicesLabel: string;
  advisorTonePaceLabel: string;
  advisorApplyAllBtn: string;
  advisorApplyVoiceBtn: string;
  downloadMp3: string;
  downloadFormatLabel: string;
  auditionLineLabel: string;
  auditionLinePlaceholder: string;
  liveHighlightToggle: string;
  highlightEmphasisLabel: string;
  highlightPauseLabel: string;
  bgmTitle: string;
  bgmSubtitle: string;
  bgmEnableToggle: string;
  bgmCatAll: string;
  bgmCatCinematic: string;
  bgmCatAmbient: string;
  bgmCatUpbeat: string;
  bgmCatDocumentary: string;
  bgmCatCustom: string;
  bgmUploadBtn: string;
  bgmUploadHint: string;
  bgmVoiceVolLabel: string;
  bgmMusicVolLabel: string;
  bgmAutoDuckLabel: string;
  bgmAutoDuckHint: string;
  bgmFadeInLabel: string;
  bgmFadeOutLabel: string;
  bgmApplyMixBtn: string;
  bgmMixingBtn: string;
  bgmResetDryBtn: string;
  bgmAutoMixHint: string;
  bgmMixedBadge: string;
}

export const COPY: Record<UILanguage, CopyStrings> = {
  fa: {
    brand: 'آوا استودیو',
    navStudio: 'استودیو نریشن',
    navVoices: 'بانک صداها',
    navHistory: 'آرشیو خروجی‌ها',
    newProject: 'متن جدید',
    heroTitle: 'استودیو تبدیل متن به نریشن دوزبانه',
    heroSubtitle:
      '۶۰ گوینده، بازیگر دوبله و خواننده فارسی و انگلیسی، ساخت گوینده سفارشی از روی نمونه صوتی، تنظیم هوشمند نشانگرها و خروجی WAV و MP3.',
    modeSingle: 'تک‌گوینده',
    modeDialogue: 'دوگوینده (پادکست)',
    themeLabel: 'تم ظاهری',
    scriptSectionTitle: 'ویرایشگر متن نریشن',
    scriptPlaceholder:
      'متن فارسی یا انگلیسی خود را اینجا بنویسید یا از نمونه‌های آماده و لینک اینترنتی استفاده کنید...',
    dirAuto: 'جهت خودکار',
    dirRtl: 'راست‌به‌چپ',
    dirLtr: 'چپ‌به‌چپ',
    samplesLabel: 'نمونه آماده:',
    cuesLabel: 'نشانگر اجرا:',
    cuePause: 'مکث کامل (...)',
    cueShortPause: 'درنگ کوتاه (،)',
    cueBreath: 'نفس <breath>',
    cueLaugh: 'لبخند/خنده <laugh>',
    charCountUnit: 'کاراکتر',
    wordCountUnit: 'کلمه',
    estDurationLabel: 'زمان تخمینی:',
    clearText: 'پاک کردن',
    voiceFilterAll: 'همه زبان‌ها',
    voiceFilterFa: 'فارسی',
    voiceFilterEn: 'انگلیسی',
    genderAll: 'همه',
    genderFemale: 'زن',
    genderMale: 'مرد',
    favoritesOnly: 'منتخب‌ها',
    voiceSearchPlaceholder: 'جستجوی گوینده، کاربرد یا جنس صدا...',
    noVoicesMatched: 'صدایی با این فیلترها پیدا نشد.',
    voiceSectionTitle: 'انتخاب گوینده و تنظیمات اجرا',
    selectedVoiceLabel: 'گوینده فعال',
    previewVoice: 'شنیدن نمونه',
    playingPreview: 'در حال پخش...',
    langPersian: 'فارسی',
    langEnglish: 'انگلیسی',
    langBilingual: 'دوزبانه',
    toneLabel: 'سبک و لحن بیان',
    customStyleLabel: 'توصیف شخصیت و لحن سفارشی (Voice Design)',
    customStylePlaceholder: 'مثلاً: صدای راوی مستند با لحن گرم، مکث‌های سنجیده و بیان آرام',
    paceLabel: 'سرعت روایت',
    scriptLangHintLabel: 'تمرکز زبان متن',
    hintAuto: 'خودکار',
    hintFa: 'فارسی',
    hintEn: 'انگلیسی',
    generateBtn: 'تولید نریشن',
    generatingBtn: 'در حال ساخت صدا...',
    dialogueSpeakerA: 'گوینده اول',
    dialogueSpeakerB: 'گوینده دوم',
    dialogueSpeakerNamePlaceholder: 'نام گوینده',
    dialogueAddTurn: 'افزودن خط گفت‌وگو',
    dialogueLoadSample: 'نمونه گفت‌وگو دوزبانه',
    dialogueTurnPlaceholder: 'متن این بخش از گفت‌وگو را به فارسی یا انگلیسی بنویسید...',
    outputSectionTitle: 'پخش‌کننده مستر و خروجی صوتی',
    outputEmptyTitle: 'آماده تولید نریشن',
    outputEmptyBody:
      'پس از نوشتن متن و انتخاب گوینده، دکمه «تولید نریشن» را بزنید تا شکل موج صوتی و فایل WAV آماده دانلود اینجا نمایش داده شود.',
    playbackSpeedLabel: 'سرعت',
    volumeLabel: 'حجم صدا',
    loopLabel: 'تکرار',
    downloadWav: 'دانلود WAV',
    playAudio: 'پخش',
    pauseAudio: 'توقف موقت',
    stopAudio: 'توقف',
    historySectionTitle: 'آرشیو نریشن‌های نشست',
    historySearchPlaceholder: 'جستجو در متن یا نام گوینده...',
    historyEmptyTitle: 'آرشیو این نشست خالی است',
    historyEmptyBody: 'نریشن‌هایی که تولید می‌کنید به همراه فایل WAV قابل دانلود اینجا نگهداری می‌شوند.',
    historyPlay: 'پخش در استودیو',
    historyDownload: 'دانلود',
    historyDelete: 'حذف',
    historyClearAll: 'پاک‌سازی آرشیو',
    useVoiceBtn: 'انتخاب در استودیو',
    voiceLibraryTitle: 'بانک جامع صداهای سینما، بازیگری، خوانندگان و نریشن',
    voiceLibrarySubtitle:
      '۶۰ پروفایل صوتی (حداقل ۷ زن و ۷ مرد در هر بخش سینما، بازیگری و خوانندگان) را بشنوید یا یک دیالوگ و ترانه دلخواه برای تست همگی بنویسید.',
    errorEmptyText: 'لطفاً ابتدا متنی را وارد کنید.',
    customVoiceTitle: 'ساخت گوینده سفارشی از روی نمونه صوتی',
    customVoiceSubtitle:
      'فایل صوتی یا لینک صدای یک گوینده را وارد کنید (یا با میکروفون ضبط کنید) تا لحن، ریتم، جنس و گرمای آن تحلیل شده و به عنوان یک گوینده سفارشی به بانک صدا اضافه شود.',
    customVoiceNameLabel: 'نام گوینده سفارشی (اختیاری)',
    customVoiceNamePlaceholder: 'مثلاً: صدای رادیویی علی',
    customVoiceSourceUpload: 'آپلود فایل صوتی',
    customVoiceSourceUrl: 'لینک صوتی از اینترنت',
    customVoiceSourceMic: 'ضبط با میکروفون',
    customVoiceUrlPlaceholder: 'https://example.com/voice-sample.mp3',
    customVoiceDropHint: 'انتخاب فایل صوتی (MP3, WAV, M4A, OGG — حداکثر ۱۰ مگابایت)',
    customVoiceStartMic: 'شروع ضبط نمونه صدا',
    customVoiceStopMic: 'پایان ضبط',
    customVoiceAnalyzeBtn: 'تحلیل لحن و ساخت گوینده',
    customVoiceAnalyzing: 'در حال تحلیل لحن و بافت صوتی...',
    customVoiceBadge: 'سفارشی',
    customVoiceDelete: 'حذف گوینده سفارشی',
    importBarToggle: 'دریافت متن از اینترنت یا فایل صوتی',
    importUrlPlaceholder: 'لینک صفحه وب، فایل متنی یا فایل صوتی (https://...)',
    importFromWebBtn: 'دریافت متن از لینک',
    importFromAudioBtn: 'استخراج متن از فایل صوتی',
    importingLabel: 'در حال دریافت...',
    navVideoAudio: 'جداکننده صدا از فیلم',
    videoExtractorTitle: 'جداکننده حرفه‌ای صدا از فیلم و ویدیو',
    videoExtractorSubtitle:
      'فایل ویدیویی خود (MP4, MOV, WebM) را انتخاب کنید تا ترک صوتی آن با کیفیت WAV استخراج شود. سپس می‌توانید فایل صوتی را دانلود کنید، متنش را استخراج کنید یا صدای گوینده‌اش را به بانک صدا بیفزایید.',
    videoDropHint: 'ویدیو را انتخاب یا رها کنید (MP4, MOV, WebM, MKV)',
    videoExtracting: 'در حال جداسازی ترک صوتی از فیلم...',
    videoExtractBtn: 'جداسازی صدا از فیلم',
    videoExtractedReady: 'صدای فیلم با موفقیت استخراج شد',
    videoSendToScript: 'تبدیل گفتار فیلم به متن نریشن',
    videoSendToVoiceBank: 'ساخت گوینده سفارشی از صدای این فیلم',
    micInputSelectLabel: 'میکروفون ورودی',
    micDefaultDevice: 'میکروفون پیش‌فرض سیستم',
    micPauseBtn: 'مکث',
    micResumeBtn: 'ادامه ضبط',
    micResetBtn: 'ضبط مجدد',
    micReadyStatus: 'آماده ضبط',
    micRecordingStatus: 'در حال ضبط...',
    micPausedStatus: 'مکث موقت',
    micUseForScriptBtn: 'تبدیل صدای ضبط‌شده به متن',
    paceSlowShort: 'آهسته',
    paceNormalShort: 'متعادل',
    paceBriskShort: 'سریع',
    autoCuesBtn: 'درج هوشمند نشانگرها',
    autoCuesLoading: 'در حال تنظیم نشانگرهای اجرا...',
    undoAutoCuesBtn: 'بازگردانی متن قبلی',
    advisorTitle: 'مشاور هوشمند صدا و موضوع',
    advisorSubtitle: 'متن شما را تحلیل می‌کند و بهترین موضوع، لحن، سرعت و گوینده را پیشنهاد می‌دهد.',
    advisorAnalyzeBtn: 'تحلیل متن و پیشنهاد صدا',
    advisorAnalyzing: 'در حال تحلیل متن...',
    advisorEmptyHint: 'پس از نوشتن متن، دکمه تحلیل را بزنید تا مناسب‌ترین موضوع و گوینده برای متن شما پیشنهاد شود.',
    advisorTopicLabel: 'موضوع و ژانر پیشنهادی',
    advisorAudienceLabel: 'کاربرد و مخاطب مناسب',
    advisorPrimaryVoiceLabel: 'بهترین گوینده پیشنهادی',
    advisorAltVoicesLabel: 'گزینه‌های جایگزین',
    advisorTonePaceLabel: 'لحن و سرعت پیشنهادی',
    advisorApplyAllBtn: 'اعمال صدا، لحن و سرعت پیشنهادی',
    advisorApplyVoiceBtn: 'انتخاب',
    downloadMp3: 'دانلود MP3',
    downloadFormatLabel: 'فرمت خروجی',
    auditionLineLabel: 'دیالوگ تست اختصاصی (اختیاری)',
    auditionLinePlaceholder: 'یک جمله فیلم، تیزر یا داستان بنویسید و دکمه «شنیدن نمونه» هر گوینده را بزنید تا همان متن را اجرا کند...',
    liveHighlightToggle: 'هایلایت تاکید و مکث',
    highlightEmphasisLabel: 'تاکید',
    highlightPauseLabel: 'مکث',
    bgmTitle: 'موسیقی پس‌زمینه و میکس صدا',
    bgmSubtitle: 'یک ترک موسیقی از دسته‌بندی‌های آماده انتخاب یا فایل دلخواه آپلود کنید و با نریشن میکس نمایید.',
    bgmEnableToggle: 'فعال‌سازی موسیقی',
    bgmCatAll: 'همه',
    bgmCatCinematic: 'سینمایی',
    bgmCatAmbient: 'محیطی',
    bgmCatUpbeat: 'شاد',
    bgmCatDocumentary: 'مستند و پادکست',
    bgmCatCustom: 'آپلود دلخواه',
    bgmUploadBtn: 'آپلود فایل موسیقی پس‌زمینه',
    bgmUploadHint: 'پشتیبانی از MP3, WAV, M4A, OGG, AAC, FLAC و فایل ویدیویی',
    bgmVoiceVolLabel: 'صدای گوینده',
    bgmMusicVolLabel: 'صدای موسیقی',
    bgmAutoDuckLabel: 'کاهش خودکار موسیقی حین گفتار (Auto-Duck)',
    bgmAutoDuckHint: 'حجم موسیقی در زمان صحبت گوینده به صورت نرم کم و در مکث‌ها بیشتر می‌شود.',
    bgmFadeInLabel: 'محو ورود (ثانیه)',
    bgmFadeOutLabel: 'محو خروج (ثانیه)',
    bgmApplyMixBtn: 'ترکیب با نریشن و پخش',
    bgmMixingBtn: 'در حال میکس استودیویی...',
    bgmResetDryBtn: 'بازگشت به صدای خام',
    bgmAutoMixHint: 'پس از تولید نریشن، موسیقی انتخابی به‌طور خودکار با صدا میکس می‌شود.',
    bgmMixedBadge: 'میکس با موسیقی',
  },
  en: {
    brand: 'Avaa Studio',
    navStudio: 'Narration Studio',
    navVoices: 'Voice Bank',
    navHistory: 'Archive',
    newProject: 'New Script',
    heroTitle: 'Bilingual Persian & English Narration Studio',
    heroSubtitle:
      '60 Persian & English narrators, cinema dubbing actors, and singers, custom voice builder, smart cue automation, and studio WAV/MP3 export.',
    modeSingle: 'Single Narrator',
    modeDialogue: 'Dual Dialogue',
    themeLabel: 'Theme',
    scriptSectionTitle: 'Narration Script Editor',
    scriptPlaceholder:
      'Write or paste your Persian or English script here, load a sample, or import from a web URL...',
    dirAuto: 'Auto Dir',
    dirRtl: 'RTL',
    dirLtr: 'LTR',
    samplesLabel: 'Samples:',
    cuesLabel: 'Cues:',
    cuePause: 'Pause (...)',
    cueShortPause: 'Beat (,)',
    cueBreath: 'Breath <breath>',
    cueLaugh: 'Laugh <laugh>',
    charCountUnit: 'chars',
    wordCountUnit: 'words',
    estDurationLabel: 'Est. duration:',
    clearText: 'Clear',
    voiceFilterAll: 'All Languages',
    voiceFilterFa: 'Persian',
    voiceFilterEn: 'English',
    genderAll: 'All',
    genderFemale: 'Female',
    genderMale: 'Male',
    favoritesOnly: 'Favorites',
    voiceSearchPlaceholder: 'Search voice name, timbre, or use case...',
    noVoicesMatched: 'No voice profiles match the active filters.',
    voiceSectionTitle: 'Voice & Delivery Controls',
    selectedVoiceLabel: 'Active Voice',
    previewVoice: 'Preview',
    playingPreview: 'Playing...',
    langPersian: 'Persian',
    langEnglish: 'English',
    langBilingual: 'Bilingual',
    toneLabel: 'Delivery Tone',
    customStyleLabel: 'Custom Voice Persona (Voice Design)',
    customStylePlaceholder: 'e.g., Warm documentary narrator with thoughtful pauses and calm gravitas',
    paceLabel: 'Reading Pace',
    scriptLangHintLabel: 'Script Language',
    hintAuto: 'Auto',
    hintFa: 'Persian',
    hintEn: 'English',
    generateBtn: 'Generate Narration',
    generatingBtn: 'Synthesizing Audio...',
    dialogueSpeakerA: 'Speaker A',
    dialogueSpeakerB: 'Speaker B',
    dialogueSpeakerNamePlaceholder: 'Speaker name',
    dialogueAddTurn: 'Add Dialogue Line',
    dialogueLoadSample: 'Load Bilingual Sample',
    dialogueTurnPlaceholder: 'Write this speaker line in Persian or English...',
    outputSectionTitle: 'Master Audio Player',
    outputEmptyTitle: 'Ready to synthesize',
    outputEmptyBody:
      'Enter your script, choose a voice and tone, then click Generate Narration to inspect the waveform and download a WAV file.',
    playbackSpeedLabel: 'Speed',
    volumeLabel: 'Volume',
    loopLabel: 'Loop',
    downloadWav: 'Download WAV',
    playAudio: 'Play',
    pauseAudio: 'Pause',
    stopAudio: 'Stop',
    historySectionTitle: 'Session Narration Archive',
    historySearchPlaceholder: 'Search script text or voice name...',
    historyEmptyTitle: 'Your session archive is empty',
    historyEmptyBody: 'Generated narrations appear here for instant replay and WAV download.',
    historyPlay: 'Load in Player',
    historyDownload: 'Download',
    historyDelete: 'Remove',
    historyClearAll: 'Clear Archive',
    useVoiceBtn: 'Use in Studio',
    voiceLibraryTitle: 'Cinema Dubbing, Acting, Singers & Narration Voice Bank',
    voiceLibrarySubtitle:
      'Audition 60 voices (7+ female and 7+ male across Cinema, Acting/Animation, and Singers) plus custom voices—or test them on your own line or lyric.',
    errorEmptyText: 'Please enter a script before generating narration.',
    customVoiceTitle: 'Create Custom Narrator from Voice Sample',
    customVoiceSubtitle:
      'Upload an audio clip, paste an internet audio URL, or record via microphone to analyze its tone, pitch, and cadence into a reusable custom narrator.',
    customVoiceNameLabel: 'Custom Narrator Name (Optional)',
    customVoiceNamePlaceholder: 'e.g., Ali Radio Tone',
    customVoiceSourceUpload: 'Upload Audio File',
    customVoiceSourceUrl: 'Audio URL from Web',
    customVoiceSourceMic: 'Record Microphone',
    customVoiceUrlPlaceholder: 'https://example.com/voice-sample.mp3',
    customVoiceDropHint: 'Choose audio file (MP3, WAV, M4A, OGG — max 10 MB)',
    customVoiceStartMic: 'Start Recording Sample',
    customVoiceStopMic: 'Stop Recording',
    customVoiceAnalyzeBtn: 'Analyze Tone & Build Narrator',
    customVoiceAnalyzing: 'Analyzing vocal tone & cadence...',
    customVoiceBadge: 'Custom',
    customVoiceDelete: 'Delete custom narrator',
    importBarToggle: 'Import text from internet URL or audio',
    importUrlPlaceholder: 'Web page, plain text, or audio URL (https://...)',
    importFromWebBtn: 'Fetch Text from URL',
    importFromAudioBtn: 'Transcribe Audio File',
    importingLabel: 'Importing...',
    navVideoAudio: 'Video to Audio',
    videoExtractorTitle: 'Video-to-Audio Track Extractor',
    videoExtractorSubtitle:
      'Select any video file (MP4, MOV, WebM) to extract its clean WAV audio track directly in your browser. Download the WAV, transcribe speech into your script, or clone its voice tone.',
    videoDropHint: 'Choose or drop a video file (MP4, MOV, WebM, MKV)',
    videoExtracting: 'Extracting audio track from video...',
    videoExtractBtn: 'Extract Audio Track',
    videoExtractedReady: 'Video audio extracted successfully',
    videoSendToScript: 'Transcribe Video Speech to Script',
    videoSendToVoiceBank: 'Create Custom Narrator from Video Voice',
    micInputSelectLabel: 'Microphone Input',
    micDefaultDevice: 'System Default Microphone',
    micPauseBtn: 'Pause',
    micResumeBtn: 'Resume',
    micResetBtn: 'Re-record',
    micReadyStatus: 'Ready to record',
    micRecordingStatus: 'Recording...',
    micPausedStatus: 'Paused',
    micUseForScriptBtn: 'Transcribe Recording to Script',
    paceSlowShort: 'Slow',
    paceNormalShort: 'Normal',
    paceBriskShort: 'Brisk',
    autoCuesBtn: 'Smart Auto-Cues',
    autoCuesLoading: 'Adding performance cues...',
    undoAutoCuesBtn: 'Undo Cues',
    advisorTitle: 'Smart Voice & Topic Advisor',
    advisorSubtitle: 'Analyzes your script to suggest the ideal topic, tone, pace, and narrator.',
    advisorAnalyzeBtn: 'Analyze Script & Suggest',
    advisorAnalyzing: 'Analyzing script...',
    advisorEmptyHint: 'Write or paste your script, then analyze it to get tailored topic, voice, and pacing suggestions.',
    advisorTopicLabel: 'Suggested Topic & Genre',
    advisorAudienceLabel: 'Best Use Case',
    advisorPrimaryVoiceLabel: 'Top Recommended Voice',
    advisorAltVoicesLabel: 'Alternative Options',
    advisorTonePaceLabel: 'Recommended Tone & Pace',
    advisorApplyAllBtn: 'Apply Recommended Voice, Tone & Pace',
    advisorApplyVoiceBtn: 'Select',
    downloadMp3: 'Download MP3',
    downloadFormatLabel: 'Export',
    auditionLineLabel: 'Custom Audition Line (Optional)',
    auditionLinePlaceholder: 'Type any movie line or script snippet and press Preview on any actor/narrator card to hear them read it...',
    liveHighlightToggle: 'Live Highlights',
    highlightEmphasisLabel: 'Emphasis',
    highlightPauseLabel: 'Pause',
    bgmTitle: 'Background Music & Audio Mixer',
    bgmSubtitle: 'Choose a studio background track by mood or upload your own audio and mix it cleanly with your narration.',
    bgmEnableToggle: 'Background Music',
    bgmCatAll: 'All',
    bgmCatCinematic: 'Cinematic',
    bgmCatAmbient: 'Ambient',
    bgmCatUpbeat: 'Upbeat',
    bgmCatDocumentary: 'Documentary',
    bgmCatCustom: 'Custom Upload',
    bgmUploadBtn: 'Upload Custom Background Audio',
    bgmUploadHint: 'Supports MP3, WAV, M4A, OGG, AAC, FLAC, or video audio tracks',
    bgmVoiceVolLabel: 'Narrator Volume',
    bgmMusicVolLabel: 'Music Volume',
    bgmAutoDuckLabel: 'Auto-Duck Under Speech',
    bgmAutoDuckHint: 'Smoothly lowers music whenever the narrator speaks and swells gently during pauses.',
    bgmFadeInLabel: 'Fade In (s)',
    bgmFadeOutLabel: 'Fade Out (s)',
    bgmApplyMixBtn: 'Mix with Narration & Apply',
    bgmMixingBtn: 'Mixing Studio Master...',
    bgmResetDryBtn: 'Revert to Dry Voice',
    bgmAutoMixHint: 'Selected music will automatically mix when you generate narration.',
    bgmMixedBadge: 'Mixed with Music',
  },
};
