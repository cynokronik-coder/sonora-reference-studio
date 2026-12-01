import { useEffect, useRef, useState, type ReactNode } from 'react';

interface ScreenTransitionProps {
  transitionKey: string;
  children: ReactNode;
  className?: string;
  resetScrollOnChange?: boolean;
}

const EXIT_DURATION_MS = 1300;

/** Keeps the outgoing screen mounted, then fades in the latest destination. */
export function ScreenTransition({ transitionKey, children, className = '', resetScrollOnChange = false }: ScreenTransitionProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const latest = useRef({ key: transitionKey, content: children });
  const current = useRef({ key: transitionKey, content: children });
  const [displayedKey, setDisplayedKey] = useState(transitionKey);
  const [phase, setPhase] = useState<'enter' | 'exit'>('enter');

  // Track current and latest React content without triggering a render. This
  // avoids extra Studio renders when meters or transport state update.
  useEffect(() => {
    const snapshot = { key: transitionKey, content: children };
    latest.current = snapshot;
    if (displayedKey === transitionKey) current.current = snapshot;
  }, [transitionKey, displayedKey, children]);

  useEffect(() => {
    if (transitionKey === displayedKey) {
      setPhase('enter');
      return;
    }

    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    setPhase('exit');

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const timer = window.setTimeout(() => {
      if (resetScrollOnChange && rootRef.current) rootRef.current.scrollTop = 0;
      const next = latest.current;
      current.current = next;
      setDisplayedKey(next.key);
      setPhase('enter');
    }, reducedMotion ? 0 : EXIT_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [transitionKey, displayedKey, resetScrollOnChange]);

  const content = displayedKey === transitionKey ? children : current.current.content;

  return (
    <div
      ref={rootRef}
      aria-hidden={phase === 'exit'}
      className={`sonora-transition-surface sonora-transition-${phase} ${phase === 'exit' ? 'pointer-events-none' : ''} ${className}`}
    >
      {content}
    </div>
  );
}
