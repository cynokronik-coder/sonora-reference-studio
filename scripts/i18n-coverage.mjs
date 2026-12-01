import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const roots = ['src/App.tsx', 'src/screens', 'src/ui'];
const sourceFiles = [];

async function collect(entry) {
  const stat = await import('node:fs/promises').then(({ stat }) => stat(entry));
  if (stat.isFile()) {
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

const remaining = [];
let localizedTextNodes = 0;
let localizedTranslationCalls = 0;
let rawTextNodes = 0;
let rawUiAttributes = 0;

for (const file of sourceFiles) {
  const content = await readFile(file, 'utf8');
  localizedTextNodes += [...content.matchAll(/<T\s+message=["'][^"']+["']\s*\/>/g)].length;
  localizedTranslationCalls += [...content.matchAll(/\b(?:t|translate)\(\s*(['"])(.*?)\1\s*\)/g)].length;

  for (const match of content.matchAll(/>([^<>{}]+)</gs)) {
    const value = match[1].replace(/\s+/g, ' ').trim();
    if (!value || !/[A-Za-zÀ-ž\u3040-\u30ff\u3400-\u9fff]/.test(value)) continue;
    rawTextNodes += 1;
    if (remaining.length < 80) remaining.push({ file, kind: 'text', value: value.slice(0, 120) });
  }

  for (const match of content.matchAll(/\b(?:aria-label|title|placeholder|alt|label|description|subtitle|emptyLabel|tooltip)=["']([^"']+)["']/g)) {
    const value = match[1].trim();
    if (!value || !/[A-Za-zÀ-ž\u3040-\u30ff\u3400-\u9fff]/.test(value)) continue;
    rawUiAttributes += 1;
    if (remaining.length < 80) remaining.push({ file, kind: 'attribute', value: value.slice(0, 120) });
  }
}

const localized = localizedTextNodes + localizedTranslationCalls;
const remainingCount = rawTextNodes + rawUiAttributes;
const total = localized + remainingCount;
const percent = total ? Math.round((localized / total) * 1000) / 10 : 0;

console.log(JSON.stringify({
  audit: 'heuristic-static-jsx-ui',
  filesScanned: sourceFiles.length,
  localizedTextNodes,
  localizedTranslationCalls,
  remainingStaticTextNodes: rawTextNodes,
  remainingLiteralUiAttributes: rawUiAttributes,
  localizedOccurrences: localized,
  remainingOccurrences: remainingCount,
  estimatedCoveragePercent: percent,
  remainingExamples: remaining,
}, null, 2));
