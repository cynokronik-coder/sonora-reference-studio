import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';

const roots = ['src/App.tsx', 'src/screens', 'src/ui'];
const userFacingAttributes = new Set([
  'aria-label', 'ariaLabel', 'alt', 'description', 'emptyLabel', 'label', 'badge',
  'placeholder', 'subtitle', 'title', 'tooltip',
]);
const arrayTextAttributes = new Set(['steps', 'examples', 'tips']);
const verbatimTags = new Set(['code', 'pre', 'script', 'style', 'textarea']);
const englishSource = await readFile('src/i18n/index.tsx', 'utf8');
const englishAst = ts.createSourceFile('src/i18n/index.tsx', englishSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const englishKeys = new Set();

function propertyName(node) {
  return ts.isIdentifier(node) || ts.isStringLiteral(node) ? node.text : null;
}

function unwrap(node) {
  while (node && (
    ts.isParenthesizedExpression(node)
    || ts.isAsExpression(node)
    || ts.isTypeAssertionExpression(node)
    || ts.isSatisfiesExpression(node)
  )) node = node.expression;
  return node;
}

function readEnglishCatalogue() {
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === 'en') {
      const object = unwrap(node.initializer);
      if (object && ts.isObjectLiteralExpression(object)) {
        for (const property of object.properties) {
          if (ts.isPropertyAssignment(property)) {
            const key = propertyName(property.name);
            if (key !== null) englishKeys.add(key);
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(englishAst);
}
readEnglishCatalogue();

const staticSourceText = await readFile('src/i18n/static-pages.ts', 'utf8');
const staticAst = ts.createSourceFile('src/i18n/static-pages.ts', staticSourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const staticRowsDeclaration = (() => {
  let found = null;
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === 'staticRows') {
      found = unwrap(node.initializer);
    }
    if (!found) ts.forEachChild(node, visit);
  };
  visit(staticAst);
  return found;
})();
if (staticRowsDeclaration && ts.isArrayLiteralExpression(staticRowsDeclaration)) {
  for (const row of staticRowsDeclaration.elements) {
    if (!ts.isArrayLiteralExpression(row) || !row.elements.length) continue;
    const key = row.elements[0];
    if (ts.isStringLiteral(key) || ts.isNoSubstitutionTemplateLiteral(key)) englishKeys.add(key.text);
  }
}

const invariantExactStrings = new Set([
  '.env.example',
  '.env.local',
  '⌘K',
  'ESC',
  'OPENAI_API_KEY',
  'npm run dev',
  'v0.1',
  'AIFF (PCM)',
  'MP3 320 kbps',
  'WAV (PCM / float)',
  '{0} (⌘K / Ctrl+K)',
  'Sonora AI',
  'Supabase Auth',
  'you@example.com',
]);

const invariantUnits = new Set([
  'api', 'bpm', 'cpu', 'db', 'dbfs', 'dbtp', 'eq', 'fft', 'fx', 'hz',
  'id', 'khz', 'kbps', 'lu', 'lufs', 'mb', 'mhz', 'min', 'mp3', 'ms',
  'pcm', 'ram', 's', 'sec', 'side', 'vst', 'vsti', 'wav', 'xml', 'url',
  'utf', 'bit', 'aiff', 'float',
]);

function isInvariantUnitLabel(value) {
  if (invariantExactStrings.has(value)) return true;
  if (/^[.]env(?:[.][a-z0-9_-]+)?$/i.test(value)) return true;
  if (/^npm run [a-z0-9:_-]+$/i.test(value)) return true;
  if (/^v?[0-9]+(?:[.][0-9]+)+$/i.test(value)) return true;
  if (/^[{]0[}][ ]*[(]⌘K [/] Ctrl[+]K[)]$/.test(value)) return true;

  const words = value
    .replace(/[{}][0-9]+[{}]/g, ' ')
    .match(/[A-Za-zÀ-ž]+/g) ?? [];
  if (!words.length) return true;
  if (words.length === 1 && words[0].length === 1) return true;
  return words.every((word) => invariantUnits.has(word.toLowerCase()));
}
function decodeJsxText(value) {
  return value
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

const found = new Map();
const scannedFiles = [];
let invariantOccurrences = 0;

function add(value, file, node, kind) {
  const normalized = value.replace(/\s+/g, ' ').trim();
  if (!normalized || !/[A-Za-zÀ-ž\u3040-\u30ff\u3400-\u9fff]/.test(normalized)) return;
  if (englishKeys.has(normalized)) return;
  if (isInvariantUnitLabel(normalized)) {
    invariantOccurrences += 1;
    return;
  }
  const position = node.getStart ? node.getStart() : 0;
  const line = node.getSourceFile ? node.getSourceFile().getLineAndCharacterOfPosition(position).line + 1 : null;
  const record = found.get(normalized) ?? { key: normalized, occurrences: 0, sources: [] };
  record.occurrences += 1;
  if (record.sources.length < 8 && !record.sources.some((source) => source.file === file && source.line === line)) {
    record.sources.push({ file, line, kind });
  }
  found.set(normalized, record);
}

function isTranslationCall(node) {
  return ts.isCallExpression(node)
    && ts.isIdentifier(node.expression)
    && ['t', 'translate', 'translateText', 'translateMessage'].includes(node.expression.text);
}

function templateKey(node) {
  const parts = [node.head.text, ...node.templateSpans.map((span) => span.literal.text)];
  return parts.reduce((result, part, index) => result + (index > 0 ? `{${index - 1}}` : '') + part, '');
}

function extractStaticStrings(expression, addValue, sourceFile) {
  if (!expression) return;
  while (ts.isParenthesizedExpression(expression)
      || ts.isAsExpression(expression)
      || ts.isTypeAssertionExpression(expression)
      || ts.isSatisfiesExpression(expression)) {
    expression = expression.expression;
  }

  if (ts.isStringLiteral(expression) || ts.isNoSubstitutionTemplateLiteral(expression)) {
    addValue(expression.text, expression);
    return;
  }
  if (ts.isTemplateExpression(expression)) {
    addValue(templateKey(expression), expression);
    return;
  }
  if (ts.isConditionalExpression(expression)) {
    extractStaticStrings(expression.whenTrue, addValue, sourceFile);
    extractStaticStrings(expression.whenFalse, addValue, sourceFile);
    return;
  }
  if (ts.isBinaryExpression(expression) && expression.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    extractStaticStrings(expression.left, addValue, sourceFile);
    extractStaticStrings(expression.right, addValue, sourceFile);
    return;
  }
  if (ts.isArrayLiteralExpression(expression)) {
    for (const element of expression.elements) {
      if (!ts.isSpreadElement(element)) extractStaticStrings(element, addValue, sourceFile);
    }
    return;
  }
  if (isTranslationCall(expression)) return;
}

async function collect(entry) {
  try {
    const info = await (await import('node:fs/promises')).stat(entry);
    if (info.isFile()) {
      if (entry.endsWith('.tsx')) scannedFiles.push(entry);
      return;
    }
  } catch {
    return;
  }
  for (const item of await readdir(entry, { withFileTypes: true })) {
    const next = path.join(entry, item.name);
    if (item.isDirectory()) await collect(next);
    else if (item.isFile() && item.name.endsWith('.tsx')) scannedFiles.push(next);
  }
}
for (const root of roots) await collect(root);

function jsxTagName(node) {
  return node && ts.isIdentifier(node) ? node.text : null;
}

function isInsideVerbatimTag(node) {
  for (let current = node.parent; current; current = current.parent) {
    if (ts.isJsxElement(current) && verbatimTags.has(jsxTagName(current.openingElement.tagName) ?? '')) return true;
    if (ts.isJsxSelfClosingElement(current) && verbatimTags.has(jsxTagName(current.tagName) ?? '')) return true;
  }
  return false;
}

for (const file of scannedFiles) {
  const content = await readFile(file, 'utf8');
  const source = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const addValue = (value, node, kind) => add(value, file, node, kind);

  const visit = (node) => {
    if (ts.isJsxText(node) && !isInsideVerbatimTag(node)) {
      const value = decodeJsxText(node.text.replace(/\s+/g, ' ').trim());
      if (value) addValue(value, node, 'jsx-text');
    }

    if (ts.isJsxExpression(node) && node.expression && !isInsideVerbatimTag(node)) {
      const parent = node.parent;
      const isVisibleChild = ts.isJsxElement(parent) || ts.isJsxFragment(parent);
      const isVisibleAttribute = ts.isJsxAttribute(parent)
        && (userFacingAttributes.has(propertyName(parent.name)) || arrayTextAttributes.has(propertyName(parent.name)));
      if (isVisibleChild || isVisibleAttribute) {
        extractStaticStrings(node.expression, (value, origin) => addValue(value, origin ?? node, 'jsx-expression'), source);
      }
    }

    if (ts.isJsxAttribute(node)) {
      const attribute = propertyName(node.name);
      const initializer = node.initializer;
      if (userFacingAttributes.has(attribute) && initializer) {
        if (ts.isStringLiteral(initializer)) addValue(initializer.text, initializer, `attribute:${attribute}`);
        else if (ts.isJsxExpression(initializer) && initializer.expression) {
          extractStaticStrings(initializer.expression, (value, origin) => addValue(value, origin ?? initializer, `attribute:${attribute}`), source);
        }
      } else if (arrayTextAttributes.has(attribute)
          && initializer && ts.isJsxExpression(initializer) && initializer.expression) {
        extractStaticStrings(initializer.expression, (value, origin) => addValue(value, origin ?? initializer, `array:${attribute}`), source);
      }
    }

    if (ts.isPropertyAssignment(node)) {
      const name = propertyName(node.name);
      if (userFacingAttributes.has(name)) {
        const value = node.initializer;
        if (ts.isStringLiteral(value) || ts.isNoSubstitutionTemplateLiteral(value)) {
          addValue(value.text, value, `property:${name}`);
        } else if (ts.isTemplateExpression(value)) {
          addValue(templateKey(value), value, `property:${name}`);
        }
      }
      if (arrayTextAttributes.has(name) && ts.isArrayLiteralExpression(node.initializer)) {
        extractStaticStrings(node.initializer, (value, origin) => addValue(value, origin ?? node, `array-property:${name}`), source);
      }
    }

    ts.forEachChild(node, visit);
  };
  visit(source);
}

const missingStrings = [...found.values()].sort((a, b) => a.key.localeCompare(b.key));
const limitArg = process.argv.find((argument) => argument.startsWith('--limit='));
const limit = limitArg ? Math.max(0, Number(limitArg.slice('--limit='.length)) || 0) : missingStrings.length;
console.log(JSON.stringify({
  audit: 'sonora-static-ui-missing-catalogue-keys',
  filesScanned: scannedFiles.length,
  existingCatalogueKeys: englishKeys.size,
  intentionallyInvariantOccurrences: invariantOccurrences,
  missingUniqueKeys: missingStrings.length,
  missingOccurrences: missingStrings.reduce((total, item) => total + item.occurrences, 0),
  truncated: limit < missingStrings.length,
  missingStrings: missingStrings.slice(0, limit),
}, null, 2));

if (missingStrings.length > 0) {
  console.error(
    `Static UI localization audit failed: ${missingStrings.length} untranslated key(s) across ${missingStrings.reduce((total, item) => total + item.occurrences, 0)} occurrence(s).`,
  );
  process.exitCode = 1;
}
