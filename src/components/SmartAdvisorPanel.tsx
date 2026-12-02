import { Check, Loader2, Sparkles, Square, Volume2, Wand2 } from 'lucide-react';
import type { CopyStrings } from '../data/i18n.ts';
import {
  PACE_DIRECTIVES,
  TONE_OPTIONS,
  VOICE_CATEGORY_LABELS,
} from '../data/voices.ts';
import type {
  ScriptRecommendation,
  UILanguage,
  VoiceProfile,
} from '../types/narration.ts';

interface SmartAdvisorPanelProps {
  copy: CopyStrings;
  uiLang: UILanguage;
  allVoices: VoiceProfile[];
  recommendation: ScriptRecommendation | null;
  isAnalyzing: boolean;
  errorMsg: string | null;
  selectedVoiceId: string;
  previewingVoiceId: string | null;
  playingPreviewId: string | null;
  onAnalyze: () => void;
  onApplyAll: (rec: ScriptRecommendation) => void;
  onSelectVoice: (voiceId: string) => void;
  onPreviewVoice: (voice: VoiceProfile) => void;
}

export function SmartAdvisorPanel({
  copy,
  uiLang,
  allVoices,
  recommendation,
  isAnalyzing,
  errorMsg,
  selectedVoiceId,
  previewingVoiceId,
  playingPreviewId,
  onAnalyze,
  onApplyAll,
  onSelectVoice,
  onPreviewVoice,
}: SmartAdvisorPanelProps) {
  const primaryVoice = recommendation
    ? allVoices.find((v) => v.id === recommendation.recommendedVoiceId)
    : undefined;
  const altVoices = recommendation
    ? recommendation.alternativeVoiceIds
        .map((id) => allVoices.find((v) => v.id === id))
        .filter((v): v is VoiceProfile => Boolean(v))
    : [];

  const toneOption = recommendation
    ? TONE_OPTIONS.find((t) => t.id === recommendation.recommendedToneId)
    : undefined;
  const paceOption = recommendation
    ? PACE_DIRECTIVES[recommendation.recommendedPace]
    : undefined;
  const categoryLabel = recommendation
    ? VOICE_CATEGORY_LABELS[recommendation.category]
    : undefined;

  return (
    <div className="min-w-0 overflow-hidden studio-surface border studio-border rounded-xl divide-y divide-[var(--studio-border)]">
      {/* Header + Analyze Action */}
      <div className="p-4 sm:p-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-sm sm:text-base font-semibold studio-ink flex items-center gap-2">
            <Sparkles className="w-4 h-4 studio-accent-text shrink-0" />
            <span className="truncate">{copy.advisorTitle}</span>
          </h2>
          <p className="mt-1 text-xs studio-ink-subtle leading-relaxed">
            {copy.advisorSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onAnalyze}
          disabled={isAnalyzing}
          className="h-9 px-3.5 rounded-lg studio-accent-bg disabled:opacity-60 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          {isAnalyzing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Wand2 className="w-3.5 h-3.5" />
          )}
          <span>{isAnalyzing ? copy.advisorAnalyzing : copy.advisorAnalyzeBtn}</span>
        </button>
      </div>

      {errorMsg && (
        <div className="px-4 sm:px-5 py-3 text-xs text-red-500 font-medium" role="alert">
          {errorMsg}
        </div>
      )}

      {!recommendation ? (
        <div className="p-4 sm:p-5 text-xs studio-ink-subtle leading-relaxed">
          {copy.advisorEmptyHint}
        </div>
      ) : (
        <div className="p-4 sm:p-5 space-y-4">
          {/* Topic & Audience */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="min-w-0">
              <span className="block studio-ink-subtle mb-0.5">
                {copy.advisorTopicLabel}
              </span>
              <p className="font-semibold studio-ink">
                {uiLang === 'fa' ? recommendation.topicFa : recommendation.topicEn}
                {categoryLabel && (
                  <span className="ms-1.5 font-normal studio-ink-subtle">
                    ({uiLang === 'fa' ? categoryLabel.fa : categoryLabel.en})
                  </span>
                )}
              </p>
            </div>

            <div className="min-w-0">
              <span className="block studio-ink-subtle mb-0.5">
                {copy.advisorAudienceLabel}
              </span>
              <p className="font-medium studio-ink-muted">
                {uiLang === 'fa'
                  ? recommendation.audienceFa
                  : recommendation.audienceEn}
              </p>
            </div>
          </div>

          {/* Reasoning */}
          <p className="text-xs studio-ink-muted leading-relaxed border-t studio-border-subtle pt-3">
            {uiLang === 'fa' ? recommendation.reasoningFa : recommendation.reasoningEn}
          </p>

          {/* Recommended Voice */}
          {primaryVoice && (
            <div className="space-y-2 pt-3 border-t studio-border-subtle">
              <span className="block text-xs font-medium studio-ink-subtle">
                {copy.advisorPrimaryVoiceLabel}
              </span>

              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg studio-surface-muted">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold studio-ink truncate">
                    {uiLang === 'fa' ? primaryVoice.nameFa : primaryVoice.nameEn}
                  </p>
                  <p className="text-xs studio-ink-subtle truncate">
                    {uiLang === 'fa' ? primaryVoice.roleFa : primaryVoice.roleEn} ·{' '}
                    {uiLang === 'fa' ? primaryVoice.timbreFa : primaryVoice.timbreEn}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPreviewVoice(primaryVoice)}
                    disabled={previewingVoiceId === primaryVoice.id}
                    className="h-8 px-2.5 rounded-md border studio-border studio-surface text-xs font-medium studio-ink-muted inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    {previewingVoiceId === primaryVoice.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : playingPreviewId === primaryVoice.id ? (
                      <Square className="w-3 h-3 fill-current" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {playingPreviewId === primaryVoice.id
                        ? copy.playingPreview
                        : copy.previewVoice}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectVoice(primaryVoice.id)}
                    className={`h-8 px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap ${
                      selectedVoiceId === primaryVoice.id
                        ? 'studio-accent-soft border'
                        : 'studio-surface border studio-border studio-ink'
                    }`}
                  >
                    {selectedVoiceId === primaryVoice.id && (
                      <Check className="w-3 h-3" />
                    )}
                    <span>{copy.advisorApplyVoiceBtn}</span>
                  </button>
                </div>
              </div>

              {altVoices.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                  <span className="studio-ink-subtle">
                    {copy.advisorAltVoicesLabel}:
                  </span>
                  {altVoices.map((v) => {
                    const active = selectedVoiceId === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => onSelectVoice(v.id)}
                        className={`px-2.5 py-1 rounded-md border text-xs font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'studio-accent-soft'
                            : 'studio-border studio-ink-muted hover:opacity-80'
                        }`}
                      >
                        {uiLang === 'fa' ? v.nameFa : v.nameEn}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tone & Pace + Apply All */}
          <div className="pt-3 border-t studio-border-subtle space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="studio-ink-subtle">{copy.advisorTonePaceLabel}:</span>
              <span className="font-semibold studio-ink">
                {toneOption
                  ? uiLang === 'fa'
                    ? toneOption.labelFa
                    : toneOption.labelEn
                  : recommendation.recommendedToneId}{' '}
                ·{' '}
                {paceOption
                  ? uiLang === 'fa'
                    ? paceOption.labelFa
                    : paceOption.labelEn
                  : recommendation.recommendedPace}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onApplyAll(recommendation)}
              className="w-full h-10 px-4 rounded-lg studio-accent-bg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Check className="w-4 h-4" />
              <span>{copy.advisorApplyAllBtn}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
