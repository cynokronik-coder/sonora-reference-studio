import { useEffect, useRef, useState, type ReactNode } from 'react';

interface ScreenTransitionProps {
  transitionKey: string;
  children: ReactNode;
  className?: string;
}

const EXIT_DURATION_MS = 2000;

/** Keeps the outgoing screen mounted, then fades in the latest destination. */
export function ScreenTransition({ transitionKey, children, className = '' }: ScreenTransitionProps) {
  const latest = useRef({ key: transitionKey, content: children });
  const current = useRef({ key: transitionKey, content: children });
  latest.current = { key: transitionKey, content: children };

  const [displayedKey, setDisplayedKey] = useState(transitionKey);
  const [phase, setPhase] = useState<'enter' | 'exit'>('enter');

  // Keep the latest render for the currently displayed route without triggering
  // another render (important for Studio meter and transport updates).
  if (displayedKey === transitionKey) {
    current.current = { key: transitionKey, content: children };
  }

  useEffect(() => {
    if (transitionKey === displayedKey) return;

    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    setPhase('exit');

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const timer = window.setTimeout(() => {
      const next = latest.current;
      current.current = next;
      setDisplayedKey(next.key);
      setPhase('enter');
    }, reducedMotion ? 0 : EXIT_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [transitionKey, displayedKey]);

  const content = displayedKey === transitionKey ? children : current.current.content;

  return (
    <div
      aria-hidden={phase === 'exit'}
      className={`sonora-transition-surface sonora-transition-${phase} ${phase === 'exit' ? 'pointer-events-none' : ''} ${className}`}
    >
      {content}
    </div>
  );
}
