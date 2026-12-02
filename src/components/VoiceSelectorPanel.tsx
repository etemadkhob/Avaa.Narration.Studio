import { useState } from 'react';
import { Check, Loader2, Search, Square, Star, Volume2 } from 'lucide-react';
import type { CopyStrings } from '../data/i18n.ts';
import {
  PACE_DIRECTIVES,
  TONE_OPTIONS,
  VOICE_CATEGORY_LABELS,
  VOICE_PROFILES,
} from '../data/voices.ts';
import type {
  DeliveryToneId,
  PacePreset,
  UILanguage,
  VoiceCategory,
  VoiceGender,
  VoiceProfile,
} from '../types/narration.ts';

interface VoiceSelectorPanelProps {
  copy: CopyStrings;
  uiLang: UILanguage;
  customVoices: VoiceProfile[];
  voiceFilter: 'all' | 'fa' | 'en';
  onChangeVoiceFilter: (filter: 'all' | 'fa' | 'en') => void;
  selectedVoiceId: string;
  onSelectVoice: (voiceId: string) => void;
  favoriteVoiceIds: string[];
  onToggleFavorite: (voiceId: string) => void;
  toneId: DeliveryToneId;
  onChangeTone: (tone: DeliveryToneId) => void;
  customStyle: string;
  onChangeCustomStyle: (style: string) => void;
  pace: PacePreset;
  onChangePace: (pace: PacePreset) => void;
  languageHint: 'auto' | 'fa' | 'en';
  onChangeLanguageHint: (hint: 'auto' | 'fa' | 'en') => void;
  previewingVoiceId: string | null;
  playingPreviewId: string | null;
  onPreviewVoice: (voice: VoiceProfile) => void;
}

export function VoiceSelectorPanel({
  copy,
  uiLang,
  customVoices,
  voiceFilter,
  onChangeVoiceFilter,
  selectedVoiceId,
  onSelectVoice,
  favoriteVoiceIds,
  onToggleFavorite,
  toneId,
  onChangeTone,
  customStyle,
  onChangeCustomStyle,
  pace,
  onChangePace,
  languageHint,
  onChangeLanguageHint,
  previewingVoiceId,
  playingPreviewId,
  onPreviewVoice,
}: VoiceSelectorPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState<'all' | VoiceGender>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | VoiceCategory>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const allVoices = [...customVoices, ...VOICE_PROFILES];
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredVoices = allVoices.filter((voice) => {
    if (voiceFilter !== 'all' && voice.language !== voiceFilter) return false;
    if (genderFilter !== 'all' && voice.gender !== genderFilter) return false;
    if (categoryFilter !== 'all' && voice.category !== categoryFilter) return false;
    if (onlyFavorites && !favoriteVoiceIds.includes(voice.id)) return false;

    if (normalizedQuery) {
      const searchable = [
        voice.nameFa,
        voice.nameEn,
        voice.roleFa,
        voice.roleEn,
        voice.timbreFa,
        voice.timbreEn,
        voice.descriptionFa,
        voice.descriptionEn,
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(normalizedQuery)) return false;
    }

    return true;
  });

  const activeVoice = allVoices.find((v) => v.id === selectedVoiceId);

  return (
    <div className="min-w-0 overflow-hidden studio-surface border studio-border rounded-xl divide-y divide-[var(--studio-border)]">
      {/* Header + Search + Filters */}
      <div className="p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold studio-ink">
            {copy.voiceSectionTitle}
          </h2>
          {activeVoice && (
            <span className="text-xs studio-ink-subtle truncate max-w-full">
              {copy.selectedVoiceLabel}:{' '}
              <strong className="studio-ink font-semibold">
                {uiLang === 'fa' ? activeVoice.nameFa : activeVoice.nameEn}
              </strong>
            </span>
          )}
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 studio-ink-subtle absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={copy.voiceSearchPlaceholder}
            className="w-full h-10 ps-9 pe-3 text-xs sm:text-sm rounded-lg border studio-border studio-canvas studio-ink placeholder:opacity-50 focus:outline-none focus:border-[var(--studio-accent)]"
          />
        </div>

        {/* Language + Gender + Favorites Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex flex-wrap items-center p-1 rounded-lg studio-surface-muted max-w-full">
            {(
              [
                { id: 'all', label: copy.voiceFilterAll },
                { id: 'fa', label: copy.voiceFilterFa },
                { id: 'en', label: copy.voiceFilterEn },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeVoiceFilter(item.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  voiceFilter === item.id
                    ? 'studio-surface studio-ink shadow-xs'
                    : 'studio-ink-subtle'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="inline-flex flex-wrap items-center gap-1.5 max-w-full">
            <div className="inline-flex items-center p-1 rounded-lg studio-surface-muted">
              {(
                [
                  { id: 'all', label: copy.genderAll },
                  { id: 'female', label: copy.genderFemale },
                  { id: 'male', label: copy.genderMale },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setGenderFilter(item.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    genderFilter === item.id
                      ? 'studio-surface studio-ink shadow-xs'
                      : 'studio-ink-subtle'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setOnlyFavorites((prev) => !prev)}
              aria-pressed={onlyFavorites}
              title={copy.favoritesOnly}
              className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                onlyFavorites
                  ? 'studio-accent-soft'
                  : 'studio-border studio-ink-subtle hover:opacity-80'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-current' : ''}`} />
              <span className="hidden sm:inline">{copy.favoritesOnly}</span>
            </button>
          </div>
        </div>

        {/* Genre Category Filter */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'cinema', 'character', 'singer', 'podcast', 'documentary', 'commercial', 'news'] as const).map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'studio-accent-soft border'
                    : 'studio-ink-subtle hover:opacity-80'
                }`}
              >
                {uiLang === 'fa'
                  ? VOICE_CATEGORY_LABELS[cat].fa
                  : VOICE_CATEGORY_LABELS[cat].en}
              </button>
            )
          )}
        </div>
      </div>

      {/* Voice Roster List */}
      <div className="max-h-[340px] overflow-y-auto divide-y divide-[var(--studio-border-subtle)]">
        {filteredVoices.length === 0 ? (
          <div className="p-6 text-center text-xs studio-ink-subtle">
            {copy.noVoicesMatched}
          </div>
        ) : (
          filteredVoices.map((voice) => {
            const isSelected = voice.id === selectedVoiceId;
            const isFav = favoriteVoiceIds.includes(voice.id);
            const isLoadingPreview = previewingVoiceId === voice.id;
            const isPlayingPreview = playingPreviewId === voice.id;
            const displayName = uiLang === 'fa' ? voice.nameFa : voice.nameEn;
            const displayRole = uiLang === 'fa' ? voice.roleFa : voice.roleEn;
            const displayTimbre = uiLang === 'fa' ? voice.timbreFa : voice.timbreEn;
            const displayGender =
              voice.gender === 'female' ? copy.genderFemale : copy.genderMale;
            const displayLang =
              voice.language === 'fa' ? copy.langPersian : copy.langEnglish;

            return (
              <div
                key={voice.id}
                className={`px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2.5 transition-colors ${
                  isSelected ? 'studio-accent-soft/40 bg-[var(--studio-accent-soft)]' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectVoice(voice.id)}
                  className="flex-1 min-w-0 text-start focus-visible:outline-2 focus-visible:outline-sky-600 rounded"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'border-[var(--studio-accent)] studio-accent-bg'
                          : 'studio-border'
                      }`}
                      aria-hidden="true"
                    >
                      {isSelected && <Check className="w-2.5 h-2.5" />}
                    </span>
                    <span className="text-sm font-semibold studio-ink truncate">
                      {displayName}
                    </span>
                    <span className="text-xs studio-ink-subtle truncate">
                      — {displayRole}
                    </span>
                  </div>
                  <div className="mt-1 ps-6 flex flex-wrap items-center gap-1.5 text-xs studio-ink-subtle">
                    {voice.isCustom && (
                      <>
                        <span className="studio-accent-text font-semibold">
                          {copy.customVoiceBadge}
                        </span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <span>{displayLang}</span>
                    <span aria-hidden="true">·</span>
                    <span>{displayGender}</span>
                    <span aria-hidden="true">·</span>
                    <span>{displayTimbre}</span>
                  </div>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(voice.id)}
                    aria-label={`Favorite ${displayName}`}
                    className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors ${
                      isFav ? 'studio-accent-text' : 'studio-ink-subtle hover:opacity-80'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                  </button>

                  <button
                    type="button"
                    onClick={() => onPreviewVoice(voice)}
                    disabled={isLoadingPreview}
                    aria-label={`${copy.previewVoice} ${displayName}`}
                    className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 ${
                      isPlayingPreview
                        ? 'studio-accent-bg'
                        : 'studio-surface-muted studio-ink-muted hover:opacity-85'
                    }`}
                  >
                    {isLoadingPreview ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isPlayingPreview ? (
                      <Square className="w-3 h-3 fill-current" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                    <span>{isPlayingPreview ? copy.playingPreview : copy.previewVoice}</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Delivery Tone, Pace, and Language Hint */}
      <div className="p-4 sm:p-6 space-y-5">
        <div>
          <span className="block text-xs font-medium studio-ink-subtle mb-2">
            {copy.toneLabel}
          </span>
          <div className="grid grid-cols-2 gap-2">
            {TONE_OPTIONS.map((tone) => {
              const active = toneId === tone.id;
              return (
                <button
                  key={tone.id}
                  type="button"
                  onClick={() => onChangeTone(tone.id)}
                  className={`min-w-0 px-3 py-2 text-xs font-medium rounded-lg border text-start transition-colors whitespace-nowrap truncate focus-visible:outline-2 focus-visible:outline-sky-600 ${
                    active
                      ? 'studio-accent-soft'
                      : 'studio-border studio-ink-muted hover:opacity-80'
                  }`}
                >
                  {uiLang === 'fa' ? tone.labelFa : tone.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        {toneId === 'custom' && (
          <div>
            <label
              htmlFor="customStyleInput"
              className="block text-xs font-medium studio-ink-subtle mb-1.5"
            >
              {copy.customStyleLabel}
            </label>
            <input
              id="customStyleInput"
              type="text"
              value={customStyle}
              onChange={(e) => onChangeCustomStyle(e.target.value)}
              placeholder={copy.customStylePlaceholder}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border studio-border studio-canvas studio-ink focus:outline-none focus:border-[var(--studio-accent)]"
            />
          </div>
        )}

        <div className="space-y-4 pt-1 border-t studio-border-subtle">
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-medium studio-ink-subtle">
                {copy.paceLabel}
              </span>
              <span className="text-[11px] font-mono tabular-nums studio-ink-subtle">
                {PACE_DIRECTIVES[pace].wpm} WPM ·{' '}
                {uiLang === 'fa'
                  ? PACE_DIRECTIVES[pace].labelFa
                  : PACE_DIRECTIVES[pace].labelEn}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg studio-surface-muted w-full">
              {(
                [
                  { id: 'slow', label: copy.paceSlowShort },
                  { id: 'normal', label: copy.paceNormalShort },
                  { id: 'brisk', label: copy.paceBriskShort },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onChangePace(p.id)}
                  className={`min-w-0 px-2 py-1.5 text-xs font-medium rounded-md transition-colors truncate text-center ${
                    pace === p.id
                      ? 'studio-surface studio-ink shadow-xs font-semibold'
                      : 'studio-ink-subtle hover:opacity-80'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="min-w-0">
            <span className="block text-xs font-medium studio-ink-subtle mb-2">
              {copy.scriptLangHintLabel}
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg studio-surface-muted w-full">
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
                  onClick={() => onChangeLanguageHint(opt.id)}
                  className={`min-w-0 px-2 py-1.5 text-xs font-medium rounded-md transition-colors truncate text-center ${
                    languageHint === opt.id
                      ? 'studio-surface studio-ink shadow-xs font-semibold'
                      : 'studio-ink-subtle hover:opacity-80'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
