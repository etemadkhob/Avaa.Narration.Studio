import { useEffect, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { AudioPlayerPanel, type ActiveAudioTrack } from './components/AudioPlayerPanel.tsx';
import { BackgroundMusicPanel } from './components/BackgroundMusicPanel.tsx';
import { DialogueEditor } from './components/DialogueEditor.tsx';
import { Header, type ActiveTab } from './components/Header.tsx';
import { HistoryView } from './components/HistoryView.tsx';
import { ScriptEditorPanel } from './components/ScriptEditorPanel.tsx';
import { SmartAdvisorPanel } from './components/SmartAdvisorPanel.tsx';
import { VideoAudioExtractorView } from './components/VideoAudioExtractorView.tsx';
import { VoiceLibraryView } from './components/VoiceLibraryView.tsx';
import { VoiceSelectorPanel } from './components/VoiceSelectorPanel.tsx';
import { PRESET_BGM_TRACKS } from './data/bgmTracks.ts';
import { COPY } from './data/i18n.ts';
import {
  SAMPLE_DIALOGUE,
  SAMPLE_SCRIPTS,
  STUDIO_THEMES,
  TONE_OPTIONS,
  VOICE_PROFILES,
} from './data/voices.ts';
import type {
  BackgroundMixSettings,
  BackgroundMusicTrack,
  DeliveryToneId,
  DialogueTurn,
  HistoryItem,
  NarrationMode,
  PacePreset,
  ScriptRecommendation,
  StudioThemeId,
  SynthesizeResponse,
  UILanguage,
  VoiceProfile,
} from './types/narration.ts';
import { postApiJson, splitScriptIntoParagraphBatches } from './utils/api.ts';
import {
  base64WavToObjectUrl,
  concatenateWavBase64List,
  detectScriptLanguage,
} from './utils/audio.ts';
import { getPresetBgmWavUrl, mixNarrationWithBackground } from './utils/musicMixer.ts';
import {
  getCachedPreviewBase64,
  setCachedPreviewBase64,
} from './utils/previewCache.ts';

const THEME_STORAGE_KEY = 'avaa-studio-theme';
const FAVORITES_STORAGE_KEY = 'avaa-studio-favorites';
const CUSTOM_VOICES_STORAGE_KEY = 'avaa-studio-custom-voices';

export default function App() {
  const [uiLang, setUiLang] = useState<UILanguage>('fa');
  const [themeId, setThemeId] = useState<StudioThemeId>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY) as StudioThemeId | null;
      if (saved && STUDIO_THEMES.some((t) => t.id === saved)) {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'daylight';
  });

  const [favoriteVoiceIds, setFavoriteVoiceIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return ['fa-dilara', 'fa-farid', 'en-aria'];
  });

  const [customVoices, setCustomVoices] = useState<VoiceProfile[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_VOICES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('studio');
  const [mode, setMode] = useState<NarrationMode>('single');

  // Single narrator state
  const [scriptText, setScriptText] = useState<string>(SAMPLE_SCRIPTS[0].text);
  const [textDirection, setTextDirection] = useState<'auto' | 'rtl' | 'ltr'>('auto');
  const [voiceFilter, setVoiceFilter] = useState<'all' | 'fa' | 'en'>('all');
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>('fa-farid');
  const [toneId, setToneId] = useState<DeliveryToneId>('storyteller');
  const [customStyle, setCustomStyle] = useState<string>('');
  const [pace, setPace] = useState<PacePreset>('normal');
  const [languageHint, setLanguageHint] = useState<'auto' | 'fa' | 'en'>('auto');

  // Dual-speaker dialogue state
  const [speakerAName, setSpeakerAName] = useState<string>(SAMPLE_DIALOGUE.speakerAName);
  const [speakerAVoiceId, setSpeakerAVoiceId] = useState<string>('fa-dilara');
  const [speakerAToneId, setSpeakerAToneId] = useState<DeliveryToneId>('natural');
  const [speakerBName, setSpeakerBName] = useState<string>(SAMPLE_DIALOGUE.speakerBName);
  const [speakerBVoiceId, setSpeakerBVoiceId] = useState<string>('en-guy');
  const [speakerBToneId, setSpeakerBToneId] = useState<DeliveryToneId>('natural');
  const [turns, setTurns] = useState<DialogueTurn[]>(SAMPLE_DIALOGUE.turns);

  // Synthesis & playback state
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dryTrack, setDryTrack] = useState<ActiveAudioTrack | null>(null);
  const [activeTrack, setActiveTrack] = useState<ActiveAudioTrack | null>(null);
  const [isMixedActive, setIsMixedActive] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  // Background music & DSP mixer state
  const [customBgmTracks, setCustomBgmTracks] = useState<BackgroundMusicTrack[]>([]);
  const [mixSettings, setMixSettings] = useState<BackgroundMixSettings>({
    enabled: false,
    trackId: PRESET_BGM_TRACKS[0].id,
    voiceVolume: 1.0,
    musicVolume: 0.24,
    autoDucking: true,
    fadeInSeconds: 1.5,
    fadeOutSeconds: 2.5,
  });
  const [isMixingBgm, setIsMixingBgm] = useState(false);
  const [bgmError, setBgmError] = useState<string | null>(null);

  // Voice preview state
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewUrlCacheRef = useRef<Map<string, string>>(new Map());
  const playingPreviewCacheKeyRef = useRef<string | null>(null);
  const [previewingVoiceId, setPreviewingVoiceId] = useState<string | null>(null);
  const [playingPreviewId, setPlayingPreviewId] = useState<string | null>(null);

  // Smart voice & topic advisor state
  const [recommendation, setRecommendation] = useState<ScriptRecommendation | null>(null);
  const [isAnalyzingRec, setIsAnalyzingRec] = useState(false);
  const [advisorError, setAdvisorError] = useState<string | null>(null);

  const copy = COPY[uiLang];
  const allVoices = [...customVoices, ...VOICE_PROFILES];
  const allBgmTracks = [...customBgmTracks, ...PRESET_BGM_TRACKS];

  useEffect(() => {
    document.documentElement.lang = uiLang;
    document.documentElement.dir = uiLang === 'fa' ? 'rtl' : 'ltr';
  }, [uiLang]);

  useEffect(() => {
    const selectedTheme =
      STUDIO_THEMES.find((t) => t.id === themeId) ?? STUDIO_THEMES[0];
    document.documentElement.setAttribute('data-theme', selectedTheme.id);
    if (selectedTheme.isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, selectedTheme.id);
    } catch {
      // Ignore storage errors
    }
  }, [themeId]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteVoiceIds));
    } catch {
      // Ignore storage errors
    }
  }, [favoriteVoiceIds]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_VOICES_STORAGE_KEY, JSON.stringify(customVoices));
    } catch {
      // Ignore storage errors
    }
  }, [customVoices]);

  useEffect(() => {
    return () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
    };
  }, []);

  const toggleFavoriteVoice = (voiceId: string) => {
    setFavoriteVoiceIds((prev) =>
      prev.includes(voiceId)
        ? prev.filter((id) => id !== voiceId)
        : [...prev, voiceId]
    );
  };

  const handleAddCustomVoice = (voice: VoiceProfile) => {
    setCustomVoices((prev) => [voice, ...prev]);
    setSelectedVoiceId(voice.id);
  };

  const handleDeleteCustomVoice = (voiceId: string) => {
    setCustomVoices((prev) => prev.filter((v) => v.id !== voiceId));
    if (selectedVoiceId === voiceId) {
      setSelectedVoiceId('fa-farid');
    }
    if (speakerAVoiceId === voiceId) {
      setSpeakerAVoiceId('fa-dilara');
    }
    if (speakerBVoiceId === voiceId) {
      setSpeakerBVoiceId('en-guy');
    }
  };

  const stopPreview = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.currentTime = 0;
    }
    setPlayingPreviewId(null);
    playingPreviewCacheKeyRef.current = null;
  };

  const handlePreviewVoice = async (voice: VoiceProfile, customText?: string) => {
    setErrorMessage(null);

    const cleanCustom = (customText ?? '').trim().slice(0, 240);
    const cacheKey = cleanCustom ? `${voice.id}::${cleanCustom}` : voice.id;

    if (
      playingPreviewId === voice.id &&
      playingPreviewCacheKeyRef.current === cacheKey
    ) {
      stopPreview();
      return;
    }

    stopPreview();

    let audioUrl = previewUrlCacheRef.current.get(cacheKey);
    if (!audioUrl) {
      const idbKey = voice.isCustom ? `${cacheKey}:${voice.styleDirective}` : cacheKey;
      const persistedBase64 = await getCachedPreviewBase64(idbKey);
      if (persistedBase64) {
        const parsed = base64WavToObjectUrl(persistedBase64);
        audioUrl = parsed.url;
        previewUrlCacheRef.current.set(cacheKey, audioUrl);
      }
    }

    if (!audioUrl) {
      if (previewingVoiceId) {
        return;
      }
      setPreviewingVoiceId(voice.id);
      try {
        const data = await postApiJson<Partial<SynthesizeResponse>>(
          '/api/tts/preview',
          {
            voiceId: voice.id,
            customVoice: voice.isCustom ? voice : undefined,
            customText: cleanCustom || undefined,
          },
          uiLang
        );
        if (!data.audioBase64) {
          throw new Error('خطا در پخش نمونه صدا');
        }
        const parsed = base64WavToObjectUrl(data.audioBase64);
        audioUrl = parsed.url;
        previewUrlCacheRef.current.set(cacheKey, audioUrl);
        const idbKey = voice.isCustom ? `${cacheKey}:${voice.styleDirective}` : cacheKey;
        void setCachedPreviewBase64(idbKey, data.audioBase64);
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'خطا در پیش‌شنوایی صدا'
        );
        setPreviewingVoiceId(null);
        return;
      } finally {
        setPreviewingVoiceId(null);
      }
    }

    const audio = new Audio(audioUrl);
    previewAudioRef.current = audio;
    playingPreviewCacheKeyRef.current = cacheKey;
    setPlayingPreviewId(voice.id);
    audio.onended = () => {
      setPlayingPreviewId(null);
      playingPreviewCacheKeyRef.current = null;
    };
    audio.onerror = () => {
      setPlayingPreviewId(null);
      playingPreviewCacheKeyRef.current = null;
    };
    try {
      await audio.play();
    } catch {
      setPlayingPreviewId(null);
      playingPreviewCacheKeyRef.current = null;
    }
  };

  const applyBackgroundMix = async (
    baseTrack: ActiveAudioTrack,
    overrideSettings?: BackgroundMixSettings
  ): Promise<ActiveAudioTrack | null> => {
    const activeSettings = overrideSettings ?? mixSettings;
    const bgmTrack = allBgmTracks.find((t) => t.id === activeSettings.trackId);
    if (!bgmTrack) return null;

    setBgmError(null);
    setIsMixingBgm(true);
    try {
      const bgmUrl = bgmTrack.customUrl || (await getPresetBgmWavUrl(bgmTrack.id));
      const mixed = await mixNarrationWithBackground(
        baseTrack.url,
        bgmUrl,
        activeSettings
      );
      const trackLabel = uiLang === 'fa' ? bgmTrack.titleFa : bgmTrack.titleEn;
      const mixedTrack: ActiveAudioTrack = {
        ...baseTrack,
        id: `${baseTrack.id}-mix`,
        url: mixed.url,
        toneLabel: `${baseTrack.toneLabel} · ${copy.bgmMixedBadge} (${trackLabel})`,
        durationSeconds: mixed.durationSeconds,
        fileSizeBytes: mixed.fileSizeBytes,
        peaks: mixed.peaks,
      };
      setActiveTrack(mixedTrack);
      setIsMixedActive(true);
      return mixedTrack;
    } catch {
      setBgmError(
        uiLang === 'fa'
          ? 'خطا در میکس موسیقی پس‌زمینه با فایل نریشن.'
          : 'Could not mix background music with narration.'
      );
      return null;
    } finally {
      setIsMixingBgm(false);
    }
  };

  const handleGenerateNarration = async () => {
    setErrorMessage(null);
    stopPreview();

    if (mode === 'single') {
      if (!scriptText.trim()) {
        setErrorMessage(copy.errorEmptyText);
        return;
      }

      setIsSynthesizing(true);
      try {
        const voice = allVoices.find((v) => v.id === selectedVoiceId);
        const batches = splitScriptIntoParagraphBatches(scriptText.trim(), 4500);
        const audioChunks: string[] = [];

        for (let i = 0; i < batches.length; i++) {
          if (i > 0) {
            await new Promise((resolve) => setTimeout(resolve, 200));
          }
          const data = await postApiJson<Partial<SynthesizeResponse>>(
            '/api/tts/synthesize',
            {
              mode: 'single',
              text: batches[i],
              voiceId: selectedVoiceId,
              customVoice: voice?.isCustom ? voice : undefined,
              toneId,
              customStyle,
              pace,
              languageHint,
            },
            uiLang
          );
          if (!data.audioBase64) {
            throw new Error('خطا در تولید نریشن');
          }
          audioChunks.push(data.audioBase64);
        }

        const mergedBase64 = concatenateWavBase64List(audioChunks);
        const { url, durationSeconds, fileSizeBytes, peaks } =
          base64WavToObjectUrl(mergedBase64);
        const tone = TONE_OPTIONS.find((t) => t.id === toneId);
        const voiceLabel = voice
          ? uiLang === 'fa'
            ? voice.nameFa
            : voice.nameEn
          : selectedVoiceId;
        const toneLabel = tone
          ? uiLang === 'fa'
            ? tone.labelFa
            : tone.labelEn
          : '';

        const id = `${Date.now()}`;
        const newTrack: ActiveAudioTrack = {
          id,
          url,
          title: scriptText.trim().slice(0, 80),
          voiceLabel,
          toneLabel,
          durationSeconds,
          fileSizeBytes,
          peaks,
        };

        setDryTrack(newTrack);
        let finalTrackForOutput = newTrack;
        if (mixSettings.enabled && mixSettings.trackId) {
          const mixedResult = await applyBackgroundMix(newTrack);
          if (mixedResult) {
            finalTrackForOutput = mixedResult;
          } else {
            setActiveTrack(newTrack);
            setIsMixedActive(false);
          }
        } else {
          setActiveTrack(newTrack);
          setIsMixedActive(false);
        }

        setHistory((prev) => [
          {
            id: finalTrackForOutput.id,
            createdAt: Date.now(),
            mode: 'single',
            title: finalTrackForOutput.title,
            textPreview: scriptText.trim(),
            voiceLabel,
            language: detectScriptLanguage(scriptText),
            toneLabel: finalTrackForOutput.toneLabel,
            audioUrl: finalTrackForOutput.url,
            durationSeconds: finalTrackForOutput.durationSeconds,
            fileSizeBytes: finalTrackForOutput.fileSizeBytes,
            peaks: finalTrackForOutput.peaks,
          },
          ...prev,
        ]);
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'خطای ارتباط با سرور'
        );
      } finally {
        setIsSynthesizing(false);
      }
      return;
    }

    // Dual-speaker dialogue synthesis
    const validTurns = turns.filter((t) => t.text.trim().length > 0);
    if (validTurns.length === 0) {
      setErrorMessage(copy.errorEmptyText);
      return;
    }

    setIsSynthesizing(true);
    try {
      const voiceA = allVoices.find((v) => v.id === speakerAVoiceId);
      const voiceB = allVoices.find((v) => v.id === speakerBVoiceId);

      const data = await postApiJson<Partial<SynthesizeResponse>>(
        '/api/tts/synthesize',
        {
          mode: 'dialogue',
          speakerA: {
            name: speakerAName.trim() || voiceA?.nameEn || 'SpeakerA',
            voiceId: speakerAVoiceId,
            customVoice: voiceA?.isCustom ? voiceA : undefined,
            toneId: speakerAToneId,
          },
          speakerB: {
            name: speakerBName.trim() || voiceB?.nameEn || 'SpeakerB',
            voiceId: speakerBVoiceId,
            customVoice: voiceB?.isCustom ? voiceB : undefined,
            toneId: speakerBToneId,
          },
          turns: validTurns,
        },
        uiLang
      );
      if (!data.audioBase64) {
        throw new Error('خطا در تولید دیالوگ');
      }

      const { url, durationSeconds, fileSizeBytes, peaks } =
        base64WavToObjectUrl(data.audioBase64);
      const labelA =
        speakerAName.trim() ||
        (voiceA ? (uiLang === 'fa' ? voiceA.nameFa : voiceA.nameEn) : 'A');
      const labelB =
        speakerBName.trim() ||
        (voiceB ? (uiLang === 'fa' ? voiceB.nameFa : voiceB.nameEn) : 'B');
      const combinedPreview = validTurns.map((t) => t.text.trim()).join(' — ');
      const id = `${Date.now()}`;

      const newTrack: ActiveAudioTrack = {
        id,
        url,
        title: combinedPreview.slice(0, 80),
        voiceLabel: `${labelA} & ${labelB}`,
        toneLabel: copy.modeDialogue,
        durationSeconds,
        fileSizeBytes,
        peaks,
      };

      setDryTrack(newTrack);
      let finalTrackForOutput = newTrack;
      if (mixSettings.enabled && mixSettings.trackId) {
        const mixedResult = await applyBackgroundMix(newTrack);
        if (mixedResult) {
          finalTrackForOutput = mixedResult;
        } else {
          setActiveTrack(newTrack);
          setIsMixedActive(false);
        }
      } else {
        setActiveTrack(newTrack);
        setIsMixedActive(false);
      }

      setHistory((prev) => [
        {
          id: finalTrackForOutput.id,
          createdAt: Date.now(),
          mode: 'dialogue',
          title: finalTrackForOutput.title,
          textPreview: combinedPreview,
          voiceLabel: finalTrackForOutput.voiceLabel,
          language: 'bilingual',
          toneLabel: finalTrackForOutput.toneLabel,
          audioUrl: finalTrackForOutput.url,
          durationSeconds: finalTrackForOutput.durationSeconds,
          fileSizeBytes: finalTrackForOutput.fileSizeBytes,
          peaks: finalTrackForOutput.peaks,
        },
        ...prev,
      ]);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'خطای ارتباط با سرور'
      );
    } finally {
      setIsSynthesizing(false);
    }
  };

  const handleNewScript = () => {
    setActiveTab('studio');
    setErrorMessage(null);
    if (mode === 'single') {
      setScriptText('');
    } else {
      setTurns([{ id: `t-${Date.now()}`, speaker: 'A', text: '' }]);
    }
  };

  const handleLoadSample = (sampleId: string) => {
    const sample = SAMPLE_SCRIPTS.find((s) => s.id === sampleId);
    if (!sample) return;
    setScriptText(sample.text);
    setSelectedVoiceId(sample.recommendedVoiceId);
    setToneId(sample.toneId);
    setErrorMessage(null);
  };

  const handleLoadHistoryItem = (item: HistoryItem) => {
    const loaded: ActiveAudioTrack = {
      id: item.id,
      url: item.audioUrl,
      title: item.title,
      voiceLabel: item.voiceLabel,
      toneLabel: item.toneLabel,
      durationSeconds: item.durationSeconds,
      fileSizeBytes: item.fileSizeBytes,
      peaks: item.peaks,
    };
    setDryTrack(loaded);
    setActiveTrack(loaded);
    setIsMixedActive(false);
    setActiveTab('studio');
  };

  const handleAnalyzeScriptForRecommendation = async () => {
    setAdvisorError(null);
    if (!scriptText.trim()) {
      setAdvisorError(copy.errorEmptyText);
      return;
    }

    setIsAnalyzingRec(true);
    try {
      const data = await postApiJson<{ recommendation?: ScriptRecommendation }>(
        '/api/script/recommend',
        {
          text: scriptText,
          availableVoices: allVoices.map((v) => ({
            id: v.id,
            nameFa: v.nameFa,
            nameEn: v.nameEn,
            language: v.language,
            gender: v.gender,
            category: v.category,
            roleFa: v.roleFa,
            roleEn: v.roleEn,
            timbreEn: v.timbreEn,
            isCustom: Boolean(v.isCustom),
          })),
        },
        uiLang
      );
      if (!data.recommendation) {
        throw new Error('خطا در تحلیل و پیشنهاد صدا');
      }
      setRecommendation(data.recommendation);
    } catch (err) {
      setAdvisorError(
        err instanceof Error ? err.message : 'خطا در دریافت پیشنهاد هوشمند'
      );
    } finally {
      setIsAnalyzingRec(false);
    }
  };

  const handleApplyRecommendation = (rec: ScriptRecommendation) => {
    setSelectedVoiceId(rec.recommendedVoiceId);
    setToneId(rec.recommendedToneId);
    setPace(rec.recommendedPace);
    setVoiceFilter('all');
  };

  return (
    <div className="min-h-screen flex flex-col studio-canvas overflow-x-hidden">
      <Header
        copy={copy}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onNewScript={handleNewScript}
        historyCount={history.length}
        themeId={themeId}
        onChangeTheme={setThemeId}
        uiLang={uiLang}
      />

      <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Workspace Toolbar: Hero Title + UI Language Toggle */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 pb-5 border-b studio-border">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold studio-ink text-balance">
              {copy.heroTitle}
            </h1>
            <p className="mt-1 text-sm studio-ink-muted max-w-2xl">
              {copy.heroSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">

            {/* Interface Language Switch (FA / EN) */}
            <div className="inline-flex items-center p-1 rounded-lg studio-surface border studio-border">
              <button
                type="button"
                onClick={() => setUiLang('fa')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  uiLang === 'fa'
                    ? 'studio-surface-muted studio-ink font-semibold'
                    : 'studio-ink-subtle'
                }`}
              >
                فارسی
              </button>
              <button
                type="button"
                onClick={() => setUiLang('en')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  uiLang === 'en'
                    ? 'studio-surface-muted studio-ink font-semibold'
                    : 'studio-ink-subtle'
                }`}
              >
                English
              </button>
            </div>
          </div>
        </div>

        {/* Error Alert Banner */}
        {errorMessage && (
          <div
            role="alert"
            className="p-4 rounded-xl border border-red-300 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200 flex items-start justify-between gap-3 text-sm"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-xs underline underline-offset-4 shrink-0"
            >
              {uiLang === 'fa' ? 'بستن' : 'Dismiss'}
            </button>
          </div>
        )}

        {activeTab === 'voices' ? (
          <VoiceLibraryView
            copy={copy}
            uiLang={uiLang}
            customVoices={customVoices}
            onAddCustomVoice={handleAddCustomVoice}
            onDeleteCustomVoice={handleDeleteCustomVoice}
            selectedVoiceId={selectedVoiceId}
            favoriteVoiceIds={favoriteVoiceIds}
            onToggleFavorite={toggleFavoriteVoice}
            previewingVoiceId={previewingVoiceId}
            playingPreviewId={playingPreviewId}
            onPreviewVoice={handlePreviewVoice}
            onSelectVoiceAndGoToStudio={(voiceId) => {
              setSelectedVoiceId(voiceId);
              setMode('single');
              setActiveTab('studio');
            }}
          />
        ) : activeTab === 'video' ? (
          <VideoAudioExtractorView
            copy={copy}
            uiLang={uiLang}
            onSendTranscriptToStudio={(text) => {
              setScriptText(text);
              setMode('single');
              setActiveTab('studio');
            }}
            onAddCustomVoice={handleAddCustomVoice}
            onNavigateToVoices={() => setActiveTab('voices')}
          />
        ) : activeTab === 'history' ? (
          <HistoryView
            copy={copy}
            uiLang={uiLang}
            items={history}
            onLoadItem={handleLoadHistoryItem}
            onDeleteItem={(id) =>
              setHistory((prev) => prev.filter((item) => item.id !== id))
            }
            onClearAll={() => setHistory([])}
          />
        ) : (
          <div className="space-y-6">
            {/* Narration Mode Switch (Single Narrator vs Dual Dialogue) */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="inline-flex items-center p-1 rounded-lg studio-surface border studio-border">
                <button
                  type="button"
                  onClick={() => setMode('single')}
                  className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                    mode === 'single'
                      ? 'studio-accent-bg'
                      : 'studio-ink-muted hover:opacity-80'
                  }`}
                >
                  {copy.modeSingle}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('dialogue')}
                  className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                    mode === 'dialogue'
                      ? 'studio-accent-bg'
                      : 'studio-ink-muted hover:opacity-80'
                  }`}
                >
                  {copy.modeDialogue}
                </button>
              </div>
            </div>

            {mode === 'single' ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Main Script Editor + Master Player */}
                <div className="lg:col-span-7 min-w-0 space-y-6">
                  <ScriptEditorPanel
                    copy={copy}
                    uiLang={uiLang}
                    scriptText={scriptText}
                    onChangeScriptText={setScriptText}
                    textDirection={textDirection}
                    onChangeTextDirection={setTextDirection}
                    toneId={toneId}
                    pace={pace}
                    isSynthesizing={isSynthesizing}
                    onLoadSample={handleLoadSample}
                    onGenerate={handleGenerateNarration}
                  />

                  <BackgroundMusicPanel
                    copy={copy}
                    uiLang={uiLang}
                    settings={mixSettings}
                    onChangeSettings={setMixSettings}
                    customTracks={customBgmTracks}
                    onAddCustomTrack={(t) =>
                      setCustomBgmTracks((prev) => [t, ...prev])
                    }
                    hasDryTrack={Boolean(dryTrack)}
                    isMixedActive={isMixedActive}
                    isMixing={isMixingBgm}
                    mixError={bgmError}
                    onApplyMix={() => {
                      if (dryTrack) void applyBackgroundMix(dryTrack);
                    }}
                    onRevertDry={() => {
                      if (dryTrack) {
                        setActiveTrack(dryTrack);
                        setIsMixedActive(false);
                      }
                    }}
                  />

                  <AudioPlayerPanel
                    copy={copy}
                    track={activeTrack}
                    isSynthesizing={isSynthesizing || isMixingBgm}
                  />
                </div>

                {/* Smart Advisor + Voice & Delivery Controls */}
                <div className="lg:col-span-5 min-w-0 space-y-6">
                  <SmartAdvisorPanel
                    copy={copy}
                    uiLang={uiLang}
                    allVoices={allVoices}
                    recommendation={recommendation}
                    isAnalyzing={isAnalyzingRec}
                    errorMsg={advisorError}
                    selectedVoiceId={selectedVoiceId}
                    previewingVoiceId={previewingVoiceId}
                    playingPreviewId={playingPreviewId}
                    onAnalyze={handleAnalyzeScriptForRecommendation}
                    onApplyAll={handleApplyRecommendation}
                    onSelectVoice={(voiceId) => {
                      setSelectedVoiceId(voiceId);
                      setVoiceFilter('all');
                    }}
                    onPreviewVoice={handlePreviewVoice}
                  />

                  <VoiceSelectorPanel
                    copy={copy}
                    uiLang={uiLang}
                    customVoices={customVoices}
                    voiceFilter={voiceFilter}
                    onChangeVoiceFilter={setVoiceFilter}
                    selectedVoiceId={selectedVoiceId}
                    onSelectVoice={setSelectedVoiceId}
                    favoriteVoiceIds={favoriteVoiceIds}
                    onToggleFavorite={toggleFavoriteVoice}
                    toneId={toneId}
                    onChangeTone={setToneId}
                    customStyle={customStyle}
                    onChangeCustomStyle={setCustomStyle}
                    pace={pace}
                    onChangePace={setPace}
                    languageHint={languageHint}
                    onChangeLanguageHint={setLanguageHint}
                    previewingVoiceId={previewingVoiceId}
                    playingPreviewId={playingPreviewId}
                    onPreviewVoice={handlePreviewVoice}
                  />
                </div>
              </div>
            ) : (
              /* Dual-Speaker Podcast / Dialogue Mode */
              <div className="space-y-6">
                <DialogueEditor
                  copy={copy}
                  uiLang={uiLang}
                  customVoices={customVoices}
                  speakerAName={speakerAName}
                  onChangeSpeakerAName={setSpeakerAName}
                  speakerAVoiceId={speakerAVoiceId}
                  onChangeSpeakerAVoice={setSpeakerAVoiceId}
                  speakerAToneId={speakerAToneId}
                  onChangeSpeakerATone={setSpeakerAToneId}
                  speakerBName={speakerBName}
                  onChangeSpeakerBName={setSpeakerBName}
                  speakerBVoiceId={speakerBVoiceId}
                  onChangeSpeakerBVoice={setSpeakerBVoiceId}
                  speakerBToneId={speakerBToneId}
                  onChangeSpeakerBTone={setSpeakerBToneId}
                  turns={turns}
                  onChangeTurns={setTurns}
                  onLoadSampleDialogue={() => setTurns(SAMPLE_DIALOGUE.turns)}
                  isSynthesizing={isSynthesizing}
                  onGenerate={handleGenerateNarration}
                />

                <BackgroundMusicPanel
                  copy={copy}
                  uiLang={uiLang}
                  settings={mixSettings}
                  onChangeSettings={setMixSettings}
                  customTracks={customBgmTracks}
                  onAddCustomTrack={(t) =>
                    setCustomBgmTracks((prev) => [t, ...prev])
                  }
                  hasDryTrack={Boolean(dryTrack)}
                  isMixedActive={isMixedActive}
                  isMixing={isMixingBgm}
                  mixError={bgmError}
                  onApplyMix={() => {
                    if (dryTrack) void applyBackgroundMix(dryTrack);
                  }}
                  onRevertDry={() => {
                    if (dryTrack) {
                      setActiveTrack(dryTrack);
                      setIsMixedActive(false);
                    }
                  }}
                />

                <AudioPlayerPanel
                  copy={copy}
                  track={activeTrack}
                  isSynthesizing={isSynthesizing || isMixingBgm}
                />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
