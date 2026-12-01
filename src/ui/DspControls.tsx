import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { ParamSpec } from '../audio/dsp/types';
import {
  denormalizeDspValue,
  dspControlKind,
  formatDspValue,
  normalizeDspValue,
  snapDspValue,
} from './dsp-control-model';

type NumericDraft = {
  draft: string;
  setDraft: (value: string) => void;
  begin: () => void;
  commit: () => void;
  cancel: () => void;
};

function useNumericDraft(
  value: number,
  min: number,
  max: number,
  step: number,
  onChange: (value: number) => void,
): NumericDraft {
  const [draft, setDraft] = useState(String(value));
  const editing = useRef(false);
  const skipCommit = useRef(false);

  useEffect(() => {
    if (!editing.current) setDraft(String(value));
  }, [value]);

  const begin = () => {
    editing.current = true;
    skipCommit.current = false;
  };

  const commit = () => {
    if (skipCommit.current) {
      skipCommit.current = false;
      return;
    }
    const raw = draft.trim();
    const parsed = raw ? Number(raw) : Number.NaN;
    if (!Number.isFinite(parsed)) {
      editing.current = false;
      setDraft(String(value));
      return;
    }
    const next = snapDspValue(parsed, min, max, step);
    editing.current = false;
    setDraft(String(next));
    onChange(next);
  };

  const cancel = () => {
    skipCommit.current = true;
    editing.current = false;
    setDraft(String(value));
  };

  return { draft, setDraft, begin, commit, cancel };
}

function NumericValueInput({
  label,
  paramKey,
  value,
  min,
  max,
  step,
  onChange,
  tooltip,
  automationActive,
  unit,
  exactValueSuffix,
}: {
  label: string;
  paramKey: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  tooltip: string;
  automationActive: boolean;
  unit?: string;
  exactValueSuffix: string;
}) {
  const draft = useNumericDraft(value, min, max, step, onChange);
  return (
    <div className="flex items-center justify-center gap-1">
      <input
        type="number"
        inputMode="decimal"
        aria-label={label + ' ' + exactValueSuffix}
        data-dsp-value-input={paramKey}
        data-dsp-automated={automationActive ? 'true' : 'false'}
        min={min}
        max={max}
        step={step}
        value={draft.draft}
        onFocus={draft.begin}
        onChange={(event) => draft.setDraft(event.currentTarget.value)}
        onBlur={draft.commit}
        onKeyDown={(event: ReactKeyboardEvent<HTMLInputElement>) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            event.currentTarget.blur();
          } else if (event.key === 'Escape') {
            event.preventDefault();
            draft.cancel();
            event.currentTarget.blur();
          }
        }}
        title={tooltip}
        className="h-7 w-[76px] rounded-md border border-white/[.09] bg-[#090914] px-1.5 text-center font-mono text-[10px] tabular-nums text-ink-200 outline-none transition-colors focus:border-[#A77AFF]/70 focus:ring-2 focus:ring-[#A77AFF]/25"
      />
      {unit && <span className="text-[9px] text-ink-500">{unit}</span>}
    </div>
  );
}

function ControlLabel({ label, automationActive }: { label: string; automationActive: boolean }) {
  return (
    <div className="flex min-w-0 items-center justify-center gap-1.5">
      <span className="truncate text-[10px] font-medium text-ink-300">{label}</span>
      {automationActive && (
        <span className="shrink-0 rounded border border-[#A77AFF]/25 bg-[#8957FF]/10 px-1 py-0.5 text-[8px] font-semibold tracking-wide text-[#C4A2FF]">
          AUTO
        </span>
      )}
    </div>
  );
}

type DspControlProps = {
  spec: ParamSpec;
  value: number;
  min: number;
  max: number;
  step: number;
  logarithmic: boolean;
  label: string;
  tooltip: string;
  defaultValue: number;
  automationActive: boolean;
  ariaDescription: string;
  exactValueSuffix: string;
  unit?: string;
  onChange: (value: number) => void;
};

function applyKeyboardStep(
  event: ReactKeyboardEvent<HTMLDivElement>,
  value: number,
  min: number,
  max: number,
  step: number,
  onChange: (value: number) => void,
): boolean {
  const multiplier = event.shiftKey ? 10 : 1;
  let next: number | null = null;
  switch (event.key) {
    case 'ArrowRight':
    case 'ArrowUp':
      next = value + step * multiplier;
      break;
    case 'ArrowLeft':
    case 'ArrowDown':
      next = value - step * multiplier;
      break;
    case 'PageUp':
      next = value + step * 10 * multiplier;
      break;
    case 'PageDown':
      next = value - step * 10 * multiplier;
      break;
    case 'Home':
      next = min;
      break;
    case 'End':
      next = max;
      break;
    default:
      return false;
  }
  event.preventDefault();
  onChange(snapDspValue(next, min, max, step));
  return true;
}

function polarPoint(angle: number, radius: number): { x: number; y: number } {
  const radians = ((angle - 90) * Math.PI) / 180;
  return {
    x: 32 + radius * Math.cos(radians),
    y: 32 + radius * Math.sin(radians),
  };
}

function arcPath(startAngle: number, endAngle: number, radius: number): string {
  const start = polarPoint(startAngle, radius);
  const end = polarPoint(endAngle, radius);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return 'M ' + start.x.toFixed(2) + ' ' + start.y.toFixed(2) +
    ' A ' + radius + ' ' + radius + ' 0 ' + largeArc + ' 1 ' +
    end.x.toFixed(2) + ' ' + end.y.toFixed(2);
}

function DspKnob(props: DspControlProps) {
  const {
    spec, value, min, max, step, logarithmic, label, tooltip,
    defaultValue, automationActive, ariaDescription, exactValueSuffix, unit, onChange,
  } = props;
  const normalized = normalizeDspValue(value, min, max, logarithmic);
  const angle = -135 + normalized * 270;
  const pointer = useRef<{ id: number; startY: number; startNorm: number } | null>(null);
  const applyNormalized = (next: number) => {
    onChange(snapDspValue(denormalizeDspValue(next, min, max, logarithmic), min, max, step));
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType !== 'touch') return;
    event.preventDefault();
    event.currentTarget.focus();
    pointer.current = { id: event.pointerId, startY: event.clientY, startNorm: normalized };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const active = pointer.current;
    if (!active || active.id !== event.pointerId) return;
    applyNormalized(active.startNorm + (active.startY - event.clientY) / 160);
  };
  const finishPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const active = pointer.current;
    if (active?.id === event.pointerId) {
      // Apply the final pointer position on release as well as during movement.
      // This keeps the final value deterministic when a browser coalesces move events.
      applyNormalized(active.startNorm + (active.startY - event.clientY) / 160);
      pointer.current = null;
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const cancelPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointer.current?.id === event.pointerId) pointer.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    applyKeyboardStep(event, value, min, max, step, onChange);
  };

  return (
    <div className="flex min-w-0 flex-col items-center gap-1.5 py-1" data-dsp-control-wrap="knob">
      <ControlLabel label={label} automationActive={automationActive} />
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-orientation="vertical"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={formatDspValue(spec, value)}
        aria-description={ariaDescription}
        aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight PageUp PageDown Home End"
        data-dsp-control="knob"
        data-dsp-param={spec.key}
        data-dsp-automated={automationActive ? 'true' : 'false'}
        title={tooltip}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={cancelPointer}
        onLostPointerCapture={() => { pointer.current = null; }}
        onKeyDown={onKeyDown}
        onDoubleClick={() => onChange(snapDspValue(defaultValue, min, max, step))}
        className="relative flex h-14 w-14 cursor-ns-resize touch-none items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#A77AFF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D0D1B]"
        style={{ touchAction: 'none' }}
      >
        <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true" className="pointer-events-none">
          <path d={arcPath(135, 405, 24)} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="4" strokeLinecap="round" />
          <path d={arcPath(135, 135 + normalized * 270, 24)} fill="none" stroke="#A77AFF" strokeWidth="4" strokeLinecap="round" />
          <circle cx="32" cy="32" r="18" fill="#171727" stroke="rgba(255,255,255,0.12)" />
          <line x1="32" y1="32" x2="32" y2="15" stroke="#E9DFFF" strokeWidth="2.5" strokeLinecap="round" transform={'rotate(' + angle + ' 32 32)'} />
          <circle cx="32" cy="32" r="3" fill="#A77AFF" />
        </svg>
      </div>
      <NumericValueInput
        label={label}
        paramKey={spec.key}
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={onChange}
        tooltip={tooltip}
        automationActive={automationActive}
        unit={unit}
        exactValueSuffix={exactValueSuffix}
      />
    </div>
  );
}

function DspFader(props: DspControlProps) {
  const {
    spec, value, min, max, step, logarithmic, label, tooltip, defaultValue,
    automationActive, ariaDescription, exactValueSuffix, unit, onChange,
  } = props;
  const normalized = normalizeDspValue(value, min, max, logarithmic);
  const pointerId = useRef<number | null>(null);
  const applyPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const usableTop = bounds.top + 6;
    const usableHeight = Math.max(1, bounds.height - 12);
    const nextNorm = 1 - Math.min(1, Math.max(0, (event.clientY - usableTop) / usableHeight));
    onChange(snapDspValue(denormalizeDspValue(nextNorm, min, max, logarithmic), min, max, step));
  };
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType !== 'touch') return;
    event.preventDefault();
    event.currentTarget.focus();
    pointerId.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    applyPointer(event);
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerId.current === event.pointerId) applyPointer(event);
  };
  const finishPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerId.current === event.pointerId) {
      applyPointer(event);
      pointerId.current = null;
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const cancelPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerId.current === event.pointerId) pointerId.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    applyKeyboardStep(event, value, min, max, step, onChange);
  };

  return (
    <div className="flex min-w-0 flex-col items-center gap-1.5 py-1" data-dsp-control-wrap="fader">
      <ControlLabel label={label} automationActive={automationActive} />
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-orientation="vertical"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={formatDspValue(spec, value)}
        aria-description={ariaDescription}
        aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight PageUp PageDown Home End"
        data-dsp-control="fader"
        data-dsp-param={spec.key}
        data-dsp-automated={automationActive ? 'true' : 'false'}
        title={tooltip}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={cancelPointer}
        onLostPointerCapture={() => { pointerId.current = null; }}
        onKeyDown={onKeyDown}
        onDoubleClick={() => onChange(snapDspValue(defaultValue, min, max, step))}
        className="relative flex h-[76px] w-11 cursor-ns-resize items-center justify-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#A77AFF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D0D1B]"
        style={{ touchAction: 'none' }}
      >
        <div className="pointer-events-none absolute inset-y-2 left-1/2 w-1 -translate-x-1/2 rounded-full bg-white/[.10]" />
        <div
          className="pointer-events-none absolute bottom-2 left-1/2 w-1 -translate-x-1/2 rounded-full bg-[#A77AFF]/75"
          style={{ height: (normalized * 60) + 'px' }}
        />
        <div
          className="pointer-events-none absolute left-1/2 h-3.5 w-8 -translate-x-1/2 rounded-md border border-[#C4A2FF]/50 bg-[#29233E] shadow-[0_2px_8px_rgba(0,0,0,.35)]"
          style={{ bottom: (1 + normalized * 60) + 'px' }}
        />
      </div>
      <NumericValueInput
        label={label}
        paramKey={spec.key}
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={onChange}
        tooltip={tooltip}
        automationActive={automationActive}
        unit={unit}
        exactValueSuffix={exactValueSuffix}
      />
    </div>
  );
}

export function DspParamControl({
  processorType,
  spec,
  value,
  min: minOverride,
  max: maxOverride,
  labelOverride,
  tooltip,
  automationActive = false,
  onChange,
}: {
  processorType: string;
  spec: ParamSpec;
  value: number;
  min?: number;
  max?: number;
  labelOverride?: string;
  tooltip: string;
  automationActive?: boolean;
  onChange: (value: number) => void;
}) {
  const label = labelOverride ?? spec.label;
  const min = minOverride ?? spec.min ?? 0;
  const max = maxOverride ?? spec.max ?? 1;
  const step = spec.step ?? 0.01;
  const logarithmic = spec.scale === 'log' && min > 0;
  const range = formatDspValue(spec, min) + ' – ' + formatDspValue(spec, max);
  const exactValueSuffix = 'exact value';
  const ariaDescription = automationActive
    ? 'An enabled automation lane overrides this base value during playback.'
    : 'Drag vertically or use arrow keys. Double-click to reset to the default value.';
  const hint = automationActive
    ? 'An enabled automation lane overrides this base value during playback; editing here changes the base value.'
    : 'Drag vertically or use arrow keys; double-click to reset to the default value.';
  const fullTooltip = tooltip + ' ' + label + '. Range ' + range +
    '. Default ' + formatDspValue(spec, spec.default) + '. ' + hint;
  const props: DspControlProps = {
    spec, value, min, max, step, logarithmic, label,
    tooltip: fullTooltip, defaultValue: spec.default, automationActive,
    ariaDescription, exactValueSuffix, unit: spec.unit, onChange,
  };
  return dspControlKind(processorType, spec.key) === 'fader'
    ? <DspFader {...props} />
    : <DspKnob {...props} />;
}

export function CompressorTransferCurve({
  threshold,
  ratio,
  knee,
}: {
  threshold: number;
  ratio: number;
  knee: number;
}) {
  const safeRatio = Math.max(1, Number.isFinite(ratio) ? ratio : 1);
  const safeKnee = Math.max(0, Number.isFinite(knee) ? knee : 0);
  const safeThreshold = Number.isFinite(threshold) ? threshold : -18;
  const left = 26;
  const top = 8;
  const width = 228;
  const height = 100;
  const mapX = (db: number) => left + ((db + 60) / 60) * width;
  const mapY = (db: number) => top + ((0 - db) / 60) * height;
  const outputFor = (input: number) => {
    if (safeKnee <= 0 || input <= safeThreshold - safeKnee * 0.5) return input;
    if (input >= safeThreshold + safeKnee * 0.5) return safeThreshold + (input - safeThreshold) / safeRatio;
    const offset = input - safeThreshold + safeKnee * 0.5;
    return input + (1 / safeRatio - 1) * offset * offset / (2 * safeKnee);
  };
  const curve = Array.from({ length: 121 }, (_, index) => {
    const input = -60 + index * 0.5;
    const output = Math.min(0, Math.max(-60, outputFor(input)));
    return (index === 0 ? 'M ' : ' L ') + mapX(input).toFixed(2) + ' ' + mapY(output).toFixed(2);
  }).join('');
  const unity = 'M ' + mapX(-60) + ' ' + mapY(-60) + ' L ' + mapX(0) + ' ' + mapY(0);
  const thresholdX = mapX(Math.min(0, Math.max(-60, safeThreshold)));
  const label = 'Threshold ' + safeThreshold.toFixed(1) + ' dB, ratio ' +
    safeRatio.toFixed(1) + ':1, knee ' + safeKnee.toFixed(1) + ' dB';

  return (
    <div data-dsp-graph="compressor-transfer" className="mb-2 rounded-xl border border-white/[.07] bg-black/15 p-3">
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-2xs font-medium text-ink-300">Compressor transfer</span>
        <span className="truncate text-[9px] text-ink-500">{safeRatio.toFixed(1)}:1 · {safeThreshold.toFixed(1)} dB</span>
      </div>
      <svg viewBox="0 0 280 124" role="img" aria-label={'Compressor transfer curve. ' + label} className="block w-full">
        {[-60, -40, -20, 0].map((db) => (
          <g key={db}>
            <line x1={mapX(db)} x2={mapX(db)} y1={top} y2={top + height} stroke="rgba(255,255,255,0.055)" />
            <line x1={left} x2={left + width} y1={mapY(db)} y2={mapY(db)} stroke="rgba(255,255,255,0.055)" />
            <text x={mapX(db)} y="119" fill="rgba(255,255,255,0.35)" fontSize="7" textAnchor="middle">{db}</text>
          </g>
        ))}
        <path d={unity} fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1" strokeDasharray="3 3" />
        <line x1={thresholdX} x2={thresholdX} y1={top} y2={top + height} stroke="#F0B45A" strokeWidth="1" strokeDasharray="2 3" />
        <path d={curve} fill="none" stroke="#A77AFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <text x={left} y="7" fill="rgba(255,255,255,0.45)" fontSize="7">OUTPUT</text>
        <text x={left + width} y="119" fill="rgba(255,255,255,0.45)" fontSize="7" textAnchor="end">INPUT (dB)</text>
      </svg>
    </div>
  );
}
