# Sonora DAW session import — compatibility review

**Task:** 45  
**Version:** 1.0  
**Review date:** 2026-12-01  
**Repository baseline:** main at c8f04bf79be9947a61d1d78597266fb41b735295  
**Status:** research and roadmap complete; native DAW-session import remains unsupported  
**Scope:** documentation only. No application code, project data, billing, entitlements, Stripe, Render or production settings changed.

## Executive decision

Do **not** ship an “Import DAW session” action that appears to import sessions when Sonora cannot faithfully reconstruct them.

At this baseline Sonora imports decoded audio files only. Its project model contains audio clips that reference decoded audio assets, one scalar project tempo, track/bus processors and automation lanes. It does not contain MIDI note/event sequences, a tempo map, time-signature map, plugin-state containers, DAW-specific routing graphs or a general interchange-session graph. The Studio file picker accepts audio formats; the store decodes each selected file into PCM and creates audio clips. The current model therefore cannot faithfully reconstruct a full Ableton, FL Studio, Logic, AAF or OMF session.

**Current support status: all requested session formats are unsupported.** This is an intentional compatibility boundary, not a failed import that should be hidden behind a permissive parser.

The safe near-term workflow is to export aligned audio stems from the source DAW and import those files through Sonora’s existing Add audio flow. A MIDI file may be retained as a companion archival file, but Sonora does not currently import or play MIDI events.

## 1. Sonora baseline audit

Reviewed on main:

- **src/audio/model/types.ts:** ProjectState.tempo is a single number; TrackState.clips contains audio asset IDs and second-based clip start/offset/duration; processor nodes store Sonora processor IDs and parameter values.
- **src/audio/model/project.ts:** project helpers resolve audio asset IDs from targets, references and audio clips.
- **src/state/store.ts:** importFiles(files, role) calls decodeAudioFile, creates local audio assets and audio clips. It has no DAW-session parser or session import transaction.
- **src/audio/io/decode.ts:** accepted imports are decoded audio formats, not project containers or MIDI.
- **src/ui/Primitives.tsx:** AUDIO_ACCEPT is limited to WAV, AIFF, FLAC, MP3, M4A, AAC and OGG.
- **src/screens/Studio.tsx:** the current entry point is Add audio; there is no separate DAW-session import surface.

Consequences:

1. Audio clips can be represented after their source media has been decoded and assigned a Sonora asset ID.
2. A scalar tempo cannot preserve a DAW tempo map or tempo automation.
3. The current audio clip model cannot preserve MIDI notes, controllers, expression, program changes or instrument assignments.
4. A Sonora processor node is not a DAW plug-in instance. Mapping a plug-in by its display name would not preserve its binary state, parameter automation, routing or sound.
5. Existing sends and sidechain references are Sonora-specific track/bus relationships. A partial mapping must not imply that proprietary DAW routing was restored.

## 2. Compatibility matrix

| Format | Container / disclosure | Useful data potentially available | Main blockers | Decision |
|---|---|---|---|---|
| Ableton Live .als | Community reverse engineering describes gzip-compressed XML. Ableton officially identifies .als as a Live Set, but does not publish a stable full schema. Live Sets reference media and version-specific object trees. | Set creator/version, tempo, track types/names, some clip and sample-reference metadata in known versions. | Undocumented, version-sensitive structure; media paths may point outside the selected file; clip warp, automation, racks, Max for Live, plug-in state, sends and routing require much more than XML parsing. | **Unsupported.** Reassess a limited read-only audio-clip subset only after versioned fixtures and native Live validation. |
| FL Studio .flp | Native binary event/chunk stream. PRONOM records the FLhd signature. FL Studio’s manual says the project stores project data but not all used sample data; a ZIP project package can include certain samples. | Metadata, tempo, channel/pattern/note data, some mixer and plug-in references through community parsers. | Binary format evolves; samples may be external; plug-in state and routing are not generically portable; community parsers expose different subsets. | **Unsupported.** A parser may be useful for inspection later, but current Sonora cannot map the full arrangement/instrument graph. |
| Logic Pro .logicx | macOS package/bundle, not necessarily a single ordinary file. Library of Congress describes the format as proprietary and not publicly documented. | Package assets and reverse-engineered project metadata, tracks, regions, tempo and plug-in references. | Proprietary undocumented binary chunks; package directory semantics; platform-specific assumptions; plug-in and instrument state cannot be recreated in Sonora. | **Unsupported.** Do not depend on GPL-3.0 reverse-engineering tools without a separate licensing review. |
| Standard MIDI .mid / .midi | Published Standard MIDI File (SMF) chunk format. Supports format 0, 1 and 2, time-stamped events, multiple tracks, tempo/time-signature and text metadata. | Notes, controllers, program changes, track names, tempo and time-signature events. | MIDI is symbolic data, not rendered audio. Sonora has no MIDI event/note model, MIDI instrument engine or tempo-map model. | **Unsupported as a session import.** Revisit only after MIDI data model and playback/rendering exist. |
| AAF | Published AMWA AAF data model and structured-storage mapping; commonly Compound File Binary structured storage with linked or embedded media. | Timeline composition, source references, audio essence and metadata, depending on the AAF profile and authoring application. | Broad standard/profile variation; complex media references and essence; AAF SDK licensing includes additional patent-rights caveats; parser is not part of Sonora’s current browser stack. | **Unsupported.** Potential later server-side/native adapter only after legal and security review. |
| OMF | Legacy Avid interchange format with separate developer libraries. AMWA states that the OMF libraries needed by its AAF/OMF converter are no longer bundled with the AAF SDK and lists legacy Win32/MSVC 6 or IRIX/MIPSPro builds. | Older editorial audio timelines and media references. | Legacy ecosystem, toolchain and library availability; no current Sonora model or tested parser. | **Unsupported; lowest priority.** Prefer aligned WAV stems. |

### 2.1 Ableton Live parser candidates

- [Ableton — Live-specific file types](https://help.ableton.com/hc/en-us/articles/209769625-Live-specific-file-types) confirms that .als is a Live Set/template type. This is not a published schema.
- [Ableton — Using Sets exported by iOS apps](https://help.ableton.com/hc/en-us/articles/206905710-Using-Sets-exported-by-iOS-apps) shows that a project folder can contain the Set plus the required audio files, and that some exports contain both audio-rendered parts and MIDI clips.
- [ts-als](https://github.com/SpendLessDaw/ts-als) is an MIT-licensed TypeScript/Node parser (README and LICENSE reviewed on 2026-12-01). Its own README calls it experimental alpha, requires Node 24+, targets selected Live 10/11/12 files, reports 15 public ALS fixtures plus a private corpus, and explicitly says native Live open/playback/save/reopen validation has not been performed. It has configurable gzip/XML limits and sample-path inspection, but it does not provide a complete Sonora mapping.
- [fmtals](https://github.com/adriensalon/fmtals) is MIT-licensed, but is a C++17 reverse-engineered parser. It is not a drop-in browser/TypeScript component.
- [als-parser](https://github.com/ununu-p2p/als-parser) declares ISC in its package metadata, but its README says the project is under construction; it depends on an older Node/XML stack.

**Decision:** do not install any candidate yet. The available parser evidence is not enough to claim full session compatibility or to validate native Live interoperability. A future adapter may inspect a strictly bounded, read-only subset in a worker/server process, but must reject unknown versions and unsupported structures rather than guessing.

### 2.2 FL Studio parser candidates

- [Image-Line — Project File](https://www.image-line.com/fl-studio-learning-content/fl-studio-online-manual/html/fformats_project.htm) states that .flp retains project data but not all used samples; a zipped project packages the FLP and certain samples/presets.
- [Image-Line — Exporting Audio & MIDI](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/fformats_save_export.htm) documents Split Mixer Tracks and separate Playlist-track export. The manual also notes that Master FX and sidechain behavior differ between export modes.
- [SpendLessDaw/ts-flp](https://github.com/SpendLessDaw/ts-flp) is MIT-licensed (LICENSE inspected). It targets Node.js 18+, reads metadata/BPM, sample references and some plug-in names, and preserves untargeted bytes. Its own README says it is not a full editor for patterns, mixer, playlist or automation and its integration tests require private FLP fixtures that are not included in the repository.
- [dawhubapp/flpdiff](https://github.com/dawhubapp/flpdiff) is MIT-licensed and describes a clean-room TypeScript parser for semantic FLP diffing. Its published use case is inspection/diff, not a complete import-to-another-DAW mapping; its CLI is Bun-based.
- [PyFLP](https://github.com/demberto/PyFLP) is an established Python parser, but is GPL-3.0. A GPL dependency is not adopted for Sonora’s proprietary/commercial distribution without legal review.

**Decision:** unsupported. A metadata inspector is not a faithful session importer. No parser dependency is added.

### 2.3 Logic Pro parser candidates

- [Apple — Save a Logic Pro project as a package](https://support.apple.com/en-vn/101624) describes the package as including audio files and other project assets.
- [Library of Congress — Logic Pro Project Format](https://www.loc.gov/preservation/digital/formats/fdd/fdd000640.shtml) classifies .logicx as a proprietary package/bundle with no public format documentation and says Logic Pro is required to read/write it.
- [LPX Explorer](https://github.com/rhydlewis/lpx-explorer) is a read-only macOS/Tauri/Rust inspector for an undocumented format and is GPL-3.0-or-later. It is not a cross-platform browser import library.
- [loov/logicx](https://github.com/loov/logicx) is an unofficial reverse-engineered Go parser, GPL-3.0-or-later; its README warns that it may skip unknown structures and can break as Logic changes.

**Decision:** unsupported. Do not copy GPL parser code into Sonora or promise Logic-version coverage. A future commercial implementation needs its own format/legal review and a broad fixture corpus.

### 2.4 MIDI

- [MIDI Association — Standard MIDI Files](https://midi.org/standard-midi-files) describes SMF as a mechanism for exchanging time-stamped MIDI data between programs, with tracks, sequences, tempo, time signatures and text metadata.
- [Library of Congress — Standard MIDI File Format](https://www.loc.gov/preservation/digital/formats/fdd/fdd000119.shtml) classifies SMF as a documented symbolic wrapper format and notes that it does not contain rendered sound.

**Decision:** unsupported for now. Even though SMF is much more open and structured than proprietary DAW projects, importing notes into a Sonora audio-only clip model would either discard the note data or create silent tracks. Neither is acceptable. Keep the original MIDI file alongside the DAW project; render audio stems for Sonora.

### 2.5 AAF and OMF

- [AMWA — AAF developer tools and standards](https://aafassociation.org/developers.html) publishes the AAF data model (MS-01), structured-storage mapping (MS-02), and structured-storage specification (MS-03).
- [AMWA — Developer libraries](https://www.amwa.tv/developers) publishes AAF SDK sources and libraries. It also states that OMF developer libraries needed by the AAF/OMF converter are separate and describes old Win32/MSVC 6 and IRIX/MIPSPro platforms.
- [pyaaf2](https://github.com/markreidvfx/pyaaf2) is MIT-licensed (LICENSE inspected), pure Python, and supports reading/writing AAF and low-level Compound File Binary access. It does not provide a ready-made browser parser or solve profile/media mapping.
- The [AAF SDK Public Source License v2.0](https://github.com/dneg/aaf/blob/master/LEGAL/AAFSDKPSL.TXT) explicitly warns that its source-code license does not itself grant all intellectual-property rights that may be needed to make and distribute AAF-compliant products. This is a legal review requirement, not a conclusion that AAF is prohibited.

**Decision:** AAF is the most standards-based interchange candidate, but it is not a safe MVP without a legal review, profile-specific fixtures, media essence mapping and an isolated parser. OMF remains unsupported and low priority.

## 3. Safe interim workflow — export stems

Until a real importer is supported, keep the source DAW project as the authoritative editable session. Export aligned audio stems and import those stems into Sonora through **Studio → Add audio**.

### Export checklist

1. Export every required track/stem from the same start position (prefer bar 1 / time zero) and to the same end position.
2. Include instrument release, reverb and delay tails; do not trim leading silence independently.
3. Use WAV or AIFF, preferably 24-bit PCM at the project sample rate. Avoid MP3 for mix reconstruction.
4. Disable normalization and loudness matching on individual stems unless that is explicitly part of the creative intent.
5. Decide whether track inserts, bus processing and master processing should be printed. Keep dry and processed versions separate when needed.
6. Keep the master reference mix as a separate file.
7. Preserve the original DAW project, plug-in versions and sample library. A stem set is not a replacement for the editable DAW session.
8. Name stems consistently, e.g. 01 Drums.wav, 02 Bass.wav, 03 Synths.wav, 04 Vocals.wav; include BPM and sample rate in a folder/readme if useful.

### DAW-specific export notes

- **Ableton Live:** use Export Audio/Video and select the individual-track render workflow available in the installed Live version. Keep all stems aligned to the same export range; retain the Live Project folder and its Samples directory.
- **FL Studio:** Image-Line documents **Split Mixer Tracks** (one WAV per active Mixer track) and **Export all Playlist tracks**. Check which path preserves the intended insert/master effects; the two modes do not have identical master-FX behavior. Check PDC trim settings and retain the FLP plus its sample package.
- **Logic Pro:** Apple documents **File → Export → All Tracks as Audio Files**. Configure audio tails and volume/pan automation intentionally; choose whether plug-ins are bypassed and whether normalization is off.
- **AAF/OMF workflows:** if the originating editor can render stems directly, prefer that route. Do not assume an AAF/OMF export will be reconstructed by Sonora.

MIDI may be exported as a companion reference for later arrangement work, but it is not currently importable into Sonora.

## 4. Future import UX (only when at least one importer is genuinely supported)

Keep this out of the permanent Studio workspace. Add it as a secondary action in the existing Add audio / Add to session flow only when a format has passed its fixture and browser tests.

1. **Select session:** accept one supported session file or an explicitly supported package. Do not silently treat an arbitrary folder or ZIP as trusted.
2. **Detect:** identify by magic bytes/container structure as well as extension. Show the detected DAW/version and confidence. Extension alone is not proof.
3. **Compatibility report:** separate faithfully mapped items, missing media, ignored metadata and unsupported features. Name every category that will not be imported.
4. **Preview:** show proposed tracks, clip ranges, source-media matches, tempo and any supported mapping. No project mutation during preview.
5. **Confirm:** let the user choose a new project or explicit merge target. Require explicit approval for missing/ambiguous media.
6. **Import:** stage assets and project changes, show progress and support cancellation. Link imported clips to their original source assets where the source asset is preserved.
7. **Rollback:** do not leave partial projects/assets after cancellation or failure. The current IndexedDB API writes projects and assets separately; a future importer needs a single transaction or a staging/commit protocol with cleanup and recovery.

### Importer security requirements

- Set compressed and expanded byte limits, maximum file count, nesting depth, XML element/attribute limits, parse-time budget and cancellation.
- Reject ZIP path traversal, absolute paths, drive-letter paths, UNC paths, .. segments, symlinks, duplicate normalized paths and entries that escape the selected package root.
- Enforce decompression-ratio and aggregate expanded-size limits; do not extract blindly.
- Parse XML with DTD/external entity resolution disabled; reject entity expansion, malformed UTF-8, excessive depth and unknown structural versions.
- Validate all counts, durations, sample rates, offsets, tempo values and numeric fields as finite and within Sonora bounds.
- Never auto-fetch external sample paths or plug-in binaries. Show missing/ambiguous references for user resolution.
- Treat plugin state and executable content as opaque data; never load or execute it.
- Parse untrusted containers in an isolated worker or sandboxed server process with memory/time limits.
- Stage all changes and commit atomically; cancellation must remove staged blobs and leave the open project unchanged.
- Keep a source-file hash, importer version, detected format version and an import report for diagnostics, without uploading the user's session unless a separately consented cloud workflow is introduced.

## 5. Prioritized roadmap

| Priority | Candidate | Prerequisites | Acceptance gate |
|---|---|---|---|
| P0 — now | Stem-import guide; all session formats explicitly unsupported | Documentation only | No misleading import UI; guide tested by a user following the DAW's documented stem export flow |
| P1 | Standard MIDI read-only inspection (not yet a playable import) | Define whether tempo/time-signature metadata is useful; add tempo-map/time-signature model first | Format 0/1/2 fixtures, malformed-event tests, no note data silently discarded; product labels it metadata-only |
| P2 | Ableton Live limited audio-session subset | Worker-safe gzip/XML parser; version allowlist; media package resolution; fixtures from multiple Live releases; native Live validation | Only known audio tracks/clips and media that can be resolved exactly are imported; any automation, warp, device or routing not mapped is reported and excluded |
| P3 | AAF subset | Legal review; isolated parser; supported profile definition; media essence/locator support; representative editor exports | AAF profile-specific round-trip tests, linked/embedded media tests, corrupt compound-file tests, exact timebase/offset tests |
| P4 | FL Studio and Logic Pro | Format-specific parser review, version fixtures, sample/asset resolver, plugin-state non-import policy | Native application opens original unchanged; imported result matches only explicitly supported fields; no undocumented assumptions |
| P5 — low | OMF | Viable maintained cross-platform library and licensing path | Must outperform aligned-stem workflow and pass security/legal review |

### Go/no-go rule

A format remains **unsupported** until all of these are true:

- A maintained parser has an acceptable commercial license and its transitive dependencies are reviewed.
- Source structure and version support are documented.
- Fixtures cover real version variants and malformed/adversarial inputs.
- Media references resolve unambiguously, or the importer clearly asks the user.
- Every mapped field has a documented Sonora equivalent.
- Every unmapped field is reported; no claim is made that plug-ins, automation, sidechains or routing were restored.
- Import can be cancelled and rolled back without corrupting the current project.
- CI, unit tests and Chromium/WebKit import-flow tests pass.
- At least one native DAW validation confirms the fixture source project remains unchanged and the expected stems/clip positions match.

## 6. Sources

All sources were reviewed on 2026-12-01. Format and parser research links are listed inline above. Additional primary references:

- Ableton Help — [Live-specific file types](https://help.ableton.com/hc/en-us/articles/209769625-Live-specific-file-types)
- Ableton Help — [Using Sets exported by iOS apps](https://help.ableton.com/hc/en-us/articles/206905710-Using-Sets-exported-by-iOS-apps)
- Image-Line — [Project file formats](https://www.image-line.com/fl-studio-learning-content/fl-studio-online-manual/html/fformats_project.htm)
- Image-Line — [Exporting Audio & MIDI](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/fformats_save_export.htm)
- Apple Support — [Work on a Logic Pro project on iPad and Mac](https://support.apple.com/en-vn/101624)
- Apple Support — [Export tracks as audio files in Logic Pro](https://support.apple.com/en-mo/guide/logicpro/lgcpb27f70f9/10.7/mac/11.0)
- Library of Congress — [Logic Pro Project Format](https://www.loc.gov/preservation/digital/formats/fdd/fdd000640.shtml)
- MIDI Association — [Standard MIDI Files](https://midi.org/standard-midi-files)
- Library of Congress — [Standard MIDI File Format](https://www.loc.gov/preservation/digital/formats/fdd/fdd000119.shtml)
- AMWA — [AAF developer standards and data models](https://aafassociation.org/developers.html)
- AMWA — [Developer libraries, including legacy OMF libraries](https://www.amwa.tv/developers)
- AAF SDK — [Public Source License v2.0](https://github.com/dneg/aaf/blob/master/LEGAL/AAFSDKPSL.TXT)
- Parser projects — [ts-als](https://github.com/SpendLessDaw/ts-als), [fmtals](https://github.com/adriensalon/fmtals), [ts-flp](https://github.com/SpendLessDaw/ts-flp), [flpdiff](https://github.com/dawhubapp/flpdiff), [pyaaf2](https://github.com/markreidvfx/pyaaf2), [LPX Explorer](https://github.com/rhydlewis/lpx-explorer).

## 7. Validation and change log

- This document was compared with the Sonora main source files listed in Section 1.
- No parser dependency, fixture, application code or UI action was added.
- No tests are claimed for a DAW importer because no importer exists in this change.
- The PR's standard CI and browser-smoke workflows should still run on the documentation branch; their results must be checked before merging.
- **v1.0 — 2026-12-01:** initial compatibility review, explicit unsupported matrix, stem guide, import UX/security requirements and prioritized roadmap.
