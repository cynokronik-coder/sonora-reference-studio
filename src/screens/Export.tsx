import { useI18n } from '../i18n';
import { useState } from 'react';
import { useApp } from '../state/store';
import type { ExportSettings } from '../state/store';
import { Badge, Button, EmptyState, HelpTip, InfoRow, Panel, Select, Toggle } from '../ui/Primitives';
import { Icon } from '../ui/Icon';
import { FlyoutMenu } from '../ui/FlyoutMenu';
import { formatBytes } from '../audio/dsp/util';
import * as db from '../lib/db';
import { verifyEncodedBlob } from '../state/store';
import { T } from '../i18n';

export default function Export() {
  const { t } = useI18n();
  const project = useApp((state) => state.project);
  const exports = useApp((state) => state.exports);
  const exportMix = useApp((state) => state.exportMix);
  const busy = useApp((state) => state.busy);
  const lastRenderStats = useApp((state) => state.lastRenderStats);
  const downloadExport = useApp((state) => state.downloadExport);
  const deleteExportById = useApp((state) => state.deleteExportById);
  const refreshExports = useApp((state) => state.refreshExports);
  const [settings, setSettings] = useState<ExportSettings>({
    format: 'wav',
    bitDepth: 24,
    sampleRate: 48000,
    startSec: 0,
    endSec: 0,
    mode: 'master',
    dither: true,
    normalize: false,
    filename: '',
    metadata: { title: '', artist: '', comment: '' },
  });
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [rangeMode, setRangeMode] = useState<'full' | 'custom'>('full');
  if (!project) return <div className="p-5"><Panel><EmptyState title={t("No project open")} description="Open a project to render and export." /></Panel></div>;

  const duration = Math.max(0, ...project.tracks.flatMap((t) => t.clips.map((c) => c.start + c.duration)));
  const audioTracks = project.tracks.filter((t) => t.clips.length > 0 && t.kind !== 'reference');
  const endSec = rangeMode === 'full' ? duration : Math.min(settings.endSec, duration);
  const validRange = duration > 0 && endSec > settings.startSec;
  const targetLufs = project.targetLufs ?? -14;
  const targetTp = project.targetTruePeak ?? -1;

  const verify = async (id: string) => {
    setVerifyingId(id);
    const record = exports.find((item) => item.id === id);
    let blob: Blob | null = null;
    try {
      blob = await db.getExportBlob(id);
      if (!blob) throw new Error('Export file not found.');
      const result = await verifyEncodedBlob(blob);
      if (record) {
        // Replace the earlier PCM estimate with measurements from the decoded
        // file bytes and keep the verified figures separately for auditability.
        const { verificationNote: _previousNote, ...recordWithoutNote } = record;
        await db.saveExport({
          ...recordWithoutNote,
          duration: result.duration,
          lufs: result.lufs,
          truePeak: result.truePeakDb,
          verifiedLufs: result.lufs,
          verifiedTruePeakDb: result.truePeakDb,
        }, blob);
        await refreshExports();
      }
      useApp.getState().setToast(`Verified decoded file: ${result.lufs.toFixed(1)} LUFS · ${result.truePeakDb.toFixed(1)} dBTP.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (record && blob) {
        await db.saveExport({ ...record, verificationNote: message }, blob);
        await refreshExports();
      }
      useApp.getState().setToast(`Verification unavailable: ${message}`);
    } finally {
      setVerifyingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-[1500px] space-y-5 p-5 sm:p-6 lg:p-7">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-white/[.06] pb-5">
        <div>
          <p className="section-label"><T message="Delivery" /></p>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-.025em] text-white"><T message="Export" /></h1>
          <p className="mt-1 text-xs text-ink-400">
            Offline, deterministic rendering at the session rate or higher. WAV/AIFF can be saved directly to a chosen file in supported browsers; MP3 and unsupported browsers use the standard download flow.
          </p>
        </div>
        <Badge tone="info">{audioTracks.length} audio track{audioTracks.length === 1 ? '' : 's'}</Badge>
      </header>

      <div className="grid gap-3 xl:grid-cols-[minmax(0,1.25fr)_minmax(300px,.75fr)]">
        <Panel dataTour="export-format" title={t("Render settings")}>
          <div className="grid gap-2 sm:grid-cols-2">
            <Select
              label="Format"
              value={settings.format}
              options={[{ value: 'wav', label: 'WAV (PCM / float)' }, { value: 'aiff', label: 'AIFF (PCM)' }, { value: 'mp3', label: 'MP3 320 kbps' }]}
              onChange={(value) =>
                setSettings((s) => ({
                  ...s,
                  format: value,
                  bitDepth: value !== 'wav' && s.bitDepth === 32 ? 24 : s.bitDepth,
                  sampleRate: value === 'mp3' && s.sampleRate !== 44100 && s.sampleRate !== 48000 ? 48000 : s.sampleRate,
                }))
              }
            />
            <Select
              label="Bit depth"
              value={settings.bitDepth}
              options={(settings.format === 'wav' ? ([16, 24, 32] as const) : ([16, 24] as const)).map((depth) => ({ value: depth, label: depth === 32 ? '32-bit float (WAV only)' : `${depth}-bit PCM` }))}
              onChange={(value) => setSettings((s) => ({ ...s, bitDepth: value }))}
              disabled={settings.format === 'mp3'}
            />
            <Select
              label="Sample rate"
              value={settings.sampleRate}
              options={[44100, 48000, 88200, 96000].map((rate) => ({ value: rate, label: `${rate / 1000} kHz` }))}
              onChange={(value) => setSettings((s) => ({ ...s, sampleRate: value }))}
              disabled={settings.format === 'mp3'}
            />
            {settings.format === 'mp3' && (
              <p className="text-2xs leading-relaxed text-signal-amber/90 sm:col-span-2">
                MP3 encoding is limited to 44.1/48 kHz. Choose WAV for high-resolution delivery.
              </p>
            )}
            <Select
              label="Render"
              value={settings.mode}
              options={[{ value: 'master', label: 'Full master (master chain)' }, { value: 'track', label: 'Single track (pre-master)' }]}
              onChange={(value) => setSettings((s) => ({ ...s, mode: value }))}
            />
            {settings.mode === 'track' && (
              <Select
                label="Track"
                value={settings.trackId ?? audioTracks[0]?.id ?? ''}
                options={audioTracks.map((track) => ({ value: track.id, label: track.name }))}
                onChange={(value) => setSettings((s) => ({ ...s, trackId: value }))}
              />
            )}
            <Select
              label="Range"
              value={rangeMode}
              options={[{ value: 'full', label: 'Full song' }, { value: 'custom', label: 'Selected region' }]}
              onChange={(value) => {
                setRangeMode(value);
                setSettings((s) => ({
                  ...s,
                  startSec: 0,
                  endSec: value === 'full' ? 0 : Math.min(duration, 30),
                }));
              }}
            />
            {rangeMode === 'custom' && (
              <>
                <label className="block">
                  <span className="mb-1 block text-2xs text-ink-400">Start (s)</span>
                  <input type="number" step={0.1} min={0} max={endSec} value={settings.startSec} onChange={(e) => {
                    const next = Math.min(endSec, Math.max(0, Number(e.target.value) || 0));
                    setSettings((s) => ({ ...s, startSec: next }));
                  }} className="focus-ring w-full rounded-control border border-white/[.09] bg-[#0D0D1B] px-3 py-2 text-xs text-ink-100 placeholder:text-ink-500 transition-colors hover:border-white/[.15]" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-2xs text-ink-400">End (s)</span>
                  <input type="number" step={0.1} min={settings.startSec} max={duration} value={endSec} onChange={(e) => {
                    const next = Math.min(duration, Math.max(settings.startSec, Number(e.target.value) || 0));
                    setSettings((s) => ({ ...s, endSec: next }));
                  }} className="focus-ring w-full rounded-control border border-white/[.09] bg-[#0D0D1B] px-3 py-2 text-xs text-ink-100" />
                </label>
              </>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
            <label className="block min-w-[200px] flex-1">
              <span className="mb-1.5 block text-2xs font-medium text-ink-400">Filename</span>
              <input value={settings.filename} placeholder={project.name} onChange={(event) => setSettings((current) => ({ ...current, filename: event.target.value }))} className="focus-ring w-full rounded-control border border-white/[.09] bg-[#0D0D1B] px-3 py-2 text-xs text-ink-100 placeholder:text-ink-500" />
            </label>
            <div data-tour="export-advanced"><FlyoutMenu
              label="Advanced options"
              icon="sliders"
              title={t("Advanced export options")}
              description="Dithering, final true-peak normalisation and file metadata."
              placement="bottom-end"
              width="lg"
            >
              <Toggle checked={settings.dither} onChange={(value) => setSettings((current) => ({ ...current, dither: value }))} label="TPDF dither when reducing bit depth" description="Only applied for 16/24-bit PCM. It is never applied to 32-bit float." />
              <Toggle checked={settings.normalize} onChange={(value) => setSettings((current) => ({ ...current, normalize: value }))} label={`Normalise true peak to ${targetTp.toFixed(1)} dBTP`} description="Applies a common gain to the final PCM after sample-rate conversion using Annex 2 FIR true-peak measurement. The encoded file is measured again after decoding; lossy encoding can change the result." />
              <div className="space-y-2 border-t border-white/[.07] pt-3">
                <p className="text-[9px] font-semibold uppercase tracking-[.12em] text-ink-500"><T message="Metadata" /></p>
                <label className="block">
                  <span className="mb-1 block text-2xs text-ink-400"><T message="Title" /></span>
                  <input value={settings.metadata.title} placeholder={project.name} onChange={(event) => setSettings((current) => ({ ...current, metadata: { ...current.metadata, title: event.target.value } }))} className="focus-ring w-full rounded-control border border-white/[.09] bg-[#0D0D1B] px-3 py-2 text-xs text-ink-100" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-2xs text-ink-400"><T message="Artist" /></span>
                  <input value={settings.metadata.artist} onChange={(event) => setSettings((current) => ({ ...current, metadata: { ...current.metadata, artist: event.target.value } }))} className="focus-ring w-full rounded-control border border-white/[.09] bg-[#0D0D1B] px-3 py-2 text-xs text-ink-100" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-2xs text-ink-400"><T message="Comment" /></span>
                  <input value={settings.metadata.comment} onChange={(event) => setSettings((current) => ({ ...current, metadata: { ...current.metadata, comment: event.target.value } }))} className="focus-ring w-full rounded-control border border-white/[.09] bg-[#0D0D1B] px-3 py-2 text-xs text-ink-100" />
                </label>
              </div>
            </FlyoutMenu></div>
          </div>

          <div data-tour="export-render" className="mt-3 flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              disabled={Boolean(busy) || !validRange || (settings.mode === 'track' && !audioTracks.length)}
              onClick={() =>
                void exportMix({
                  ...settings,
                  endSec,
                  filename: settings.filename || project.name,
                  trackId: settings.trackId ?? audioTracks[0]?.id,
                })
              }
            >
              <Icon name="download" size={14} /> Render &amp; export
            </Button>
            <span className="text-2xs text-ink-500">
              {settings.format === 'mp3' ? 'MP3 is limited to 44.1/48 kHz and is lossy.' : settings.format === 'aiff' && settings.bitDepth === 32 ? 'AIFF does not support 32-bit float here; choose WAV.' : `${settings.format.toUpperCase()} · ${settings.sampleRate} Hz`}
            </span>
          </div>
          {rangeMode === 'custom' && !validRange && <p className="mt-2 text-2xs text-signal-amber">Choose an end time after the start time and within the song.</p>}
          {duration <= 0 && <p className="mt-2 text-2xs text-signal-amber">Add an audio clip to the timeline before exporting.</p>}
          {busy && (
            <div className="mt-2 rounded-xl border border-[#A77AFF]/20 bg-[#8957FF]/[.07] p-3 text-2xs text-[#C4A2FF]">
              {busy.label} · {Math.round(busy.progress * 100)}%
              {busy.cancel && (
                <button type="button" className="ml-2 underline" onClick={busy.cancel}>
                  cancel
                </button>
              )}
            </div>
          )}
        </Panel>

        <Panel title="Targets & measured result">
          <InfoRow label="Delivery target" value={`${targetLufs.toFixed(1)} LUFS / ${targetTp.toFixed(1)} dBTP`} />
          <InfoRow label="Session rate" value={`${project.sampleRate} Hz`} />
          <InfoRow label="Render length" value={`${(endSec - settings.startSec).toFixed(1)} s`} />
          <InfoRow label="Measured LUFS" value={lastRenderStats ? lastRenderStats.lufs.toFixed(1) : 'render to measure'} />
          <InfoRow label="Measured true peak" value={lastRenderStats ? `${lastRenderStats.truePeakDb.toFixed(1)} dBTP` : '—'} />
          <p className="mt-2 text-2xs leading-relaxed text-ink-500">
            The offline renderer measures the result before encoding. Use Verify in the history below to decode the written
            file and confirm its loudness and true peak independently of the renderer.
          </p>
        </Panel>
      </div>

      <Panel dataTour="export-history" title={`Export history (${exports.length})`} right={<Button size="sm" variant="ghost" onClick={() => void refreshExports()}>Refresh</Button>}>
        {exports.length === 0 ? (
          <p className="text-2xs text-ink-500"><T message="No exports yet." /></p>
        ) : (
          <div className="space-y-2">
            {exports.map((record) => (
              <div key={record.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[.07] bg-[#0D0D1B]/65 px-3 py-3">
                <div>
                  <div className="text-xs text-ink-100">{record.name}</div>
                  {record.verificationNote ? (
                    <p className="mt-1 max-w-2xl text-2xs leading-relaxed text-signal-amber/90">
                      Verification deferred or unavailable: {record.verificationNote}
                    </p>
                  ) : record.verifiedLufs !== undefined && record.verifiedLufs !== null ? (
                    <p className="mt-1 text-2xs text-signal-green/80">Encoded file verified</p>
                  ) : null}
                  <div className="font-mono text-2xs text-ink-500">
                    {record.format} · {record.sampleRate} Hz · {record.bitDepth}-bit · {formatBytes(record.sizeBytes)} ·{' '}
                    {new Date(record.createdAt).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-2xs text-ink-400">
                    {record.lufs !== null ? `${record.lufs.toFixed(1)} LUFS` : '—'} · {record.truePeak !== null ? `${record.truePeak.toFixed(1)} dBTP` : '—'}
                  </span>
                  <Button size="sm" onClick={() => void downloadExport(record.id)}><T message="Download" /></Button>
                  <Button size="sm" variant="ghost" disabled={verifyingId === record.id} onClick={() => void verify(record.id)}>
                    {verifyingId === record.id ? 'Verifying…' : 'Verify'}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => void deleteExportById(record.id)}>Delete</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="Export guarantees" subtitle="What Sonora does during rendering and delivery.">
        <div className="grid gap-2 sm:grid-cols-3">
          <p className="rounded-xl border border-white/[.06] bg-[#0D0D1B]/60 p-3 text-2xs leading-relaxed text-ink-400">Rendering runs the same processor graph as monitoring, block by block, in a worker. No browser playback code path is involved.</p>
          <p className="rounded-xl border border-white/[.06] bg-[#0D0D1B]/60 p-3 text-2xs leading-relaxed text-ink-400">Gain reduction, limiting and clipping are deterministic. Exports do not suddenly clip or change channel count.</p>
          <p className="rounded-xl border border-white/[.06] bg-[#0D0D1B]/60 p-3 text-2xs leading-relaxed text-ink-400">Stem export renders one track through its own chain with the master chain bypassed. Instrumental/vocal-only renders require separated sources, which this build does not include.</p>
        </div>
      </Panel>
    </div>
  );
}
