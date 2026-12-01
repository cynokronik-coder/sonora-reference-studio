import { useState, type DragEvent } from 'react';
import { useApp } from '../state/store';
import { AUDIO_ACCEPT, Badge, Button, HelpTip, InfoRow, Panel, ParamSlider, Select, Toggle, useFilePicker } from '../ui/Primitives';
import { Icon } from '../ui/Icon';
import { Rack } from '../ui/Rack';
import { GainReductionMeter, LevelMeter, LoudnessChart, Waveform, useMeters } from '../ui/viz';
import { TransportBar } from '../ui/Mixer';
import { formatDb, formatTime } from '../audio/dsp/util';
import { T } from '../i18n';

const DELIVERY_TARGETS = [
  { id: 'streaming', label: 'Streaming (general)', lufs: -14, tp: -1 },
  { id: 'youtube', label: 'YouTube', lufs: -14, tp: -1 },
  { id: 'social', label: 'Social media', lufs: -12, tp: -1 },
  { id: 'cd', label: 'CD / loud master', lufs: -9, tp: -1 },
  { id: 'lossless', label: 'Lossless digital release', lufs: -14, tp: -1 },
];

export default function Mastering() {
  const project = useApp((state) => state.project);
  const mode = useApp((state) => state.mode);
  const assets = useApp((state) => state.assets);
  const assetBuffers = useApp((state) => state.assetBuffers);
  const presets = useApp((state) => state.presets);
  const importFiles = useApp((state) => state.importFiles);
  const applyPreset = useApp((state) => state.applyPreset);
  const verifyMaster = useApp((state) => state.verifyMaster);
  const lastRenderStats = useApp((state) => state.lastRenderStats);
  const busy = useApp((state) => state.busy);
  const abSlots = useApp((state) => state.abSlots);
  const captureSlot = useApp((state) => state.captureSlot);
  const recallSlot = useApp((state) => state.recallSlot);
  const deleteSlot = useApp((state) => state.deleteSlot);
  const activeSlot = useApp((state) => state.activeSlot);
  const workingMix = useApp((state) => state.workingMix);
  const restoreWorkingMix = useApp((state) => state.restoreWorkingMix);
  const loudnessMatch = useApp((state) => state.loudnessMatch);
  const setLoudnessMatch = useApp((state) => state.setLoudnessMatch);
  const comparisonDb = useApp((state) => state.comparisonDb);
  const setTargets = useApp((state) => state.setTargets);
  const setScreen = useApp((state) => state.setScreen);
  const selectedProcessorId = useApp((state) => state.selectedProcessorId);
  const selectProcessor = useApp((state) => state.selectProcessor);
  const analyses = useApp((state) => state.analyses);
  const meters = useMeters();
  const picker = useFilePicker();
  const [targetPreset, setTargetPreset] = useState('streaming');
  const [selectedStyle, setSelectedStyle] = useState('master-transparent');

  if (!project) return <div className="p-5"><Panel><T message="Open a project to use the mastering workspace." /></Panel></div>;

  const master = project.master;
  const limiterReduction = master.processors.reduce((sum, node) => sum + (meters.gr.master?.[node.id]?.reduction ?? 0), 0);
  const targetAssetId = project.targetAssetIds[0];
  const targetMeta = assets.find((asset) => asset.id === targetAssetId);
  const targetBuffer = targetAssetId ? assetBuffers[targetAssetId] : undefined;
  const targetReport = targetAssetId ? analyses[targetAssetId] : undefined;
  const measured = lastRenderStats;
  const targetLufs = project.targetLufs ?? -14;
  const targetTp = project.targetTruePeak ?? -1;
  const masteringPresets = presets.filter((preset) => preset.category === 'mastering');
  const selectedPreset = masteringPresets.find((preset) => preset.id === selectedStyle);

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const files = Array.from(event.dataTransfer.files ?? []);
    if (files.length) void importFiles(files, 'target');
  };

  const startMastering = () => {
    void verifyMaster();
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-sonora-canvas">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/[.07] bg-[#0D0D1B]/75 px-5 py-4 backdrop-blur-xl sm:px-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-[-.025em] text-white"><T message="Mastering" /></h1>
            <HelpTip align="start" title="What happens during mastering?" steps={['Balance the overall tone.', 'Control peaks and dynamics.', 'Check loudness against your delivery goal.', 'Render and measure the finished audio.']}>
              Mastering processes the complete mix. It cannot independently fix a vocal or instrument inside a stereo file; use stems and the Mixing Studio when individual elements need changes.
            </HelpTip>
          </div>
          <p className="mt-1 text-sm text-ink-400"><T message="Give your track the final polish, then verify the actual render." /></p>
        </div>
        <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto">
          <Button size="md" variant="primary" disabled={busy?.kind === 'render'} onClick={startMastering}>
            <Icon name="sparkles" size={14} /> {busy?.kind === 'render' ? 'Mastering…' : 'Start mastering'}
          </Button>
          <Button size="md" variant="secondary" onClick={() => setScreen('export')}>
            <Icon name="download" size={14} /> <T message="Export" />
          </Button>
        </div>
      </header>

      <TransportBar showMoreTools={false} />

      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[1600px] space-y-5 p-5 sm:p-6 lg:p-7">
          <section className="grid grid-cols-1 min-w-0 gap-3 xl:grid-cols-[1.05fr_.95fr]">
            <Panel dataTour="mastering-upload" title="Your track" subtitle="The original audio remains untouched; mastering uses the current project chain.">
              <div
                onDragOver={(event) => event.preventDefault()}
                onDrop={handleDrop}
                className={`rounded-xl border border-dashed p-4 transition-colors ${targetMeta ? 'border-[#8957FF]/25 bg-[#8957FF]/[.035]' : 'border-white/[.14] bg-[#0D0D1B]/60 hover:border-[#A77AFF]/50'}`}
              >
                {targetMeta ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#A77AFF]/30 bg-[#8957FF]/10 text-[#C4A2FF]">
                          <Icon name="waveform" size={20} />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink-100">{targetMeta.name}</p>
                          <p className="mt-0.5 text-2xs text-ink-500">{formatTime(targetMeta.duration)} · {targetMeta.sampleRate.toLocaleString()} Hz · {targetMeta.channels} channel{targetMeta.channels === 1 ? '' : 's'}</p>
                        </div>
                      </div>
                      <Badge tone={targetReport ? 'accent' : 'warn'}>{targetReport ? 'Analysed' : 'Analysis pending'}</Badge>
                    </div>
                    <div className="rounded-lg border border-white/[.06] bg-[#090914]/70 p-2">
                      <Waveform peaks={targetBuffer?.peaks ?? null} duration={targetMeta.duration} position={0} height={78} color="#8957FF" faded={!targetReport} />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-2xs text-ink-500">{targetReport ? `Source loudness ${targetReport.loudness.integratedLufs.toFixed(1)} LUFS · true peak ${targetReport.loudness.truePeakDb.toFixed(1)} dBTP` : 'Run analysis to inspect the source before rendering.'}</p>
                      <div className="flex gap-1.5">
                        {!targetReport && <Button size="sm" onClick={() => targetAssetId && void useApp.getState().analyzeAsset(targetAssetId)}><T message="Analyse" /></Button>}
                        <Button size="sm" variant="ghost" onClick={() => picker.open(AUDIO_ACCEPT, true, (files) => void importFiles(files, 'target'))}><T message="Replace track" /></Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex min-h-[180px] flex-col items-center justify-center text-center">
                    <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#A77AFF]/25 bg-[#8957FF]/10 text-[#C4A2FF]">
                      <Icon name="upload" size={24} />
                    </span>
                    <p className="text-sm font-semibold text-ink-100">Drag &amp; drop your track</p>
                    <p className="mt-1 text-xs text-ink-500">or choose an audio file from your device</p>
                    <Button size="sm" variant="secondary" className="mt-3" onClick={() => picker.open(AUDIO_ACCEPT, true, (files) => void importFiles(files, 'target'))}>
                      Browse files
                    </Button>
                    <p className="mt-3 text-[10px] text-ink-600">WAV · AIFF · FLAC · MP3 · AAC · OGG</p>
                  </div>
                )}
              </div>
            </Panel>

            <Panel dataTour="mastering-styles" title="Choose a style" subtitle="These are real, editable processor-chain starting points.">
              <div className="space-y-2">
                {masteringPresets.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/[.10] px-4 py-8 text-center">
                    <p className="text-xs font-medium text-ink-200"><T message="No mastering styles available" /></p>
                    <p className="mt-1 text-2xs text-ink-500">Create or save a mastering preset to see it here.</p>
                  </div>
                ) : (
                  <div data-mastering-style-list className="sonora-style-list max-h-[276px] overflow-y-auto overscroll-contain pr-1">
                    {masteringPresets.map((preset) => {
                  const active = selectedStyle === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSelectedStyle(preset.id)}
                      aria-pressed={active}
                      className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-[background-color,border-color] duration-180 ${active ? 'border-[#A77AFF]/45 bg-[#8957FF]/[.12]' : 'border-white/[.07] bg-[#0D0D1B]/55 hover:border-white/[.15] hover:bg-white/[.035]'}`}
                    >
                      <span className="flex h-10 w-12 shrink-0 items-center justify-center rounded-lg border border-white/[.06] bg-black/20 text-[#C4A2FF]">
                        <Icon name="audio-lines" size={22} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold text-ink-100">{preset.name}</span>
                        <span className="mt-0.5 block text-2xs text-ink-400">{preset.description}</span>
                        <span className="mt-1 block text-[11px] text-ink-400">{preset.processors.length} processors · editable chain</span>
                      </span>
                      <span className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border ${active ? 'border-[#A77AFF] bg-[#8957FF]' : 'border-ink-500'}`}>
                        {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                      </span>
                    </button>
                  );
                    })}
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[.07] pt-3">
                  <p className="max-w-[240px] text-2xs leading-relaxed text-ink-500">Choose a factory or saved mastering chain. Loading it replaces the current master chain with editable processors; the change can be undone.</p>
                  <Button size="sm" variant="secondary" disabled={!selectedPreset} onClick={() => selectedPreset && applyPreset(selectedPreset.id, 'master', null)}>
                    Use {selectedPreset?.name ?? 'selected style'}
                  </Button>
                </div>
              </div>
            </Panel>
          </section>

          <div className="grid grid-cols-1 min-w-0 gap-3 xl:grid-cols-[1.15fr_.85fr]">
            <Panel dataTour="mastering-metering" title="Master metering" subtitle="Peak and gain reduction are live; LUFS, LRA and Annex 2 FIR true peak are measured offline." right={<HelpTip title="Understanding the meters">Peak is the live sample level. Gain reduction shows how much a dynamics processor is turning the signal down. LUFS and LRA are measured offline using the BS.1770-5 and EBU analysis windows; dBTP uses the Annex 2 FIR interpolation meter. The realtime limiter still uses its separate conservative IIR estimate.</HelpTip>}>
              <div className="grid grid-cols-1 min-w-0 gap-3 sm:grid-cols-[auto_1fr]">
                <div className="flex gap-3">
                  <div className="text-center">
                    <LevelMeter db={meters.peakL} peakDb={meters.peakL} height={132} width={14} />
                    <span className="mt-1 block font-mono text-2xs text-ink-500">peak</span>
                  </div>
                  <div className="text-center">
                    <GainReductionMeter reductionDb={limiterReduction} height={132} />
                    <span className="mt-1 block font-mono text-2xs text-ink-500">GR</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 min-w-0 gap-x-4 sm:grid-cols-2">
                  <InfoRow label="Peak" value={`${meters.peakL.toFixed(1)} dB`} />
                  <InfoRow label="Gain reduction" value={`${limiterReduction.toFixed(1)} dB`} />
                  <InfoRow label="Measured LUFS" value={measured ? measured.lufs.toFixed(1) : 'render to measure'} />
                  <InfoRow label="Measured true peak" value={measured ? `${measured.truePeakDb.toFixed(1)} dBTP` : '—'} />
                  <InfoRow label="Loudness range" value={measured ? `${measured.lra.toFixed(1)} LU` : '—'} />
                  <InfoRow label="Source LUFS" value={targetReport ? targetReport.loudness.integratedLufs.toFixed(1) : 'not analysed'} />
                  <InfoRow label="Headroom to target" value={measured ? `${formatDb(targetLufs - measured.lufs)} LU` : '—'} tone={measured && measured.lufs > targetLufs + 0.5 ? 'text-signal-amber' : 'text-ink-100'} />
                  <InfoRow label="Ceiling status" value={measured ? (measured.truePeakDb <= targetTp + 0.1 ? 'within limit' : 'over limit') : '—'} tone={measured && measured.truePeakDb > targetTp ? 'text-signal-red' : 'text-signal-green'} />
                </div>
              </div>
              {targetReport && <div className="mt-3"><div className="section-label mb-1">Source loudness over time</div><LoudnessChart points={targetReport.loudness.shortTerm} target={targetLufs} height={84} /></div>}
              <p className="mt-2 text-2xs leading-relaxed text-ink-500">The engine prioritises clean peaks over loudness. If the requested level cannot be met within the true-peak ceiling, the measured result will land lower instead of clipping.</p>
            </Panel>

            <div className="space-y-3">
              <Panel title="Delivery target" right={<HelpTip title="Choosing a delivery target">These are starting points, not compulsory loudness rules. Follow the current requirements of your distributor or platform.</HelpTip>}>
                <Select label="Starting point" value={targetPreset} options={[...DELIVERY_TARGETS.map((target) => ({ value: target.id, label: target.label })), ...(mode === 'advanced' ? [{ value: 'custom', label: 'Custom' }] : [])]} onChange={(value) => {
                  setTargetPreset(value);
                  const preset = DELIVERY_TARGETS.find((item) => item.id === value);
                  if (preset) setTargets(preset.lufs, preset.tp);
                }} />
                {mode === 'advanced' && <div className="mt-3 space-y-3">
                  <ParamSlider label="Target loudness" value={targetLufs} min={-24} max={-5} step={0.5} unit="LUFS" onChange={(value) => { setTargetPreset('custom'); setTargets(value, targetTp); }} />
                  <ParamSlider label="True peak ceiling" value={targetTp} min={-6} max={-0.1} step={0.1} unit="dBTP" onChange={(value) => { setTargetPreset('custom'); setTargets(targetLufs, value); }} />
                </div>}
                <p className="mt-2 text-2xs leading-relaxed text-ink-500">Configurable starting points, not universal platform rules. Check your distributor's current requirements.</p>
              </Panel>

              {mode === 'advanced' && <Panel title="A/B comparison" right={<HelpTip title="How level matching works">Each slot is measured with an offline render. The quietest measured version is the reference, and louder versions are attenuated at the monitor output only. No audio file or export is changed.</HelpTip>}>
                <div className="grid grid-cols-4 gap-2">
                  {['A', 'B', 'C', 'D'].map((label) => {
                    const slot = abSlots.find((item) => item.label === label);
                    const selected = activeSlot === slot?.id;
                    return (
                      <div key={label} className={`min-w-0 rounded-xl border p-2.5 ${selected ? 'border-[#A77AFF]/55 bg-[#8957FF]/[.12]' : 'border-white/[.07] bg-[#0D0D1B]/50'}`}>
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-sm font-semibold text-ink-100">{label}</span>
                          {slot ? (
                            <button type="button" aria-label={`Delete version ${label}`} disabled={busy?.kind === 'render'} className="text-xs text-ink-500 hover:text-signal-red disabled:opacity-40" onClick={() => deleteSlot(slot.id)}>×</button>
                          ) : <span className="text-[11px] text-ink-400">Empty</span>}
                        </div>
                        {slot ? (
                          <>
                            <div className="mt-2 space-y-1 font-mono text-[10px] leading-relaxed text-ink-400">
                              <div>{slot.lufs !== null ? `${slot.lufs.toFixed(1)} LUFS` : 'LUFS —'}</div>
                              <div>{slot.truePeakDb !== null ? `${slot.truePeakDb.toFixed(1)} dBTP` : 'Peak —'}</div>
                              {slot.stale && <div className="font-sans text-[11px] text-amber-300">Mix changed · recapture</div>}
                            </div>
                            <Button size="sm" variant={selected ? 'primary' : 'secondary'} className="mt-2 w-full" disabled={busy?.kind === 'render'} onClick={() => recallSlot(slot.id)}>{selected ? 'Selected' : 'Audition'}</Button>
                            <Button size="sm" variant="ghost" className="mt-1 w-full" disabled={busy?.kind === 'render'} onClick={() => void captureSlot(label)}>Replace</Button>
                          </>
                        ) : (
                          <Button size="sm" variant="ghost" className="mt-2 w-full" disabled={busy?.kind === 'render'} onClick={() => void captureSlot(label)}>Capture</Button>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 space-y-2 rounded-xl border border-white/[.07] bg-[#0D0D1B]/45 p-3">
                  <Toggle checked={loudnessMatch} onChange={setLoudnessMatch} label="Loudness-matched listening" description="Uses measured integrated LUFS and only attenuates; monitor path only." />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-2xs text-ink-400">Monitor trim {comparisonDb >= 0 ? '+' : ''}{comparisonDb.toFixed(1)} dB</p>
                    {workingMix && (
                      <Button size="sm" variant="secondary" disabled={busy?.kind === 'render'} onClick={restoreWorkingMix}>Return to working mix</Button>
                    )}
                  </div>
                  <p className="text-2xs leading-relaxed text-ink-500">Capture measures the complete current mix. Audition switches the saved master chain; Replace stores the chain currently loaded in the mastering rack. Slots last for this session. Track or bus edits mark prior measurements stale.</p>
                </div>
              </Panel>}
            </div>
          </div>

          <Panel dataTour="mastering-chain" title="Master chain" subtitle="Drag to reorder. Bypass, duplicate, reset or remove any processor.">
            <div className="max-h-[520px] overflow-auto">
              <Rack scope="master" trackId={null} processors={master.processors} selectedId={selectedProcessorId} onSelect={selectProcessor} meters={meters.gr.master ?? {}} emptyHint="Start from a mastering preset or reference match, then edit each processor." />
            </div>
          </Panel>
        </div>
      </main>
    </div>
  );
}
