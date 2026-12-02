import { useState } from 'react';
import { Download, Loader2, Play, Search, Trash2 } from 'lucide-react';
import type { CopyStrings } from '../data/i18n.ts';
import type { ExportAudioFormat, HistoryItem, UILanguage } from '../types/narration.ts';
import { downloadFormattedAudio, formatBytes, formatTime } from '../utils/audio.ts';

interface HistoryViewProps {
  copy: CopyStrings;
  uiLang: UILanguage;
  items: HistoryItem[];
  onLoadItem: (item: HistoryItem) => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
}

export function HistoryView({
  copy,
  uiLang,
  items,
  onLoadItem,
  onDeleteItem,
  onClearAll,
}: HistoryViewProps) {
  const [query, setQuery] = useState('');
  const [langFilter, setLangFilter] = useState<'all' | 'fa' | 'en' | 'bilingual'>('all');
  const [exportFormat, setExportFormat] = useState<ExportAudioFormat>('wav');
  const [exportingId, setExportingId] = useState<string | null>(null);

  const normalized = query.trim().toLowerCase();
  const filteredItems = items.filter((item) => {
    if (langFilter !== 'all' && item.language !== langFilter) return false;
    if (normalized) {
      const hay = `${item.textPreview} ${item.voiceLabel} ${item.toneLabel}`.toLowerCase();
      if (!hay.includes(normalized)) return false;
    }
    return true;
  });

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold studio-ink">
          {copy.historySectionTitle}
        </h1>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="px-3.5 py-2 text-xs font-medium text-red-500 hover:text-red-600 border studio-border rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {copy.historyClearAll}
          </button>
        )}
      </div>

      {items.length > 0 && (
        <div className="studio-surface border studio-border rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 studio-ink-subtle absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={copy.historySearchPlaceholder}
              className="w-full h-10 ps-9 pe-3 text-sm rounded-lg border studio-border studio-canvas studio-ink placeholder:opacity-50 focus:outline-none focus:border-[var(--studio-accent)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center p-1 rounded-lg studio-surface-muted">
              {(
                [
                  { id: 'all', label: copy.voiceFilterAll },
                  { id: 'fa', label: copy.langPersian },
                  { id: 'en', label: copy.langEnglish },
                  { id: 'bilingual', label: copy.langBilingual },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLangFilter(opt.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    langFilter === opt.id
                      ? 'studio-surface studio-ink shadow-xs'
                      : 'studio-ink-subtle'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center p-1 rounded-lg studio-surface-muted">
              {(['wav', 'mp3'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setExportFormat(fmt)}
                  className={`px-2.5 py-1.5 text-xs font-mono uppercase rounded-md transition-colors ${
                    exportFormat === fmt
                      ? 'studio-surface studio-ink font-semibold shadow-xs'
                      : 'studio-ink-subtle'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {filteredItems.length === 0 ? (
        <div className="studio-surface border studio-border rounded-xl p-10 text-center">
          <p className="text-base font-semibold studio-ink">
            {copy.historyEmptyTitle}
          </p>
          <p className="mt-1.5 text-sm studio-ink-subtle max-w-md mx-auto">
            {copy.historyEmptyBody}
          </p>
        </div>
      ) : (
        <div className="studio-surface border studio-border rounded-xl divide-y divide-[var(--studio-border)]">
          {filteredItems.map((item) => {
            const timeLabel = new Date(item.createdAt).toLocaleTimeString(
              uiLang === 'fa' ? 'fa-IR' : 'en-US',
              { hour: '2-digit', minute: '2-digit' }
            );
            return (
              <div
                key={item.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs studio-ink-subtle">
                    <span className="font-semibold studio-ink">
                      {item.voiceLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.toneLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatTime(item.durationSeconds)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatBytes(item.fileSizeBytes)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{timeLabel}</span>
                  </div>
                  <p className="mt-1.5 text-sm studio-ink-muted line-clamp-2 leading-relaxed">
                    {item.textPreview}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onLoadItem(item)}
                    className="h-10 px-3.5 rounded-lg studio-accent-bg text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{copy.historyPlay}</span>
                  </button>

                  <button
                    type="button"
                    disabled={exportingId === item.id}
                    onClick={async () => {
                      setExportingId(item.id);
                      try {
                        await downloadFormattedAudio(
                          item.audioUrl,
                          `avaa-narration-${item.id}`,
                          exportFormat
                        );
                      } finally {
                        setExportingId(null);
                      }
                    }}
                    className="h-10 px-3.5 rounded-lg border studio-border studio-ink-muted hover:opacity-80 disabled:opacity-60 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    {exportingId === item.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {copy.historyDownload} ({exportFormat.toUpperCase()})
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    aria-label={copy.historyDelete}
                    className="h-10 w-10 rounded-lg border studio-border studio-ink-subtle hover:text-red-500 inline-flex items-center justify-center transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
