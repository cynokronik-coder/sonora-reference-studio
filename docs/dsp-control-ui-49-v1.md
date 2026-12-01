# Sonora DSP control interface — task 49

**Version:** 1.2  
**Audit date:** 2026-12-01  
**Scope:** Web-based, VST-like effect panels and controls. This is not a native plugin host.

## Executive decision

Sonora already has a real TypeScript DSP graph with 16 registered processors, a controlled parameter store, editable processor presets, a shared realtime/offline renderer, parameter automation in the renderer, an EQ response view, crossover visualization and gain-reduction/peak meters. The main UI gap was presentation: numeric processor parameters were exposed almost entirely as generic horizontal sliders.

Task 49 adds a reusable rotary-knob and vertical-fader system, exact numeric entry, keyboard and pointer/touch interaction, value/unit readouts, automation indicators, accessible meters/graphs and a compressor transfer curve. The controls call the existing updateProcessorParams store action; presets continue to update the same processor state. Existing renderer automation remains the audio-time authority.

The UI remains a browser interface. It does not load, host, scan or execute VST, AU or CLAP binaries. No native plugin framework, external DSP code, third-party UI asset or new runtime dependency is introduced.

## 1. Source and licence audit

### Requested repositories

| Resource | Verified status | Licence / maintenance | Decision |
|---|---|---|---|
| RustAudio/vst-rs | Archived; VST2-oriented Rust plugin framework. The latest commit is 2023-03-13 and adds a deprecated attribute to the Plugin trait. The repository is archived and was last pushed 2023-06-10. | MIT in the repository metadata. VST2 is discontinued and is not a foundation for new Sonora work. | Do not depend on it. No VST2 code imported. |
| jareddrayton/Audio-Plugin-Development-Resources | A curated resource list, effectively README-only; latest commit 2022-04-11, last push 2022-11-01. It is not a plugin framework or implementation library. | No repository licence file was present in the inspected root paths. Treat the compilation as an unlicensed reference list; do not copy text or code into the product. | Discovery only. Check each linked resource at its own source before relying on it. |
| GareBear99/awesome-audio-plugins-dev | Active curated directory; latest inspected commit 2026-11-08. The tree contains category documents, link pages and image assets; it is a directory of links, not a Sonora-compatible SDK. | The repository contains a CC0-1.0 licence file, although GitHub API metadata reports NOASSERTION. Individual linked projects keep their own licences. | Use as a discovery index, not as authoritative technical or licensing evidence. No screenshots, logos, code or other assets copied. |

### Relevant category documents and linked projects inspected

The awesome-audio-plugins-dev category material inspected includes PLUGIN_FRAMEWORKS_AND_APIS, DSP_LEARNING_RESOURCES, OPEN_SOURCE_DSP_PLUGIN_REPOSITORIES, EQUALIZERS, LINK_PAGES/README, LINK_PAGES/freeeq8, LINK_PAGES/chowdhury-dsp, LINK_PAGES/juce and LINK_PAGES/clap. The framework page points to JUCE, iPlug2, DPF, CLAP, NIH-plug, the VST3 SDK, pluginval and Pamplejuce. The DSP pages point to the W3C Audio EQ Cookbook, MusicDSP, JOS, DAFX and open-source effect repositories. IMAGE_SOURCES.md was also inspected: it explicitly says the link-page PNGs are placeholder cards, not genuine plugin screenshots. They were not used as visual evidence or copied.

The FreeEQ8 sub-repository was inspected as a concrete UI example. It is GPL-3.0, built around a selected-band workflow, rotary controls with numeric text boxes, per-control tooltips, a response graph, level meters, presets, undo/redo and A/B controls. Its PluginEditor source was read to verify those conventions. Sonora adopts only general interaction patterns; no GPL source, images, branding, layout assets or proprietary visual material were copied.

The Chowdhury DSP and JUCE pages are index/summary pages, not evidence that their contents are permissively reusable. The linked CHOW Tape Model repository (jatinchowdhury18/AnalogTapeModel) was checked separately: it is a non-archived physical tape-model plugin (latest push 2025-04-09), but its source declares GPL-3.0. FreeEQ8 is also GPL-3.0. Neither project’s DSP or UI code is copied into Sonora. Any future code reuse requires a separate source and licence review.

### Native formats and current licensing notes

- **VST2:** discontinued; no new Sonora implementation should be based on VST2 or vst-rs.
- **VST3:** Steinberg's VST3 SDK 3.8.0 moved to MIT licensing in October 2025. Older dual-licence explanations are stale for that SDK version. Steinberg states that no fees, membership or signed documents are required under the current MIT licence; the VST2 API is not included in that VST3 licence. The official file-level licence guide says most SDK files are MIT, with VSTGUI and mda files under BSD-like licences, so file-level notices still need review. The VST3 name/logo remain trademarked and branding must follow Steinberg's guidelines. The RustAudio/vst3-sys crate still declares GPL-3.0 and its repository was last pushed 2023-06-19; no root LICENSE file was found at the queried path. It should not be confused with the SDK's current MIT licence. The newer coupler-rs/vst3-rs Cargo.toml declares MIT OR Apache-2.0; both LICENSE-MIT and LICENSE-APACHE were inspected; the repository was last pushed 2026-03-28. It is a more plausible Rust research lead, but transitive dependencies and host compatibility still need review.
- **CLAP:** the official free-audio/clap specification is MIT-licensed, actively maintained (latest inspected push 2026-09-14) and defines a stable plugin ABI with versioned extensions and 1.x compatibility. Its `gui.h`, `params.h` and `state.h` contracts were inspected: GUI creation/show/hide and resize negotiation are host-mediated; parameter changes and automation require explicit host/plugin synchronization and gesture events; state persists parameter and non-parameter data. These are native-host contracts, not web-widget APIs. It is a reasonable candidate for a future open-format native companion, not a browser dependency.
- **JUCE:** the linked framework is dual-licensed under AGPLv3 or a commercial JUCE licence. It is not selected for a closed-source native product without a separate EULA and cost review.
- **Audio Unit:** AUv3 uses Apple's native Audio Unit extension and AUAudioUnit/AUViewController lifecycle. It is tied to Apple's operating-system and host APIs; it cannot be loaded as a normal browser plug-in.
- **NIH-plug:** useful Rust framework research, but upstream VST3 bindings are GPL-3.0. Issue #274 tracks a move to permissive bindings; a maintainer points to the community `nice-plug` fork, but that fork has not been independently audited in this task. Do not select upstream NIH-plug for a closed-source native VST3 product without a separate legal and dependency review.

No native host or plugin SDK is selected in this task. If Sonora later ships a native companion, evaluate CLAP first, VST3 using the current MIT SDK/bindings second, and AUv3 as a separate Apple-platform target. Keep the native host isolated from the web application and review every transitive licence before distribution.

## 2. Sonora processor and parameter audit

The registry currently exposes 16 processor definitions: Gain / Routing, Parametric EQ, Dynamic EQ, Compressor, Multiband Compressor, De-esser, Transient Shaper, Gate, Saturation, Exciter, Stereo, Reverb, Delay, Resonance Control, Clipper and Limiter.

The parameter schema records parameter key, human label, type, minimum, maximum, step, default, unit, optional logarithmic scale, group, enum options and Beginner/Engineer visibility. The values below are taken from the processor definitions and implementation inspected on main at 91c49d1. Band families repeat their per-band controls; the listed defaults describe the initial state, not a preset recommendation.

| Processor | Main controls and actual ranges/defaults | Behaviour / display choice |
|---|---|---|
| Gain / Routing | Input and Output −24…+24 dB, 0.1 dB steps, default 0; Pan −100…+100%, 1% step, default centre; polarity and mono are Engineer-only switches. | Smoothed gain and constant-power pan in the DSP. Input/Output are faders; Pan is a knob; polarity/mono are switches. |
| Parametric EQ | 8 bands. Frequency 20…20,000 Hz, logarithmic, 1 Hz step; gain −18…+18 dB, 0.1 dB step; Q 0.2…18, 0.01 step. Shelf Q is specially clamped by the DSP to 0.1…1. Band types: Bell, Low shelf, High shelf, High pass, Low pass, Notch, Band pass and Tilt. | Frequency, gain and Q are knobs; type/routing/phase are selects or switches. Existing logarithmic response graph remains connected to the EQ implementation. Linear-phase mode uses 513 taps and 256 samples of latency. |
| Dynamic EQ | 4 bands. Frequency 20…20,000 Hz logarithmic; Q 0.3…12; threshold −60…0 dB, 0.5 dB step, default −30 dB; range 0…18 dB, default 6; attack 0.1…100 ms, default 8; release 10…1,000 ms, default 120. Ratio 1…20, knee 0…24 dB, stereo link 0…100 and detector options are Engineer controls. Initial band frequencies are 120, 400, 2,500 and 7,000 Hz. | Frequency/Q/threshold/range/timing are knobs; output trim is a fader; detector mode is a select; band enable is a switch. Per-band gain reduction meters remain available. |
| Compressor | Threshold −60…0 dB, default −18; ratio 1…20:1, default 3:1; attack 0.1…200 ms, default 15; release 10…2,000 ms, default 140; knee 0…24 dB, default 6; makeup −12…+24 dB, default 0; mix 0…100%, default 100. Lookahead 0…20 ms and sidechain filter 20…1,000 Hz are Engineer controls. | Threshold/ratio/attack/release/knee/mix are knobs; makeup is a fader; style and detector options are selects. A transfer curve is computed from the actual threshold, ratio and knee. |
| Multiband Compressor | 3 LR4 bands; low crossover 40…600 Hz and high crossover 800…12,000 Hz; defaults 200 Hz and 4,000 Hz; per-band threshold −60…0 dB, ratio 1…20:1, attack 0.1…200 ms, release 10…2,000 ms, knee 0…24 dB, makeup −12…+24 dB. | Crossovers are logarithmic knobs with a connected Low/Mid/High layout graph. Per-band dynamics use knobs/faders; style and solo/bypass states use selects/switches; gain reduction is metered per band. |
| De-esser | Frequency 2,500…12,000 Hz logarithmic, default 6,500; threshold −60…0 dB, default −28; range 0…18 dB, default 8; ratio 1…12; attack 0.1…20 ms, default 0.5; release 10…500 ms, default 60; mix 0…100%. | Frequency/threshold/range/timing are knobs; mode is a select; mix is a knob; output trim is a fader. |
| Transient Shaper | Attack and Sustain −100…+100%, default 0; sensitivity 0…100, default 50; link 0…100, default 100; mix 0…100%, default 100. | Attack/Sustain/Sensitivity/Link/Mix are knobs; output trim is a fader. |
| Gate | Threshold −80…0 dB, default −45; ratio 1…20:1, default 4:1; range 0…80 dB, default 40; knee 0…24 dB, default 6; attack 0.1…200 ms, default 1; hold 0…500 ms, default 30; release 10…2,000 ms, default 120; stereo link 0…100. | Threshold/ratio/range/knee/timing/link are knobs; curve is a select; mix is a knob; output trim is a fader. Left/Right reduction remains visible. |
| Saturation | Drive 0…30 dB, default 4; tone −10…+10, default 0; mix 0…100%, default 100; output −18…+18 dB. | Drive/Tone/Mix are knobs; mode and oversampling are selects; output is a fader. |
| Exciter | Crossover 2,000…14,000 Hz logarithmic, default 6,000; drive 0…24 dB, default 6; amount 0…100%, default 30; output −12…+12 dB. | Crossover/Drive/Amount are knobs; mode/oversampling are selects; output is a fader. |
| Stereo | Width 0…200%, default 100; low width 0…200%, default 0; high width 0…200%, default 100; split 60…800 Hz logarithmic, default 180; Mid/Side gain −12…+12 dB; balance −100…+100%; Haas delay 0…40 ms and Haas mix 0…100%. | Width/split/balance/Haas are knobs; output is a fader; mono-maker and mode are switches/selects. |
| Reverb | Predelay 0…250 ms, default 20; decay 0.2…10 s, default 2.4; damping 0…0.95, default 0.35; diffusion 0.2…0.95, default 0.75; width 0…150%, default 100; low-cut 20…1,000 Hz logarithmic, default 120; high-cut 1,000…20,000 Hz logarithmic, default 8,000; mix 0…100%, default 25. | Time/space/tone/mix are knobs; style is a select; output is a fader. This is an algorithmic Freeverb-derived reverb, not convolution. |
| Delay | Base time 10…3,000 ms, default 350; feedback 0…95%, default 35; damping 500…20,000 Hz logarithmic, default 5,000; high-pass 20…2,000 Hz logarithmic, default 120; width 0…150%, default 100; mix 0…100%, default 25; tempo sync is enabled by default, BPM 40…300 (Engineer). | Time/feedback/tone/width/mix are knobs; mode and note value are selects; tempo sync is a switch; output is a fader. Multi-tap can reach 9 seconds through its three taps. |
| Resonance Control | Sensitivity 0…100, default 50; maximum cut 0…24 dB, default 9; attack 0.1…100 ms, default 2; release 10…1,000 ms, default 60; 3 detection bands with frequency 80…16,000 Hz, Q 1…30, threshold −60…0 dB; mix 0…100%. | Detection/timing are knobs; output is a fader; live per-band reduction readouts remain. |
| Clipper | Drive 0…18 dB, default 3; ceiling −12…0 dBFS, default −0.3; mix 0…100%; output −12…+12 dB. | Drive/Mix are knobs; ceiling/output are faders; mode and oversampling are selects. |
| Limiter | Input −12…+24 dB, default 0; ceiling −12…0 dBTP, default −0.3; release 10…1,000 ms, default 80; lookahead 0…10 ms, default 4; true-peak switch enabled by default; output −12…+12 dB. | Input/Ceiling/Output are faders; Release/Lookahead are knobs; true-peak is a switch. Peak and gain-reduction meters are exposed. |

**Range caveats:** the EQ processor limits frequency to the lower of 20 kHz and 49% of the current sample rate. Shelf Q has a separate DSP clamp (0.1…1), which is narrower than the generic Q definition. Linear-phase EQ latency is 256 samples. The limiter's realtime true-peak value remains a conservative IIR estimate; the final export measurement remains authoritative. The UI displays the units and range from the actual parameter schema rather than claiming standards certification.

## 3. Control implementation and data flow

- All numeric parameters across the 16 processor definitions use one reusable DspParamControl entry point.
- Rotary knobs are used for continuous tonal, dynamics, time and stereo parameters. Vertical faders are used for input/output level, makeup and ceiling parameters. Boolean and enum parameters retain switches/selects.
- Each numeric control has an exact number field constrained by the real minimum, maximum and step. The visible readout formats Hz as kHz where useful and ratios as x:1.
- Knobs and faders support pointer/touch interaction, double-click reset to their real DSP defaults, Arrow keys, Page Up/Down, Home and End. Vertical drag orientation, focus rings and ARIA slider values are exposed.
- Tooltips state purpose, range, unit, default and whether automation overrides the base value. Controls with an enabled processor automation lane show an AUTO marker; the editable number remains the stored base value, not a fabricated live automation value.
- Every edit calls the existing updateProcessorParams store action. Existing processor preset actions already call that same action, so the controls are controlled by the current node.params and update immediately after preset application/reset/undo.
- ProjectRenderer.applyAutomatedParams applies enabled processorId + param lanes to the processor chain at render time. The existing renderer tests cover Dynamic EQ parameter automation. The current AutomationLane type still represents processor lanes through the legacy target union (the existing test uses target=send); the task does not redesign the automation schema.
- The current `MasterState` schema has no automation array. AUTO detection therefore applies only to track and bus chains; master processors remain editable through their stored base parameters and presets, but are not advertised as having master automation lanes.
- The existing EQ response graph and multiband crossover view remain connected to processor parameters. The new compressor transfer graph derives its curve from threshold, ratio and knee. Peak and gain-reduction meters now expose accessible meter semantics and text values.
- Beginner mode continues to hide parameters marked advanced; Engineer mode reveals them. No parameter defaults, ranges, DSP algorithms, presets, pricing, Free quotas, entitlements, Stripe or billing rules are changed.

## 4. Test coverage and remaining limits

The change adds unit tests for logarithmic mapping, round-trip conversion, clamping, step snapping, unit formatting, control selection and automation indicators. The Playwright browser smoke flow adds a real Compressor and Dynamic EQ to a disposable project, checks knob/fader pointer operation, double-click reset, keyboard operation, exact numeric entry, fader orientation, compressor graph, preset-to-control synchronization, Beginner/Engineer visibility and a 390 px layout. The new control-specific copy currently uses English fallback strings and is not yet included in the locale catalog.

The GitHub browser-smoke workflow runs the same script separately in Chromium and WebKit. CI status is recorded on the pull request; the existence of these tests is not itself proof that they passed.

The UI does not currently animate a knob to the instantaneous value of a playing automation lane, and there is no dedicated processor-automation drawing/editing surface in this task. The AUTO indicator and tooltip distinguish the stored base value from the renderer override. A future automation-editor task should expose lane selection, point editing and a read-only live value without bypassing the renderer.

## 5. Roadmap

1. Keep this web control library as the single parameter presentation layer for all processor families; add any future processor only through its real ParamSpec and DSP implementation.
2. Build a dedicated processor-automation editor and live automation value telemetry; do not make a knob silently write through an active automation lane.
3. Only if a native product is approved, run a separate host/SDK and licence spike for CLAP, VST3 3.8+ and AUv3. Do not reuse VST2 code or bundle GPL components into a closed-source native product without explicit legal approval.

## 6. Source register

- RustAudio/vst-rs: https://github.com/RustAudio/vst-rs
- Audio Plugin Development Resources: https://github.com/jareddrayton/Audio-Plugin-Development-Resources
- Awesome Audio Plugins Dev: https://github.com/GareBear99/awesome-audio-plugins-dev
- FreeEQ8 UI source and GPL-3.0 licence: https://github.com/GareBear99/FreeEQ8
- CHOW Tape Model DSP source and GPL-3.0 licence: https://github.com/jatinchowdhury18/AnalogTapeModel
- CLAP specification and MIT licence: https://github.com/free-audio/clap
- Steinberg VST3 SDK and licensing: https://github.com/steinbergmedia/vst3sdk and https://steinbergmedia.github.io/vst3_dev_portal/pages/VST+3+Licensing/VST3+License.html
- RustAudio VST3 bindings (GPL-3.0): https://github.com/RustAudio/vst3-sys
- Rust VST3 bindings (MIT OR Apache-2.0): https://github.com/coupler-rs/vst3-rs
- Apple Audio Unit API: https://developer.apple.com/documentation/audiotoolbox/auaudiounit and https://developer.apple.com/documentation/audiotoolbox/auaudiounitfactory
- NIH-plug VST3 binding/licence discussion: https://github.com/robbert-vdh/nih-plug/issues/274
- W3C Audio EQ Cookbook: https://www.w3.org/2011/audio/audio-eq-cookbook.html
- CLAP GUI extension: https://github.com/free-audio/clap/blob/main/include/clap/ext/gui.h
- CLAP parameter automation contract: https://github.com/free-audio/clap/blob/main/include/clap/ext/params.h
- CLAP state contract: https://github.com/free-audio/clap/blob/main/include/clap/ext/state.h
- JUCE licence terms: https://github.com/juce-framework/JUCE/blob/master/LICENSE.md and https://juce.com/get-juce/
- VST3 file-level licence guide: https://steinbergmedia.github.io/vst3_dev_portal/pages/VST%2B3%2BLicensing/Index.html
- RustAudio/vst3-sys declared licence: https://github.com/RustAudio/vst3-sys/blob/master/Cargo.toml
- coupler-rs/vst3-rs licence files: https://github.com/coupler-rs/vst3-rs/blob/master/LICENSE-MIT and https://github.com/coupler-rs/vst3-rs/blob/master/LICENSE-APACHE


## Change log

- Version 1.0 — 2026-12-01: initial processor audit, source/licence review and web control implementation.
- Version 1.1 — 2026-12-01: verified VST3/CLAP/JUCE licensing details and Rust binding licence files; clarified control reset/accessibility behavior and English-only new control copy.
- Version 1.2 — 2026-12-01: verified repository push dates and corrected the CHOW repository status wording.
