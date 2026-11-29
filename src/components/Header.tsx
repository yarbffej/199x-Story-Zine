import React, { useState, useRef, useEffect } from 'react';
import { Radio, Palette, ChevronDown, Check, Clapperboard, BookOpen } from 'lucide-react';
import { STUDIO_UI_THEMES, StudioUiTheme, UiThemeId } from '../data/uiThemes';
import { ZINE_PALETTES, ZinePaletteId } from '../data/zinePalettes';
import { playZineBlip } from '../utils/audio';

export type WorkspaceMode = 'studio' | 'zine';

interface HeaderProps {
  crtEnabled?: boolean;
  onToggleCrt?: () => void;
  soundMuted?: boolean;
  onToggleSound?: () => void;
  encounterCount?: number;
  criticalCount?: number;
  isGenerating?: boolean;
  uiTheme?: StudioUiTheme;
  onSelectUiTheme?: (themeId: UiThemeId) => void;
  zinePaletteId?: ZinePaletteId;
  zinePaletteCustomized?: boolean;
  onSelectZinePalette?: (paletteId: ZinePaletteId) => void;
  onResetZinePalette?: () => void;
  workspaceMode?: WorkspaceMode;
  isShelfOpen?: boolean;
  onSelectWorkspaceMode?: (mode: WorkspaceMode) => void;
}

export const Header: React.FC<HeaderProps> = ({
  uiTheme = STUDIO_UI_THEMES[0],
  onSelectUiTheme,
  zinePaletteId,
  zinePaletteCustomized = false,
  onSelectZinePalette,
  onResetZinePalette,
  workspaceMode = 'studio',
  isShelfOpen = false,
  onSelectWorkspaceMode,
}) => {
  const [vibeOpen, setVibeOpen] = useState(false);
  const vibeContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!vibeOpen) return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (
        vibeContainerRef.current &&
        !vibeContainerRef.current.contains(e.target as Node)
      ) {
        setVibeOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setVibeOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [vibeOpen]);

  const activeStudioMode = !isShelfOpen && workspaceMode === 'studio';
  const activeZineMode = !isShelfOpen && workspaceMode === 'zine';

  return (
    <header
      id="app-header"
      style={{
        backgroundColor: uiTheme.headerBg,
        color: uiTheme.headerInk,
        borderColor: uiTheme.headerBorder,
      }}
      className="border-b-[2.5px] backdrop-blur-md sticky top-0 z-[70] transition-colors duration-300"
    >
      <div className="w-full px-3 sm:px-6 lg:px-8 xl:px-10 py-2 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        {/* Brand Identity */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            style={{
              backgroundColor: uiTheme.logoBg,
              color: uiTheme.logoText,
              borderColor: uiTheme.borderColor,
            }}
            className="relative flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl border-2 shadow-sm shrink-0"
          >
            <Radio className="w-4 h-4 animate-pulse" />
            <span className="absolute -top-1 -right-1 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
            </span>
          </div>

          <div className="min-w-0">
            <div className="hidden sm:flex items-center gap-1.5">
              <span
                style={{
                  backgroundColor: uiTheme.surfaceElevated,
                  color: uiTheme.headerSub,
                  borderColor: uiTheme.borderColor,
                }}
                className="font-mono-zine text-[9px] font-bold px-1.5 py-0.25 rounded border uppercase tracking-wider"
              >
                199X SUBURBAN • SERIES 2
              </span>
            </div>
            <h1 className="font-display text-sm sm:text-lg font-bold tracking-wide uppercase flex items-center gap-1.5 truncate">
              <span className="truncate">199X STORY ZINE</span>
              <span
                style={{ color: uiTheme.headerSub }}
                className="font-bold hidden xs:inline sm:inline"
              >
                ENGINE
              </span>
            </h1>
          </div>
        </div>

        {/* Center: Prominent Studio Mode vs. Zine Mode Toggle */}
        {onSelectWorkspaceMode && (
          <div
            role="tablist"
            aria-label="Workspace mode"
            style={{
              backgroundColor: uiTheme.surfaceBg,
              borderColor: uiTheme.borderColor,
            }}
            className="order-3 sm:order-2 w-full sm:w-auto flex items-center p-1 rounded-xl border-2 gap-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeStudioMode}
              id="mode-toggle-studio"
              onClick={() => {
                playZineBlip(860);
                onSelectWorkspaceMode('studio');
              }}
              style={{
                backgroundColor: activeStudioMode
                  ? uiTheme.accent1
                  : 'transparent',
                color: activeStudioMode ? uiTheme.accent1Ink : uiTheme.ink,
                borderColor: activeStudioMode
                  ? uiTheme.borderColor
                  : 'transparent',
                boxShadow: activeStudioMode
                  ? `2px 2px 0px ${uiTheme.borderColor}`
                  : undefined,
              }}
              className={`flex-1 sm:flex-initial px-3 sm:px-4 py-1.5 rounded-lg border-2 font-display text-xs sm:text-sm font-bold uppercase tracking-wide flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                activeStudioMode ? '' : 'opacity-75 hover:opacity-100'
              }`}
            >
              <Clapperboard className="w-3.5 h-3.5 shrink-0" />
              <span>🎬 Studio Mode</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeZineMode}
              id="mode-toggle-zine"
              onClick={() => {
                playZineBlip(920);
                onSelectWorkspaceMode('zine');
              }}
              style={{
                backgroundColor: activeZineMode
                  ? uiTheme.accent2
                  : 'transparent',
                color: activeZineMode ? uiTheme.accent2Ink : uiTheme.ink,
                borderColor: activeZineMode
                  ? uiTheme.borderColor
                  : 'transparent',
                boxShadow: activeZineMode
                  ? `2px 2px 0px ${uiTheme.borderColor}`
                  : undefined,
              }}
              className={`flex-1 sm:flex-initial px-3 sm:px-4 py-1.5 rounded-lg border-2 font-display text-xs sm:text-sm font-bold uppercase tracking-wide flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                activeZineMode ? '' : 'opacity-75 hover:opacity-100'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>📖 Zine Mode</span>
            </button>
          </div>
        )}

        {/* Right: Global Anchored 🎨 Vibe Popover */}
        {onSelectUiTheme && (
          <div ref={vibeContainerRef} className="relative order-2 sm:order-3 shrink-0">
            <button
              type="button"
              id="header-vibe-trigger"
              aria-expanded={vibeOpen}
              aria-haspopup="dialog"
              onClick={() => {
                playZineBlip(840);
                setVibeOpen((prev) => !prev);
              }}
              style={{
                backgroundColor: vibeOpen ? uiTheme.accent1 : uiTheme.surfaceBg,
                color: vibeOpen ? uiTheme.accent1Ink : uiTheme.ink,
                borderColor: uiTheme.borderColor,
                boxShadow: `3px 3px 0px ${uiTheme.borderColor}`,
              }}
              className="px-3 py-1.5 rounded-xl border-2 font-display text-xs font-bold uppercase tracking-wide flex items-center gap-1.5 transition-all cursor-pointer hover:-translate-y-0.5 whitespace-nowrap"
              title="Switch global studio backdrop & zine page accent vibe"
            >
              <Palette className="w-3.5 h-3.5 shrink-0" />
              <span>🎨 Vibe</span>
              <span className="hidden md:inline opacity-80 font-mono-zine text-[10px]">
                ({uiTheme.emoji} {uiTheme.shortLabel})
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  vibeOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {vibeOpen && (
              <div
                role="dialog"
                aria-label="Theme and Zine Vibe Selector"
                style={{
                  backgroundColor: uiTheme.surfaceBg,
                  color: uiTheme.ink,
                  borderColor: uiTheme.borderColor,
                  boxShadow: `6px 6px 0px ${uiTheme.borderColor}`,
                }}
                className="absolute right-0 top-full mt-2 z-[80] w-[min(368px,calc(100vw-1.5rem))] max-h-[min(78vh,560px)] overflow-y-auto rounded-2xl border-[2.5px] p-3.5 space-y-4"
              >
                {/* Section 1: 9 Global Studio Backdrops */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5" />
                      Studio Backdrop (9 Themes)
                    </span>
                    <span
                      style={{ color: uiTheme.mutedInk }}
                      className="font-mono-zine text-[10px] font-bold uppercase"
                    >
                      {uiTheme.emoji} {uiTheme.shortLabel}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {STUDIO_UI_THEMES.map((th) => {
                      const active = th.id === uiTheme.id;
                      return (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => {
                            playZineBlip(830);
                            onSelectUiTheme(th.id);
                          }}
                          title={`${th.name} — ${th.tagline}`}
                          style={{
                            backgroundColor: active
                              ? th.accent1
                              : uiTheme.surfaceElevated,
                            color: active ? th.accent1Ink : uiTheme.ink,
                            borderColor: uiTheme.borderColor,
                            boxShadow: active
                              ? `2px 2px 0px ${uiTheme.borderColor}`
                              : undefined,
                          }}
                          className={`px-2 py-1.5 rounded-xl border-2 text-[11px] font-mono-zine font-bold transition-all cursor-pointer flex items-center justify-center gap-1 min-w-0 ${
                            active
                              ? '-translate-y-0.5'
                              : 'opacity-85 hover:opacity-100'
                          }`}
                        >
                          <span className="shrink-0">{th.emoji}</span>
                          <span className="truncate">{th.shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Section 2: 8 Zine Page Accent Palettes (formerly secondary ZINE VIBE bar) */}
                {onSelectZinePalette && (
                  <div
                    style={{ borderColor: uiTheme.borderColor }}
                    className="pt-3 border-t-2 border-dashed space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold uppercase tracking-wider">
                        ✨ Zine Accent Vibe
                      </span>
                      {zinePaletteCustomized && onResetZinePalette && uiTheme.isDark && (
                        <button
                          type="button"
                          onClick={() => {
                            playZineBlip(760);
                            onResetZinePalette();
                          }}
                          style={{ color: uiTheme.mutedInk }}
                          className="font-mono-zine text-[10px] font-bold underline cursor-pointer hover:opacity-100"
                        >
                          Match Backdrop
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {ZINE_PALETTES.map((zp) => {
                        const active =
                          zp.finishId === zinePaletteId &&
                          (!uiTheme.isDark || zinePaletteCustomized);
                        return (
                          <button
                            key={zp.finishId}
                            type="button"
                            onClick={() => {
                              playZineBlip(870);
                              onSelectZinePalette(zp.finishId);
                            }}
                            style={{
                              backgroundColor: active
                                ? zp.heroYellow
                                : uiTheme.surfaceElevated,
                              color: active ? '#121212' : uiTheme.ink,
                              borderColor: uiTheme.borderColor,
                              boxShadow: active
                                ? `2px 2px 0px ${uiTheme.borderColor}`
                                : undefined,
                            }}
                            className={`px-2.5 py-1.5 rounded-xl border-2 text-[11px] font-bold transition-all cursor-pointer flex items-center justify-between gap-1.5 min-w-0 ${
                              active
                                ? '-translate-y-0.5'
                                : 'opacity-85 hover:opacity-100'
                            }`}
                          >
                            <span className="flex items-center gap-1.5 min-w-0">
                              <span className="shrink-0">{zp.emoji}</span>
                              <span className="truncate">{zp.name}</span>
                            </span>
                            <span className="flex items-center gap-0.5 shrink-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-black/60"
                                style={{ backgroundColor: zp.heroYellow }}
                              />
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-black/60"
                                style={{ backgroundColor: zp.popPink }}
                              />
                              {active && <Check className="w-3 h-3 ml-0.5" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
