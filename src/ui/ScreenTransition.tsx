import { useEffect, useRef, useState, type ReactNode } from 'react';

interface ScreenTransitionProps {
  transitionKey: string;
  children: ReactNode;
  className?: string;
}

type TransitionSnapshot = {
  key: string;
  content: ReactNode;
  phase: 'enter' | 'exit';
};

const EXIT_DURATION_MS = 2000;

/** Keeps the outgoing screen mounted, then fades in the latest destination. */
export function ScreenTransition({ transitionKey, children, className = '' }: ScreenTransitionProps) {
  const latest = useRef({ key: transitionKey, content: children });
  latest.current = { key: transitionKey, content: children };

  const [displayed, setDisplayed] = useState<TransitionSnapshot>(() => ({
    key: transitionKey,
    content: children,
    phase: 'enter',
  }));

  useEffect(() => {
    if (transitionKey === displayed.key) return;

    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    setDisplayed((current) => current.phase === 'exit' ? current : { ...current, phase: 'exit' });

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const timer = window.setTimeout(() => {
      const next = latest.current;
      setDisplayed({ key: next.key, content: next.content, phase: 'enter' });
    }, reducedMotion ? 0 : EXIT_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [transitionKey, displayed.key]);

  useEffect(() => {
    if (transitionKey !== displayed.key || displayed.content === children) return;
    setDisplayed((current) => current.key === transitionKey ? { ...current, content: children } : current);
  }, [transitionKey, displayed.key, displayed.content, children]);

  return (
    <div
      aria-hidden={displayed.phase === 'exit'}
      className={`sonora-transition-surface sonora-transition-${displayed.phase} ${displayed.phase === 'exit' ? 'pointer-events-none' : ''} ${className}`}
    >
      {displayed.content}
    </div>
  );
}
