# DAW session import — compatibility research and roadmap

**Version:** 1.0  
**Date:** 2026-12-01  
**Task:** 45 — DAW session import  
**Implementation branch:** `feat/daw-session-import-45-20261201`

## Executive decision

Sonora's current project model is an audio mixing timeline, not a general-purpose DAW interchange model. A track currently stores audio clips with an `assetId`, timeline start, source offset and duration in seconds. A project stores one constant tempo. It does not store MIDI note events, tempo maps, time-signature maps, arrangement markers or DAW-native device graphs.

The safest first vertical slice is therefore **Standard MIDI File (SMF) Type 0/1 as a read-only MIDI reference**, not a claim of full DAW-session reconstruction. MIDI note events can be represented faithfully as reference regions and displayed on the Sonora timeline. They are not rendered or played by Sonora's audio engine. Native Ableton, FL Studio, Logic, AAF and OMF files remain explicitly unsupported in this release; the UI recognizes them and gives an export-stems/MIDI guide.

No third-party plug-in state, device chain, automation, sidechain, bus routing or proprietary mixer mapping is reconstructed.

## Format compatibility matrix

| Format | Container / structure | Documentation and parser evidence | Fidelity risk | Release status |
|---|---|---|---|---|
| Ableton Live `.als` | Gzip-compressed XML. Track/clip/device/automation data is XML; audio samples are normally external file references unless collected with the project. | Ableton's manual documents arrangement/session concepts and that Live Clips contain sample references rather than embedded audio. No stable public ALS schema was found. Third-party parsers are reverse-engineered and version-sensitive. | High. Session View and Arrangement View are separate; warping, loop offsets, take lanes, comping, automation, groups, device state, routing and missing external media cannot be assumed equivalent. | **Detected, unsupported.** Future partial support only after versioned fixtures and safe media matching. |
| FL Studio `.flp` | Proprietary binary chunk/event stream (commonly identified by `FLhd` / `FLdt` signatures), not a plain XML or ZIP session. | Image-Line's project format is not a stable public interchange schema. PyFLP is an unofficial Python parser with partial feature coverage. Its repository is GPL-3.0, so it is not a drop-in dependency for Sonora's proprietary client. | High. Pattern/playlist semantics, automation clips, plugin state, generators, mixer routing and version changes are not guaranteed to map. | **Detected, unsupported.** Export consolidated audio stems and MIDI where available. |
| Logic Pro `.logicx` | macOS package/bundle directory. Common contents include `MetaData.plist`, alternatives and a binary `ProjectData` chunk stream, plus media. | Apple does not publish the ProjectData schema. Public analyzers describe it as undocumented and only partially reverse-engineered. The reviewed `logicx-analyzer` and `loov/logicx` projects are GPL-3.0-or-later. A separate MIT writer is template-based and is not a general reader. | Very high. Bundle alternatives, undo history, custom track names, AU plug-ins, regions, MIDI sequences and binary chunk variants are version-sensitive. Browser file inputs also do not naturally select a macOS package directory as one file. | **Detected by extension, unsupported.** Export audio stems and a MIDI reference file. |
| Standard MIDI `.mid` / `.midi` | Documented Standard MIDI File: `MThd` header and `MTrk` chunks, delta-time variable-length quantities, channel events and meta events. Type 0 and Type 1 use one or multiple synchronous tracks; Type 2 is asynchronous. Time division can be PPQ or SMPTE. | MIDI Association SMF specification. JavaScript parsers such as `@tonejs/midi` are MIT-licensed, but Sonora can implement the limited Type 0/1 subset without another runtime dependency. | Medium. MIDI has notes and metadata, not audio. Program changes, controllers, pitch bend, SysEx, instrument patches and time-signature/tempo maps are not part of Sonora's current audio model. | **Supported vertical slice:** Type 0/1, PPQ timing, track names, note-on/off, tempo and time-signature metadata. Imported regions are visual reference only; no MIDI instrument playback. |
| AAF `.aaf` | Structured-storage container (a file-system-like object store) holding essence and compositional metadata; can contain or reference audio and other media. | AAF Association's public Object Specification describes essence plus composition metadata. AAF SDK is offered under a no-charge/royalty-free adoption model; `pyaaf2` is MIT-licensed but is a Python implementation, not a browser-native dependency. | Medium–high. AAF defines rich interchange, but applications implement different levels; private extensions, essence codecs, effects and vendor-specific metadata vary. | **Detected, unsupported.** Revisit with a bounded read-only parser and real Pro Tools/AAF fixtures. |
| OMF `.omf` | Legacy Avid-developed Open Media Framework interchange container; commonly encountered as binary structured media interchange. | AAF Association's specification describes OMF as an earlier interchange step that was not widely adopted by other imaging-tool vendors. Current maintained browser-side parser evidence is weak. | High. Legacy export profiles vary; do not assume plug-in settings, sidechains, proprietary routing or all automation survive. | **Detected, unsupported.** Prefer AAF where available; otherwise export consolidated stems and MIDI. |

## Parser and licence review

| Candidate | Licence / runtime | Decision |
|---|---|---|
| `@live-daw-tools/als-parser` | Repository contains an MIT licence file while its package metadata declares ISC; Node-oriented dependencies include XML tooling and filesystem/CLI code. | Not installed. The licence metadata discrepancy and Node-specific design require clarification and a browser-safe audit first. |
| `PyFLP` | GPL-3.0, Python, unofficial/partial FLP parser. | Not installed; avoid introducing GPL code into the proprietary Sonora client. |
| `logicx-analyzer`, `loov/logicx` | GPL-3.0-or-later; Python and Go respectively; reverse-engineered read-only parsers. | Not installed; proprietary Logic format remains unsupported. |
| `LogicProFormatWriter` | MIT, reverse-engineered writer based on donor projects/templates. | Not installed; a writer is not evidence of a stable reader or safe general-purpose importer. |
| `pyaaf2` | MIT, Python; useful reference implementation for AAF object structures. | Not installed; a Python runtime/service would add deployment and security scope. |
| `@tonejs/midi` | MIT, JavaScript parser. | Reviewed as an option; the first SMF subset is small enough to implement locally with explicit bounds and fixtures. |

No external parser source has been copied into Sonora. No third-party parser dependency was installed.

## Sonora model audit

- `ClipState` is audio-only and requires an `assetId`; its start, source offset and duration are seconds.
- `TrackState` has audio `clips`, mixer state, sends, processors and Sonora automation; it has no MIDI event region.
- `ProjectState.tempo` is one scalar, not a tempo map. There is no project time-signature map or marker lane.
- The audio engine, analysis and export pipeline consume audio assets/clips. A MIDI reference must not be passed to those paths as if it were audio.
- Existing track kinds include `instrument`, so a MIDI reference can be attached to a clearly labelled instrument/reference track without creating fake audio assets.

## Implemented SMF subset

- Accept Type 0 and Type 1 SMF with PPQ timing only.
- Parse track names, note-on/note-off (including note-on with velocity zero), tempo and time-signature meta events.
- Convert ticks to seconds using the complete tempo-event map before storing note positions. If there are multiple tempo changes, preserve the resulting absolute seconds and warn that Sonora's single project tempo is not changed.
- Map each non-empty MIDI track to one Sonora `instrument` track with one read-only MIDI reference region.
- Display note regions on the Studio timeline. They do not enter the audio DSP, analysis, reference-match, mastering or export pipelines.
- Do not import program changes, control changes, pitch bend, SysEx, plug-in/preset state, MIDI instruments or DAW routing. Report ignored event categories.
- Reject Type 2, SMPTE division, malformed chunks, invalid variable-length values and files outside the documented resource limits.

## Security boundaries

### Current implementation

- Maximum MIDI file size: 10 MiB.
- Maximum tracks: 128.
- Maximum events: 200,000 total.
- Maximum note events: 100,000.
- PPQ division: 1–9,600; SMPTE division is rejected.
- Maximum resulting timeline duration: 2 hours.
- Every chunk/event read is bounds-checked; variable-length quantities are limited to four bytes.
- Parsing happens before project mutation. Cancel leaves the project unchanged. Confirmed import is committed as one project mutation and can be reverted with Sonora Undo.
- Native XML, ZIP, FLP, Logic bundle, AAF and OMF payloads are **not unpacked or parsed**. No path from those files is resolved or written to disk.

### Required gates before future native/archive support

- **Gzip/XML (.als):** compressed and inflated size caps; maximum compression ratio; reject DTD/entity declarations; cap XML node count/depth; never resolve a referenced sample path against the host filesystem; use references only for safe display and explicit user file matching.
- **ZIP/package imports:** cap entry count, per-entry and total inflated bytes, and compression ratio; reject absolute paths, `..`, backslashes, symlinks, duplicate case-folded names and path collisions; stage in memory or an isolated temporary area and never write outside it.
- **Binary formats (.flp, ProjectData, AAF/OMF):** validate every offset/length before allocation; cap chunk/sector counts and total decoded bytes; reject cyclic or overlapping references; fuzz malformed/truncated inputs.
- Keep the preview read-only. Do not save assets, tracks or project metadata until the user confirms the complete import.

## UX and rollback contract

- The **Import DAW session** action is available from Projects, not as a permanent Studio panel.
- The dialog identifies the file format, reports support and limitations, previews the track/note mapping, and offers Cancel or Import.
- Unsupported native formats remain unsupported and show concise export guidance: consolidated WAV stems (same start, same sample rate/bit depth) plus a MIDI file containing tempo/time-signature/marker information when possible.
- No project mutation occurs during file selection or preview. A confirmed MIDI import adds all reference tracks in one undoable mutation. Cancel before confirmation discards the preview.

## Roadmap

1. **Now — SMF Type 0/1 reference import.** Complete the bounded parser, timeline reference view, preview, unsupported-format guidance, fixtures and browser smoke.
2. **Next — stem package import.** Define a documented manifest for audio files, track names, start positions and optional MIDI; implement ZIP safety only when archive staging and rollback are tested.
3. **Then — Ableton Live partial import.** Start with collected audio media, track names, tempo and verified arrangement audio clips only. Require fixtures from multiple Live versions; reject unsupported warping/loop/take-lane cases rather than guessing.
4. **AAF — read-only compatibility research.** Evaluate AAF SDK/runtime options and supported essence codecs; add only metadata and audio segments that round-trip against real application exports.
5. **FL Studio / Logic Pro.** Keep unsupported until a permissively licensed, maintained parser or a documented vendor interchange API exists and can be tested against versioned fixtures.
6. **OMF.** Low priority; prefer AAF or stems/MIDI. Do not promise plug-in state or routing reconstruction.

## References

- Ableton Live 12 Manual — [Arrangement View](https://www.ableton.com/en/manual/arrangement-view/) and [Automation](https://www.ableton.com/en/live-manual/12/automation/).
- Ableton Live Manual — [Live Clips reference samples rather than embedding them](https://downloads.ableton.com/manuals/82/ableton_live_manual_en.pdf#page=53).
- Community ALS structure reference (reverse-engineered; not an Ableton specification): [aesthetic.computer/core — Ableton ALS structure](https://tangled.org/aesthetic.computer/core/blob/help-aesel-relay/docs/ableton-als-structure.md).
- Standard MIDI Files — [MIDI Association specifications](https://midi.org/specifications).
- AAF Association — [AAF Object Specification](https://aafassociation.org/specs/object_spec.html).
- PyFLP — [source and feature matrix](https://github.com/demberto/PyFLP), [GPL-3.0 licence](https://github.com/demberto/PyFLP/blob/master/LICENSE).
- Logic reverse engineering — [logicx-analyzer](https://github.com/geoffmyers/logicx-analyzer), [loov/logicx](https://github.com/loov/logicx), [LogicProFormatWriter](https://github.com/jonkubis/LogicProFormatWriter).
- AAF parser reference — [pyaaf2](https://github.com/markreidvfx/pyaaf2).
- ALS parser candidate reviewed but not installed — [live-daw-tools/als-parser](https://github.com/live-daw-tools/als-parser).

This document describes compatibility evidence and the implemented subset. It is not a promise that Sonora can open or reproduce full native DAW sessions.