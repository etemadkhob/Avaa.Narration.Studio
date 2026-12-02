import type { CopyStrings } from '../data/i18n.ts';
import type { StudioThemeId, UILanguage } from '../types/narration.ts';
import { ThemeSwitcher } from './ThemeSwitcher.tsx';

export type ActiveTab = 'studio' | 'voices' | 'video' | 'history';

interface HeaderProps {
  copy: CopyStrings;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onNewScript: () => void;
  historyCount: number;
  themeId: StudioThemeId;
  onChangeTheme: (id: StudioThemeId) => void;
  uiLang: UILanguage;
}

export function Header({
  copy,
  activeTab,
  onSelectTab,
  onNewScript,
  historyCount,
  themeId,
  onChangeTheme,
  uiLang,
}: HeaderProps) {
  return (
    <header className="border-b studio-surface studio-border relative z-30">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('studio')}
          className="text-lg font-bold tracking-tight studio-ink whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-600 rounded"
        >
          {copy.brand}
        </button>

        {/* Zone 2: 4 Clean Single-Line Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <button
            type="button"
            onClick={() => onSelectTab('studio')}
            className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 ${
              activeTab === 'studio'
                ? 'border-[var(--studio-accent)] studio-ink font-semibold'
                : 'border-transparent studio-ink-subtle hover:opacity-80'
            }`}
          >
            {copy.navStudio}
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('voices')}
            className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 ${
              activeTab === 'voices'
                ? 'border-[var(--studio-accent)] studio-ink font-semibold'
                : 'border-transparent studio-ink-subtle hover:opacity-80'
            }`}
          >
            {copy.navVoices}
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('video')}
            className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 ${
              activeTab === 'video'
                ? 'border-[var(--studio-accent)] studio-ink font-semibold'
                : 'border-transparent studio-ink-subtle hover:opacity-80'
            }`}
          >
            {copy.navVideoAudio}
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('history')}
            className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 ${
              activeTab === 'history'
                ? 'border-[var(--studio-accent)] studio-ink font-semibold'
                : 'border-transparent studio-ink-subtle hover:opacity-80'
            }`}
          >
            <span>{copy.navHistory}</span>
            {historyCount > 0 && (
              <span className="ms-1.5 text-xs font-mono tabular-nums studio-ink-subtle">
                ({historyCount})
              </span>
            )}
          </button>
        </nav>

        {/* Zone 3: Theme Icon Dropdown + Primary Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <ThemeSwitcher
            themeId={themeId}
            onChangeTheme={onChangeTheme}
            uiLang={uiLang}
          />
          <button
            type="button"
            onClick={onNewScript}
            className="h-9 sm:h-10 px-4 text-xs sm:text-sm font-medium rounded-lg studio-accent-bg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            {copy.newProject}
          </button>
        </div>
      </div>

      {/* Mobile Nav Row */}
      <nav className="md:hidden flex items-center gap-4 px-4 pb-2.5 overflow-x-auto text-xs font-medium border-t studio-border-subtle pt-2">
        <button
          type="button"
          onClick={() => onSelectTab('studio')}
          className={`px-2 py-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'studio'
              ? 'studio-accent-text font-semibold'
              : 'studio-ink-subtle'
          }`}
        >
          {copy.navStudio}
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('voices')}
          className={`px-2 py-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'voices'
              ? 'studio-accent-text font-semibold'
              : 'studio-ink-subtle'
          }`}
        >
          {copy.navVoices}
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('video')}
          className={`px-2 py-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'video'
              ? 'studio-accent-text font-semibold'
              : 'studio-ink-subtle'
          }`}
        >
          {copy.navVideoAudio}
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('history')}
          className={`px-2 py-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'history'
              ? 'studio-accent-text font-semibold'
              : 'studio-ink-subtle'
          }`}
        >
          {copy.navHistory}
          {historyCount > 0 ? ` (${historyCount})` : ''}
        </button>
      </nav>
    </header>
  );
}
