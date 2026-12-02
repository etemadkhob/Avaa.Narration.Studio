import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Moon, Palette, Sun } from 'lucide-react';
import { STUDIO_THEMES } from '../data/voices.ts';
import type { StudioThemeId, UILanguage } from '../types/narration.ts';

interface ThemeSwitcherProps {
  themeId: StudioThemeId;
  onChangeTheme: (id: StudioThemeId) => void;
  uiLang: UILanguage;
}

export function ThemeSwitcher({
  themeId,
  onChangeTheme,
  uiLang,
}: ThemeSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const activeTheme =
    STUDIO_THEMES.find((t) => t.id === themeId) ?? STUDIO_THEMES[0];

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const ariaLabel =
    uiLang === 'fa'
      ? `تغییر تم (${activeTheme.nameFa})`
      : `Switch theme (${activeTheme.nameEn})`;

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        title={ariaLabel}
        className="h-9 sm:h-10 px-2.5 rounded-lg border studio-border studio-canvas hover:opacity-85 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
      >
        <Palette className="w-4 h-4 studio-ink-muted shrink-0" />
        <span
          className="w-3 h-3 rounded-full border border-black/15 dark:border-white/25 shrink-0"
          style={{
            background: `linear-gradient(135deg, ${activeTheme.canvasSwatch} 50%, ${activeTheme.accentSwatch} 50%)`,
          }}
          aria-hidden="true"
        />
        <ChevronDown
          className={`w-3.5 h-3.5 studio-ink-subtle transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label={uiLang === 'fa' ? 'انتخاب تم استودیو' : 'Studio themes'}
          className="absolute top-full mt-2 end-0 w-52 z-50 rounded-xl studio-surface border studio-border shadow-lg p-1.5 space-y-0.5"
        >
          <div className="px-2.5 py-1.5 text-[11px] font-medium studio-ink-subtle border-b studio-border-subtle mb-1">
            {uiLang === 'fa' ? 'تم ظاهری استودیو' : 'Studio Theme'}
          </div>
          {STUDIO_THEMES.map((theme) => {
            const active = theme.id === themeId;
            return (
              <button
                key={theme.id}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  onChangeTheme(theme.id);
                  setIsOpen(false);
                }}
                className={`w-full px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors ${
                  active
                    ? 'studio-surface-muted studio-ink font-semibold'
                    : 'studio-ink-muted hover:bg-[var(--studio-surface-muted)]/60'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/15 dark:border-white/25 shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${theme.canvasSwatch} 50%, ${theme.accentSwatch} 50%)`,
                    }}
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {uiLang === 'fa' ? theme.nameFa : theme.nameEn}
                  </span>
                </span>

                <span className="flex items-center gap-1.5 shrink-0 studio-ink-subtle">
                  {theme.isDark ? (
                    <Moon className="w-3 h-3" />
                  ) : (
                    <Sun className="w-3 h-3" />
                  )}
                  {active && <Check className="w-3.5 h-3.5 studio-accent-text" />}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
