/**
 * Additional exact-string translations for static Sonora UI copy.
 *
 * The main i18n catalogue remains the typed dictionary for curated messages.
 * This companion catalogue stores strings extracted from static JSX and from
 * reusable audio UI metadata so every visible page can be localized completely.
 */
export type StaticLanguage = 'en' | 'fr' | 'es' | 'de' | 'it' | 'nl' | 'ptBR' | 'ja' | 'zhCN' | 'ko';

type StaticRow = readonly [
  key: string,
  en: string,
  fr: string,
  es: string,
  de: string,
  it: string,
  nl: string,
  ptBR: string,
  ja: string,
  zhCN: string,
  ko: string,
];

const staticRows: StaticRow[] = [];

function buildLocale(index: number): Record<string, string> {
  return Object.fromEntries(staticRows.map((row) => [row[0], row[index]]));
}

export const staticLocaleTranslations: Record<StaticLanguage, Record<string, string>> = {
  en: buildLocale(1),
  fr: buildLocale(2),
  es: buildLocale(3),
  de: buildLocale(4),
  it: buildLocale(5),
  nl: buildLocale(6),
  ptBR: buildLocale(7),
  ja: buildLocale(8),
  zhCN: buildLocale(9),
  ko: buildLocale(10),
};
