import { useState } from 'react';
import { Globe, Loader2, Mic, Upload, Wand2 } from 'lucide-react';
import type { CopyStrings } from '../data/i18n.ts';
import type { UILanguage, VoiceProfile } from '../types/narration.ts';
import { postApiJson } from '../utils/api.ts';
import { AUDIO_MEDIA_ACCEPT } from '../utils/audio.ts';
import { prepareMediaFileForApi } from '../utils/videoAudio.ts';
import { ProMicRecorder, type RecordedAudioResult } from './ProMicRecorder.tsx';

interface CustomVoiceBuilderProps {
  copy: CopyStrings;
  uiLang: UILanguage;
  onVoiceCreated: (voice: VoiceProfile) => void;
}

type SourceTab = 'upload' | 'url' | 'mic';

export function CustomVoiceBuilder({
  copy,
  uiLang,
  onVoiceCreated,
}: CustomVoiceBuilderProps) {
  const [sourceTab, setSourceTab] = useState<SourceTab>('upload');
  const [customName, setCustomName] = useState('');
  const [preferredLang, setPreferredLang] = useState<'auto' | 'fa' | 'en'>('auto');

  const [selectedFile, setSelectedFile] = useState<RecordedAudioResult | null>(null);
  const [isExtractingVideo, setIsExtractingVideo] = useState(false);
  const [audioUrl, setAudioUrl] = useState('');

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileChange = async (file: File | undefined) => {
    setErrorMsg(null);
    if (!file) return;

    setIsExtractingVideo(true);
    try {
      const prepared = await prepareMediaFileForApi(file);
      setSelectedFile({
        name: prepared.name,
        mimeType: prepared.mimeType,
        base64: prepared.base64,
        previewUrl: prepared.previewUrl,
      });
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'VIDEO_TOO_LARGE') {
        setErrorMsg(
          uiLang === 'fa'
            ? 'حداکثر حجم فایل ویدیو ۱۵۰ مگابایت است.'
            : 'Maximum video file size is 150 MB.'
        );
      } else if (code === 'EXTRACTED_TOO_LARGE' || code === 'AUDIO_TOO_LARGE') {
        setErrorMsg(
          uiLang === 'fa'
            ? 'حجم فایل صوتی نباید بیشتر از ۱۰ مگابایت باشد.'
            : 'Maximum audio file size is 10 MB.'
        );
      } else {
        setErrorMsg(
          uiLang === 'fa'
            ? 'خواندن یا تبدیل این فایل صوتی/ویدیویی ناموفق بود.'
            : 'Could not read or convert this audio/video file.'
        );
      }
    } finally {
      setIsExtractingVideo(false);
    }
  };

  const handleAnalyzeAndCreate = async () => {
    setErrorMsg(null);

    const payload: Record<string, unknown> = {
      customName: customName.trim() || undefined,
      preferredLang,
    };

    if (sourceTab === 'url') {
      if (!audioUrl.trim()) {
        setErrorMsg(
          uiLang === 'fa'
            ? 'لطفاً لینک فایل صوتی را وارد کنید.'
            : 'Please enter an audio URL.'
        );
        return;
      }
      payload.audioUrl = audioUrl.trim();
    } else {
      if (!selectedFile) {
        setErrorMsg(
          uiLang === 'fa'
            ? 'لطفاً ابتدا یک فایل صوتی/ویدیویی انتخاب یا ضبط کنید.'
            : 'Please upload, extract, or record a voice sample first.'
        );
        return;
      }
      payload.audioBase64 = selectedFile.base64;
      payload.mimeType = selectedFile.mimeType;
      payload.fileName = selectedFile.name;
    }

    setIsAnalyzing(true);
    try {
      const data = await postApiJson<{ voice?: VoiceProfile }>(
        '/api/voices/analyze-sample',
        payload,
        uiLang
      );
      if (!data.voice) {
        throw new Error('خطا در تحلیل نمونه صدا');
      }

      onVoiceCreated(data.voice);
      setCustomName('');
      setAudioUrl('');
      setSelectedFile(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'خطا در ساخت گوینده سفارشی'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-w-0 overflow-hidden studio-surface border studio-border rounded-xl divide-y divide-[var(--studio-border)]">
      <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-semibold studio-ink">
            {copy.customVoiceTitle}
          </h2>
          <p className="mt-1 text-xs sm:text-sm studio-ink-muted max-w-2xl leading-relaxed">
            {copy.customVoiceSubtitle}
          </p>
        </div>

        {/* Source Tabs */}
        <div className="inline-flex flex-wrap items-center p-1 rounded-lg studio-surface-muted shrink-0 self-start">
          {(
            [
              { id: 'upload', label: copy.customVoiceSourceUpload, icon: Upload },
              { id: 'url', label: copy.customVoiceSourceUrl, icon: Globe },
              { id: 'mic', label: copy.customVoiceSourceMic, icon: Mic },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSourceTab(tab.id);
                  setSelectedFile(null);
                  setErrorMsg(null);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  sourceTab === tab.id
                    ? 'studio-surface studio-ink shadow-xs'
                    : 'studio-ink-subtle'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        {sourceTab === 'upload' && (
          <div className="space-y-3">
            <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-lg border border-dashed studio-border studio-canvas cursor-pointer hover:border-[var(--studio-accent)] transition-colors text-center">
              {isExtractingVideo ? (
                <Loader2 className="w-5 h-5 animate-spin studio-accent-text" />
              ) : (
                <Upload className="w-5 h-5 studio-ink-subtle" />
              )}
              <span className="text-xs sm:text-sm font-medium studio-ink break-all">
                {isExtractingVideo
                  ? copy.videoExtracting
                  : selectedFile
                    ? selectedFile.name
                    : `${copy.customVoiceDropHint} (MP3, WAV, M4A, OGG, AAC, FLAC, OPUS, MP4)`}
              </span>
              <input
                type="file"
                accept={AUDIO_MEDIA_ACCEPT}
                disabled={isExtractingVideo}
                className="sr-only"
                onChange={(e) => handleFileChange(e.target.files?.[0])}
              />
            </label>

            {selectedFile && (
              <audio controls src={selectedFile.previewUrl} className="w-full h-10" />
            )}
          </div>
        )}

        {sourceTab === 'url' && (
          <div>
            <input
              type="url"
              dir="ltr"
              value={audioUrl}
              onChange={(e) => setAudioUrl(e.target.value)}
              placeholder={copy.customVoiceUrlPlaceholder}
              className="w-full h-11 px-3.5 text-sm rounded-lg border studio-border studio-canvas studio-ink focus:outline-none focus:border-[var(--studio-accent)]"
            />
          </div>
        )}

        {sourceTab === 'mic' && (
          <ProMicRecorder
            copy={copy}
            uiLang={uiLang}
            maxSeconds={60}
            onRecordingReady={(res) => setSelectedFile(res)}
          />
        )}

        {/* Name + Target Language + Analyze CTA */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5 min-w-0">
            <label
              htmlFor="customVoiceNameInput"
              className="block text-xs font-medium studio-ink-subtle mb-1.5"
            >
              {copy.customVoiceNameLabel}
            </label>
            <input
              id="customVoiceNameInput"
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder={copy.customVoiceNamePlaceholder}
              className="w-full h-10 px-3 text-sm rounded-lg border studio-border studio-canvas studio-ink focus:outline-none focus:border-[var(--studio-accent)]"
            />
          </div>

          <div className="md:col-span-4 min-w-0">
            <span className="block text-xs font-medium studio-ink-subtle mb-1.5">
              {copy.scriptLangHintLabel}
            </span>
            <div className="grid grid-cols-3 p-1 rounded-lg studio-surface-muted h-10 gap-1">
              {(
                [
                  { id: 'auto', label: copy.hintAuto },
                  { id: 'fa', label: copy.hintFa },
                  { id: 'en', label: copy.hintEn },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPreferredLang(opt.id)}
                  className={`px-2 h-full text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate ${
                    preferredLang === opt.id
                      ? 'studio-surface studio-ink shadow-xs'
                      : 'studio-ink-subtle'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-3 min-w-0 flex justify-end">
            <button
              type="button"
              onClick={handleAnalyzeAndCreate}
              disabled={isAnalyzing || isExtractingVideo}
              className="w-full h-10 px-4 rounded-lg studio-accent-bg disabled:opacity-60 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              {isAnalyzing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Wand2 className="w-4 h-4" />
              )}
              <span className="truncate">
                {isAnalyzing ? copy.customVoiceAnalyzing : copy.customVoiceAnalyzeBtn}
              </span>
            </button>
          </div>
        </div>

        {errorMsg && (
          <p className="text-xs text-red-500 font-medium" role="alert">
            {errorMsg}
          </p>
        )}
      </div>
    </div>
  );
}
