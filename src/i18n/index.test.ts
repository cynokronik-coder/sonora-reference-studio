import { describe, expect, it } from 'vitest';
import {
  detectLanguage,
  formatCountForLocale,
  formatCurrencyForLocale,
  formatDateForLocale,
  formatNumberForLocale,
  getTranslationCoverage,
  SUPPORTED_LANGUAGES,
  translateMessage,
  translateText,
} from './index';

describe('Sonora locale catalogue', () => {
  it('exposes every requested language with English as the default', () => {
    expect(SUPPORTED_LANGUAGES.map((language) => language.code)).toEqual([
      'en', 'fr', 'es', 'de', 'it', 'nl', 'pt-BR', 'ja', 'zh-CN', 'ko',
    ]);
  });

  it('detects the first supported browser preference and normalizes regional variants', () => {
    expect(detectLanguage(['fr-CA', 'en-US'])).toBe('fr');
    expect(detectLanguage(['nl-BE'])).toBe('nl');
    expect(detectLanguage(['pt-PT'])).toBe('pt-BR');
    expect(detectLanguage(['zh-Hans-CN', 'en-US'])).toBe('zh-CN');
    expect(detectLanguage(['ja-JP'])).toBe('ja');
    expect(detectLanguage(['ko-KR'])).toBe('ko');
    expect(detectLanguage(['xx-YY'])).toBe('en');
    expect(detectLanguage([])).toBe('en');
  });

  it('translates catalogue entries and safely preserves unknown dynamic text', () => {
    expect(translateMessage('fr', 'Settings')).toBe('Paramètres');
    expect(translateText('ja', 'Search')).toBe('検索');
    expect(translateText('fr', 'A provider error that is not in the catalogue')).toBe(
      'A provider error that is not in the catalogue',
    );
  });

  it('keeps every requested locale above 90% translated catalogue coverage', () => {
    for (const language of SUPPORTED_LANGUAGES.filter((item) => item.code !== 'en')) {
      const coverage = getTranslationCoverage(language.code);
      expect(coverage.missing ?? 0).toBe(0);
      expect(coverage.percent).toBeGreaterThan(90);
    }
  });

  it('reports the actual non-English catalogue coverage without counting English as translated', () => {
    const english = getTranslationCoverage('en');
    const french = getTranslationCoverage('fr');
    expect(english.translated).toBe(0);
    expect(english.percent).toBe(0);
    expect(french.total).toBeGreaterThan(150);
    expect(french.translated).toBeGreaterThan(0);
    expect(french.percent).toBeGreaterThan(0);
  });
});

describe('locale-aware formatting', () => {
  it('formats numbers and currencies with the selected locale', () => {
    expect(formatNumberForLocale(1234.5, 'de-DE')).toBe('1.234,5');
    const currency = formatCurrencyForLocale(12.9, 'fr-FR', 'EUR');
    expect(currency).toContain('12,90');
    expect(currency).toContain('€');
  });

  it('formats dates and pluralized counts with Intl', () => {
    expect(formatDateForLocale(new Date('2026-12-01T12:00:00Z'), 'ja-JP')).toContain('2026');
    expect(formatCountForLocale(1, 'piste', 'pistes', 'fr-FR')).toBe('1 piste');
    expect(formatCountForLocale(2, 'track', 'tracks', 'en-US')).toBe('2 tracks');
  });
});
