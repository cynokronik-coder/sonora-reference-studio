import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { Screen, Mode } from '../state/store';
import { Icon } from './Icon';
import { HelpTip, usePresence } from './Primitives';
import { FullscreenButton } from './FullscreenButton';

interface TopNavigationProps {
  screen: Screen;
  projectName?: string;
  projectOpen: boolean;
  mode: Mode;
  onModeChange: (mode: Mode) => void;
  onNavigate: (screen: Screen) => void;
  onOpenAssistant: () => void;
  onOpenCommandPalette: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenLanding: () => void;
  onStartTour: () => void;
}

const PRIMARY_LINKS: { label: string; screen: Screen; disabledWithoutProject?: boolean }[] = [
  { label: 'Studio', screen: 'studio', disabledWithoutProject: true },
  { label: 'Mastering', screen: 'mastering', disabledWithoutProject: true },
  { label: 'Reference', screen: 'reference', disabledWithoutProject: true },
  { label: 'AI Assistant', screen: 'studio', disabledWithoutProject: true },
];

const SECONDARY_LINKS: { label: string; screen: Screen; disabledWithoutProject?: boolean }[] = [
  { label: 'Dashboard', screen: 'dashboard' },
  { label: 'Projects', screen: 'projects' },
  { label: 'Plans & Add-ons', screen: 'plans' },
  { label: 'Account', screen: 'account' },
  { label: 'Preset Library', screen: 'presets', disabledWithoutProject: true },
  { label: 'Audio Analysis', screen: 'analysis', disabledWithoutProject: true },
  { label: 'Export Center', screen: 'export', disabledWithoutProject: true },
  { label: 'Learn & Help', screen: 'learn' },
  { label: 'Settings', screen: 'settings' },
];

export default function TopNavigation({
  screen,
  projectName,
  projectOpen,
  mode,
  onModeChange,
  onNavigate,
  onOpenAssistant,
  onOpenCommandPalette,
  onUndo,
  onRedo,
  onOpenLanding,
  onStartTour,
}: TopNavigationProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const morePresence = usePresence(moreOpen);
  const moreMenuId = useId();
  const primaryNavRef = useRef<HTMLDivElement | null>(null);
  const moreRef = useRef<HTMLDivElement | null>(null);
  const moreTriggerRef = useRef<HTMLButtonElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const nav = primaryNavRef.current;
    if (!nav) return;

    const selected = nav.querySelector<HTMLButtonElement>('[aria-current="page"]');
    if (!selected) {
      // Secondary destinations live in More; when returning to them, keep
      // the primary navigation's first action visible instead of preserving
      // an old horizontal scroll position from another route.
      nav.scrollLeft = 0;
      return;
    }

    const navBounds = nav.getBoundingClientRect();
    const selectedBounds = selected.getBoundingClientRect();
    if (selectedBounds.left < navBounds.left) {
      nav.scrollLeft -= navBounds.left - selectedBounds.left;
    } else if (selectedBounds.right > navBounds.right) {
      nav.scrollLeft += selectedBounds.right - navBounds.right;
    }
  }, [screen]);

  useLayoutEffect(() => {
    if (!moreOpen) return;
    moreMenuRef.current
      ?.querySelector<HTMLButtonElement>('[role^="menuitem"]:not(:disabled)')
      ?.focus();
  }, [moreOpen]);

  useEffect(() => {
    if (!moreOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (moreRef.current && event.target instanceof Node && !moreRef.current.contains(event.target)) {
        setMoreOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMoreOpen(false);
        moreTriggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [moreOpen]);

  // Studio has its own full-height workspace header and navigation treatment.
  if (screen === 'studio') return null;

  const navigate = (destination: Screen) => {
    onNavigate(destination);
    setMoreOpen(false);
  };

  const openMoreMenu = () => {
    setMoreOpen(true);
  };

  const handleMoreMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(moreMenuRef.current?.querySelectorAll<HTMLButtonElement>('[role^="menuitem"]:not(:disabled)') ?? []);
    if (items.length === 0) return;

    const activeIndex = items.indexOf(document.activeElement as HTMLButtonElement);
    let nextIndex: number | null = null;

    if (event.key === 'ArrowDown') nextIndex = activeIndex < 0 ? 0 : (activeIndex + 1) % items.length;
    else if (event.key === 'ArrowUp') nextIndex = activeIndex < 0 ? items.length - 1 : (activeIndex - 1 + items.length) % items.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = items.length - 1;
    else if (event.key === 'Escape') {
      event.preventDefault();
      setMoreOpen(false);
      moreTriggerRef.current?.focus();
      return;
    } else if (event.key === 'Tab') {
      setMoreOpen(false);
      return;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      items[nextIndex]?.focus();
    }
  };

  return (
    <header className="relative z-30 flex h-[88px] shrink-0 items-center justify-between gap-4 border-b border-white/[.07] bg-[#0D0D1B] px-6 sm:px-8 lg:px-10">
      <div className="flex min-w-0 shrink-0 items-center gap-2.5">
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          aria-label="Sonora home"
          className="group flex items-center gap-2.5 rounded-lg text-left focus-ring"
        >
          <span data-sonora-brand className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#A77AFF]/25 bg-[#8957FF]/15 text-[#C4A2FF]">
            <Icon name="audio-lines" size={24} />
          </span>
          <span className="hidden min-w-0 sm:block">
            <span className="block text-base font-semibold tracking-[-.025em] text-white">Sonora</span>
            <span className="block text-[11px] font-medium text-ink-400">Reference Studio</span>
          </span>
        </button>
      </div>

      <nav aria-label="Primary navigation" className="flex min-w-0 flex-1 items-center gap-1">
        <div
          ref={primaryNavRef}
          data-sonora-toolbar="primary"
          className="sonora-toolbar sonora-primary-nav no-scrollbar flex min-w-0 flex-1 items-center justify-start gap-0.5 overflow-x-auto px-1"
        >
        {PRIMARY_LINKS.map((item, index) => {
          const disabled = Boolean(item.disabledWithoutProject && !projectOpen);
          const selected = item.label !== 'AI Assistant' && item.screen === screen;
          return (
            <button
              key={item.label}
              type="button"
              disabled={disabled}
              title={disabled ? 'Open a project first' : undefined}
              aria-label={disabled ? `${item.label}, open a project first` : undefined}
              onClick={() => { if (item.label === 'AI Assistant') { onOpenAssistant(); setMoreOpen(false); } else navigate(item.screen); }}
              aria-current={selected ? 'page' : undefined}
              className={`relative flex h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-xs font-semibold transition-colors duration-180 disabled:cursor-not-allowed disabled:opacity-35 sm:px-3 sm:text-sm ${
                selected
                  ? 'bg-[#8957FF]/15 text-white'
                  : 'text-ink-400 hover:bg-white/[.04] hover:text-ink-100'
              }`}
            >
              {index === 0 && <Icon name="waveform" size={17} className={selected ? 'text-[#C4A2FF]' : 'text-ink-500'} />}
              {index === 1 && <Icon name="equalizer" size={15} className={selected ? 'text-[#C4A2FF]' : 'text-ink-500'} />}
              {index === 2 && <Icon name="target" size={15} className={selected ? 'text-[#C4A2FF]' : 'text-ink-500'} />}
              {index === 3 && <Icon name="sparkles" size={15} className={selected ? 'text-[#C4A2FF]' : 'text-ink-500'} />}
              <span className="sonora-toolbar-label">{item.label}</span>
              {selected && <span className="absolute inset-x-4 -bottom-[1px] h-[2px] rounded-full bg-[#A77AFF]" />}
            </button>
          );
        })}

        </div>
        <div className="relative shrink-0" ref={moreRef}>
          <button
            ref={moreTriggerRef}
            type="button"
            aria-haspopup="menu"
            aria-expanded={moreOpen}
            aria-controls={moreMenuId}
            onClick={() => { if (moreOpen) setMoreOpen(false); else openMoreMenu(); }}
            className={`flex h-11 items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors sm:px-5 sm:text-sm ${
              moreOpen ? 'bg-white/[.06] text-white' : 'text-ink-400 hover:bg-white/[.04] hover:text-ink-100'
            }`}
          >
            More <Icon name="chevron-down" size={14} />
          </button>
          {morePresence.present && (
            <div id={moreMenuId} ref={moreMenuRef} role="menu" aria-label="More workspace navigation" aria-hidden={!moreOpen} onKeyDown={handleMoreMenuKeyDown} className={`absolute right-0 top-[calc(100%+12px)] z-50 w-72 rounded-2xl border border-white/[.10] bg-[#151426]/95 p-3 shadow-floating backdrop-blur-xl sonora-presence-${morePresence.phase} ${!moreOpen ? 'pointer-events-none' : ''}`}>
              <div className="px-3 pb-2 pt-2.5 text-xs font-medium text-ink-400">Workspace</div>
              {SECONDARY_LINKS.map((item) => {
                const disabled = Boolean(item.disabledWithoutProject && !projectOpen);
                return (
                  <button
                    key={item.screen}
                    type="button"
                    role="menuitem"
                    tabIndex={-1}
                    aria-current={screen === item.screen ? 'page' : undefined}
                    disabled={disabled}
                    title={disabled ? 'Open a project first' : undefined}
                    aria-label={disabled ? `${item.label}, open a project first` : undefined}
                    onClick={() => navigate(item.screen)}
                    className={`flex w-full items-center rounded-xl px-3 py-3 text-left text-xs font-medium transition-colors sm:px-4 sm:text-sm disabled:cursor-not-allowed disabled:opacity-35 ${
                      screen === item.screen ? 'bg-[#8957FF]/15 text-[#C4A2FF]' : 'text-ink-300 hover:bg-white/[.05] hover:text-white'
                    }`}
                  >
                    {item.label}
                    {screen === item.screen && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#A77AFF]" />}
                  </button>
                );
              })}
              <div className="mt-1 border-t border-white/[.07] px-2.5 pb-1 pt-2">
                <div className="mb-2 text-xs font-medium text-ink-400">Interface mode</div>
                <div role="group" aria-label="Interface mode" className="flex rounded-lg border border-white/[.08] bg-black/20 p-1">
                  {(['beginner', 'advanced'] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      role="menuitemradio"
                      aria-checked={mode === option}
                      tabIndex={-1}
                      onClick={() => onModeChange(option)}
                      className={`flex-1 rounded-md px-3 py-2 text-xs capitalize transition-colors ${
                        mode === option ? 'bg-[#8957FF]/20 text-[#C4A2FF]' : 'text-ink-500 hover:text-ink-200'
                      }`}
                    >
                      {option === 'advanced' ? 'Engineer' : option}
                    </button>
                  ))}
                </div>
              </div>
              <button type="button" role="menuitem" onClick={() => { onOpenLanding(); setMoreOpen(false); }} className="flex w-full items-center rounded-lg px-2.5 py-2 text-left text-xs text-ink-400 transition-colors hover:bg-white/[.05] hover:text-ink-100">
                About Sonora
              </button>
              <div className="mt-1 border-t border-white/[.07] pt-1 sm:hidden">
                <button type="button" role="menuitem" onClick={() => { setMoreOpen(false); moreTriggerRef.current?.focus(); onStartTour(); }} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2.5 text-left text-xs font-medium text-[#C4A2FF] transition-colors hover:bg-[#8957FF]/[.08]">
                  <Icon name="sparkles" size={15} /> Start guided tour
                </button>
              </div>
            </div>
          )}
        </div>
      </nav>

      <div className="flex shrink-0 items-center gap-1.5">
        <button type="button" onClick={onOpenCommandPalette} title="Search Sonora (⌘K / Ctrl+K)" aria-label="Search Sonora" className="focus-ring inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-xl border border-white/[.08] bg-white/[.025] px-2.5 text-ink-300 transition-colors hover:border-[#A77AFF]/35 hover:bg-[#8957FF]/[.08] hover:text-[#C4A2FF] sm:px-3">
          <Icon name="search" size={17} />
          <span className="hidden text-xs font-medium 2xl:inline">Search</span>
          <kbd className="hidden rounded border border-white/[.1] px-1.5 py-0.5 font-mono text-[9px] text-ink-500 2xl:inline">⌘K</kbd>
        </button>
        <FullscreenButton className="hidden h-10 w-10 sm:inline-flex" />
        {projectName && (
          <div className="hidden max-w-[170px] items-center gap-2 rounded-lg border border-white/[.07] bg-white/[.025] px-2.5 py-1.5 xl:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#8EDB75]" />
            <span className="truncate text-[10px] text-ink-300" title={projectName}>{projectName}</span>
          </div>
        )}
        <button type="button" onClick={onUndo} title="Undo" aria-label="Undo" className="focus-ring hidden h-10 w-10 items-center justify-center rounded-lg border border-white/[.07] text-ink-400 transition-colors hover:bg-white/[.05] hover:text-ink-100 sm:inline-flex">
          <span className="text-base">↶</span>
        </button>
        <button type="button" onClick={onRedo} title="Redo" aria-label="Redo" className="focus-ring hidden h-10 w-10 items-center justify-center rounded-lg border border-white/[.07] text-ink-400 transition-colors hover:bg-white/[.05] hover:text-ink-100 sm:inline-flex">
          <span className="text-base">↷</span>
        </button>
        <button
          type="button"
          onClick={onStartTour}
          title="Start guided tour"
          aria-label="Start guided tour"
          className="focus-ring hidden h-10 items-center gap-2 rounded-xl border border-[#A77AFF]/25 bg-[#8957FF]/[.08] px-3.5 text-xs font-semibold text-[#C4A2FF] transition-colors hover:border-[#A77AFF]/45 hover:bg-[#8957FF]/15 sm:inline-flex"
        >
          <Icon name="sparkles" size={16} /> <span className="hidden sm:inline">Tour</span>
        </button>
        <HelpTip title="Quick guide" steps={['Import your song to create or open a project.', 'Open Reference Match and add a professional release you like.', 'Generate a chain, then edit or bypass every suggested processor.', 'Use the Mixing Studio timeline to arrange clips and the Mastering workspace to verify the final render.']}>
          <span className="sr-only">Sonora quick guide</span>
          Sonora keeps primary actions visible and advanced controls available when needed.
        </HelpTip>
        <button type="button" onClick={() => navigate('settings')} title="Settings" aria-label="Settings" className={`focus-ring flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
          screen === 'settings' ? 'border-[#A77AFF]/60 bg-[#8957FF]/20 text-[#C4A2FF]' : 'border-white/[.10] bg-[#1D1D30] text-ink-300 hover:border-white/[.2] hover:text-white'
        }`}>
          <Icon name="sliders" size={17} />
        </button>
        <button type="button" onClick={() => navigate('account')} aria-label="Open Sonora account" title="Account" className="focus-ring hidden h-10 w-10 items-center justify-center rounded-full border border-white/[.10] bg-[#171727] text-[11px] font-semibold text-ink-300 transition-colors hover:border-white/[.16] hover:bg-[#252538] hover:text-white sm:flex">S</button>
      </div>
    </header>
  );
}
