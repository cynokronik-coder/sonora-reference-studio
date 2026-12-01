import { describe, expect, it } from 'vitest';
import type { AutomationLane } from '../audio/model/types';
import type { ParamSpec } from '../audio/dsp/types';
import {
  denormalizeDspValue,
  dspControlKind,
  formatDspValue,
  hasEnabledProcessorAutomation,
  normalizeDspValue,
  snapDspValue,
} from './dsp-control-model';

const frequencySpec: ParamSpec = {
  key: 'frequency',
  label: 'Frequency',
  kind: 'float',
  min: 20,
  max: 20_000,
  step: 1,
  default: 1_000,
  unit: 'Hz',
  scale: 'log',
};

describe('DSP control value model', () => {
  it('maps logarithmic frequency endpoints and geometric midpoints', () => {
    expect(normalizeDspValue(20, 20, 20_000, true)).toBe(0);
    expect(normalizeDspValue(20_000, 20, 20_000, true)).toBe(1);
    expect(normalizeDspValue(Math.sqrt(20 * 20_000), 20, 20_000, true)).toBeCloseTo(0.5, 8);
  });

  it('round-trips logarithmic values and clamps out-of-range values', () => {
    const normalized = normalizeDspValue(1_000, 20, 20_000, true);
    expect(denormalizeDspValue(normalized, 20, 20_000, true)).toBeCloseTo(1_000, 8);
    expect(normalizeDspValue(30_000, 20, 20_000, true)).toBe(1);
    expect(denormalizeDspValue(-1, 20, 20_000, true)).toBe(20);
  });

  it('snaps precise values to the real parameter step and range', () => {
    expect(snapDspValue(4.26, 1, 20, 0.1)).toBe(4.3);
    expect(snapDspValue(99, -12, 12, 0.5)).toBe(12);
    expect(snapDspValue(-99, -12, 12, 0.5)).toBe(-12);
  });

  it('formats frequencies and ratios with readable units', () => {
    expect(formatDspValue(frequencySpec, 1_200)).toBe('1.2 kHz');
    expect(formatDspValue({
      key: 'ratio', label: 'Ratio', kind: 'float', min: 1, max: 20, step: 0.1, default: 3, unit: ':1',
    }, 4.2)).toBe('4.2:1');
  });

  it('selects faders for level parameters and knobs for continuous tone controls', () => {
    expect(dspControlKind('gain', 'input')).toBe('fader');
    expect(dspControlKind('limiter', 'ceiling')).toBe('fader');
    expect(dspControlKind('compressor', 'makeup')).toBe('fader');
    expect(dspControlKind('eq', 'b0_freq')).toBe('knob');
    expect(dspControlKind('gain', 'pan')).toBe('knob');
  });

  it('marks enabled processor parameter automation without confusing the base value', () => {
    const lanes: AutomationLane[] = [{
      id: 'threshold-automation',
      target: 'send',
      processorId: 'processor-1',
      param: 'threshold',
      points: [{ time: 0, value: -18, curve: 0 }],
      enabled: true,
    }];
    expect(hasEnabledProcessorAutomation(lanes, 'processor-1', 'threshold')).toBe(true);
    expect(hasEnabledProcessorAutomation(lanes, 'processor-1', 'ratio')).toBe(false);
    expect(hasEnabledProcessorAutomation([{ ...lanes[0], enabled: false }], 'processor-1', 'threshold')).toBe(false);
  });
});
