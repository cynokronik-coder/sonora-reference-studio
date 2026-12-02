import ts from 'typescript';
import type { Plugin } from 'vite';

const TEXT_ATTRIBUTES = new Set([
  'aria-label', 'alt', 'description', 'emptyLabel', 'label',
  'placeholder', 'subtitle', 'title', 'tooltip', 'badge',
]);
const ARRAY_TEXT_ATTRIBUTES = new Set(['steps', 'examples', 'tips']);
const VERBATIM_TAGS = new Set(['code', 'pre', 'script', 'style', 'textarea']);
const LETTERS = /[A-Za-zÀ-ž\u3040-\u30ff\u3400-\u9fff]/;

type Edit = { start: number; end: number; text: string };

function getStaticValue(node: ts.Expression | undefined): string | null {
  if (!node) return null;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  return null;
}

function decodeJsxText(value: string): string {
  return value
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function staticCall(value: string): string {
  return `(globalThis.__sonoraTranslateStatic?.(${JSON.stringify(value)} ) ?? ${JSON.stringify(value)})`;
}

function templateCall(node: ts.TemplateExpression, source: ts.SourceFile): string {
  const parts = [node.head.text, ...node.templateSpans.map((span) => span.literal.text)];
  const expressions = node.templateSpans.map((span) => span.expression.getText(source));
  const fallback = node.getText(source);
  return `(globalThis.__sonoraTranslateTemplate?.(${JSON.stringify(parts)}, [${expressions.join(', ')}]) ?? ${fallback})`;
}

function tagName(node: ts.JsxTagNameExpression): string | null {
  return ts.isIdentifier(node) ? node.text : null;
}

function isInsideVerbatimTag(node: ts.Node): boolean {
  for (let current: ts.Node | undefined = node.parent; current; current = current.parent) {
    if (ts.isJsxElement(current) && VERBATIM_TAGS.has(tagName(current.openingElement.tagName) ?? '')) return true;
    if (ts.isJsxSelfClosingElement(current) && VERBATIM_TAGS.has(tagName(current.tagName) ?? '')) return true;
  }
  return false;
}

function transformTextExpression(expression: ts.Expression, source: ts.SourceFile): string | null {
  const value = getStaticValue(expression);
  if (value !== null && LETTERS.test(value)) return staticCall(value);
  if (ts.isTemplateExpression(expression)) return templateCall(expression, source);

  if (ts.isConditionalExpression(expression)) {
    const condition = expression.condition.getText(source);
    const whenTrue = transformTextExpression(expression.whenTrue, source) ?? expression.whenTrue.getText(source);
    const whenFalse = transformTextExpression(expression.whenFalse, source) ?? expression.whenFalse.getText(source);
    if (whenTrue === expression.whenTrue.getText(source) && whenFalse === expression.whenFalse.getText(source)) return null;
    return `(${condition} ? ${whenTrue} : ${whenFalse})`;
  }

  if (ts.isBinaryExpression(expression) && expression.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    const left = transformTextExpression(expression.left, source);
    const right = transformTextExpression(expression.right, source);
    if (!left && !right) return null;
    return `(${left ?? expression.left.getText(source)} + ${right ?? expression.right.getText(source)})`;
  }

  return null;
}

function collectArrayStringEdits(
  array: ts.ArrayLiteralExpression,
  source: ts.SourceFile,
  edits: Edit[],
): void {
  for (const element of array.elements) {
    if (ts.isStringLiteral(element) || ts.isNoSubstitutionTemplateLiteral(element)) {
      if (LETTERS.test(element.text)) {
        edits.push({
          start: element.getStart(source),
          end: element.getEnd(),
          text: staticCall(element.text),
        });
      }
    }
  }
}

/** Translates statically authored JSX copy without changing the source text catalogue. */
export function createStaticJsxI18nPlugin(): Plugin {
  return {
    name: 'sonora-static-jsx-i18n',
    enforce: 'pre',
    transform(code, id) {
      const file = id.split('?')[0].replace(/\\/g, '/');
      const inUiSource = /\/src\/(?:App\.tsx|screens\/|ui\/)/.test(file);
      if (!file.endsWith('.tsx') || !inUiSource || file.endsWith('/i18n/index.tsx')) return null;

      const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      const edits: Edit[] = [];

      const visit = (node: ts.Node): void => {
        if (ts.isJsxText(node) && !isInsideVerbatimTag(node)) {
          const raw = node.text;
          const value = decodeJsxText(raw.replace(/\s+/g, ' ').trim());
          if (value && LETTERS.test(value)) {
            const hasLineBreak = /[\r\n]/.test(raw);
            const leading = !hasLineBreak && /^\s/.test(raw);
            // JSX discards line indentation, but a literal trailing space before an
            // inline element is meaningful (e.g. "Reference. <strong>Match</strong>").
            const trailing = /[ \t]$/.test(raw);
            const replacement = `${leading ? "{' '}" : ''}{${staticCall(value)}}${trailing ? "{' '}" : ''}`;
            edits.push({ start: node.getStart(source), end: node.getEnd(), text: replacement });
          }
        }

        if (ts.isJsxExpression(node) && node.expression && !isInsideVerbatimTag(node)) {
          const parent = node.parent;
          const isVisibleChild = ts.isJsxElement(parent) || ts.isJsxFragment(parent);
          const isVisibleAttribute = ts.isJsxAttribute(parent)
            && (TEXT_ATTRIBUTES.has(parent.name.getText(source)) || ARRAY_TEXT_ATTRIBUTES.has(parent.name.getText(source)));
          if (isVisibleChild || isVisibleAttribute) {
            const replacement = transformTextExpression(node.expression, source);
            if (replacement !== null) {
              edits.push({
                start: node.expression.getStart(source),
                end: node.expression.getEnd(),
                text: replacement,
              });
            }
          }
        }

        if (ts.isJsxAttribute(node)) {
          const attribute = node.name.getText(source);
          const initializer = node.initializer;
          if (TEXT_ATTRIBUTES.has(attribute) && initializer) {
            if (ts.isStringLiteral(initializer)) {
              if (LETTERS.test(initializer.text)) {
                edits.push({
                  start: initializer.getStart(source),
                  end: initializer.getEnd(),
                  text: `{${staticCall(initializer.text)}}`,
                });
              }
            }
          } else if (ARRAY_TEXT_ATTRIBUTES.has(attribute)
            && initializer
            && ts.isJsxExpression(initializer)
            && initializer.expression
            && ts.isArrayLiteralExpression(initializer.expression)) {
            collectArrayStringEdits(initializer.expression, source, edits);
          }
        }

        if (ts.isPropertyAssignment(node)) {
          const name = ts.isIdentifier(node.name) || ts.isStringLiteral(node.name)
            ? node.name.text
            : null;
          if (name && TEXT_ATTRIBUTES.has(name)) {
            const value = getStaticValue(node.initializer);
            if (value !== null && LETTERS.test(value)) {
              edits.push({
                start: node.getStart(source),
                end: node.getEnd(),
                text: `get ${JSON.stringify(name)}() { return ${staticCall(value)}; }`,
              });
            }
          } else if (name && ARRAY_TEXT_ATTRIBUTES.has(name) && ts.isArrayLiteralExpression(node.initializer)) {
            collectArrayStringEdits(node.initializer, source, edits);
          }
        }

        ts.forEachChild(node, visit);
      };
      visit(source);

      if (edits.length === 0) return null;
      edits.sort((a, b) => b.start - a.start);
      let transformed = code;
      for (const edit of edits) {
        transformed = transformed.slice(0, edit.start) + edit.text + transformed.slice(edit.end);
      }
      return { code: transformed, map: null };
    },
  };
}
