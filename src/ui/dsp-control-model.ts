import type { AutomationLane } from '../audio/model/types';
import type { ParamSpec } from '../audio/dsp/types';

export type DspControlKind = 'knob' | 'fader';

const FADER_PARAM_KEYS = new Set(['input', 'output', 'makeup', 'ceiling']);

export function dspControlKind(processorType: string, paramKey: string): DspControlKind {
  if (processorType === 'gain' && paramKey === 'pan') return 'knob';
  return FADER_PARAM_KEYS.has(paramKey) ? 'fader' : 'knob';
}

export function normalizeDspValue(value: number, min: number, max: number, logarithmic = false): number {
  if (!Number.isFinite(value) || !Number.isFinite(min) || !Number.isFinite(max) || max <= min) return 0;
  const bounded = Math.min(max, Math.max(min, value));
  if (logarithmic && min > 0 && max > 0) {
    return Math.min(1, Math.max(0, Math.log(bounded / min) / Math.log(max / min)));
  }
  return Math.min(1, Math.max(0, (bounded - min) / (max - min)));
}

export function denormalizeDspValue(normalized: number, min: number, max: number, logarithmic = false): number {
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return min;
  const position = Math.min(1, Math.max(0, Number.isFinite(normalized) ? normalized : 0));
  if (logarithmic && min > 0 && max > 0) return min * Math.pow(max / min, position);
  return min + (max - min) * position;
}

function decimalPlaces(step: number): number {
  const text = String(step);
  return Math.min(6, text.includes('.') ? text.split('.')[1].length : 0);
}

export function snapDspValue(value: number, min: number, max: number, step: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(min) || !Number.isFinite(max) || max < min) return min;
  const bounded = Math.min(max, Math.max(min, value));
  if (!Number.isFinite(step) || step <= 0) return bounded;
  const snapped = min + Math.round((bounded - min) / step) * step;
  return Math.min(max, Math.max(min, Number(snapped.toFixed(decimalPlaces(step)))));
}

export function formatDspValue(spec: ParamSpec, value: number): string {
  const digits = spec.precision ?? decimalPlaces(spec.step ?? 0.01);
  const rounded = Number(value.toFixed(digits));
  if (spec.unit === 'Hz' && value >= 1000) {
    return (value / 1000).toFixed(value >= 10_000 ? 0 : 1) + ' kHz';
  }
  if (spec.unit === ':1') return String(rounded) + ':1';
  return String(rounded) + (spec.unit ? ' ' + spec.unit : '');
}

/** Processor automation is keyed by processorId + param in the renderer. */
export function hasEnabledProcessorAutomation(
  lanes: readonly AutomationLane[],
  processorId: string,
  param: string,
): boolean {
  return lanes.some((lane) => lane.enabled && lane.processorId === processorId && lane.param === param);
}
