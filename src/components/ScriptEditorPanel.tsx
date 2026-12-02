import { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, EyeOff, FileAudio, Globe, Loader2, Mic, RotateCcw, Sparkles } from 'lucide-react';
import type { CopyStrings } from '../data/i18n.ts';
import { PACE_DIRECTIVES, SAMPLE_SCRIPTS } from '../data/voices.ts';
import type { DeliveryToneId, PacePreset, UILanguage } from '../types/narration.ts';
import { postApiJson, splitScriptIntoParagraphBatches } from '../utils/api.ts';
import {
  AUDIO_MEDIA_ACCEPT,
  detectTextDirection,
  estimateNarrationSeconds,
  formatTime,
} from '../utils/audio.ts';
import { analyzeScriptHighlights } from '../utils/scriptHighlights.ts';
import { prepareMediaFileForApi } from '../utils/videoAudio.ts';
import { ProMicRecorder, type RecordedAudioResult } from './ProMicRecorder.tsx';

interface ScriptEditorPanelProps {
  copy: CopyStrings;
  uiLang: UILanguage;
  scriptText: string;
  onChangeScriptText: (text: string) => void;
  textDirection: 'auto' | 'rtl' | 'ltr';
  onChangeTextDirection: (dir: 'auto' | 'rtl' | 'ltr') => void;
  toneId: DeliveryToneId;
  pace: PacePreset;
  isSynthesizing: boolean;
  onLoadSample: (sampleId: string) => void;
  onGenerate: () => void;
}

export function ScriptEditorPanel({
  copy,
  uiLang,
  scriptText,
  onChangeScriptText,
  textDirection,
  onChangeTextDirection,
  toneId,
  pace,
  isSynthesizing,
  onLoadSample,
  onGenerate,
}: ScriptEditorPanelProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const [liveHighlightsEnabled, setLiveHighlightsEnabled] = useState(true);
  const [showImportBar, setShowImportBar] = useState(false);
  const [showMicBar, setShowMicBar] = useState(false);
  const [recordedSpeech, setRecordedSpeech] = useState<RecordedAudioResult | null>(null);
  const [importUrl, setImportUrl] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [isApplyingCues, setIsApplyingCues] = useState(false);
  const [cuesProgress, setCuesProgress] = useState<{ current: number; total: number } | null>(null);
  const [undoScriptSnapshot, setUndoScriptSnapshot] = useState<string | null>(null);
  const [cuesError, setCuesError] = useState<string | null>(null);

  const { segments: highlightSegments, stats: highlightStats } = useMemo(
    () => analyzeScriptHighlights(scriptText),
    [scriptText]
  );

  const syncBackdropScroll = () => {
    if (!textareaRef.current || !backdropRef.current) return;
    backdropRef.current.scrollTop = textareaRef.current.scrollTop;
    backdropRef.current.scrollLeft = textareaRef.current.scrollLeft;
  };

  useEffect(() => {
    syncBackdropScroll();
  }, [scriptText, liveHighlightsEnabled]);

  const effectiveDir =
    textDirection === 'auto' ? detectTextDirection(scriptText) : textDirection;
  const charCount = scriptText.length;
  const wordCount = scriptText.trim() ? scriptText.trim().split(/\s+/).length : 0;
  const estimatedSecs = estimateNarrationSeconds(
    scriptText,
    PACE_DIRECTIVES[pace].wpm
  );

  const insertCueAtCursor = (cue: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChangeScriptText(
        `${scriptText}${scriptText.endsWith(' ') || !scriptText ? '' : ' '}${cue} `
      );
      return;
    }
    const start = el.selectionStart ?? scriptText.length;
    const end = el.selectionEnd ?? scriptText.length;
    const before = scriptText.slice(0, start);
    const after = scriptText.slice(end);
    const prefixSpace =
      before && !before.endsWith(' ') && !before.endsWith('\n') ? ' ' : '';
    const suffixSpace =
      after && !after.startsWith(' ') && !after.startsWith('\n') ? ' ' : '';
    const nextValue = `${before}${prefixSpace}${cue}${suffixSpace}${after}`;
    onChangeScriptText(nextValue);

    requestAnimationFrame(() => {
      el.focus();
      const pos = start + prefixSpace.length + cue.length + suffixSpace.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleFetchFromUrl = async () => {
    setImportError(null);
    if (!importUrl.trim()) {
      setImportError(
        uiLang === 'fa'
          ? 'لطفاً لینک اینترنتی را وارد کنید.'
          : 'Please enter a web or audio URL.'
      );
      return;
    }

    setIsImporting(true);
    try {
      const data = await postApiJson<{ text?: string }>(
        '/api/import/text-from-url',
        { url: importUrl.trim() },
        uiLang
      );
      if (!data.text) {
        throw new Error('خطا در دریافت متن از لینک');
      }
      onChangeScriptText(data.text);
      setImportUrl('');
      setShowImportBar(false);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'خطا در دریافت محتوا');
    } finally {
      setIsImporting(false);
    }
  };

  const transcribeBase64Audio = async (
    audioBase64: string,
    mimeType: string,
    fileName?: string
  ) => {
    setIsImporting(true);
    setImportError(null);
    try {
      const data = await postApiJson<{ text?: string }>(
        '/api/import/transcribe-audio',
        { audioBase64, mimeType, fileName },
        uiLang
      );
      if (!data.text) {
        throw new Error('خطا در تبدیل صدا به متن');
      }
      onChangeScriptText(data.text);
      setUndoScriptSnapshot(null);
      setShowImportBar(false);
      setShowMicBar(false);
      setRecordedSpeech(null);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'خطا در استخراج متن');
    } finally {
      setIsImporting(false);
    }
  };

  const handleTranscribeMediaUpload = async (file: File | undefined) => {
    setImportError(null);
    if (!file) return;

    setIsImporting(true);
    try {
      const prepared = await prepareMediaFileForApi(file);
      await transcribeBase64Audio(
        prepared.base64,
        prepared.mimeType,
        prepared.name
      );
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'VIDEO_TOO_LARGE') {
        setImportError(
          uiLang === 'fa'
            ? 'حداکثر حجم فایل ویدیو ۱۵۰ مگابایت است.'
            : 'Maximum video file size is 150 MB.'
        );
      } else if (code === 'EXTRACTED_TOO_LARGE' || code === 'AUDIO_TOO_LARGE') {
        setImportError(
          uiLang === 'fa'
            ? 'حجم صوت فایل بیش از سقف ۱۰ مگابایت است.'
            : 'Audio exceeds the 10 MB upload limit.'
        );
      } else {
        setImportError(
          err instanceof Error ? err.message : 'خطا در استخراج متن از فایل'
        );
      }
      setIsImporting(false);
    }
  };

  const handleSmartAutoCues = async () => {
    setCuesError(null);
    if (!scriptText.trim()) {
      setCuesError(copy.errorEmptyText);
      return;
    }
    if (scriptText.trim().length > 12000) {
      setCuesError(
        uiLang === 'fa'
          ? 'حداکثر طول متن ۱۲۰۰۰ کاراکتر است.'
          : 'Maximum script length is 12,000 characters.'
      );
      return;
    }

    setIsApplyingCues(true);
    setCuesProgress(null);
    try {
      const batches = splitScriptIntoParagraphBatches(scriptText, 3600);
      const annotatedSegments: string[] = [];

      for (let i = 0; i < batches.length; i++) {
        if (batches.length > 1) {
          setCuesProgress({ current: i + 1, total: batches.length });
        }
        if (i > 0) {
          await new Promise((resolve) => setTimeout(resolve, 200));
        }
        const data = await postApiJson<{ annotatedText?: string }>(
          '/api/script/auto-cues',
          {
            text: batches[i],
            toneId,
            pace,
          },
          uiLang
        );
        if (!data.annotatedText) {
          throw new Error('خطا در درج هوشمند نشانگرها');
        }
        annotatedSegments.push(data.annotatedText);
      }

      setUndoScriptSnapshot(scriptText);
      onChangeScriptText(annotatedSegments.join('\n\n'));
    } catch (err) {
      setCuesError(
        err instanceof Error ? err.message : 'خطا در پردازش هوشمند متن'
      );
    } finally {
      setIsApplyingCues(false);
      setCuesProgress(null);
    }
  };

  return (
    <div className="min-w-0 overflow-hidden studio-surface border studio-border rounded-xl divide-y divide-[var(--studio-border)]">
      {/* Header + Samples + Direction Controls */}
      <div className="p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold studio-ink">
            {copy.scriptSectionTitle}
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowMicBar((prev) => !prev);
                setShowImportBar(false);
                setImportError(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                showMicBar
                  ? 'studio-accent-soft'
                  : 'studio-border studio-ink-muted hover:opacity-80'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>{uiLang === 'fa' ? 'ضبط میکروفون' : 'Mic Dictation'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowImportBar((prev) => !prev);
                setShowMicBar(false);
                setImportError(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                showImportBar
                  ? 'studio-accent-soft'
                  : 'studio-border studio-ink-muted hover:opacity-80'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{copy.importBarToggle}</span>
            </button>

            <div className="inline-flex items-center p-0.5 rounded-lg studio-surface-muted">
              {(
                [
                  { id: 'auto', label: copy.dirAuto },
                  { id: 'rtl', label: copy.dirRtl },
                  { id: 'ltr', label: copy.dirLtr },
                ] as const
              ).map((dirOpt) => (
                <button
                  key={dirOpt.id}
                  type="button"
                  onClick={() => onChangeTextDirection(dirOpt.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    textDirection === dirOpt.id
                      ? 'studio-surface studio-ink shadow-xs'
                      : 'studio-ink-subtle'
                  }`}
                >
                  {dirOpt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Expandable Pro Microphone Dictation Drawer */}
        {showMicBar && (
          <div className="pt-2 space-y-3">
            <ProMicRecorder
              copy={copy}
              uiLang={uiLang}
              maxSeconds={90}
              onRecordingReady={(res) => {
                setRecordedSpeech(res);
                setImportError(null);
              }}
            />

            {recordedSpeech && (
              <button
                type="button"
                disabled={isImporting}
                onClick={() =>
                  transcribeBase64Audio(
                    recordedSpeech.base64,
                    recordedSpeech.mimeType
                  )
                }
                className="w-full h-10 px-4 rounded-lg studio-accent-bg disabled:opacity-60 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2"
              >
                {isImporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
                <span>
                  {isImporting ? copy.importingLabel : copy.micUseForScriptBtn}
                </span>
              </button>
            )}

            {importError && (
              <p className="text-xs text-red-500 font-medium" role="alert">
                {importError}
              </p>
            )}
          </div>
        )}

        {/* Expandable Internet URL / Audio & Video Transcription Import Bar */}
        {showImportBar && (
          <div className="pt-2 space-y-2.5">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="url"
                dir="ltr"
                value={importUrl}
                onChange={(e) => setImportUrl(e.target.value)}
                placeholder={copy.importUrlPlaceholder}
                className="flex-1 min-w-0 h-10 px-3 text-xs sm:text-sm rounded-lg border studio-border studio-canvas studio-ink focus:outline-none focus:border-[var(--studio-accent)]"
              />
              <button
                type="button"
                onClick={handleFetchFromUrl}
                disabled={isImporting}
                className="h-10 px-4 rounded-lg studio-accent-bg disabled:opacity-60 text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                {isImporting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Globe className="w-3.5 h-3.5" />
                )}
                <span>{isImporting ? copy.importingLabel : copy.importFromWebBtn}</span>
              </button>

              <label className="h-10 px-3.5 rounded-lg border studio-border studio-ink-muted hover:opacity-80 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0">
                <FileAudio className="w-3.5 h-3.5" />
                <span>{copy.importFromAudioBtn}</span>
                <input
                  type="file"
                  accept={AUDIO_MEDIA_ACCEPT}
                  disabled={isImporting}
                  className="sr-only"
                  onChange={(e) => handleTranscribeMediaUpload(e.target.files?.[0])}
                />
              </label>
            </div>
            {importError && (
              <p className="text-xs text-red-500 font-medium" role="alert">
                {importError}
              </p>
            )}
          </div>
        )}

        {/* Sample Quick-Load Links */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <span className="studio-ink-subtle">{copy.samplesLabel}</span>
          {SAMPLE_SCRIPTS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => onLoadSample(sample.id)}
              className="studio-accent-text font-medium underline underline-offset-4 hover:opacity-80 whitespace-nowrap"
            >
              {uiLang === 'fa' ? sample.titleFa : sample.titleEn}
            </button>
          ))}
        </div>
      </div>

      {/* Delivery Cues Toolbar + Smart Auto-Cues */}
      <div className="px-4 py-2.5 sm:px-6 space-y-2 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="studio-ink-subtle">{copy.cuesLabel}</span>
            {[
              { label: copy.cuePause, value: '...' },
              { label: copy.cueShortPause, value: uiLang === 'fa' ? '،' : ',' },
              { label: copy.cueBreath, value: '<breath>' },
              { label: copy.cueLaugh, value: '<laugh>' },
            ].map((cue) => (
              <button
                key={cue.value}
                type="button"
                onClick={() => insertCueAtCursor(cue.value)}
                className="px-2.5 py-1 rounded-md border studio-border studio-ink-muted hover:opacity-80 transition-colors whitespace-nowrap"
              >
                {cue.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {undoScriptSnapshot !== null && (
              <button
                type="button"
                onClick={() => {
                  onChangeScriptText(undoScriptSnapshot);
                  setUndoScriptSnapshot(null);
                  setCuesError(null);
                }}
                className="px-2.5 py-1 rounded-md border studio-border studio-ink-subtle hover:opacity-80 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{copy.undoAutoCuesBtn}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSmartAutoCues}
              disabled={isApplyingCues || isSynthesizing}
              className="px-3 py-1.5 rounded-lg studio-accent-bg disabled:opacity-60 font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              {isApplyingCues ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>
                {isApplyingCues
                  ? cuesProgress
                    ? `${copy.autoCuesLoading} (${cuesProgress.current}/${cuesProgress.total})`
                    : copy.autoCuesLoading
                  : copy.autoCuesBtn}
              </span>
            </button>
          </div>
        </div>

        {/* Highlight Legend + Live Highlight Toggle */}
        <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] studio-ink-subtle">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <span className="w-2.5 h-2.5 rounded-xs studio-swatch-emphasis shrink-0" aria-hidden="true" />
              <span>
                {copy.highlightEmphasisLabel}: <strong className="studio-ink">{highlightStats.emphasisCount}</strong>
              </span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <span className="w-2.5 h-2.5 rounded-xs studio-swatch-pause shrink-0" aria-hidden="true" />
              <span>
                {copy.highlightPauseLabel}: <strong className="studio-ink">{highlightStats.pauseCount}</strong>
              </span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => setLiveHighlightsEnabled((prev) => !prev)}
            aria-pressed={liveHighlightsEnabled}
            className={`px-2 py-0.5 rounded border text-[11px] font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
              liveHighlightsEnabled
                ? 'studio-accent-soft'
                : 'studio-border studio-ink-subtle hover:opacity-80'
            }`}
          >
            {liveHighlightsEnabled ? (
              <Eye className="w-3 h-3" />
            ) : (
              <EyeOff className="w-3 h-3" />
            )}
            <span>{copy.liveHighlightToggle}</span>
          </button>
        </div>

        {cuesError && (
          <p className="text-xs text-red-500 font-medium" role="alert">
            {cuesError}
          </p>
        )}
      </div>

      {/* Synchronized Highlighting Script Editor */}
      <div className="p-5 sm:p-6">
        <div className="relative w-full h-[236px] min-h-[160px] max-h-[560px] resize-y overflow-hidden">
          {liveHighlightsEnabled && scriptText.length > 0 && (
            <div
              ref={backdropRef}
              dir={effectiveDir}
              aria-hidden="true"
              className="script-sync-box script-sync-backdrop pe-2 absolute inset-0 w-full h-full overflow-y-scroll pointer-events-none whitespace-pre-wrap break-words studio-ink select-none"
            >
              {highlightSegments.map((seg, idx) =>
                seg.kind === 'emphasis' ? (
                  <mark key={idx} className="studio-mark-emphasis">
                    {seg.text}
                  </mark>
                ) : seg.kind === 'pause' ? (
                  <mark key={idx} className="studio-mark-pause">
                    {seg.text}
                  </mark>
                ) : (
                  <span key={idx}>{seg.text}</span>
                )
              )}
              {scriptText.endsWith('\n') ? ' ' : null}
            </div>
          )}

          <textarea
            ref={textareaRef}
            dir={effectiveDir}
            spellCheck={!liveHighlightsEnabled}
            value={scriptText}
            onScroll={syncBackdropScroll}
            onChange={(e) => {
              onChangeScriptText(e.target.value);
              requestAnimationFrame(syncBackdropScroll);
            }}
            placeholder={copy.scriptPlaceholder}
            className={`script-sync-box pe-2 absolute inset-0 w-full h-full bg-transparent overflow-y-scroll resize-none focus:outline-none whitespace-pre-wrap break-words placeholder:opacity-45 ${
              liveHighlightsEnabled && scriptText.length > 0
                ? 'text-transparent caret-[var(--studio-ink)] selection:bg-sky-500/25'
                : 'studio-ink'
            }`}
          />
        </div>
      </div>

      {/* Script Footer: Counters, Est Duration & Generate Action */}
      <div className="px-5 py-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 studio-surface-muted/40 rounded-b-xl">
        <div className="flex flex-wrap items-center gap-3 text-xs studio-ink-subtle">
          <span className={`font-mono tabular-nums ${charCount > 12000 ? 'text-red-500 font-semibold' : ''}`}>
            {charCount} / 12000 {copy.charCountUnit}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {wordCount} {copy.wordCountUnit}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {copy.estDurationLabel} ~{formatTime(estimatedSecs)}
          </span>
          {charCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onChangeScriptText('')}
                className="hover:text-red-500 transition-colors"
              >
                {copy.clearText}
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onGenerate}
          disabled={isSynthesizing}
          className="h-11 px-6 rounded-lg studio-accent-bg disabled:opacity-60 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          {isSynthesizing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Mic className="w-4 h-4" />
          )}
          <span>{isSynthesizing ? copy.generatingBtn : copy.generateBtn}</span>
        </button>
      </div>
    </div>
  );
}
