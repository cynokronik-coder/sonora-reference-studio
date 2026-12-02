import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';

const roots = ['src/App.tsx', 'src/screens', 'src/ui'];
const sourceFiles = [];
const uiPropertyNames = new Set([
  'aria-label', 'ariaLabel', 'alt', 'description', 'emptyLabel',
  'label', 'placeholder', 'subtitle', 'title', 'tooltip', 'badge',
]);
const translatedProps = {
  Panel: new Set(['title', 'subtitle']),
  Button: new Set(['title']),
  IconButton: new Set(['title']),
  Toggle: new Set(['label', 'description']),
  Select: new Set(['label']),
  NumberField: new Set(['label']),
  ParamSlider: new Set(['label']),
  Modal: new Set(['title']),
  EmptyState: new Set(['title', 'description']),
  InfoRow: new Set(['label']),
  HelpTip: new Set(['title', 'label']),
};
const translatedChildTags = new Set(['Button', 'IconButton', 'Badge', 'HelpTip']);
const locales = ['fr', 'es', 'de', 'it', 'nl', 'ptBR', 'ja', 'zhCN', 'ko'];

async function collect(entry) {
  const info = await stat(entry);
  if (info.isFile()) {
    if (entry.endsWith('.tsx')) sourceFiles.push(entry);
    return;
  }
  for (const item of await readdir(entry, { withFileTypes: true })) {
    const next = path.join(entry, item.name);
    if (item.isDirectory()) await collect(next);
    else if (item.isFile() && item.name.endsWith('.tsx')) sourceFiles.push(next);
  }
}
for (const root of roots) await collect(root);

function unwrap(node) {
  while (node && (
    ts.isParenthesizedExpression(node)
    || ts.isAsExpression(node)
    || ts.isTypeAssertionExpression(node)
    || ts.isSatisfiesExpression(node)
  )) node = node.expression;
  return node;
}
function stringValue(node) {
  const value = unwrap(node);
  return value && (ts.isStringLiteral(value) || ts.isNoSubstitutionTemplateLiteral(value))
    ? value.text
    : null;
}
function propertyName(node) {
  if (ts.isIdentifier(node) || ts.isStringLiteral(node) || ts.isNumericLiteral(node)) return node.text;
  return null;
}
function findVariable(sourceFile, name) {
  let found = null;
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === name) {
      found = unwrap(node.initializer);
    }
    if (!found) ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return found;
}
function readDictionary(sourceFile, name) {
  const object = findVariable(sourceFile, name);
  if (!object || !ts.isObjectLiteralExpression(object)) return new Map();
  const values = new Map();
  for (const property of object.properties) {
    if (!ts.isPropertyAssignment(property)) continue;
    const key = propertyName(property.name);
    const value = stringValue(property.initializer);
    if (key !== null && value !== null) values.set(key, value);
  }
  return values;
}
function isTranslationCall(node) {
  return ts.isCallExpression(node)
    && ts.isIdentifier(node.expression)
    && ['t', 'translate', 'translateText', 'translateMessage'].includes(node.expression.text);
}
function expressionStrings(node) {
  if (!node) return [];
  const value = stringValue(node);
  if (value !== null) return [value];
  if (ts.isTemplateExpression(node)) {
    const parts = [node.head.text, ...node.templateSpans.map((span) => span.literal.text)];
    return [parts.reduce((result, part, index) => result + (index > 0 ? `{${index - 1}}` : '') + part, '')];
  }
  if (ts.isConditionalExpression(node)) {
    return [...expressionStrings(node.whenTrue), ...expressionStrings(node.whenFalse)];
  }
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    return [...expressionStrings(node.left), ...expressionStrings(node.right)];
  }
  return [];
}
function hasLetters(value) {
  return /[A-Za-zÀ-ž]/.test(value);
}
function isVerbatim(node) {
  for (let current = node.parent; current; current = current.parent) {
    if (ts.isJsxElement(current) && ['code', 'pre', 'script', 'style', 'textarea'].includes(jsxTagName(current.openingElement.tagName))) return true;
    if (ts.isJsxSelfClosingElement(current) && ['code', 'pre', 'script', 'style', 'textarea'].includes(jsxTagName(current.tagName))) return true;
  }
  return false;
}

function jsxTagName(node) {
  return node && ts.isIdentifier(node) ? node.text : null;
}
function elementForAttribute(attribute) {
  const attributes = attribute.parent;
  return attributes && attributes.parent;
}
function hasTranslatedChildAncestor(node) {
  for (let current = node.parent; current; current = current.parent) {
    if (ts.isJsxElement(current) && translatedChildTags.has(jsxTagName(current.openingElement.tagName))) return true;
    if (ts.isJsxSelfClosingElement(current) && translatedChildTags.has(jsxTagName(current.tagName))) return true;
  }
  return false;
}
function hasTranslatedCollectionAncestor(node) {
  for (let current = node.parent; current; current = current.parent) {
    if (!ts.isJsxAttribute(current)) continue;
    const element = elementForAttribute(current);
    const tag = element && (ts.isJsxOpeningElement(element) || ts.isJsxSelfClosingElement(element))
      ? jsxTagName(element.tagName)
      : null;
    const attribute = propertyName(current.name);
    if ((tag === 'Tabs' && attribute === 'tabs') || (tag === 'Select' && attribute === 'options')) return true;
  }
  return false;
}

const i18nSource = ts.createSourceFile(
  'src/i18n/index.tsx',
  await readFile('src/i18n/index.tsx', 'utf8'),
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX,
);
const english = readDictionary(i18nSource, 'en');
const staticSource = ts.createSourceFile(
  'src/i18n/static-pages.ts',
  await readFile('src/i18n/static-pages.ts', 'utf8'),
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TS,
);
const staticRowsDeclaration = findVariable(staticSource, 'staticRows');
const staticLocaleColumns = new Map([
  ['fr', 2], ['es', 3], ['de', 4], ['it', 5], ['nl', 6],
  ['ptBR', 7], ['ja', 8], ['zhCN', 9], ['ko', 10],
]);
const combinedDictionaries = new Map(
  locales.map((locale) => [locale, readDictionary(i18nSource, locale)]),
);
let staticCatalogueEntries = 0;
if (staticRowsDeclaration && ts.isArrayLiteralExpression(staticRowsDeclaration)) {
  for (const row of staticRowsDeclaration.elements) {
    if (!ts.isArrayLiteralExpression(row) || row.elements.length < 11) continue;
    const values = row.elements.map(stringValue);
    if (values.some((value) => value === null)) continue;
    const [key, englishValue] = values;
    if (!key || englishValue === null) continue;
    english.set(key, englishValue);
    staticCatalogueEntries += 1;
    for (const [locale, column] of staticLocaleColumns) {
      combinedDictionaries.get(locale)?.set(key, values[column]);
    }
  }
}
const englishKeys = new Set(english.keys());

const remainingExamples = [];
let localizedMessageProps = 0;
let localizedTranslationCalls = 0;
let localizedPrimitiveChildren = 0;
let localizedPrimitiveAttributes = 0;
let localizedPrimitiveProperties = 0;
let rawTextNodes = 0;
let rawUiAttributes = 0;
let dynamicUiAttributes = 0;

for (const file of sourceFiles) {
  const content = await readFile(file, 'utf8');
  const sourceFile = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const visit = (node) => {
    if (ts.isJsxText(node) && !isVerbatim(node)) {
      const value = node.text.replace(/\\s+/g, ' ').trim();
      if (value && hasLetters(value)) {
        if (englishKeys.has(value)) localizedPrimitiveChildren += 1;
        else {
          rawTextNodes += 1;
          if (remainingExamples.length < 100) remainingExamples.push({ file, kind: 'text', value: value.slice(0, 120) });
        }
      }
    }

    if (ts.isJsxExpression(node) && node.expression && !isVerbatim(node)) {
      const values = expressionStrings(node.expression).filter(hasLetters);
      if (values.length) {
        const localizedCount = values.filter((value) => englishKeys.has(value)).length;
        localizedPrimitiveChildren += localizedCount;
        if (localizedCount !== values.length) {
          rawTextNodes += 1;
          if (remainingExamples.length < 100) remainingExamples.push({
            file, kind: 'expression-text', value: values.filter((value) => !englishKeys.has(value)).join(' | ').slice(0, 120),
          });
        }
      }
    }

    if (ts.isJsxAttribute(node)) {
      const name = propertyName(node.name);
      const element = elementForAttribute(node);
      const parentTag = element && (ts.isJsxOpeningElement(element) || ts.isJsxSelfClosingElement(element))
        ? jsxTagName(element.tagName)
        : null;
      const values = node.initializer && ts.isStringLiteral(node.initializer)
        ? [node.initializer.text]
        : node.initializer && ts.isJsxExpression(node.initializer)
          ? (ts.isArrayLiteralExpression(node.initializer.expression)
            ? node.initializer.expression.elements.flatMap((element) => expressionStrings(element))
            : expressionStrings(node.initializer.expression))
          : [];

      if (parentTag === 'T' && name === 'message') localizedMessageProps += 1;
      else if (uiPropertyNames.has(name) || name === 'badge' || ['steps', 'examples', 'tips'].includes(name)) {
        const meaningful = values.filter(hasLetters);
        const localizedCount = meaningful.filter((value) => englishKeys.has(value)).length;
        localizedPrimitiveAttributes += localizedCount;
        if (meaningful.length && localizedCount !== meaningful.length) {
          rawUiAttributes += 1;
          if (remainingExamples.length < 100) remainingExamples.push({
            file, kind: 'attribute', value: meaningful.filter((value) => !englishKeys.has(value)).join(' | ').slice(0, 120),
          });
        } else if (!meaningful.length && node.initializer && ts.isJsxExpression(node.initializer)
          && node.initializer.expression && !isTranslationCall(node.initializer.expression)) {
          dynamicUiAttributes += 1;
        }
      }
    }

    if (ts.isPropertyAssignment(node)) {
      const name = propertyName(node.name);
      if (uiPropertyNames.has(name) || name === 'badge' || ['steps', 'examples', 'tips'].includes(name)) {
        const values = ts.isArrayLiteralExpression(node.initializer)
          ? node.initializer.elements.flatMap((element) => expressionStrings(element))
          : expressionStrings(node.initializer);
        const meaningful = values.filter(hasLetters);
        const localizedCount = meaningful.filter((value) => englishKeys.has(value)).length;
        localizedPrimitiveProperties += localizedCount;
        if (meaningful.length && localizedCount !== meaningful.length) {
          rawUiAttributes += 1;
          if (remainingExamples.length < 100) remainingExamples.push({
            file, kind: 'property', value: meaningful.filter((value) => !englishKeys.has(value)).join(' | ').slice(0, 120),
          });
        }
      }
    }

    if (isTranslationCall(node)) localizedTranslationCalls += 1;
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
}

const dictionaryCoverage = locales.map((locale) => {
  const dictionary = combinedDictionaries.get(locale) ?? new Map();
  const total = english.size;
  const translated = [...english].filter(([key, value]) => dictionary.has(key) && dictionary.get(key) !== value).length;
  const sameAsEnglish = [...english].filter(([key, value]) => dictionary.has(key) && dictionary.get(key) === value).length;
  const missing = [...english.keys()].filter((key) => !dictionary.has(key));
  return {
    locale: locale === 'ptBR' ? 'pt-BR' : locale === 'zhCN' ? 'zh-CN' : locale,
    translated,
    sameAsEnglish,
    missing: missing.length,
    catalogueCoveragePercent: total ? Math.round((translated / total) * 1000) / 10 : 0,
  };
});

const localizedOccurrences = localizedMessageProps + localizedTranslationCalls
  + localizedPrimitiveChildren + localizedPrimitiveAttributes + localizedPrimitiveProperties;
const remainingOccurrences = rawTextNodes + rawUiAttributes;
const totalOccurrences = localizedOccurrences + remainingOccurrences;

console.log(JSON.stringify({
  audit: 'typescript-ast-static-jsx-ui',
  filesScanned: sourceFiles.length,
  staticCatalogueEntries,
  englishCatalogueEntries: english.size,
  localizedMessageProps,
  localizedTranslationCalls,
  localizedPrimitiveChildren,
  localizedPrimitiveAttributes,
  localizedPrimitiveProperties,
  remainingStaticTextNodes: rawTextNodes,
  remainingLiteralUiAttributes: rawUiAttributes,
  dynamicUiAttributesNotClassified: dynamicUiAttributes,
  localizedOccurrences,
  remainingOccurrences,
  estimatedStaticUiCoveragePercent: totalOccurrences
    ? Math.round((localizedOccurrences / totalOccurrences) * 1000) / 10
    : 0,
  dictionaryCoverage,
  coverageNotes: [
    'Static JSX text and UI attributes are counted from the TypeScript AST.',
    'Visible JSX text and user-facing attributes are counted as localized when the Vite static-UI transform resolves an exact legacy or static-page catalogue key at render time.',
    'Dynamic API errors, server responses, processor metadata and runtime-generated strings are not included in the static UI percentage.',
    'The dictionary percentage measures translated catalogue values; identical English brand/product terms remain counted as untranslated.',
    'Machine-drafted translations have not received native-speaker review.',
  ],
  remainingExamples,
}, null, 2));
