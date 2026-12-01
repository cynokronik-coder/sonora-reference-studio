import { useState, type ChangeEvent } from 'react';
import { createTrack, uid } from '../audio/model/defaults';
import {
  detectDawFileFormat,
  parseStandardMidi,
  type DawFileDetection,
  type ParsedMidiFile,
} from '../audio/io/midi';
import { useApp } from '../state/store';
import { Button, Modal, Panel } from './Primitives';

interface Inspection {
  detection: DawFileDetection;
  midi: ParsedMidiFile | null;
}

export function DawSessionImportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const activeProject = useApp((state) => state.project);
  const [file, setFile] = useState<File | null>(null);
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const closeDialog = () => {
    setFile(null);
    setInspection(null);
    setError(null);
    setBusy(false);
    onClose();
  };

  const inspectFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.currentTarget.files?.[0] ?? null;
    event.currentTarget.value = '';
    setFile(selected);
    setInspection(null);
    setError(null);
    if (!selected) return;

    setBusy(true);
    try {
      const prefix = new Uint8Array(await selected.slice(0, 16).arrayBuffer());
      const detection = detectDawFileFormat(selected.name, prefix, selected.size);
      if (detection.status !== 'supported' || detection.format !== 'midi') {
        setInspection({ detection, midi: null });
        return;
      }

      const bytes = new Uint8Array(await selected.arrayBuffer());
      const midi = parseStandardMidi(bytes);
      setInspection({ detection, midi });
    } catch (cause) {
      const reason = cause instanceof Error ? cause.message : String(cause);
      setInspection({
        detection: {
          format: 'midi',
          status: 'invalid',
          label: 'Standard MIDI',
          reason,
          guidance: 'Choose a valid Type 0 or Type 1 MIDI file with PPQ timing.',
        },
        midi: null,
      });
    } finally {
      setBusy(false);
    }
  };

  const importMidi = async () => {
    const midi = inspection?.midi;
    if (!file || !midi || busy) return;

    setBusy(true);
    setError(null);
    let closed = false;
    let createdProjectId: string | null = null;

    try {
      const initialState = useApp.getState();
      const hadActiveProject = Boolean(initialState.project);
      const startIndex = initialState.project?.tracks.length ?? 0;
      const names = new Set((initialState.project?.tracks ?? []).map((track) => track.name.toLocaleLowerCase()));
      const importedTracks = midi.tracks.map((source, index) => {
        const baseName = source.name.trim() || 'MIDI Track ' + (index + 1);
        let name = baseName;
        let suffix = 2;
        while (names.has(name.toLocaleLowerCase())) {
          name = baseName + ' (' + suffix + ')';
          suffix += 1;
        }
        names.add(name.toLocaleLowerCase());

        const track = createTrack('instrument', name, startIndex + index);
        track.midiClips = [{
          id: uid('mclip'),
          name: source.name,
          start: 0,
          duration: source.durationSeconds,
          notes: source.notes,
        }];
        return track;
      });

      if (!hadActiveProject) {
        closed = true;
        onClose();
        const projectName = file.name.replace(/\.(mid|midi)$/i, '').trim() || 'MIDI reference';
        await useApp.getState().createProject(projectName);
        const createdState = useApp.getState();
        if (!createdState.project) return;
        createdProjectId = createdState.project.id;
        createdState.mutate((project) => {
          project.tracks.push(...importedTracks);
          if (project.tracks.length === importedTracks.length && midi.constantTempoBpm !== null) {
            project.tempo = midi.constantTempoBpm;
          }
        });
        useApp.getState().setToast('Imported ' + midi.totalNotes + ' MIDI notes across ' + importedTracks.length + ' reference tracks. MIDI is visual only.');
        return;
      }

      const currentState = useApp.getState();
      const shouldApplyTempo = currentState.project?.tracks.length === 0;
      currentState.mutate((project) => {
        project.tracks.push(...importedTracks);
        if (shouldApplyTempo && midi.constantTempoBpm !== null) project.tempo = midi.constantTempoBpm;
      });
      closed = true;
      onClose();
      useApp.setState({ screen: 'studio' });
      useApp.getState().setToast('Imported ' + midi.totalNotes + ' MIDI notes across ' + importedTracks.length + ' reference tracks. MIDI is visual only.');
    } catch (cause) {
      if (createdProjectId) {
        try {
          await useApp.getState().deleteProjectById(createdProjectId);
        } catch {
          // Keep the original import error visible if rollback itself fails.
        }
      }
      const message = cause instanceof Error ? cause.message : String(cause);
      if (closed) useApp.getState().setToast('MIDI import failed and the new project was rolled back: ' + message);
      else setError(message);
    } finally {
      if (!closed) setBusy(false);
    }
  };

  const midi = inspection?.midi ?? null;
  const detection = inspection?.detection ?? null;

  return (
    <Modal open={open} onClose={closeDialog} title="Import DAW session" wide>
      <div className="space-y-4">
        <p className="text-sm leading-6 text-ink-400">
          Sonora currently imports Standard MIDI Type 0/1 as visual reference regions. Native Ableton, FL Studio, Logic, AAF and OMF sessions are recognized but not reconstructed.
        </p>

        <Panel dense>
          <label className="block text-xs font-medium text-ink-200" htmlFor="daw-session-file">Choose a session or MIDI file</label>
          <input
            id="daw-session-file"
            data-daw-session-input
            type="file"
            accept=".mid,.midi,.als,.flp,.logicx,.aaf,.omf"
            onChange={(event) => void inspectFile(event)}
            className="focus-ring mt-2 block w-full min-w-0 text-xs text-ink-300 file:mr-3 file:rounded-lg file:border file:border-ink-600 file:bg-ink-800 file:px-3 file:py-2 file:text-xs file:font-medium file:text-ink-100"
            aria-label="Choose a DAW session or MIDI file"
          />
          <p className="mt-2 text-2xs leading-relaxed text-ink-500">
            MIDI files are limited to 10 MiB, 128 tracks, 200,000 events and two hours of timeline data.
          </p>
        </Panel>

        {busy && (
          <div className="rounded-xl border border-ink-700 bg-ink-900/70 px-3 py-3 text-xs text-ink-300" role="status">
            Reading and checking the selected file…
          </div>
        )}

        {detection && (
          <Panel dense>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-ink-100">{detection.label}</p>
              <span className={
                'rounded-full border px-2 py-1 text-2xs font-medium ' +
                (detection.status === 'supported'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : detection.status === 'invalid'
                    ? 'border-red-500/30 bg-red-500/10 text-red-300'
                    : 'border-amber-500/30 bg-amber-500/10 text-amber-300')
              }>
                {detection.status === 'supported' ? 'Supported' : detection.status === 'invalid' ? 'Invalid file' : 'Not supported'}
              </span>
            </div>
            <p className="mt-2 text-xs leading-5 text-ink-300">{detection.reason}</p>
            <p className="mt-2 text-xs leading-5 text-ink-400">{detection.guidance}</p>
          </Panel>
        )}

        {midi && (
          <Panel dense>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-ink-100">Import preview</p>
                <p className="mt-1 text-2xs text-ink-500">
                  {midi.tracks.length} note tracks · {midi.totalNotes.toLocaleString()} notes · {midi.durationSeconds.toFixed(1)} seconds
                </p>
              </div>
              <span className="rounded-lg border border-[#A77AFF]/30 bg-[#8957FF]/10 px-2 py-1 text-2xs text-[#D8C5FF]">
                Reference only
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <div className="rounded-lg bg-ink-900/80 p-2">
                <p className="text-2xs text-ink-500">Format</p>
                <p className="mt-1 text-xs text-ink-100">Type {midi.format}</p>
              </div>
              <div className="rounded-lg bg-ink-900/80 p-2">
                <p className="text-2xs text-ink-500">Tempo</p>
                <p className="mt-1 text-xs text-ink-100">{midi.constantTempoBpm === null ? 'Tempo map' : midi.constantTempoBpm.toFixed(1) + ' BPM'}</p>
              </div>
              <div className="rounded-lg bg-ink-900/80 p-2">
                <p className="text-2xs text-ink-500">Time signature</p>
                <p className="mt-1 text-xs text-ink-100">
                  {midi.constantTimeSignature
                    ? midi.constantTimeSignature.numerator + '/' + midi.constantTimeSignature.denominator
                    : midi.timeSignatures.length > 0 ? 'Changes / map' : 'Not specified'}
                </p>
              </div>
            </div>

            <div className="mt-3 max-h-44 space-y-1 overflow-y-auto rounded-lg border border-ink-700 bg-ink-950/60 p-2">
              {midi.tracks.slice(0, 12).map((track, index) => (
                <div key={track.name + '-' + index} className="flex items-center justify-between gap-3 text-xs">
                  <span className="min-w-0 truncate text-ink-200">{track.name}</span>
                  <span className="shrink-0 font-mono text-2xs text-ink-500">{track.notes.length.toLocaleString()} notes</span>
                </div>
              ))}
              {midi.tracks.length > 12 && (
                <p className="pt-1 text-2xs text-ink-500">+ {midi.tracks.length - 12} more tracks</p>
              )}
            </div>

            <p className="mt-3 text-2xs leading-relaxed text-amber-200/90">
              MIDI notes are stored as non-playable reference regions. Sonora does not create instruments, render MIDI audio or import plug-ins, controllers, automation or routing.
            </p>
            {midi.warnings.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-4 text-2xs leading-relaxed text-ink-400">
                {midi.warnings.map((warning, index) => <li key={index}>{warning}</li>)}
              </ul>
            )}
            {activeProject && (
              <p className="mt-3 text-2xs text-ink-500">
                Target project: <span className="text-ink-300">{activeProject.name}</span>. Existing project tempo is kept unless the project has no tracks and the MIDI file has one constant tempo.
              </p>
            )}
          </Panel>
        )}

        {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200" role="alert">{error}</p>}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button variant="ghost" onClick={closeDialog} disabled={busy}>Cancel</Button>
          <Button variant="primary" onClick={() => void importMidi()} disabled={!midi || busy} loading={busy}>
            Import MIDI reference
          </Button>
        </div>
      </div>
    </Modal>
  );
}
