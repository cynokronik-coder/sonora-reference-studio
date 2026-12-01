export const MAX_MIDI_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_MIDI_TRACKS = 128;
export const MAX_MIDI_EVENTS = 200_000;
export const MAX_MIDI_NOTES = 100_000;
export const MAX_MIDI_DURATION_SECONDS = 2 * 60 * 60;

export interface MidiNoteEvent {
  pitch: number;
  velocity: number;
  channel: number;
  start: number;
  duration: number;
}

export interface MidiTrackData {
  name: string;
  notes: MidiNoteEvent[];
  durationSeconds: number;
}

export interface MidiTempoEvent {
  tick: number;
  microsecondsPerQuarter: number;
  bpm: number;
}

export interface MidiTimeSignatureEvent {
  tick: number;
  numerator: number;
  denominator: number;
}

export interface MidiIgnoredEvents {
  programChange: number;
  controlChange: number;
  pitchBend: number;
  channelPressure: number;
  polyPressure: number;
  otherChannel: number;
  sysex: number;
  markers: number;
  otherMeta: number;
  unmatchedNoteOffs: number;
  unclosedNotes: number;
}

export interface ParsedMidiFile {
  format: 0 | 1;
  ppq: number;
  tracks: MidiTrackData[];
  tempoEvents: MidiTempoEvent[];
  timeSignatures: MidiTimeSignatureEvent[];
  constantTempoBpm: number | null;
  constantTimeSignature: { numerator: number; denominator: number } | null;
  totalNotes: number;
  durationSeconds: number;
  emptyTrackCount: number;
  ignoredEvents: MidiIgnoredEvents;
  warnings: string[];
}

export type DawFileFormat = 'midi' | 'ableton' | 'fl-studio' | 'logic-pro' | 'aaf' | 'omf' | 'unknown';
export type DawFileStatus = 'supported' | 'unsupported' | 'invalid';

export interface DawFileDetection {
  format: DawFileFormat;
  status: DawFileStatus;
  label: string;
  reason: string;
  guidance: string;
}

export class MidiImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MidiImportError';
  }
}

interface RawNote {
  pitch: number;
  velocity: number;
  channel: number;
  startTick: number;
  endTick: number;
}

interface ActiveNote {
  pitch: number;
  velocity: number;
  channel: number;
  startTick: number;
}

interface RawTempoEvent extends MidiTempoEvent {
  trackIndex: number;
  eventIndex: number;
}

interface RawTimeSignatureEvent extends MidiTimeSignatureEvent {
  trackIndex: number;
  eventIndex: number;
}

interface ParsedTrack {
  name: string;
  notes: RawNote[];
}

function fail(message: string): never {
  throw new MidiImportError(message);
}

function ensureRange(bytes: Uint8Array, offset: number, length: number, end = bytes.length): void {
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length) || length < 0 || offset < 0 || offset + length > end || offset + length > bytes.length) {
    fail('The MIDI file is truncated or contains an invalid chunk length.');
  }
}

function readU16(bytes: Uint8Array, offset: number, end = bytes.length): number {
  ensureRange(bytes, offset, 2, end);
  return ((bytes[offset] ?? 0) << 8) | (bytes[offset + 1] ?? 0);
}

function readU32(bytes: Uint8Array, offset: number, end = bytes.length): number {
  ensureRange(bytes, offset, 4, end);
  return (
    ((bytes[offset] ?? 0) * 0x1000000) +
    ((bytes[offset + 1] ?? 0) << 16) +
    ((bytes[offset + 2] ?? 0) << 8) +
    (bytes[offset + 3] ?? 0)
  ) >>> 0;
}

function readTag(bytes: Uint8Array, offset: number, end = bytes.length): string {
  ensureRange(bytes, offset, 4, end);
  return String.fromCharCode(bytes[offset] ?? 0, bytes[offset + 1] ?? 0, bytes[offset + 2] ?? 0, bytes[offset + 3] ?? 0);
}

function readVarLength(bytes: Uint8Array, initialOffset: number, end: number): { value: number; nextOffset: number } {
  let value = 0;
  let offset = initialOffset;
  for (let index = 0; index < 4; index += 1) {
    ensureRange(bytes, offset, 1, end);
    const byte = bytes[offset] ?? 0;
    offset += 1;
    value = (value << 7) | (byte & 0x7f);
    if ((byte & 0x80) === 0) return { value, nextOffset: offset };
  }
  fail('The MIDI file contains an invalid variable-length quantity.');
}

function readDataByte(bytes: Uint8Array, offset: number, end: number): { value: number; nextOffset: number } {
  ensureRange(bytes, offset, 1, end);
  const value = bytes[offset] ?? 0;
  if (value >= 0x80) fail('The MIDI file contains an invalid channel-event data byte.');
  return { value, nextOffset: offset + 1 };
}

function decodeTrackName(bytes: Uint8Array): string {
  const decoded = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  return decoded.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
}

function createIgnoredEvents(): MidiIgnoredEvents {
  return {
    programChange: 0,
    controlChange: 0,
    pitchBend: 0,
    channelPressure: 0,
    polyPressure: 0,
    otherChannel: 0,
    sysex: 0,
    markers: 0,
    otherMeta: 0,
    unmatchedNoteOffs: 0,
    unclosedNotes: 0,
  };
}

function parseTrack(
  bytes: Uint8Array,
  start: number,
  end: number,
  trackIndex: number,
  counters: { events: number; noteOns: number },
  tempoEvents: RawTempoEvent[],
  timeSignatures: RawTimeSignatureEvent[],
  ignored: MidiIgnoredEvents,
): ParsedTrack {
  let offset = start;
  let tick = 0;
  let runningStatus = 0;
  let eventIndex = 0;
  let name = '';
  const notes: RawNote[] = [];
  const active = new Map<string, ActiveNote[]>();

  while (offset < end) {
    const delta = readVarLength(bytes, offset, end);
    offset = delta.nextOffset;
    tick += delta.value;
    if (!Number.isSafeInteger(tick)) fail('The MIDI timeline exceeds the supported range.');

    counters.events += 1;
    if (counters.events > MAX_MIDI_EVENTS) fail('The MIDI file contains too many events (limit: 200,000).');

    ensureRange(bytes, offset, 1, end);
    let status = bytes[offset] ?? 0;
    if (status >= 0x80) {
      offset += 1;
      if (status >= 0x80 && status <= 0xef) runningStatus = status;
      else if (status === 0xf0 || status === 0xf7) runningStatus = 0;
    } else {
      if (runningStatus === 0) fail('The MIDI file uses running status without a previous channel event.');
      status = runningStatus;
    }

    if (status === 0xff) {
      ensureRange(bytes, offset, 1, end);
      const metaType = bytes[offset] ?? 0;
      offset += 1;
      const length = readVarLength(bytes, offset, end);
      offset = length.nextOffset;
      ensureRange(bytes, offset, length.value, end);
      const payload = bytes.subarray(offset, offset + length.value);
      offset += length.value;

      if (metaType === 0x03) {
        if (!name) name = decodeTrackName(payload);
      } else if (metaType === 0x51) {
        if (payload.length !== 3) fail('The MIDI file contains a malformed tempo event.');
        const microsecondsPerQuarter = ((payload[0] ?? 0) << 16) | ((payload[1] ?? 0) << 8) | (payload[2] ?? 0);
        if (microsecondsPerQuarter <= 0) fail('The MIDI file contains an invalid tempo value.');
        tempoEvents.push({
          tick,
          microsecondsPerQuarter,
          bpm: 60_000_000 / microsecondsPerQuarter,
          trackIndex,
          eventIndex,
        });
      } else if (metaType === 0x58) {
        if (payload.length !== 4) fail('The MIDI file contains a malformed time-signature event.');
        const numerator = payload[0] ?? 0;
        const denominatorPower = payload[1] ?? 0;
        if (numerator < 1 || numerator > 32 || denominatorPower > 7) {
          fail('The MIDI file contains an unsupported time signature.');
        }
        timeSignatures.push({
          tick,
          numerator,
          denominator: 2 ** denominatorPower,
          trackIndex,
          eventIndex,
        });
      } else if (metaType === 0x06) {
        ignored.markers += 1;
      } else if (metaType !== 0x2f) {
        ignored.otherMeta += 1;
      }

      if (metaType === 0x2f) {
        if (length.value !== 0) fail('The MIDI end-of-track event is malformed.');
        break;
      }
    } else if (status === 0xf0 || status === 0xf7) {
      const length = readVarLength(bytes, offset, end);
      offset = length.nextOffset;
      ensureRange(bytes, offset, length.value, end);
      offset += length.value;
      ignored.sysex += 1;
    } else if (status >= 0x80 && status <= 0xef) {
      const command = status & 0xf0;
      const channel = status & 0x0f;
      const first = readDataByte(bytes, offset, end);
      offset = first.nextOffset;
      const needsSecond = command !== 0xc0 && command !== 0xd0;
      let second = { value: 0, nextOffset: offset };
      if (needsSecond) {
        second = readDataByte(bytes, offset, end);
        offset = second.nextOffset;
      }

      if (command === 0x90 && second.value > 0) {
        counters.noteOns += 1;
        if (counters.noteOns > MAX_MIDI_NOTES) fail('The MIDI file contains too many notes (limit: 100,000).');
        const key = channel + ':' + first.value;
        const queue = active.get(key) ?? [];
        queue.push({ pitch: first.value, velocity: second.value, channel, startTick: tick });
        active.set(key, queue);
      } else if (command === 0x80 || (command === 0x90 && second.value === 0)) {
        const key = channel + ':' + first.value;
        const queue = active.get(key);
        const open = queue?.shift();
        if (!open) {
          ignored.unmatchedNoteOffs += 1;
        } else {
          notes.push({
            pitch: open.pitch,
            velocity: open.velocity,
            channel: open.channel,
            startTick: open.startTick,
            endTick: Math.max(tick, open.startTick + 1),
          });
          if (queue?.length === 0) active.delete(key);
        }
      } else if (command === 0xc0) {
        ignored.programChange += 1;
      } else if (command === 0xb0) {
        ignored.controlChange += 1;
      } else if (command === 0xe0) {
        ignored.pitchBend += 1;
      } else if (command === 0xd0) {
        ignored.channelPressure += 1;
      } else if (command === 0xa0) {
        ignored.polyPressure += 1;
      } else {
        ignored.otherChannel += 1;
      }
    } else {
      fail('The MIDI file contains an unsupported system event.');
    }

    eventIndex += 1;
  }

  for (const queue of active.values()) {
    for (const open of queue) {
      notes.push({
        pitch: open.pitch,
        velocity: open.velocity,
        channel: open.channel,
        startTick: open.startTick,
        endTick: Math.max(tick, open.startTick + 1),
      });
      ignored.unclosedNotes += 1;
    }
  }

  return { name: name || 'MIDI Track ' + (trackIndex + 1), notes };
}

export function parseStandardMidi(input: Uint8Array): ParsedMidiFile {
  if (input.byteLength > MAX_MIDI_FILE_BYTES) fail('The MIDI file is larger than 10 MiB.');
  if (input.byteLength < 14) fail('The selected file is too small to be a Standard MIDI File.');
  if (readTag(input, 0) !== 'MThd') fail('The selected file is not a Standard MIDI File.');

  const headerLength = readU32(input, 4);
  if (headerLength < 6 || headerLength > 1024) fail('The MIDI header has an unsupported length.');
  ensureRange(input, 8, headerLength);

  const rawFormat = readU16(input, 8);
  if (rawFormat !== 0 && rawFormat !== 1) {
    if (rawFormat === 2) fail('MIDI Type 2 contains asynchronous sequences and is not supported.');
    fail('Only Standard MIDI File Type 0 and Type 1 are supported.');
  }
  const trackCount = readU16(input, 10);
  if (trackCount < 1 || trackCount > MAX_MIDI_TRACKS) fail('The MIDI file must contain between 1 and 128 tracks.');
  if (rawFormat === 0 && trackCount !== 1) fail('A Type 0 MIDI file must contain exactly one track.');

  const division = readU16(input, 12);
  if ((division & 0x8000) !== 0) fail('SMPTE time division is not supported; export the MIDI file with PPQ timing.');
  const ppq = division & 0x7fff;
  if (ppq < 1 || ppq > 9600) fail('The MIDI PPQ resolution is outside the supported range (1–9,600).');

  let offset = 8 + headerLength;
  const rawTempoEvents: RawTempoEvent[] = [];
  const rawTimeSignatures: RawTimeSignatureEvent[] = [];
  const ignored = createIgnoredEvents();
  const counters = { events: 0, noteOns: 0 };
  const rawTracks: ParsedTrack[] = [];

  for (let trackIndex = 0; trackIndex < trackCount; trackIndex += 1) {
    if (readTag(input, offset) !== 'MTrk') fail('The MIDI file is missing a required track chunk.');
    const trackLength = readU32(input, offset + 4);
    const trackStart = offset + 8;
    const trackEnd = trackStart + trackLength;
    ensureRange(input, trackStart, trackLength);
    rawTracks.push(parseTrack(input, trackStart, trackEnd, trackIndex, counters, rawTempoEvents, rawTimeSignatures, ignored));
    offset = trackEnd;
  }

  const sortedTempos = rawTempoEvents.sort((a, b) => a.tick - b.tick || a.trackIndex - b.trackIndex || a.eventIndex - b.eventIndex);
  const tempoByTick = new Map<number, number>();
  tempoByTick.set(0, 500_000);
  for (const event of sortedTempos) tempoByTick.set(event.tick, event.microsecondsPerQuarter);
  const effectiveTempos = [...tempoByTick.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([tick, microsecondsPerQuarter]) => ({
      tick,
      microsecondsPerQuarter,
      bpm: 60_000_000 / microsecondsPerQuarter,
    }));

  const secondsAtTick = (targetTick: number): number => {
    let elapsed = 0;
    let previousTick = 0;
    let previousTempo = 500_000;
    for (const event of effectiveTempos) {
      if (event.tick === 0) {
        previousTempo = event.microsecondsPerQuarter;
        continue;
      }
      if (event.tick > targetTick) break;
      elapsed += ((event.tick - previousTick) * previousTempo) / 1_000_000 / ppq;
      previousTick = event.tick;
      previousTempo = event.microsecondsPerQuarter;
    }
    return elapsed + ((targetTick - previousTick) * previousTempo) / 1_000_000 / ppq;
  };

  const timeSignatures = rawTimeSignatures
    .sort((a, b) => a.tick - b.tick || a.trackIndex - b.trackIndex || a.eventIndex - b.eventIndex)
    .map(({ tick, numerator, denominator }) => ({ tick, numerator, denominator }));
  const uniqueTempoValues = new Set(effectiveTempos.map((event) => event.microsecondsPerQuarter));
  const constantTempoBpm = uniqueTempoValues.size === 1 ? effectiveTempos[0]?.bpm ?? 120 : null;
  const uniqueSignatures = new Set(timeSignatures.map((event) => event.numerator + '/' + event.denominator));
  const constantTimeSignature = uniqueSignatures.size === 1
    ? { numerator: timeSignatures[0]?.numerator ?? 4, denominator: timeSignatures[0]?.denominator ?? 4 }
    : null;

  const warnings: string[] = [];
  if (constantTempoBpm === null) warnings.push('Tempo changes were converted to absolute seconds. Sonora uses one project tempo, so the existing project tempo is not changed.');
  if (timeSignatures.length > 0) warnings.push('Time-signature events are shown in the import report but are not applied to Sonora.');
  const ignoredCount = Object.values(ignored).reduce((sum, value) => sum + value, 0);
  if (ignoredCount > 0) warnings.push(ignoredCount + ' non-note events or unmatched note events were not imported.');
  if (ignored.unclosedNotes > 0) warnings.push(ignored.unclosedNotes + ' note(s) without a matching note-off were closed at the end of their track.');

  const tracks: MidiTrackData[] = [];
  let durationSeconds = 0;
  let emptyTrackCount = 0;
  for (const rawTrack of rawTracks) {
    const notes = rawTrack.notes
      .map((note) => {
        const start = secondsAtTick(note.startTick);
        const end = secondsAtTick(note.endTick);
        return {
          pitch: note.pitch,
          velocity: note.velocity,
          channel: note.channel,
          start,
          duration: Math.max(0.001, end - start),
        };
      })
      .filter((note) => Number.isFinite(note.start) && Number.isFinite(note.duration) && note.start >= 0 && note.duration > 0)
      .sort((a, b) => a.start - b.start || a.pitch - b.pitch);

    if (notes.length === 0) {
      emptyTrackCount += 1;
      continue;
    }
    const trackDuration = notes.reduce((maximum, note) => Math.max(maximum, note.start + note.duration), 0);
    if (trackDuration > MAX_MIDI_DURATION_SECONDS) fail('The MIDI timeline exceeds the two-hour import limit.');
    durationSeconds = Math.max(durationSeconds, trackDuration);
    tracks.push({ name: rawTrack.name, notes, durationSeconds: trackDuration });
  }

  if (tracks.length === 0) fail('No complete MIDI note regions were found in this file.');
  if (emptyTrackCount > 0) warnings.push(emptyTrackCount + ' empty MIDI track(s) were skipped.');
  return {
    format: rawFormat,
    ppq,
    tracks,
    tempoEvents: effectiveTempos,
    timeSignatures,
    constantTempoBpm,
    constantTimeSignature,
    totalNotes: tracks.reduce((sum, track) => sum + track.notes.length, 0),
    durationSeconds,
    emptyTrackCount,
    ignoredEvents: ignored,
    warnings,
  };
}

const COMPOUND_FILE_SIGNATURE = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];

function hasPrefix(bytes: Uint8Array, signature: number[]): boolean {
  return signature.every((value, index) => bytes[index] === value);
}

export function detectDawFileFormat(fileName: string, prefix: Uint8Array, fileSize: number): DawFileDetection {
  const extension = fileName.toLowerCase().split('.').pop() ?? '';
  const prefixTag = prefix.byteLength >= 4 ? readTag(prefix, 0) : '';
  const isMidi = prefixTag === 'MThd' || extension === 'mid' || extension === 'midi';
  if (isMidi) {
    if (fileSize > MAX_MIDI_FILE_BYTES) {
      return { format: 'midi', status: 'invalid', label: 'Standard MIDI', reason: 'The file is larger than 10 MiB.', guidance: 'Export a smaller Type 0 or Type 1 MIDI file.' };
    }
    if (prefix.byteLength < 14 || prefixTag !== 'MThd') {
      return { format: 'midi', status: 'invalid', label: 'Standard MIDI', reason: 'The file extension is MIDI, but the MThd header is missing.', guidance: 'Choose a valid .mid or .midi file.' };
    }
    return { format: 'midi', status: 'supported', label: 'Standard MIDI', reason: 'Type 0/1 MIDI note regions can be imported as non-playable reference clips.', guidance: 'Sonora imports track names, note events and timing metadata only.' };
  }

  if (extension === 'als') {
    if (prefix[0] === 0x1f && prefix[1] === 0x8b) {
      return { format: 'ableton', status: 'unsupported', label: 'Ableton Live Set', reason: 'The .als file is a gzip-compressed XML session. Native session reconstruction is not enabled in this release.', guidance: 'In Ableton, use Collect All and Save, then export consolidated WAV stems from the same start point. Export a MIDI file too if you need note/tempo reference.' };
    }
    return { format: 'ableton', status: 'invalid', label: 'Ableton Live Set', reason: 'The .als extension is present, but the gzip signature is missing.', guidance: 'Choose a valid Ableton Live Set or export WAV stems and MIDI.' };
  }

  if (extension === 'flp') {
    const tag = prefix.byteLength >= 4 ? readTag(prefix, 0) : '';
    if (tag === 'FLhd' || tag === 'FLdt') {
      return { format: 'fl-studio', status: 'unsupported', label: 'FL Studio project', reason: 'The .flp file uses FL Studio’s proprietary binary event format; Sonora does not parse it.', guidance: 'Export consolidated WAV stems from the same start point and export MIDI where available.' };
    }
    return { format: 'fl-studio', status: 'invalid', label: 'FL Studio project', reason: 'The FLP header is not recognized.', guidance: 'Choose a valid .flp file or export WAV stems and MIDI.' };
  }

  if (extension === 'logicx') {
    return { format: 'logic-pro', status: 'unsupported', label: 'Logic Pro project', reason: 'A .logicx project is a macOS package containing an undocumented binary ProjectData file; browser import is not enabled.', guidance: 'Export consolidated WAV stems from the same start point and export a MIDI file for note/tempo reference.' };
  }

  if (extension === 'aaf') {
    if (hasPrefix(prefix, COMPOUND_FILE_SIGNATURE)) {
      return { format: 'aaf', status: 'unsupported', label: 'AAF interchange', reason: 'AAF is a structured-storage interchange format, but its essence and application-specific metadata are not parsed in this release.', guidance: 'If your DAW offers AAF and WAV stems, keep the AAF for archival and import the stems into Sonora.' };
    }
    return { format: 'aaf', status: 'invalid', label: 'AAF interchange', reason: 'The AAF structured-storage signature is not recognized.', guidance: 'Choose a valid AAF file or export WAV stems and MIDI.' };
  }

  if (extension === 'omf') {
    return { format: 'omf', status: 'unsupported', label: 'OMF interchange', reason: 'OMF is a legacy interchange format and is not parsed in this release.', guidance: 'Prefer AAF if available; otherwise export consolidated WAV stems and MIDI.' };
  }

  return {
    format: 'unknown',
    status: 'unsupported',
    label: 'Unknown session format',
    reason: 'This file type is not supported by the DAW import preview.',
    guidance: 'Export consolidated WAV stems and a MIDI reference file from your DAW.',
  };
}
