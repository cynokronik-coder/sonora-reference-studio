import { useEffect, useState } from 'react';
import { Icon } from './Icon';

interface FullscreenButtonProps { className?: string; }

/** Toggle the browser's native full-screen mode for the Sonora workspace. */
export function FullscreenButton({ className = '' }: FullscreenButtonProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  useEffect(() => {
    const sync = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', sync);
    sync();
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  const toggle = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    } catch { /* The browser may reject fullscreen requests when disabled by policy. */ }
  };
  const label = isFullscreen ? 'Exit full screen' : 'Enter full screen';
  return <button type="button" onClick={() => void toggle()} aria-label={label} title={label} className={'focus-ring inline-flex shrink-0 items-center justify-center rounded-xl border border-white/[.08] bg-white/[.025] text-ink-300 transition-colors hover:border-[#A77AFF]/35 hover:bg-[#8957FF]/[.08] hover:text-[#C4A2FF] ' + className}><Icon name={isFullscreen ? 'minimize' : 'expand'} size={17} /></button>;
}