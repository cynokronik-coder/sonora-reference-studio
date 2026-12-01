import { describe, expect, it } from 'vitest';
import {
  MAX_MIDI_FILE_BYTES,
  detectDawFileFormat,
  parseStandardMidi,
} from './midi';

function ascii(value: string): number[] {
  return Array.from(value, (character) => character.charCodeAt(0));
}

function u16(value: number): number[] {
  return [(value >>> 8) & 0xff, value & 0xff];
}

function u32(value: number): number[] {
  return [(value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff];
}

function variableLength(value: number): number[] {
  let remaining = value & 0x7f;
  const bytes = [];
  while ((value >>= 7) > 0) {
    remaining <<= 8;
    remaining |= ((value & 0x7f) | 0x80);
  }
  while (true) {
    bytes.push(remaining & 0xff);
    if (remaining & 0x80) remaining >>= 8;
    else break;
  }
  return bytes;
}

function trackChunk(events: number[]): number[] {
  return [...ascii('MTrk'), ...u32(events.length), ...events];
}

function smf(format: number, ppq: number, tracks: number[][]): Uint8Array {
  const header = [...ascii('MThd'), ...u32(6), ...u16(format), ...u16(tracks.length), ...u16(ppq)];
  return Uint8Array.from([...header, ...tracks.flatMap(trackChunk)]);
}

const endOfTrack = [0x00, 0xff, 0x2f, 0x00];

describe('Standard MIDI File import', () => {
  it('imports Type 1 track names, notes, tempo and time-signature metadata', () => {
    const conductor = [
      0x00, 0xff, 0x03, 0x05, ...ascii('Guide'),
      0x00, 0xff, 0x51, 0x03, 0x07, 0xa1, 0x20,
      0x00, 0xff, 0x58, 0x04, 0x04, 0x02, 0x18, 0x08,
      ...endOfTrack,
    ];
    const piano = [
      0x00, 0xff, 0x03, 0x05, ...ascii('Piano'),
      0x00, 0x90, 0x3c, 0x64,
      ...variableLength(480), 0x3c, 0x00,
      ...endOfTrack,
    ];

    const parsed = parseStandardMidi(smf(1, 480, [conductor, piano]));

    expect(parsed).toMatchObject({
      format: 1,
      ppq: 480,
      totalNotes: 1,
      constantTempoBpm: 120,
      constantTimeSignature: { numerator: 4, denominator: 4 },
      durationSeconds: 0.5,
    });
    expect(parsed.tracks).toHaveLength(1);
    expect(parsed.tracks[0]).toMatchObject({
      name: 'Piano',
      durationSeconds: 0.5,
      notes: [{ pitch: 60, velocity: 100, channel: 0, start: 0, duration: 0.5 }],
    });
  });

  it('converts a tempo map into absolute seconds and does not flatten it to one BPM', () => {
    const conductor = [
      0x00, 0xff, 0x51, 0x03, 0x07, 0xa1, 0x20,
      ...variableLength(480), 0xff, 0x51, 0x03, 0x0f, 0x42, 0x40,
      ...endOfTrack,
    ];
    const notes = [
      0x00, 0x90, 0x3c, 0x64,
      ...variableLength(960), 0x80, 0x3c, 0x40,
      ...endOfTrack,
    ];

    const parsed = parseStandardMidi(smf(1, 480, [conductor, notes]));

    expect(parsed.constantTempoBpm).toBeNull();
    expect(parsed.tempoEvents.map((event) => event.bpm)).toEqual([120, 60]);
    expect(parsed.tracks[0]?.notes[0]?.duration).toBe(1.5);
    expect(parsed.warnings.some((warning) => warning.includes('Tempo changes'))).toBe(true);
  });

  it('treats note-on with velocity zero as note-off and supports running status', () => {
    const events = [
      0x00, 0x90, 0x3c, 0x50,
      ...variableLength(240), 0x3c, 0x00,
      ...endOfTrack,
    ];
    const parsed = parseStandardMidi(smf(0, 480, [events]));
    expect(parsed.totalNotes).toBe(1);
    expect(parsed.tracks[0]?.notes[0]?.duration).toBe(0.25);
  });

  it('closes unmatched open notes at the end of the track and reports them', () => {
    const events = [0x00, 0x90, 0x40, 0x60, ...variableLength(240), ...endOfTrack];
    const parsed = parseStandardMidi(smf(0, 480, [events]));
    expect(parsed.totalNotes).toBe(1);
    expect(parsed.ignoredEvents.unclosedNotes).toBe(1);
    expect(parsed.warnings.some((warning) => warning.includes('without a matching note-off'))).toBe(true);
  });

  it('rejects Type 2, SMPTE timing, invalid running status and malformed chunks', () => {
    const oneNote = [0x00, 0x90, 0x3c, 0x64, 0x00, 0x80, 0x3c, 0x00, ...endOfTrack];
    expect(() => parseStandardMidi(smf(2, 480, [oneNote]))).toThrow(/Type 2/);
    expect(() => parseStandardMidi(smf(0, 0x8001, [oneNote]))).toThrow(/SMPTE/);
    expect(() => parseStandardMidi(smf(0, 480, [[0x00, 0x3c, 0x64, ...endOfTrack]]))).toThrow(/running status/);

    const valid = smf(0, 480, [oneNote]);
    const truncated = valid.slice(0, valid.length - 2);
    expect(() => parseStandardMidi(truncated)).toThrow(/truncated|chunk length/i);
  });

  it('rejects variable-length quantities longer than four bytes and oversized files', () => {
    const invalidVlq = [0x81, 0x81, 0x81, 0x81, 0x00, ...endOfTrack];
    expect(() => parseStandardMidi(smf(0, 480, [invalidVlq]))).toThrow(/variable-length/);
    expect(() => parseStandardMidi(new Uint8Array(MAX_MIDI_FILE_BYTES + 1))).toThrow(/10 MiB/);
  });
});

describe('DAW file recognition', () => {
  it('recognizes Standard MIDI by header and rejects a misleading extension', () => {
    const bytes = smf(0, 480, [[0x00, 0x90, 0x3c, 0x64, 0x00, 0x80, 0x3c, 0x00, ...endOfTrack]]);
    expect(detectDawFileFormat('session.bin', bytes.slice(0, 16), bytes.length).status).toBe('supported');
    expect(detectDawFileFormat('broken.mid', Uint8Array.from([0x00, 0x01]), 2).status).toBe('invalid');
  });

  it('recognizes native session formats but leaves them unsupported', () => {
    expect(detectDawFileFormat('session.als', Uint8Array.from([0x1f, 0x8b, 0x08, 0x00]), 1024)).toMatchObject({
      format: 'ableton',
      status: 'unsupported',
    });
    expect(detectDawFileFormat('session.flp', Uint8Array.from(ascii('FLhd')), 1024).status).toBe('unsupported');
    expect(detectDawFileFormat('session.logicx', new Uint8Array(8), 1024).status).toBe('unsupported');
    expect(detectDawFileFormat('session.aaf', Uint8Array.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]), 1024).status).toBe('unsupported');
    expect(detectDawFileFormat('session.omf', new Uint8Array(8), 1024).status).toBe('unsupported');
  });
});
