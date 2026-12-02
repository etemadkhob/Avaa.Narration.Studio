import { useState } from 'react';
import { ArrowUpDown, Loader2, Mic, Plus, Trash2 } from 'lucide-react';
import type { CopyStrings } from '../data/i18n.ts';
import { TONE_OPTIONS, VOICE_PROFILES } from '../data/voices.ts';
import type {
  DeliveryToneId,
  DialogueTurn,
  UILanguage,
  VoiceProfile,
} from '../types/narration.ts';
import { detectTextDirection } from '../utils/audio.ts';

interface DialogueEditorProps {
  copy: CopyStrings;
  uiLang: UILanguage;
  customVoices: VoiceProfile[];
  speakerAName: string;
  onChangeSpeakerAName: (name: string) => void;
  speakerAVoiceId: string;
  onChangeSpeakerAVoice: (id: string) => void;
  speakerAToneId: DeliveryToneId;
  onChangeSpeakerATone: (tone: DeliveryToneId) => void;
  speakerBName: string;
  onChangeSpeakerBName: (name: string) => void;
  speakerBVoiceId: string;
  onChangeSpeakerBVoice: (id: string) => void;
  speakerBToneId: DeliveryToneId;
  onChangeSpeakerBTone: (tone: DeliveryToneId) => void;
  turns: DialogueTurn[];
  onChangeTurns: (turns: DialogueTurn[]) => void;
  onLoadSampleDialogue: () => void;
  isSynthesizing: boolean;
  onGenerate: () => void;
}

export function DialogueEditor({
  copy,
  uiLang,
  customVoices,
  speakerAName,
  onChangeSpeakerAName,
  speakerAVoiceId,
  onChangeSpeakerAVoice,
  speakerAToneId,
  onChangeSpeakerATone,
  speakerBName,
  onChangeSpeakerBName,
  speakerBVoiceId,
  onChangeSpeakerBVoice,
  speakerBToneId,
  onChangeSpeakerBTone,
  turns,
  onChangeTurns,
  onLoadSampleDialogue,
  isSynthesizing,
  onGenerate,
}: DialogueEditorProps) {
  const [focusedTurnId, setFocusedTurnId] = useState<string | null>(turns[0]?.id ?? null);
  const selectableTones = TONE_OPTIONS.filter((t) => t.id !== 'custom');
  const allVoices = [...customVoices, ...VOICE_PROFILES];

  const handleTurnTextChange = (id: string, text: string) => {
    onChangeTurns(turns.map((turn) => (turn.id === id ? { ...turn, text } : turn)));
  };

  const handleTurnSpeakerToggle = (id: string, speaker: 'A' | 'B') => {
    onChangeTurns(turns.map((turn) => (turn.id === id ? { ...turn, speaker } : turn)));
  };

  const handleRemoveTurn = (id: string) => {
    if (turns.length <= 1) return;
    onChangeTurns(turns.filter((turn) => turn.id !== id));
  };

  const handleAddTurn = () => {
    const lastSpeaker = turns[turns.length - 1]?.speaker ?? 'B';
    const nextSpeaker: 'A' | 'B' = lastSpeaker === 'A' ? 'B' : 'A';
    const newId = `turn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    onChangeTurns([
      ...turns,
      {
        id: newId,
        speaker: nextSpeaker,
        text: '',
      },
    ]);
    setFocusedTurnId(newId);
  };

  const handleSwapSpeakers = () => {
    onChangeTurns(
      turns.map((turn) => ({
        ...turn,
        speaker: turn.speaker === 'A' ? 'B' : 'A',
      }))
    );
  };

  const insertDialogueCue = (cue: string) => {
    const targetId = focusedTurnId || turns[0]?.id;
    if (!targetId) return;
    onChangeTurns(
      turns.map((turn) => {
        if (turn.id !== targetId) return turn;
        const spacer = turn.text && !turn.text.endsWith(' ') ? ' ' : '';
        return { ...turn, text: `${turn.text}${spacer}${cue} ` };
      })
    );
  };

  const totalChars = turns.reduce((acc, t) => acc + t.text.length, 0);

  return (
    <div className="min-w-0 overflow-hidden studio-surface border studio-border rounded-xl divide-y divide-[var(--studio-border)]">
      {/* Speakers Configuration Row */}
      <div className="p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <h2 className="text-base font-semibold studio-ink">
            {copy.modeDialogue}
          </h2>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <button
              type="button"
              onClick={handleSwapSpeakers}
              className="studio-ink-muted hover:opacity-80 inline-flex items-center gap-1.5 font-medium whitespace-nowrap"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>{uiLang === 'fa' ? 'جابجایی گوینده‌ها' : 'Swap A/B'}</span>
            </button>
            <button
              type="button"
              onClick={onLoadSampleDialogue}
              className="studio-accent-text font-medium underline underline-offset-4 hover:opacity-80 whitespace-nowrap"
            >
              {copy.dialogueLoadSample}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Speaker A */}
          <div className="min-w-0 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold studio-ink-muted">
                {copy.dialogueSpeakerA}
              </span>
              <input
                type="text"
                value={speakerAName}
                onChange={(e) => onChangeSpeakerAName(e.target.value)}
                placeholder={copy.dialogueSpeakerNamePlaceholder}
                className="w-36 px-2.5 py-1 text-xs rounded-md border studio-border studio-canvas studio-ink focus:outline-none focus:border-[var(--studio-accent)]"
              />
            </div>
            <select
              value={speakerAVoiceId}
              onChange={(e) => onChangeSpeakerAVoice(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border studio-border studio-canvas studio-ink focus:outline-none focus:border-[var(--studio-accent)]"
            >
              {allVoices.map((v) => (
                <option key={v.id} value={v.id}>
                  {uiLang === 'fa'
                    ? `${v.isCustom ? '★ ' : ''}${v.nameFa} — ${v.roleFa} (${v.language === 'fa' ? 'فارسی' : 'انگلیسی'})`
                    : `${v.isCustom ? '★ ' : ''}${v.nameEn} — ${v.roleEn} (${v.locale})`}
                </option>
              ))}
            </select>
            <select
              value={speakerAToneId}
              onChange={(e) => onChangeSpeakerATone(e.target.value as DeliveryToneId)}
              className="w-full px-3 py-2 text-xs rounded-lg border studio-border studio-canvas studio-ink-muted focus:outline-none focus:border-[var(--studio-accent)]"
            >
              {selectableTones.map((t) => (
                <option key={t.id} value={t.id}>
                  {uiLang === 'fa' ? t.labelFa : t.labelEn}
                </option>
              ))}
            </select>
          </div>

          {/* Speaker B */}
          <div className="min-w-0 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold studio-ink-muted">
                {copy.dialogueSpeakerB}
              </span>
              <input
                type="text"
                value={speakerBName}
                onChange={(e) => onChangeSpeakerBName(e.target.value)}
                placeholder={copy.dialogueSpeakerNamePlaceholder}
                className="w-36 px-2.5 py-1 text-xs rounded-md border studio-border studio-canvas studio-ink focus:outline-none focus:border-[var(--studio-accent)]"
              />
            </div>
            <select
              value={speakerBVoiceId}
              onChange={(e) => onChangeSpeakerBVoice(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border studio-border studio-canvas studio-ink focus:outline-none focus:border-[var(--studio-accent)]"
            >
              {allVoices.map((v) => (
                <option key={v.id} value={v.id}>
                  {uiLang === 'fa'
                    ? `${v.isCustom ? '★ ' : ''}${v.nameFa} — ${v.roleFa} (${v.language === 'fa' ? 'فارسی' : 'انگلیسی'})`
                    : `${v.isCustom ? '★ ' : ''}${v.nameEn} — ${v.roleEn} (${v.locale})`}
                </option>
              ))}
            </select>
            <select
              value={speakerBToneId}
              onChange={(e) => onChangeSpeakerBTone(e.target.value as DeliveryToneId)}
              className="w-full px-3 py-2 text-xs rounded-lg border studio-border studio-canvas studio-ink-muted focus:outline-none focus:border-[var(--studio-accent)]"
            >
              {selectableTones.map((t) => (
                <option key={t.id} value={t.id}>
                  {uiLang === 'fa' ? t.labelFa : t.labelEn}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Podcast Expression Cues Bar */}
      <div className="px-4 py-2.5 sm:px-6 flex flex-wrap items-center gap-2 text-xs">
        <span className="studio-ink-subtle">{copy.cuesLabel}</span>
        {[
          { label: copy.cueBreath, value: '<breath>' },
          { label: copy.cueLaugh, value: '<laugh>' },
          { label: '|mhm|', value: '|mhm|' },
          { label: '|yeah|', value: '|yeah|' },
        ].map((cue) => (
          <button
            key={cue.value}
            type="button"
            onClick={() => insertDialogueCue(cue.value)}
            className="px-2.5 py-1 rounded-md border studio-border studio-ink-muted hover:opacity-80 transition-colors whitespace-nowrap"
          >
            {cue.label}
          </button>
        ))}
      </div>

      {/* Turns List */}
      <div className="divide-y divide-[var(--studio-border-subtle)]">
        {turns.map((turn, index) => {
          const dir = detectTextDirection(turn.text);
          const labelA = speakerAName.trim() || 'A';
          const labelB = speakerBName.trim() || 'B';
          return (
            <div key={turn.id} className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-start gap-3">
              <div className="flex sm:flex-col items-center sm:items-stretch justify-between sm:justify-start gap-1.5 shrink-0 pt-0.5">
                <div className="inline-flex rounded-lg studio-surface-muted p-0.5">
                  <button
                    type="button"
                    onClick={() => handleTurnSpeakerToggle(turn.id, 'A')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap max-w-[84px] truncate ${
                      turn.speaker === 'A'
                        ? 'studio-surface studio-accent-text font-semibold shadow-xs'
                        : 'studio-ink-subtle'
                    }`}
                  >
                    {labelA}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTurnSpeakerToggle(turn.id, 'B')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap max-w-[84px] truncate ${
                      turn.speaker === 'B'
                        ? 'studio-surface studio-accent-text font-semibold shadow-xs'
                        : 'studio-ink-subtle'
                    }`}
                  >
                    {labelB}
                  </button>
                </div>
                <div className="flex items-center gap-2 sm:justify-center">
                  <span className="text-[11px] font-mono tabular-nums studio-ink-subtle text-center">
                    #{index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTurn(turn.id)}
                    disabled={turns.length <= 1}
                    aria-label="Remove line"
                    className="sm:hidden p-1.5 studio-ink-subtle hover:text-red-500 disabled:opacity-30 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <textarea
                rows={2}
                dir={dir}
                value={turn.text}
                onFocus={() => setFocusedTurnId(turn.id)}
                onChange={(e) => handleTurnTextChange(turn.id, e.target.value)}
                placeholder={copy.dialogueTurnPlaceholder}
                className="w-full sm:flex-1 min-w-0 px-3.5 py-2 text-sm leading-relaxed rounded-lg border studio-border studio-canvas studio-ink resize-y focus:outline-none focus:border-[var(--studio-accent)]"
              />

              <button
                type="button"
                onClick={() => handleRemoveTurn(turn.id)}
                disabled={turns.length <= 1}
                aria-label="Remove line"
                className="hidden sm:inline-flex p-2 studio-ink-subtle hover:text-red-500 disabled:opacity-30 transition-colors shrink-0 mt-1"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Add Turn + Generate Footer */}
      <div className="px-5 py-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 studio-surface-muted/40 rounded-b-xl">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handleAddTurn}
            className="inline-flex items-center gap-1.5 text-xs font-semibold studio-accent-text hover:opacity-80 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{copy.dialogueAddTurn}</span>
          </button>
          <span className={`text-xs font-mono tabular-nums ${totalChars > 10000 ? 'text-red-500 font-semibold' : 'studio-ink-subtle'}`}>
            {totalChars} / 10000 {copy.charCountUnit}
          </span>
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
