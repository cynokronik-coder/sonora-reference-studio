import { Icon } from './Icon';
import { T, useI18n } from '../i18n';

export function SearchButton({ onClick }: { onClick: () => void }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={onClick}
      title={`${t('Search Sonora')} (⌘K / Ctrl+K)`}
      aria-label={t('Search Sonora')}
      className="focus-ring inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-xl border border-white/[.08] bg-white/[.025] px-2.5 text-ink-300 transition-colors hover:border-[#A77AFF]/35 hover:bg-[#8957FF]/[.08] hover:text-[#C4A2FF] sm:px-3"
    >
      <Icon name="search" size={17} />
      <span className="hidden text-xs font-medium 2xl:inline"><T message="Search" /></span>
      <kbd className="hidden rounded border border-white/[.1] px-1.5 py-0.5 font-mono text-[9px] text-ink-500 2xl:inline">⌘K</kbd>
    </button>
  );
}
