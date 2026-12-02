import { useState } from 'react';
import { Download, FileText, Film, Loader2, Sparkles, Upload } from 'lucide-react';
import type { CopyStrings } from '../data/i18n.ts';
import type { ExportAudioFormat, UILanguage, VoiceProfile } from '../types/narration.ts';
import { postApiJson } from '../utils/api.ts';
import { downloadFormattedAudio, formatBytes, formatTime } from '../utils/audio.ts';
import {
  extractAudioFromVideoFile,
  type ExtractedVideoAudio,
} from '../utils/videoAudio.ts';

interface VideoAudioExtractorViewProps {
  copy: CopyStrings;
  uiLang: UILanguage;
  onSendTranscriptToStudio: (text: string) => void;
  onAddCustomVoice: (voice: VoiceProfile) => void;
  onNavigateToVoices: () => void;
}

export function VideoAudioExtractorView({
  copy,
  uiLang,
  onSendTranscriptToStudio,
  onAddCustomVoice,
  onNavigateToVoices,
}: VideoAudioExtractorViewProps) {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extracted, setExtracted] = useState<ExtractedVideoAudio | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isAnalyzingVoice, setIsAnalyzingVoice] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportAudioFormat>('wav');
  const [isExporting, setIsExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleVideoSelected = async (file: File | undefined) => {
    setErrorMsg(null);
    if (!file) return;
    if (file.size > 150 * 1024 * 1024) {
      setErrorMsg(
        uiLang === 'fa'
          ? 'حداکثر حجم فایل ویدیو ۱۵۰ مگابایت است.'
          : 'Maximum video file size is 150 MB.'
      );
      return;
    }

    setVideoFile(file);
    setVideoPreviewUrl(URL.createObjectURL(file));
    setExtracted(null);

    setIsExtracting(true);
    try {
      const result = await extractAudioFromVideoFile(file);
      setExtracted(result);
    } catch {
      setErrorMsg(
        uiLang === 'fa'
          ? 'استخراج صدا از این فرمت ویدیو توسط مرورگر پشتیبانی نشد. لطفاً فرمت MP4 یا WebM با ترک صوتی استاندارد امتحان کنید.'
          : 'Could not decode an audio track from this video file in the browser. Try standard MP4 or WebM.'
      );
    } finally {
      setIsExtracting(false);
    }
  };

  const handleTranscribeExtracted = async () => {
    if (!extracted) return;
    setErrorMsg(null);
    if (extracted.fileSizeBytes > 10 * 1024 * 1024) {
      setErrorMsg(
        uiLang === 'fa'
          ? 'فایل صوتی استخراج‌شده برای تبدیل به متن بیشتر از ۱۰ مگابایت است. می‌توانید آن را دانلود کرده و بخش کوتاه‌تری ارسال کنید.'
          : 'Extracted WAV exceeds 10 MB limit for direct transcription.'
      );
      return;
    }

    setIsTranscribing(true);
    try {
      const data = await postApiJson<{ text?: string }>(
        '/api/import/transcribe-audio',
        {
          audioBase64: extracted.base64,
          mimeType: 'audio/wav',
        },
        uiLang
      );
      if (!data.text) {
        throw new Error('خطا در تبدیل صدای فیلم به متن');
      }
      onSendTranscriptToStudio(data.text);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'خطا در استخراج متن از فیلم'
      );
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleCloneVoiceFromVideo = async () => {
    if (!extracted) return;
    setErrorMsg(null);
    if (extracted.fileSizeBytes > 10 * 1024 * 1024) {
      setErrorMsg(
        uiLang === 'fa'
          ? 'برای ساخت گوینده سفارشی، حجم صوت استخراج‌شده نباید بیشتر از ۱۰ مگابایت باشد.'
          : 'Extracted WAV exceeds 10 MB limit for voice analysis.'
      );
      return;
    }

    setIsAnalyzingVoice(true);
    try {
      const baseName = videoFile?.name.replace(/\.[^/.]+$/, '') || '';
      const data = await postApiJson<{ voice?: VoiceProfile }>(
        '/api/voices/analyze-sample',
        {
          audioBase64: extracted.base64,
          mimeType: 'audio/wav',
          customName: baseName ? `${baseName}` : undefined,
        },
        uiLang
      );
      if (!data.voice) {
        throw new Error('خطا در ساخت گوینده از صدای فیلم');
      }
      onAddCustomVoice(data.voice);
      onNavigateToVoices();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'خطا در تحلیل صدای فیلم'
      );
    } finally {
      setIsAnalyzingVoice(false);
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold studio-ink">
          {copy.videoExtractorTitle}
        </h1>
        <p className="mt-1.5 text-sm studio-ink-muted max-w-3xl leading-relaxed">
          {copy.videoExtractorSubtitle}
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-red-300 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200 text-sm"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Video Input & Preview */}
        <div className="lg:col-span-6 min-w-0 studio-surface border studio-border rounded-xl p-5 sm:p-6 space-y-4">
          <label className="flex flex-col items-center justify-center gap-2.5 p-6 rounded-xl border border-dashed studio-border studio-canvas cursor-pointer hover:border-[var(--studio-accent)] transition-colors text-center">
            <Upload className="w-6 h-6 studio-ink-subtle" />
            <span className="text-sm font-medium studio-ink break-all">
              {videoFile ? videoFile.name : copy.videoDropHint}
            </span>
            {videoFile && (
              <span className="text-xs font-mono tabular-nums studio-ink-subtle">
                {formatBytes(videoFile.size)}
              </span>
            )}
            <input
              type="file"
              accept="video/*"
              className="sr-only"
              onChange={(e) => handleVideoSelected(e.target.files?.[0])}
            />
          </label>

          {videoPreviewUrl && (
            <video
              controls
              src={videoPreviewUrl}
              className="w-full max-h-72 rounded-lg bg-black border studio-border"
            />
          )}
        </div>

        {/* Extracted Audio Output & Actions */}
        <div className="lg:col-span-6 min-w-0 studio-surface border studio-border rounded-xl p-5 sm:p-6 space-y-5">
          {isExtracting ? (
            <div className="py-12 text-center space-y-3">
              <Loader2 className="w-7 h-7 mx-auto animate-spin studio-accent-text" />
              <p className="text-sm font-medium studio-ink">{copy.videoExtracting}</p>
            </div>
          ) : !extracted ? (
            <div className="py-12 px-4 text-center border border-dashed studio-border rounded-lg">
              <Film className="w-7 h-7 mx-auto mb-2.5 studio-ink-subtle" />
              <p className="text-sm font-medium studio-ink">
                {copy.videoExtractBtn}
              </p>
              <p className="mt-1 text-xs studio-ink-subtle max-w-sm mx-auto leading-relaxed">
                {copy.videoDropHint}
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold studio-ink">
                  {copy.videoExtractedReady}
                </h2>
                <span className="text-xs font-mono tabular-nums studio-ink-subtle">
                  {formatTime(extracted.durationSeconds)} · 24kHz WAV ·{' '}
                  {formatBytes(extracted.fileSizeBytes)}
                </span>
              </div>

              {/* Extracted Waveform Preview */}
              <div
                dir="ltr"
                className="h-14 flex items-center gap-[2.5px] px-2 py-2 rounded-lg studio-canvas border studio-border"
              >
                {extracted.peaks.map((peak, i) => (
                  <div key={i} className="flex-1 h-full flex items-center">
                    <div
                      style={{ height: `${Math.round(peak * 100)}%` }}
                      className="w-full rounded-xs bg-[var(--studio-accent)] opacity-85"
                    />
                  </div>
                ))}
              </div>

              <audio controls src={extracted.url} className="w-full h-10" />

              {/* Action Buttons */}
              <div className="space-y-2.5 pt-2 border-t studio-border">
                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center p-1 rounded-lg studio-surface-muted h-11 shrink-0">
                    {(['wav', 'mp3'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setExportFormat(fmt)}
                        className={`px-3 h-full text-xs font-mono uppercase rounded-md transition-colors ${
                          exportFormat === fmt
                            ? 'studio-surface studio-ink font-semibold shadow-xs'
                            : 'studio-ink-subtle'
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={async () => {
                      setIsExporting(true);
                      try {
                        await downloadFormattedAudio(
                          extracted.url,
                          `${videoFile?.name.replace(/\.[^/.]+$/, '') || 'video'}-audio`,
                          exportFormat
                        );
                      } finally {
                        setIsExporting(false);
                      }
                    }}
                    className="flex-1 h-11 px-4 rounded-lg studio-accent-bg disabled:opacity-60 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    {isExporting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                    <span>
                      {exportFormat === 'mp3' ? copy.downloadMp3 : copy.downloadWav}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleTranscribeExtracted}
                    disabled={isTranscribing || isAnalyzingVoice}
                    className="h-10 px-3.5 rounded-lg border studio-border studio-canvas studio-ink hover:opacity-85 disabled:opacity-50 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {isTranscribing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FileText className="w-3.5 h-3.5" />
                    )}
                    <span>{copy.videoSendToScript}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCloneVoiceFromVideo}
                    disabled={isAnalyzingVoice || isTranscribing}
                    className="h-10 px-3.5 rounded-lg border studio-border studio-canvas studio-ink hover:opacity-85 disabled:opacity-50 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {isAnalyzingVoice ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>{copy.videoSendToVoiceBank}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
