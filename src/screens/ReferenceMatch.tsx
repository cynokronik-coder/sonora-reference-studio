import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../state/store';
import { AUDIO_ACCEPT, Badge, Button, EmptyState, HelpTip, InfoRow, Panel, ParamSlider, Select, Toggle, useFilePicker } from '../ui/Primitives';
import { Icon } from '../ui/Icon';
import { FlyoutMenu } from '../ui/FlyoutMenu';
import { BandChart, BandBars, Waveform } from '../ui/viz';
import { MATCH_CATEGORIES, resolveReferenceMetrics, selectAnalysisSection, type CategorySource } from '../audio/analysis/match';
import type { AnalysisReport } from '../audio/analysis/analyze';
import type { MatchSettings } from '../audio/model/types';
import { computeMatchPreview } from '../audio/analysis/preview';
import { formatTime } from '../audio/dsp/util';
import { TransportBar } from '../ui/Mixer';
import { realtimeHost, type AuditionPerformance } from '../audio/engine/realtime';

function sectionOptions(report: AnalysisReport | undefined, automaticLabel: string): { value: number; label: string }[] {
  const occurrences: Record<string, number> = {};
  const detected = (report?.sections ?? []).filter((section) => section.label !== 'full');
  return [
    { value: -1, label: `Automatic · ${automaticLabel}` },
    ...detected.map((section) => {
      occurrences[section.label] = (occurrences[section.label] ?? 0) + 1;
      const label = section.label.charAt(0).toUpperCase() + section.label.slice(1);
      return {
        value: section.index,
        label: `${label} · #${occurrences[section.label]} · ${formatTime(section.start)}–${formatTime(section.end)}`,
      };
    }),
  ];
}

function automaticSectionLabel(section: MatchSettings['targetSection']): string {
  return section === 'full' ? 'full track' : `longest detected ${section}`;
}

export default function ReferenceMatch() {
  const project = useApp((state) => state.project);
  const assets = useApp((state) => state.assets);
  const assetBuffers = useApp((state) => state.assetBuffers);
  const analyses = useApp((state) => state.analyses);
  const matchPlan = useApp((state) => state.matchPlan);
  const matchAudition = useApp((state) => state.matchAudition);
  const prepareMatchAudition = useApp((state) => state.prepareMatchAudition);
  const setMatchAuditionMode = useApp((state) => state.setMatchAuditionMode);
  const setMatchAuditionLoudnessMatch = useApp((state) => state.setMatchAuditionLoudnessMatch);
  const clearMatchAudition = useApp((state) => state.clearMatchAudition);
  const setLoop = useApp((state) => state.setLoop);
  const seek = useApp((state) => state.seek);
  const loopEnabled = useApp((state) => state.transport.loopEnabled);
  const loopStart = useApp((state) => state.transport.loopStart);
  const loopEnd = useApp((state) => state.transport.loopEnd);
  const importFiles = useApp((state) => state.importFiles);
  const analyzeProjectAssets = useApp((state) => state.analyzeProjectAssets);
  const removeReference = useApp((state) => state.removeReference);
  const updateMatchSettings = useApp((state) => state.updateMatchSettings);
  const generateMatch = useApp((state) => state.generateMatch);
  const applyMatchPlan = useApp((state) => state.applyMatchPlan);
  const verifyMaster = useApp((state) => state.verifyMaster);
  const lastRenderStats = useApp((state) => state.lastRenderStats);
  const busy = useApp((state) => state.busy);
  const updateTrack = useApp((state) => state.updateTrack);
  const picker = useFilePicker();
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [auditionPerformance, setAuditionPerformance] = useState<AuditionPerformance | null>(null);

  const targetId = project?.targetAssetIds[0];
  const targetMeta = assets.find((a) => a.id === targetId);
  const targetReport = targetId ? analyses[targetId] : undefined;
  const referenceIds = project?.referenceAssetIds ?? [];
  const references = referenceIds.map((id) => ({
    id,
    meta: assets.find((a) => a.id === id),
    report: analyses[id],
    track: project?.tracks.find((t) => t.kind === 'reference' && t.clips.some((c) => c.assetId === id)),
  }));
  const analysedRefs = references.filter((r) => r.report);
  const referenceReport = analysedRefs[0]?.report;
  const primaryReference = references.find((reference) => reference.report) ?? references[0];
  const primaryReferenceMeta = primaryReference?.meta;
  const primaryReferencePeaks = primaryReference ? assetBuffers[primaryReference.id]?.peaks ?? null : null;
  const sectionAnalysisCurrent = (report: AnalysisReport | undefined) => report?.sectionMetricsVersion === 5;
  const readyReports = Number(sectionAnalysisCurrent(targetReport)) + Number(sectionAnalysisCurrent(referenceReport));
  const analysisReadiness = Math.round((readyReports / 2) * 100);
  const hasStaleSectionReports =
    Boolean(targetReport && !sectionAnalysisCurrent(targetReport)) ||
    analysedRefs.some((reference) => !sectionAnalysisCurrent(reference.report));

  useEffect(() => {
    if (matchPlan) setExcluded(new Set());
  }, [matchPlan]);

  useEffect(() => realtimeHost.onMeters((meters) => {
    setAuditionPerformance(meters.auditionPerformance);
  }), []);

  const preview = useMemo(() => (project ? computeMatchPreview(project, analyses) : null), [project, analyses]);

  if (!project) {
    return <div className="p-5"><Panel><EmptyState title="No project open" description="Open a project to start a reference match." /></Panel></div>;
  }

  const setMatch = (patch: Partial<MatchSettings>) => updateMatchSettings(patch);
  const ready = sectionAnalysisCurrent(targetReport) &&
    analysedRefs.length > 0 &&
    analysedRefs.every((entry) => sectionAnalysisCurrent(entry.report));

  const referenceInputs = analysedRefs.map((entry) => ({
    assetId: entry.id,
    report: entry.report!,
    weight: project.match.referenceWeights?.[entry.id] ?? 100,
    sectionIndex: project.match.referenceSectionIndices?.[entry.id],
  }));
  const resolveForComparison = (category: keyof CategorySource) =>
    resolveReferenceMetrics(project.match.categorySource?.[category] ?? -1, referenceInputs, project.match.referenceSection);
  const loudnessReference = referenceInputs.length ? resolveForComparison('loudness') : null;
  const dynamicsReference = referenceInputs.length ? resolveForComparison('dynamics') : null;
  const stereoReference = referenceInputs.length ? resolveForComparison('stereoWidth') : null;
  const targetComparisonSection = targetReport
    ? selectAnalysisSection(targetReport, project.match.targetSection, project.match.targetSectionIndex)
    : null;
  const targetSectionMetrics = targetReport ? {
    lufs: targetComparisonSection?.lufs ?? targetReport.loudness.integratedLufs,
    truePeakDb: targetComparisonSection?.truePeakDb ?? targetReport.loudness.truePeakDb,
    crestDb: targetComparisonSection?.crestDb ?? targetReport.loudness.crestDb,
    lra: targetComparisonSection?.lra ?? targetReport.loudness.lra,
    plrDb: targetComparisonSection?.plrDb ?? targetReport.loudness.plrDb,
    widthDb: targetComparisonSection?.widthDb ?? targetReport.stereo.widthDb,
    correlation: targetComparisonSection?.correlation ?? targetReport.stereo.correlation,
    monoCompatibility: targetComparisonSection?.monoCompatibility ?? targetReport.stereo.monoCompatibility,
    lowSideRatioDb: targetComparisonSection?.lowSideRatioDb ?? targetReport.stereo.lowSideRatioDb,
  } : null;
  const targetLraFallback = Boolean(targetComparisonSection && !Number.isFinite(targetComparisonSection.lra));
  const selectedSectionRange = targetComparisonSection && targetComparisonSection.label !== 'full' &&
    Number.isFinite(targetComparisonSection.start) && Number.isFinite(targetComparisonSection.end) &&
    targetComparisonSection.end > targetComparisonSection.start
    ? { start: targetComparisonSection.start, end: targetComparisonSection.end }
    : null;
  const selectedSectionLoopActive = Boolean(selectedSectionRange && loopEnabled &&
    Math.abs(loopStart - selectedSectionRange.start) < 0.01 &&
    Math.abs(loopEnd - selectedSectionRange.end) < 0.01);
  const referenceLraFallback = Boolean(dynamicsReference?.metricFallbacks.includes('LRA'));
  const comparison = targetReport && targetSectionMetrics && loudnessReference && dynamicsReference && stereoReference
    ? [
        { label: 'Integrated loudness', target: `${targetSectionMetrics.lufs.toFixed(1)} LUFS`, ref: `${loudnessReference.metrics.lufs.toFixed(1)} LUFS`, delta: loudnessReference.metrics.lufs - targetSectionMetrics.lufs, unit: 'LU' },
        { label: 'True peak', target: `${targetSectionMetrics.truePeakDb.toFixed(1)} dBTP`, ref: `${loudnessReference.metrics.truePeakDb.toFixed(1)} dBTP`, delta: loudnessReference.metrics.truePeakDb - targetSectionMetrics.truePeakDb, unit: 'dB' },
        { label: targetLraFallback || referenceLraFallback ? 'LRA · full-track fallback' : 'Loudness range', target: `${targetSectionMetrics.lra.toFixed(1)} LU`, ref: `${dynamicsReference.metrics.lra.toFixed(1)} LU`, delta: dynamicsReference.metrics.lra - targetSectionMetrics.lra, unit: 'LU' },
        { label: 'Peak-to-loudness ratio', target: `${targetSectionMetrics.plrDb.toFixed(1)} dB`, ref: `${dynamicsReference.metrics.plrDb.toFixed(1)} dB`, delta: dynamicsReference.metrics.plrDb - targetSectionMetrics.plrDb, unit: 'dB' },
        { label: 'Crest factor', target: `${targetSectionMetrics.crestDb.toFixed(1)} dB`, ref: `${dynamicsReference.metrics.crestDb.toFixed(1)} dB`, delta: dynamicsReference.metrics.crestDb - targetSectionMetrics.crestDb, unit: 'dB' },
        { label: 'Stereo width', target: `${targetSectionMetrics.widthDb.toFixed(1)} dB`, ref: `${stereoReference.metrics.widthDb.toFixed(1)} dB`, delta: stereoReference.metrics.widthDb - targetSectionMetrics.widthDb, unit: 'dB' },
        { label: 'Correlation', target: targetSectionMetrics.correlation.toFixed(2), ref: stereoReference.metrics.correlation.toFixed(2), delta: stereoReference.metrics.correlation - targetSectionMetrics.correlation, unit: '' },
        { label: 'Mono compatibility', target: `${targetSectionMetrics.monoCompatibility.toFixed(1)}%`, ref: `${stereoReference.metrics.monoCompatibility.toFixed(1)}%`, delta: stereoReference.metrics.monoCompatibility - targetSectionMetrics.monoCompatibility, unit: '%' },
        { label: 'Low-end side ratio', target: `${targetSectionMetrics.lowSideRatioDb.toFixed(1)} dB`, ref: `${stereoReference.metrics.lowSideDb.toFixed(1)} dB`, delta: stereoReference.metrics.lowSideDb - targetSectionMetrics.lowSideRatioDb, unit: 'dB' },
      ]
    : [];

  return (
    <div className="mx-auto max-w-[1600px] space-y-5 p-5 sm:p-6 lg:p-7">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-white/[.06] pb-5">
        <div>
          <p className="section-label">Reference Match Studio</p>
          <div className="mt-1 flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-[-.025em] text-white">Reference Match</h1>
            <HelpTip title="What is reference matching?" steps={['Upload the song you want to improve.', 'Add a professionally released song as a sonic reference.', 'Choose which sound qualities matter to you.', 'Generate a processing chain, listen and adjust it.']}>
              The engine measures frequency balance, loudness, dynamics and stereo behaviour. It creates editable processing suggestions; it does not copy the audio or guarantee an identical sound.
            </HelpTip>
          </div>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-ink-400">Compare measured production characteristics and move your mix toward a sound you love, while keeping every creative decision in your hands.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="md" variant="secondary" onClick={() => picker.open(AUDIO_ACCEPT, true, (files) => void importFiles(files, 'reference'))}>
            <Icon name="upload" size={14} /> Upload reference
          </Button>
          <Button size="sm" onClick={() => void analyzeProjectAssets()} disabled={(!targetId && referenceIds.length === 0) || Boolean(busy)}>
            {hasStaleSectionReports ? 'Update analyses' : 'Analyse all'}
          </Button>
          <Button size="sm" variant="primary" onClick={() => void generateMatch()} disabled={!ready || Boolean(busy)}>
            <Icon name="sparkles" size={14} /> Generate chain
          </Button>
        </div>
      </header>

      <TransportBar />

      {hasStaleSectionReports && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-signal-amber/25 bg-signal-amber/[.06] px-4 py-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-ink-100">Expanded section measurements are available</p>
            <p className="mt-1 text-2xs leading-relaxed text-ink-400">
              Some saved analyses predate the new section metrics. Re-analyse the target and references to unlock section true peak, PLR, stereo compatibility, low-end side energy and transient measurements.
            </p>
          </div>
          <Button size="sm" onClick={() => void analyzeProjectAssets()} disabled={Boolean(busy)}>
            Re-analyse audio
          </Button>
        </div>
      )}

      <section className="grid grid-cols-1 min-w-0 items-stretch gap-3 xl:grid-cols-[minmax(0,1fr)_112px_minmax(0,1fr)]">
        <Panel dataTour="reference-target" title="Your Track" subtitle="The mix you want to improve." right={targetMeta && <Badge tone={targetReport ? 'accent' : 'warn'}>{targetReport ? 'Analysed' : 'Analysis pending'}</Badge>}>
          {targetMeta ? (
            <div className="space-y-3">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#A77AFF]/25 bg-[#8957FF]/10 text-[#C4A2FF]"><Icon name="waveform" size={19} /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-ink-100">{targetMeta.name}</p>
                  <p className="mt-0.5 text-2xs text-ink-500">{formatTime(targetMeta.duration)} · {targetMeta.sampleRate.toLocaleString()} Hz · {targetMeta.channels}ch</p>
                </div>
                {!targetReport && <Button size="sm" onClick={() => targetId && void useApp.getState().analyzeAsset(targetId)}>Analyse</Button>}
              </div>
              <div className="rounded-lg border border-white/[.06] bg-[#090914]/70 p-2">
                <Waveform peaks={assetBuffers[targetMeta.id]?.peaks ?? null} duration={targetMeta.duration} position={0} height={68} color="#8957FF" faded={!targetReport} />
              </div>
              {targetReport ? (
                <div className="grid grid-cols-3 gap-2">
                  <Stat label="Full LUFS" value={targetReport.loudness.integratedLufs.toFixed(1)} />
                  <Stat label="True peak" value={targetReport.loudness.truePeakDb.toFixed(1)} />
                  <Stat label="Crest" value={`${targetReport.loudness.crestDb.toFixed(1)} dB`} />
                </div>
              ) : (
                <p className="text-2xs text-ink-500">Run analysis to compare measured loudness, dynamics and stereo behaviour.</p>
              )}
            </div>
          ) : (
            <div className="flex min-h-[164px] flex-col items-center justify-center text-center">
              <Icon name="upload" size={24} className="mb-3 text-[#A77AFF]" />
              <p className="text-xs font-semibold text-ink-100">Upload your mix</p>
              <p className="mt-1 max-w-xs text-2xs text-ink-500">Choose the finished mix you want to compare with a professional reference.</p>
              <Button size="sm" variant="primary" className="mt-3" onClick={() => picker.open(AUDIO_ACCEPT, true, (files) => void importFiles(files, 'target'))}>Upload target track</Button>
            </div>
          )}
        </Panel>

        <div data-tour="reference-readiness" className="flex flex-col items-center justify-center gap-2 rounded-xl border border-white/[.06] bg-[#11111F]/80 px-2 py-4">
          <div
            className="grid h-[86px] w-[86px] place-items-center rounded-full p-[5px]"
            style={{ background: `conic-gradient(#8EDB75 ${analysisReadiness}%, #303047 ${analysisReadiness}% 100%)` }}
            aria-label={`Analysis readiness ${analysisReadiness}%`}
          >
            <div className="grid h-full w-full place-items-center rounded-full border border-white/[.06] bg-[#11111F]">
              <span className="font-mono text-lg font-semibold tabular-nums text-ink-100">{analysisReadiness}%</span>
            </div>
          </div>
          <div className="text-center">
            <p className="text-xs font-medium text-ink-300">Analysis ready</p>
            <p className="mt-1 text-[11px] text-ink-400">{readyReports}/2 reports</p>
          </div>
          <span className={`mt-1 rounded-full border px-2 py-1 text-[11px] ${ready ? 'border-signal-green/25 bg-signal-green/10 text-signal-green' : 'border-white/[.08] text-ink-500'}`}>
            {ready ? 'Ready to compare' : hasStaleSectionReports ? 'Analysis update needed' : 'Awaiting analysis'}
          </span>
        </div>

        <Panel dataTour="reference-source" title="Reference Track" subtitle="The production characteristics you want to study." right={
          <Button size="sm" variant="ghost" onClick={() => picker.open(AUDIO_ACCEPT, true, (files) => void importFiles(files, 'reference'))}>
            <Icon name="plus" size={13} /> Add
          </Button>
        }>
          {primaryReference && primaryReferenceMeta ? (
            <div className="space-y-3">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-signal-green/25 bg-signal-green/10 text-signal-green"><Icon name="headphones" size={19} /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-ink-100">{primaryReferenceMeta.name}</p>
                  <p className="mt-0.5 text-2xs text-ink-500">{formatTime(primaryReferenceMeta.duration)} · {primaryReferenceMeta.sampleRate.toLocaleString()} Hz · {primaryReferenceMeta.channels}ch</p>
                </div>
                {primaryReference.report ? <Badge tone="accent">Analysed</Badge> : <Button size="sm" onClick={() => void useApp.getState().analyzeAsset(primaryReference.id)}>Analyse</Button>}
              </div>
              <div className="rounded-lg border border-white/[.06] bg-[#090914]/70 p-2">
                <Waveform peaks={primaryReferencePeaks} duration={primaryReferenceMeta.duration} position={0} height={68} color="#80D66E" faded={!primaryReference.report} />
              </div>
              {primaryReference.report ? (
                <div className="grid grid-cols-3 gap-2">
                  <Stat label="Full LUFS" value={primaryReference.report.loudness.integratedLufs.toFixed(1)} />
                  <Stat label="True peak" value={primaryReference.report.loudness.truePeakDb.toFixed(1)} />
                  <Stat label="Crest" value={`${primaryReference.report.loudness.crestDb.toFixed(1)} dB`} />
                </div>
              ) : (
                <p className="text-2xs text-ink-500">Analyse this reference to include it in the measured comparison.</p>
              )}
              {primaryReference.track && (
                <Button size="sm" variant="ghost" onClick={() => updateTrack(primaryReference.track!.id, { muted: !primaryReference.track!.muted })}>
                  {primaryReference.track.muted ? 'Audition reference' : 'Mute reference'}
                </Button>
              )}
            </div>
          ) : (
            <div className="flex min-h-[164px] flex-col items-center justify-center text-center">
              <Icon name="headphones" size={24} className="mb-3 text-signal-green" />
              <p className="text-xs font-semibold text-ink-100">Add a reference track</p>
              <p className="mt-1 max-w-xs text-2xs text-ink-500">Choose a released song whose tonal balance, punch or stereo image you admire.</p>
              <Button size="sm" className="mt-3" onClick={() => picker.open(AUDIO_ACCEPT, true, (files) => void importFiles(files, 'reference'))}>Upload reference</Button>
            </div>
          )}
          {references.length > 1 && (
            <div className="mt-3 border-t border-white/[.06] pt-2">
              <p className="mb-2 text-xs font-medium text-ink-400">Additional references</p>
              <div className="space-y-1.5">
                {references.filter((reference) => reference.id !== primaryReference?.id).map((reference) => (
                  <div key={reference.id} className="flex items-center gap-2 rounded-lg border border-white/[.06] bg-[#0D0D1B]/60 px-2 py-1.5">
                    <span className="min-w-0 flex-1 truncate text-2xs text-ink-300">{reference.meta?.name ?? 'Reference'}</span>
                    <span className="text-[11px] text-ink-400">{reference.report ? 'Analysed' : 'Pending'}</span>
                    <button type="button" title="Remove reference" onClick={() => removeReference(reference.id)} className="text-ink-600 transition-colors hover:text-signal-red">×</button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Panel>
      </section>

      {comparison.length > 0 && (
        <Panel title="Measured differences" subtitle="Selected reference set minus target. Values are section-based unless an indicator is too short to measure reliably." right={<HelpTip title="How to read these measurements">The values are measured from your uploaded audio. A positive difference means the reference has a higher measured value than your target. A difference is not automatically a problem: use your ears and the arrangement as context.</HelpTip>}>
          <div className="grid grid-cols-1 min-w-0 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {comparison.map((row) => (
              <div key={row.label} className="rounded-xl border border-white/[.07] bg-[#0D0D1B]/70 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-2xs text-ink-400">{row.label}</span>
                  <span className={`font-mono text-2xs ${Math.abs(row.delta) < 1 ? 'text-ink-300' : row.delta > 0 ? 'text-signal-amber' : 'text-signal-cyan'}`}>
                    {row.delta > 0 ? '+' : ''}{row.delta.toFixed(row.unit ? 1 : 2)} {row.unit}
                  </span>
                </div>
                <div className="mt-1 flex justify-between font-mono text-2xs text-ink-500">
                  <span>target {row.target}</span>
                  <span>ref {row.ref}</span>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}

      <div className="grid grid-cols-1 min-w-0 gap-3 xl:grid-cols-[1.15fr_1fr]">
        <Panel dataTour="reference-controls" title="Reference Match controls" subtitle="Intensity scales the corrections perceptually, not by blindly multiplying every parameter.">
          <div className="space-y-3">
            <div className="rounded-xl border border-[#A77AFF]/20 bg-[#8957FF]/[.07] p-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs text-ink-100">Global intensity <HelpTip title="Match intensity">This scales the strength of the suggested corrections. Start around 25–50%, listen, then increase only if the changes genuinely improve your mix.</HelpTip></span>
                <span className="font-mono text-xs text-accent">{project.match.intensity}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={project.match.intensity}
                onChange={(e) => setMatch({ intensity: Number(e.target.value) })}
                className="mt-2 w-full"
              />
              <div className="mt-1 flex justify-between font-mono text-2xs text-ink-500">
                <span>0 none</span>
                <span>25 subtle</span>
                <span>50 moderate</span>
                <span>75 strong</span>
                <span>100 max</span>
              </div>
            </div>

            <div className="grid grid-cols-1 min-w-0 gap-2 sm:grid-cols-2">
              {MATCH_CATEGORIES.map((category) => {
                const key = category.key as keyof CategorySource;
                const value = project.match[key] as number;
                return (
                  <div key={category.key} className="rounded-xl border border-white/[.07] bg-[#0D0D1B]/70 p-3">
                    <ParamSlider
                      label={category.label}
                      value={value}
                      min={0}
                      max={100}
                      step={1}
                      unit="%"
                      compact
                      onChange={(next) => setMatch({ [category.key]: next } as Partial<MatchSettings>)}
                    />
                    <p className="mt-1 text-2xs text-ink-500">{category.description}</p>
                  </div>
                );
              })}
            </div>

            <FlyoutMenu
              label="Advanced matching"
              icon="sliders"
              title="Advanced matching"
              description="Fine-tune section selection, correction limits, protected ranges and reference weighting."
              placement="bottom-end"
              width="lg"
            >
              <div className="grid grid-cols-1 min-w-0 gap-3 sm:grid-cols-2">
                <Select
                  label="Target section class"
                  value={project.match.targetSection}
                  options={[{ value: 'full', label: 'Full track' }, { value: 'chorus', label: 'Chorus only' }, { value: 'verse', label: 'Verse only' }]}
                  onChange={(value) => setMatch({ targetSection: value as MatchSettings['targetSection'], targetSectionIndex: undefined })}
                />
                <Select
                  label="Reference section class"
                  value={project.match.referenceSection}
                  options={[{ value: 'full', label: 'Full track' }, { value: 'chorus', label: 'Chorus only' }, { value: 'verse', label: 'Verse only' }]}
                  onChange={(value) => setMatch({ referenceSection: value as MatchSettings['referenceSection'], referenceSectionIndices: undefined })}
                />
                <div className="sm:col-span-2 rounded-xl border border-white/[.07] bg-[#0D0D1B]/60 p-3">
                  <p className="mb-3 text-2xs leading-relaxed text-ink-400">
                    Select a specific detected occurrence when the automatic section choice is too broad. Exact selections override the section class. If a segment is unavailable, the matcher falls back to full-track measurements and reports the limitation.
                  </p>
                  <div className="grid grid-cols-1 min-w-0 gap-3 sm:grid-cols-2">
                    <Select
                      label="Exact target occurrence"
                      value={project.match.targetSectionIndex ?? -1}
                      options={sectionOptions(targetReport, automaticSectionLabel(project.match.targetSection))}
                      disabled={!targetReport}
                      onChange={(value) => setMatch({ targetSectionIndex: value < 0 ? undefined : value })}
                    />
                    {analysedRefs.map((ref, index) => (
                      <Select
                        key={ref.id}
                        label={`Exact occurrence · ${ref.meta?.name ?? `Reference ${index + 1}`}`}
                        value={project.match.referenceSectionIndices?.[ref.id] ?? -1}
                        options={sectionOptions(ref.report, automaticSectionLabel(project.match.referenceSection))}
                        onChange={(value) => {
                          const next = { ...(project.match.referenceSectionIndices ?? {}) };
                          if (value < 0) delete next[ref.id];
                          else next[ref.id] = value;
                          setMatch({ referenceSectionIndices: next });
                        }}
                      />
                    ))}
                  </div>
                </div>
                <ParamSlider label="Max EQ boost" value={project.match.maxEqBoost} min={0} max={18} step={0.5} unit="dB" onChange={(value) => setMatch({ maxEqBoost: value })} />
                <ParamSlider label="Max EQ cut" value={project.match.maxEqCut} min={0} max={18} step={0.5} unit="dB" onChange={(value) => setMatch({ maxEqCut: value })} />
                <ParamSlider label="Max loudness change" value={project.match.maxLoudnessChange} min={0} max={15} step={0.5} unit="dB" onChange={(value) => setMatch({ maxLoudnessChange: value })} />
                <ParamSlider label="Exclude below" value={project.match.excludeLowHz} min={20} max={1000} step={1} unit="Hz" logarithmic onChange={(value) => setMatch({ excludeLowHz: value })} />
                <ParamSlider label="Exclude above" value={project.match.excludeHighHz} min={2000} max={20000} step={10} unit="Hz" logarithmic onChange={(value) => setMatch({ excludeHighHz: value })} />
                <div className="space-y-2">
                  <Toggle checked={project.match.protectLowEnd} onChange={(value) => setMatch({ protectLowEnd: value })} label="Protect sub / low end" description="Never correct below 80 Hz." />
                  <Toggle checked={project.match.protectHighEnd} onChange={(value) => setMatch({ protectHighEnd: value })} label="Protect top end" description="Never correct above 16 kHz." />
                </div>
                {analysedRefs.length > 1 && (
                  <div className="sm:col-span-2">
                    <div className="section-label mb-1">Use each characteristic from</div>
                    <div className="grid grid-cols-1 min-w-0 gap-1.5 sm:grid-cols-2">
                      {MATCH_CATEGORIES.map((category) => (
                        <Select
                          key={category.key}
                          label={category.label}
                          value={project.match.categorySource[category.key] ?? -1}
                          options={[{ value: -1, label: 'Weighted blend · all references' }, ...analysedRefs.map((ref, index) => ({ value: index, label: `Ref ${index + 1} · ${ref.meta?.name ?? ''}`.slice(0, 40) }))]}
                          onChange={(value) => setMatch({ categorySource: { ...project.match.categorySource, [category.key]: value } })}
                        />
                      ))}
                    </div>
                  </div>
                )}
                {analysedRefs.length > 1 && (
                  <div className="sm:col-span-2 rounded-xl border border-white/[.07] bg-[#0D0D1B]/70 p-3">
                    <div className="section-label mb-1">Reference influence</div>
                    <p className="mb-3 text-2xs leading-relaxed text-ink-500">
                      These weights control the weighted blend. Set a reference to 0% to exclude it. A characteristic set to a specific reference ignores these weights.
                    </p>
                    <div className="grid grid-cols-1 min-w-0 gap-3 sm:grid-cols-2">
                      {analysedRefs.map((ref, index) => (
                        <ParamSlider
                          key={ref.id}
                          label={ref.meta?.name ?? `Reference ${index + 1}`}
                          value={project.match.referenceWeights?.[ref.id] ?? 100}
                          min={0}
                          max={200}
                          step={5}
                          unit="%"
                          onChange={(value) => setMatch({ referenceWeights: { ...(project.match.referenceWeights ?? {}), [ref.id]: value } })}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </FlyoutMenu>
          </div>
        </Panel>

        <Panel title="Tonal comparison" subtitle="Relative band levels. Loudness-independent, so quiet and loud masters compare fairly." right={<HelpTip title="What is tonal balance?">This chart shows how energy is distributed across frequency bands. More bass or treble is not automatically better. Compare broad trends, then listen for muddiness, harshness, missing body or excessive brightness.</HelpTip>}>
          {preview ? (
            <>
              <BandChart bands={preview.before} compare={preview.reference} label="Target" compareLabel="Reference" height={170} />
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <div>
                  <div className="section-label mb-1">Target buildup</div>
                  <BandBars bands={preview.targetBands} height={70} />
                </div>
                <div>
                  <div className="section-label mb-1">Reference buildup</div>
                  <BandBars bands={preview.referenceBands} height={70} color="#5ad1e6" />
                </div>
              </div>
              <div className="mt-2 space-y-1">
                {(targetComparisonSection?.resonances ?? targetReport!.spectrum.resonances).length > 0 && (
                  <p className="text-2xs leading-relaxed text-ink-400">
                    Selected-segment resonances:{' '}
                    {(targetComparisonSection?.resonances ?? targetReport!.spectrum.resonances).map((r) => `${r.frequency} Hz (+${r.excessDb.toFixed(1)} dB)`).join(', ')}.
                  </p>
                )}
                <p className="text-2xs leading-relaxed text-ink-500">
                  Selected-segment tempo: {targetComparisonSection?.tempoBpm ?? (targetReport!.rhythm.tempoBpm || '—')} BPM
                  {targetComparisonSection?.beatConfidence !== null && targetComparisonSection?.beatConfidence !== undefined
                    ? ` (confidence ${Math.round(targetComparisonSection.beatConfidence * 100)}%)`
                    : ''}. Detected segments: {targetReport!.sections.map((s) => `${s.label} ${formatTime(s.start)}–${formatTime(s.end)}`).join(' · ')}.
                </p>
              </div>
            </>
          ) : (
            <p className="text-2xs leading-relaxed text-ink-500">
              Analyse the target and at least one reference to see the tonal comparison.
            </p>
          )}
        </Panel>
      </div>

      <div data-tour="reference-proposals">
      {matchPlan && (
        <Panel
          title="Generated processing chain"
          subtitle="Preview only — nothing has been applied to the master yet."
          right={<Badge tone="accent">{matchPlan.proposals.length} processors</Badge>}
        >
          <div className="space-y-2">
            {matchPlan.proposals.map((proposal) => (
              <label key={proposal.id} className="flex cursor-pointer gap-2 rounded border border-ink-700 bg-ink-850/50 p-2">
                <input
                  type="checkbox"
                  checked={!excluded.has(proposal.id)}
                  disabled={Boolean(busy)}
                  onChange={() => {
                    clearMatchAudition();
                    const next = new Set(excluded);
                    if (next.has(proposal.id)) next.delete(proposal.id);
                    else next.add(proposal.id);
                    setExcluded(next);
                  }}
                  className="mt-0.5"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-ink-100">{proposal.processorName}</span>
                    <Badge tone="neutral">{proposal.category}</Badge>
                    <span className="font-mono text-2xs text-ink-500">confidence {Math.round(proposal.confidence * 100)}%</span>
                    <HelpTip title="About confidence">Confidence estimates how strongly the measured data supports this suggestion. It is a guidance signal, not a guarantee of sound quality.</HelpTip>
                  </div>
                  <p className="mt-1 text-2xs leading-relaxed text-ink-300">{proposal.reason}</p>
                  <p className="mt-1 text-2xs leading-relaxed text-ink-500">Expected: {proposal.expected}</p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {proposal.before.map((metric) => (
                      <span key={metric.label} className="font-mono text-2xs text-ink-500">
                        {metric.label}: {metric.target} → {metric.reference} ({metric.delta})
                      </span>
                    ))}
                  </div>
                </div>
              </label>
            ))}
            {matchPlan.warnings.map((warning) => (
              <p
                key={warning.message}
                className={`rounded border p-2 text-2xs leading-relaxed ${
                  warning.kind === 'warning'
                    ? 'border-signal-amber/30 bg-signal-amber/5 text-signal-amber'
                    : warning.kind === 'limitation'
                      ? 'border-signal-red/25 bg-signal-red/5 text-signal-red/90'
                      : 'border-ink-600 bg-ink-850 text-ink-400'
                }`}
              >
                {warning.message}
              </p>
            ))}
            <div className="flex flex-wrap items-center gap-2 border-t border-ink-700 pt-2">
              <Button
                variant="primary"
                onClick={() => applyMatchPlan(matchPlan.proposals.filter((p) => !excluded.has(p.id)).map((p) => p.id))}
                disabled={Boolean(busy) || matchPlan.proposals.every((p) => excluded.has(p.id))}
              >
                Apply {matchPlan.proposals.length - excluded.size} processors to master
              </Button>
              <Button onClick={() => void verifyMaster()} disabled={Boolean(busy)}>Render & measure master</Button>
              <Button variant="ghost" onClick={() => useApp.getState().setScreen('mastering')}>Open mastering</Button>
              <span className="ml-auto text-2xs text-ink-500">
                Predicted pre-limiter: {matchPlan.predicted.integratedLufs.toFixed(1)} LUFS · {matchPlan.predicted.truePeakDb.toFixed(1)} dBTP
              </span>
            </div>

            <div className="mt-4 rounded-xl border border-[#A77AFF]/20 bg-[#8957FF]/[.055] p-3 sm:p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Icon name="headphones" size={16} className="text-[#C4A2FF]" />
                    <h3 className="text-sm font-semibold text-ink-100">Before / after audition</h3>
                    {matchAudition && <Badge tone="accent">Ready</Badge>}
                  </div>
                  <p className="mt-1 max-w-2xl text-2xs leading-relaxed text-ink-400">
                    The A/B engines stay aligned on the same project timeline. Loop the selected target section to audition only that passage; this monitor loop never changes your export range.
                  </p>
                </div>
                <Button
                  size="md"
                  variant="primary"
                  disabled={Boolean(busy) || matchPlan.proposals.every((p) => excluded.has(p.id))}
                  onClick={() => void prepareMatchAudition(matchPlan.proposals.filter((p) => !excluded.has(p.id)).map((p) => p.id))}
                >
                  <Icon name="audio-lines" size={14} />
                  {matchAudition ? 'Rebuild audition' : 'Prepare A/B audition'}
                </Button>
              </div>

              {matchAudition && (
                <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-white/[.07] bg-[#0D0D1B]/60 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-ink-100">Section audition</p>
                    <p className="mt-0.5 text-2xs text-ink-500">
                      {selectedSectionRange
                        ? `Selected passage · ${formatTime(selectedSectionRange.start)}–${formatTime(selectedSectionRange.end)}`
                        : 'Choose a detected target occurrence to enable section looping.'}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={selectedSectionLoopActive ? 'primary' : 'secondary'}
                    disabled={!selectedSectionRange}
                    onClick={() => {
                      if (selectedSectionLoopActive) {
                        setLoop(false);
                      } else if (selectedSectionRange) {
                        setLoop(true, selectedSectionRange.start, selectedSectionRange.end);
                        seek(selectedSectionRange.start);
                      }
                    }}
                  >
                    <Icon name={selectedSectionLoopActive ? 'repeat' : 'repeat'} size={13} />
                    {selectedSectionLoopActive ? 'Stop section loop' : 'Loop selected section'}
                  </Button>
                </div>
              )}

              {matchAudition && auditionPerformance && (
                <div className="mt-3 rounded-lg border border-white/[.07] bg-[#0D0D1B]/55 px-3 py-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-medium text-ink-400">Live DSP block budget</p>
                    <span className={`font-mono text-2xs ${auditionPerformance.utilizationPercent >= 90 ? 'text-signal-amber' : 'text-ink-300'}`}>
                      {auditionPerformance.utilizationPercent.toFixed(0)}% of real-time budget
                    </span>
                  </div>
                  <p className="mt-1 text-2xs text-ink-500">
                    Average {auditionPerformance.averageMs.toFixed(2)} ms · peak {auditionPerformance.maxMs.toFixed(2)} ms · block deadline {auditionPerformance.blockBudgetMs.toFixed(2)} ms
                  </p>
                  {auditionPerformance.utilizationPercent >= 90 && (
                    <p className="mt-1 text-2xs text-signal-amber">High DSP load: reduce processor complexity or buffer pressure if you hear dropouts.</p>
                  )}
                </div>
              )}

              {matchAudition && (
                <div className="mt-4 space-y-3 border-t border-white/[.08] pt-3">
                  <div className="grid grid-cols-1 min-w-0 gap-2 sm:grid-cols-2">
                    <div className={`rounded-xl border p-3 ${matchAudition.mode === 'before' ? 'border-[#A77AFF]/55 bg-[#8957FF]/[.12]' : 'border-white/[.07] bg-[#0D0D1B]/65'}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-ink-100">A · Original mix</span>
                        {matchAudition.mode === 'before' && <Badge tone="accent">Auditioning</Badge>}
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <Stat label="Integrated" value={`${matchAudition.before.lufs.toFixed(1)} LUFS`} />
                        <Stat label="True peak" value={`${matchAudition.before.truePeakDb.toFixed(1)} dBTP`} />
                      </div>
                      <Button size="md" variant={matchAudition.mode === 'before' ? 'primary' : 'secondary'} className="mt-3 w-full" onClick={() => setMatchAuditionMode('before')}>Listen to A</Button>
                    </div>
                    <div className={`rounded-xl border p-3 ${matchAudition.mode === 'after' ? 'border-[#A77AFF]/55 bg-[#8957FF]/[.12]' : 'border-white/[.07] bg-[#0D0D1B]/65'}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-ink-100">B · Reference Match</span>
                        {matchAudition.mode === 'after' && <Badge tone="accent">Auditioning</Badge>}
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <Stat label="Integrated" value={`${matchAudition.after.lufs.toFixed(1)} LUFS`} />
                        <Stat label="True peak" value={`${matchAudition.after.truePeakDb.toFixed(1)} dBTP`} />
                      </div>
                      <Button size="md" variant={matchAudition.mode === 'after' ? 'primary' : 'secondary'} className="mt-3 w-full" onClick={() => setMatchAuditionMode('after')}>Listen to B</Button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/[.07] bg-[#0D0D1B]/60 px-3 py-2">
                    <div className="min-w-0 flex-1">
                      <Toggle checked={matchAudition.loudnessMatch} onChange={setMatchAuditionLoudnessMatch} label="Loudness-matched A/B" description="Uses the quieter measured render as the common reference. Attenuation only; monitor path, not export." />
                      <p className="mt-1 font-mono text-2xs text-ink-500">Monitor trim {matchAudition.comparisonDb >= 0 ? '+' : ''}{matchAudition.comparisonDb.toFixed(1)} dB · {formatTime(matchAudition.before.duration)} render</p>
                    </div>
                    <Button size="sm" variant="ghost" onClick={clearMatchAudition}>Exit audition</Button>
                  </div>
                  <p className="text-2xs leading-relaxed text-ink-500">Use the transport above to play, pause, seek or loop. A/B switching follows the same playhead and crossfades over 8 ms. If you change the project or matching settings, prepare a fresh comparison.</p>
                </div>
              )}
            </div>
          </div>
        </Panel>
      )}
      </div>

      {lastRenderStats && (
        <Panel title="Measured master (offline render)">
          <div className="grid grid-cols-1 min-w-0 gap-2 sm:grid-cols-4">
            <Stat label="Integrated" value={`${lastRenderStats.lufs.toFixed(1)} LUFS`} />
            <Stat label="True peak" value={`${lastRenderStats.truePeakDb.toFixed(1)} dBTP`} />
            <Stat label="LRA" value={`${lastRenderStats.lra.toFixed(1)} LU`} />
            <Stat label="Render time" value={`${(lastRenderStats.elapsedMs / 1000).toFixed(2)} s`} />
          </div>
          <p className="mt-2 text-2xs leading-relaxed text-ink-500">
            These are measurements of the actual rendered audio, not predictions. Matching cannot guarantee an identical
            result to the reference: arrangement, performance and source production still dominate the sound.
          </p>
        </Panel>
      )}

      <Panel title="Limits of reference matching">
        <div className="grid grid-cols-1 min-w-0 gap-3 text-2xs leading-relaxed text-ink-400 md:grid-cols-3">
          <p>
            Matching operates on measurable production properties: spectral balance, loudness, dynamics, stereo width and
            transient behaviour. It never copies the reference waveform, melody, samples or arrangement.
          </p>
          <p>
            If your source is already over-compressed, dynamic range cannot be restored. The engine reports this instead of
            pretending an expander can recreate lost transients.
          </p>
          <p>
            Prediction values are model-based. Use <span className="text-ink-200">Render &amp; measure master</span> to
            verify what the chain actually does before exporting.
          </p>
        </div>
      </Panel>
      <Busy />
      {busy && <span className="sr-only">{busy.label}</span>}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/[.07] bg-[#0D0D1B]/70 px-3 py-2">
      <div className="text-2xs text-ink-500">{label}</div>
      <div className="font-mono text-xs text-ink-100">{value}</div>
    </div>
  );
}

function Busy() {
  const busy = useApp((s) => s.busy);
  if (!busy) return null;
  return (
    <div className="rounded border border-accent/20 bg-accent/5 p-2 text-2xs text-accent">
      {busy.label} · {Math.round(busy.progress * 100)}%
    </div>
  );
}

void InfoRow;
