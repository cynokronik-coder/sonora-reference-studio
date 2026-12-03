import { describe, expect, it } from 'vitest';
import { createStaticJsxI18nPlugin } from './i18n-static-jsx-plugin';

function transform(source: string): string {
  const plugin = createStaticJsxI18nPlugin();
  const hook = plugin.transform as (code: string, id: string) => { code: string } | null;
  const result = hook(source, '/repo/src/screens/Test.tsx');
  return result?.code ?? source;
}

describe('static JSX localization transform', () => {
  it('routes static JSX text through the active Sonora locale', () => {
    const output = transform('export const Example = () => <div>Hello Sonora</div>;');
    expect(output).toContain('globalThis.__sonoraTranslateStatic?.("Hello Sonora" ) ?? "Hello Sonora"');
  });

  it('preserves explicit spaces around inline JSX elements', () => {
    const output = transform('export const Example = () => <p>Listen <strong>carefully</strong> now.</p>;');
    expect(output).toContain("{' '}");
    expect(output.match(/__sonoraTranslateStatic/g)?.length).toBe(3);
  });
  it('preserves a trailing space before inline elements across JSX line indentation', () => {
    const output = transform('<h1>\n  Mix with a reference. <span>Stay in control.</span>\n</h1>');
    expect(output).toContain("Mix with a reference.");
    expect(output).toContain("{' '}");
    expect(output).toContain("Stay in control.");
  });

  it('localizes user-facing native attributes and shared component props', () => {
    const output = transform('<input aria-label="Search projects" ariaLabel="Search projects" placeholder="Find a project" title="Search" />');
    expect(output).toContain('aria-label={(globalThis.__sonoraTranslateStatic');
    expect(output).toContain('placeholder={(globalThis.__sonoraTranslateStatic');
    expect(output).toContain('title={(globalThis.__sonoraTranslateStatic');
    expect(output).toContain('ariaLabel={(globalThis.__sonoraTranslateStatic');
  });

  it('localizes each visible branch of a conditional label without translating its condition', () => {
    const output = transform("<button aria-label={open ? 'Close menu' : 'Open menu'}>Open</button>");
    expect(output).toContain('open ? (globalThis.__sonoraTranslateStatic?.("Close menu" ) ?? "Close menu")');
    expect(output).toContain(': (globalThis.__sonoraTranslateStatic?.("Open menu" ) ?? "Open menu")');
    expect(output).not.toContain('globalThis.__sonoraTranslateStatic?.("open")');
    expect(output.match(/globalThis\.__sonoraTranslateStatic/g)?.length).toBe(3);
  });

  it('translates interpolated JSX template strings with placeholder-aware catalogue keys', () => {
    const output = transform('<span>{`Gain: ${gain} dB`}</span>');
    expect(output).toContain('globalThis.__sonoraTranslateTemplate?.(["Gain: "," dB"], [gain])');
  });

  it('defers static object-label translation until the value is read', () => {
    const output = transform("const items = [{ label: 'Save project', value: 'save' }];");
    expect(output).toContain('get "label"() { return (globalThis.__sonoraTranslateStatic');
    expect(output).toContain("value: 'save'");
  });

  it('translates static step arrays and leaves code examples untouched', () => {
    const output = transform('<HelpTip steps={["Choose a track", "Listen again"]}><pre>const gain = 1;</pre></HelpTip>');
    expect(output).toContain('globalThis.__sonoraTranslateStatic?.("Choose a track" ) ?? "Choose a track"');
    expect(output).toContain('globalThis.__sonoraTranslateStatic?.("Listen again" ) ?? "Listen again"');
    expect(output).toContain('<pre>const gain = 1;</pre>');
  });

  it('does not translate class names or internal JSX attribute values', () => {
    const output = transform('<div className={`absolute inset-0 ${active ? "visible" : "hidden"}`} data-tour="studio-step" role="region" />');
    expect(output).not.toContain('__sonoraTranslateTemplate');
    expect(output).not.toContain('__sonoraTranslateStatic');
    expect(output).toContain('className={`absolute inset-0 ${active ? "visible" : "hidden"}`}');
  });

  it('ignores source files outside the visible Sonora UI', () => {
    const plugin = createStaticJsxI18nPlugin();
    const hook = plugin.transform as (code: string, id: string) => { code: string } | null;
    const source = '<div>Not transformed</div>';
    expect(hook(source, '/repo/src/audio/internal.tsx')).toBeNull();
  });
});
