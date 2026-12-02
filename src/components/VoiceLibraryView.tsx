import { useState } from 'react';
import { Clapperboard, Loader2, Search, Square, Star, Trash2, Volume2, X } from 'lucide-react';
import type { CopyStrings } from '../data/i18n.ts';
import { VOICE_CATEGORY_LABELS, VOICE_PROFILES } from '../data/voices.ts';
import type {
  UILanguage,
  VoiceCategory,
  VoiceGender,
  VoiceProfile,
} from '../types/narration.ts';
import { CustomVoiceBuilder } from './CustomVoiceBuilder.tsx';

interface VoiceLibraryViewProps {
  copy: CopyStrings;
  uiLang: UILanguage;
  customVoices: VoiceProfile[];
  onAddCustomVoice: (voice: VoiceProfile) => void;
  onDeleteCustomVoice: (voiceId: string) => void;
  selectedVoiceId: string;
  favoriteVoiceIds: string[];
  onToggleFavorite: (voiceId: string) => void;
  previewingVoiceId: string | null;
  playingPreviewId: string | null;
  onPreviewVoice: (voice: VoiceProfile, customText?: string) => void;
  onSelectVoiceAndGoToStudio: (voiceId: string) => void;
}

export function VoiceLibraryView({
  copy,
  uiLang,
  customVoices,
  onAddCustomVoice,
  onDeleteCustomVoice,
  selectedVoiceId,
  favoriteVoiceIds,
  onToggleFavorite,
  previewingVoiceId,
  playingPreviewId,
  onPreviewVoice,
  onSelectVoiceAndGoToStudio,
}: VoiceLibraryViewProps) {
  const [filter, setFilter] = useState<'all' | 'fa' | 'en'>('all');
  const [gender, setGender] = useState<'all' | VoiceGender>('all');
  const [category, setCategory] = useState<'all' | VoiceCategory>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [query, setQuery] = useState('');
  const [auditionText, setAuditionText] = useState('');

  const allVoices = [...customVoices, ...VOICE_PROFILES];
  const normalizedQuery = query.trim().toLowerCase();
  const voices = allVoices.filter((v) => {
    if (filter !== 'all' && v.language !== filter) return false;
    if (gender !== 'all' && v.gender !== gender) return false;
    if (category !== 'all' && v.category !== category) return false;
    if (onlyFavorites && !favoriteVoiceIds.includes(v.id)) return false;
    if (normalizedQuery) {
      const text = [
        v.nameFa,
        v.nameEn,
        v.roleFa,
        v.roleEn,
        v.timbreFa,
        v.timbreEn,
        v.descriptionFa,
        v.descriptionEn,
      ]
        .join(' ')
        .toLowerCase();
      if (!text.includes(normalizedQuery)) return false;
    }
    return true;
  });

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold studio-ink">
            {copy.voiceLibraryTitle}
          </h1>
          <p className="mt-1.5 text-sm studio-ink-muted max-w-2xl">
            {copy.voiceLibrarySubtitle}
          </p>
        </div>

        <span className="text-xs font-mono tabular-nums studio-ink-subtle">
          {voices.length} / {allVoices.length}
        </span>
      </div>

      {/* Custom Narrator from Voice Sample Builder */}
      <CustomVoiceBuilder
        copy={copy}
        uiLang={uiLang}
        onVoiceCreated={onAddCustomVoice}
      />

      {/* Filter & Custom Audition Toolbar */}
      <div className="studio-surface border studio-border rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 studio-ink-subtle absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={copy.voiceSearchPlaceholder}
              className="w-full h-10 ps-9 pe-3 text-sm rounded-lg border studio-border studio-canvas studio-ink placeholder:opacity-50 focus:outline-none focus:border-[var(--studio-accent)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center p-1 rounded-lg studio-surface-muted">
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
                  onClick={() => setFilter(item.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    filter === item.id
                      ? 'studio-surface studio-ink shadow-xs'
                      : 'studio-ink-subtle'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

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
                  onClick={() => setGender(item.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    gender === item.id
                      ? 'studio-surface studio-ink shadow-xs'
                      : 'studio-ink-subtle'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as 'all' | VoiceCategory)}
              className="h-9 px-3 text-xs font-medium rounded-lg border studio-border studio-canvas studio-ink focus:outline-none focus:border-[var(--studio-accent)]"
            >
              {(['all', 'cinema', 'character', 'singer', 'podcast', 'documentary', 'commercial', 'news'] as const).map(
                (cat) => {
                  const catCount =
                    cat === 'all'
                      ? allVoices.length
                      : allVoices.filter((v) => v.category === cat).length;
                  const catName =
                    uiLang === 'fa'
                      ? VOICE_CATEGORY_LABELS[cat].fa
                      : VOICE_CATEGORY_LABELS[cat].en;
                  return (
                    <option key={cat} value={cat}>
                      {catName} ({catCount})
                    </option>
                  );
                }
              )}
            </select>

            <button
              type="button"
              onClick={() => setOnlyFavorites((prev) => !prev)}
              className={`h-9 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                onlyFavorites
                  ? 'studio-accent-soft'
                  : 'studio-border studio-ink-subtle hover:opacity-80'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-current' : ''}`} />
              <span>{copy.favoritesOnly}</span>
            </button>
          </div>
        </div>

        {/* Custom Audition Line for Cinema & Voice Comparison */}
        <div className="pt-3 border-t studio-border-subtle flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium studio-ink-muted shrink-0">
            <Clapperboard className="w-3.5 h-3.5 studio-accent-text" />
            <span>{copy.auditionLineLabel}:</span>
          </div>
          <div className="relative flex-1 min-w-[220px]">
            <input
              type="text"
              dir="auto"
              maxLength={240}
              value={auditionText}
              onChange={(e) => setAuditionText(e.target.value)}
              placeholder={copy.auditionLinePlaceholder}
              className="w-full h-9 ps-3 pe-8 text-xs rounded-lg border studio-border studio-canvas studio-ink placeholder:opacity-50 focus:outline-none focus:border-[var(--studio-accent)]"
            />
            {auditionText && (
              <button
                type="button"
                onClick={() => setAuditionText('')}
                aria-label={copy.clearText}
                className="w-6 h-6 rounded inline-flex items-center justify-center studio-ink-subtle hover:studio-ink absolute top-1/2 -translate-y-1/2 end-1.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {auditionText.trim() && (
            <span className="text-[11px] font-mono tabular-nums studio-ink-subtle whitespace-nowrap">
              {auditionText.trim().length}/240
            </span>
          )}
        </div>
      </div>

      {voices.length === 0 ? (
        <div className="studio-surface border studio-border rounded-xl p-10 text-center text-sm studio-ink-subtle">
          {copy.noVoicesMatched}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {voices.map((voice) => {
            const isSelected = voice.id === selectedVoiceId;
            const isFav = favoriteVoiceIds.includes(voice.id);
            const isLoading = previewingVoiceId === voice.id;
            const isPlaying = playingPreviewId === voice.id;
            const name = uiLang === 'fa' ? voice.nameFa : voice.nameEn;
            const role = uiLang === 'fa' ? voice.roleFa : voice.roleEn;
            const timbre = uiLang === 'fa' ? voice.timbreFa : voice.timbreEn;
            const desc = uiLang === 'fa' ? voice.descriptionFa : voice.descriptionEn;
            const langLabel =
              voice.language === 'fa' ? copy.langPersian : copy.langEnglish;
            const genderLabel =
              voice.gender === 'female' ? copy.genderFemale : copy.genderMale;
            const catLabel =
              uiLang === 'fa'
                ? VOICE_CATEGORY_LABELS[voice.category].fa
                : VOICE_CATEGORY_LABELS[voice.category].en;

            return (
              <article
                key={voice.id}
                className={`studio-surface border rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isSelected
                    ? 'border-[var(--studio-accent)]'
                    : 'studio-border'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold studio-ink">
                        {name}
                      </h2>
                      <p className="mt-1 text-xs studio-ink-subtle">
                        {voice.isCustom && (
                          <>
                            <span className="studio-accent-text font-semibold">
                              {copy.customVoiceBadge}
                            </span>
                            {' · '}
                          </>
                        )}
                        {langLabel} · {genderLabel} · {role}
                      </p>
                      <p className="mt-0.5 text-xs studio-ink-subtle">
                        {timbre} · {catLabel} ·{' '}
                        <span className="font-mono">{voice.locale}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(voice.id)}
                        aria-label={`Favorite ${name}`}
                        className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors ${
                          isFav ? 'studio-accent-text' : 'studio-ink-subtle hover:opacity-80'
                        }`}
                      >
                        <Star className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                      </button>
                      {voice.isCustom && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomVoice(voice.id)}
                          aria-label={copy.customVoiceDelete}
                          className="w-8 h-8 rounded-lg inline-flex items-center justify-center studio-ink-subtle hover:text-red-500 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 text-sm studio-ink-muted leading-relaxed">
                    {desc}
                  </p>

                  <p
                    dir={voice.language === 'fa' ? 'rtl' : 'ltr'}
                    className="mt-3 pt-3 border-t studio-border-subtle text-xs studio-ink-subtle leading-relaxed"
                  >
                    “{voice.previewText}”
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onPreviewVoice(voice, auditionText.trim() || undefined)}
                    disabled={isLoading}
                    className={`h-10 px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                      isPlaying
                        ? 'studio-accent-bg'
                        : 'studio-surface-muted studio-ink-muted hover:opacity-85'
                    }`}
                  >
                    {isLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isPlaying ? (
                      <Square className="w-3 h-3 fill-current" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                    <span>{isPlaying ? copy.playingPreview : copy.previewVoice}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectVoiceAndGoToStudio(voice.id)}
                    className="h-10 px-4 rounded-lg studio-accent-bg text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    {copy.useVoiceBtn}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
