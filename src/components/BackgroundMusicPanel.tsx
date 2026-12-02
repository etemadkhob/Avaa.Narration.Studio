import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  Music,
  RotateCcw,
  Sliders,
  Square,
  Play,
  Upload,
  Volume2,
} from 'lucide-react';
import { PRESET_BGM_TRACKS } from '../data/bgmTracks.ts';
import type { CopyStrings } from '../data/i18n.ts';
import type {
  BackgroundMixSettings,
  BackgroundMusicCategory,
  BackgroundMusicTrack,
  UILanguage,
} from '../types/narration.ts';
import { AUDIO_MEDIA_ACCEPT } from '../utils/audio.ts';
import { getPresetBgmWavUrl } from '../utils/musicMixer.ts';
import { prepareMediaFileForApi } from '../utils/videoAudio.ts';

interface BackgroundMusicPanelProps {
  copy: CopyStrings;
  uiLang: UILanguage;
  settings: BackgroundMixSettings;
  onChangeSettings: (next: BackgroundMixSettings) => void;
  customTracks: BackgroundMusicTrack[];
  onAddCustomTrack: (track: BackgroundMusicTrack) => void;
  hasDryTrack: boolean;
  isMixedActive: boolean;
  isMixing: boolean;
  mixError: string | null;
  onApplyMix: () => void;
  onRevertDry: () => void;
}

type CategoryFilter = 'all' | BackgroundMusicCategory;

export function BackgroundMusicPanel({
  copy,
  uiLang,
  settings,
  onChangeSettings,
  customTracks,
  onAddCustomTrack,
  hasDryTrack,
  isMixedActive,
  isMixing,
  mixError,
  onApplyMix,
  onRevertDry,
}: BackgroundMusicPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [loadingPreviewId, setLoadingPreviewId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const allTracks = [...customTracks, ...PRESET_BGM_TRACKS];
  const selectedTrack = allTracks.find((t) => t.id === settings.trackId) ?? null;

  useEffect(() => {
    return () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
    };
  }, []);

  const stopBgmPreview = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.currentTime = 0;
    }
    setPreviewingId(null);
  };

  const handleTogglePreviewTrack = async (track: BackgroundMusicTrack) => {
    if (previewingId === track.id) {
      stopBgmPreview();
      return;
    }

    stopBgmPreview();
    setLoadingPreviewId(track.id);
    try {
      const url = track.customUrl || (await getPresetBgmWavUrl(track.id));
      const audio = new Audio(url);
      audio.loop = true;
      audio.volume = Math.min(1, Math.max(0.25, settings.musicVolume * 1.4));
      previewAudioRef.current = audio;
      audio.onended = () => setPreviewingId(null);
      audio.onerror = () => setPreviewingId(null);
      await audio.play();
      setPreviewingId(track.id);
    } catch {
      setPreviewingId(null);
    } finally {
      setLoadingPreviewId(null);
    }
  };

  const handleUploadCustomBgm = async (file: File | undefined) => {
    setUploadError(null);
    if (!file) return;

    setIsUploading(true);
    try {
      let trackUrl = '';
      if (file.type.startsWith('video/')) {
        const prepared = await prepareMediaFileForApi(file);
        trackUrl = prepared.previewUrl;
      } else {
        trackUrl = URL.createObjectURL(file);
      }

      const probeAudio = new Audio(trackUrl);
      const durationSeconds = await new Promise<number>((resolve) => {
        probeAudio.onloadedmetadata = () => {
          resolve(Number.isFinite(probeAudio.duration) ? Math.round(probeAudio.duration) : 30);
        };
        probeAudio.onerror = () => resolve(30);
        window.setTimeout(() => resolve(30), 2500);
      });

      const cleanTitle = file.name.replace(/\.[^/.]+$/, '').slice(0, 48) || 'Custom BGM';
      const newTrack: BackgroundMusicTrack = {
        id: `custom-bgm-${Date.now()}`,
        category: 'custom',
        titleFa: cleanTitle,
        titleEn: cleanTitle,
        moodFa: 'فایل موسیقی آپلودشده',
        moodEn: 'Uploaded custom track',
        bpm: 0,
        durationSeconds,
        isCustom: true,
        customUrl: trackUrl,
        fileName: file.name,
      };

      onAddCustomTrack(newTrack);
      onChangeSettings({
        ...settings,
        enabled: true,
        trackId: newTrack.id,
      });
      setActiveCategory('custom');
    } catch {
      setUploadError(
        uiLang === 'fa'
          ? 'خواندن این فایل صوتی/ویدیویی امکان‌پذیر نبود.'
          : 'Could not load this audio/video file.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const filteredTracks = allTracks.filter((t) =>
    activeCategory === 'all' ? true : t.category === activeCategory
  );

  const categoryTabs: Array<{ id: CategoryFilter; label: string }> = [
    { id: 'all', label: copy.bgmCatAll },
    { id: 'cinematic', label: copy.bgmCatCinematic },
    { id: 'ambient', label: copy.bgmCatAmbient },
    { id: 'upbeat', label: copy.bgmCatUpbeat },
    { id: 'documentary', label: copy.bgmCatDocumentary },
    { id: 'custom', label: copy.bgmCatCustom },
  ];

  const getCategoryLabel = (cat: BackgroundMusicCategory) => {
    switch (cat) {
      case 'cinematic':
        return copy.bgmCatCinematic;
      case 'ambient':
        return copy.bgmCatAmbient;
      case 'upbeat':
        return copy.bgmCatUpbeat;
      case 'documentary':
        return copy.bgmCatDocumentary;
      case 'custom':
        return copy.bgmCatCustom;
    }
  };

  return (
    <section className="min-w-0 overflow-hidden studio-surface border studio-border rounded-xl divide-y divide-[var(--studio-border)]">
      {/* Header Bar */}
      <div className="p-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="flex items-center gap-2.5 text-start min-w-0 flex-1"
        >
          <span className="w-8 h-8 rounded-lg studio-accent-soft border studio-border inline-flex items-center justify-center shrink-0">
            <Music className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-semibold studio-ink truncate">
                {copy.bgmTitle}
              </h3>
              {settings.enabled && selectedTrack && (
                <span className="px-2 py-0.5 rounded text-[11px] font-medium studio-accent-soft border truncate max-w-[180px]">
                  {uiLang === 'fa' ? selectedTrack.titleFa : selectedTrack.titleEn}
                </span>
              )}
            </div>
            <p className="text-xs studio-ink-subtle truncate">
              {copy.bgmSubtitle}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            role="switch"
            aria-checked={settings.enabled}
            onClick={() => {
              const nextEnabled = !settings.enabled;
              onChangeSettings({
                ...settings,
                enabled: nextEnabled,
                trackId: settings.trackId || PRESET_BGM_TRACKS[0].id,
              });
              if (nextEnabled) {
                setIsExpanded(true);
              } else {
                stopBgmPreview();
              }
            }}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
              settings.enabled
                ? 'studio-accent-bg border-transparent'
                : 'studio-border studio-ink-muted hover:opacity-80'
            }`}
          >
            {copy.bgmEnableToggle}: {settings.enabled ? (uiLang === 'fa' ? 'روشن' : 'ON') : (uiLang === 'fa' ? 'خاموش' : 'OFF')}
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-label={isExpanded ? 'Collapse' : 'Expand'}
            className="w-8 h-8 rounded-lg border studio-border studio-ink-muted hover:opacity-80 inline-flex items-center justify-center"
          >
            {isExpanded ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Expanded Mixer Body */}
      {isExpanded && (
        <div className="p-4 sm:p-6 space-y-5">
          {/* Category Filter + Upload Custom */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {categoryTabs.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                    activeCategory === cat.id
                      ? 'studio-accent-soft'
                      : 'studio-border studio-ink-subtle hover:opacity-85'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <label className="px-3 py-1.5 rounded-lg border studio-border studio-ink-muted hover:opacity-85 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0">
              {isUploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{copy.bgmUploadBtn}</span>
              <input
                type="file"
                accept={AUDIO_MEDIA_ACCEPT}
                disabled={isUploading}
                className="sr-only"
                onChange={(e) => handleUploadCustomBgm(e.target.files?.[0])}
              />
            </label>
          </div>

          {uploadError && (
            <p className="text-xs text-red-500 font-medium" role="alert">
              {uploadError}
            </p>
          )}

          {/* Track Grid */}
          {filteredTracks.length === 0 ? (
            <div className="p-5 rounded-lg border border-dashed studio-border text-center space-y-1.5">
              <p className="text-xs font-medium studio-ink">
                {uiLang === 'fa'
                  ? 'هنوز فایل موسیقی سفارشی آپلود نکرده‌اید.'
                  : 'No custom background audio uploaded yet.'}
              </p>
              <p className="text-[11px] studio-ink-subtle">{copy.bgmUploadHint}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[250px] overflow-y-auto pe-1">
              {filteredTracks.map((track) => {
                const isSelected = settings.trackId === track.id;
                const isPreviewing = previewingId === track.id;
                const isLoading = loadingPreviewId === track.id;
                return (
                  <div
                    key={track.id}
                    onClick={() =>
                      onChangeSettings({
                        ...settings,
                        enabled: true,
                        trackId: track.id,
                      })
                    }
                    className={`p-3 rounded-lg border cursor-pointer transition-colors flex items-center justify-between gap-2.5 ${
                      isSelected
                        ? 'studio-accent-soft'
                        : 'studio-border studio-canvas hover:opacity-90'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold studio-ink truncate">
                          {uiLang === 'fa' ? track.titleFa : track.titleEn}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] studio-surface-muted studio-ink-subtle shrink-0">
                          {getCategoryLabel(track.category)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] studio-ink-subtle truncate">
                        {uiLang === 'fa' ? track.moodFa : track.moodEn}
                        {track.bpm > 0 ? ` · ${track.bpm} BPM` : ''}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTogglePreviewTrack(track);
                      }}
                      aria-label={isPreviewing ? copy.stopAudio : copy.playAudio}
                      className={`w-8 h-8 rounded-lg border inline-flex items-center justify-center shrink-0 transition-colors ${
                        isPreviewing
                          ? 'studio-accent-bg border-transparent'
                          : 'studio-border studio-surface studio-ink-muted hover:opacity-80'
                      }`}
                    >
                      {isLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : isPreviewing ? (
                        <Square className="w-3 h-3 fill-current" />
                      ) : (
                        <Play className="w-3.5 h-3.5 fill-current" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Studio Console Sliders */}
          <div className="p-4 rounded-lg studio-canvas border studio-border space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Voice Volume */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium studio-ink inline-flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 studio-accent-text" />
                    <span>{copy.bgmVoiceVolLabel}</span>
                  </span>
                  <span className="font-mono tabular-nums studio-ink-subtle">
                    {Math.round(settings.voiceVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  dir="ltr"
                  min={0.5}
                  max={1.25}
                  step={0.05}
                  value={settings.voiceVolume}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      voiceVolume: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[var(--studio-accent)] cursor-pointer"
                />
              </div>

              {/* Music Volume */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium studio-ink inline-flex items-center gap-1.5">
                    <Music className="w-3.5 h-3.5 studio-accent-text" />
                    <span>{copy.bgmMusicVolLabel}</span>
                  </span>
                  <span className="font-mono tabular-nums studio-ink-subtle">
                    {Math.round(settings.musicVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  dir="ltr"
                  min={0.05}
                  max={1}
                  step={0.02}
                  value={settings.musicVolume}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      musicVolume: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[var(--studio-accent)] cursor-pointer"
                />
              </div>
            </div>

            {/* Auto-Ducking + Fade In / Fade Out */}
            <div className="pt-3 border-t studio-border flex flex-wrap items-center justify-between gap-4 text-xs">
              <label className="flex items-start gap-2 cursor-pointer max-w-sm">
                <input
                  type="checkbox"
                  checked={settings.autoDucking}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      autoDucking: e.target.checked,
                    })
                  }
                  className="mt-0.5 accent-[var(--studio-accent)]"
                />
                <span>
                  <span className="block font-medium studio-ink">
                    {copy.bgmAutoDuckLabel}
                  </span>
                  <span className="block text-[11px] studio-ink-subtle">
                    {copy.bgmAutoDuckHint}
                  </span>
                </span>
              </label>

              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-1.5">
                  <span className="studio-ink-subtle">{copy.bgmFadeInLabel}:</span>
                  <select
                    dir="ltr"
                    value={settings.fadeInSeconds}
                    onChange={(e) =>
                      onChangeSettings({
                        ...settings,
                        fadeInSeconds: Number(e.target.value),
                      })
                    }
                    className="h-8 px-2 rounded-md border studio-border studio-surface studio-ink font-mono text-xs"
                  >
                    {[0, 0.5, 1, 1.5, 2, 3, 4].map((v) => (
                      <option key={v} value={v}>
                        {v}s
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center gap-1.5">
                  <span className="studio-ink-subtle">{copy.bgmFadeOutLabel}:</span>
                  <select
                    dir="ltr"
                    value={settings.fadeOutSeconds}
                    onChange={(e) =>
                      onChangeSettings({
                        ...settings,
                        fadeOutSeconds: Number(e.target.value),
                      })
                    }
                    className="h-8 px-2 rounded-md border studio-border studio-surface studio-ink font-mono text-xs"
                  >
                    {[0, 1, 1.5, 2.5, 3.5, 5].map((v) => (
                      <option key={v} value={v}>
                        {v}s
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </div>

          {mixError && (
            <p className="text-xs text-red-500 font-medium" role="alert">
              {mixError}
            </p>
          )}

          {/* Mix Actions Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {hasDryTrack ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isMixing || !settings.trackId}
                    onClick={() => {
                      stopBgmPreview();
                      onApplyMix();
                    }}
                    className="h-10 px-4 rounded-lg studio-accent-bg disabled:opacity-60 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                  >
                    {isMixing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sliders className="w-4 h-4" />
                    )}
                    <span>{isMixing ? copy.bgmMixingBtn : copy.bgmApplyMixBtn}</span>
                  </button>

                  {isMixedActive && (
                    <button
                      type="button"
                      disabled={isMixing}
                      onClick={onRevertDry}
                      className="h-10 px-3.5 rounded-lg border studio-border studio-ink-muted hover:opacity-85 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{copy.bgmResetDryBtn}</span>
                    </button>
                  )}
                </div>
                <span className="text-[11px] studio-ink-subtle">
                  {copy.bgmAutoMixHint}
                </span>
              </>
            ) : (
              <p className="text-xs studio-ink-subtle">{copy.bgmAutoMixHint}</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
