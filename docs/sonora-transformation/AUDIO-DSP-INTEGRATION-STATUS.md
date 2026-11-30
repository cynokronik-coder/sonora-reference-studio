# Audio DSP and processor integration status

Last reviewed: 2026-12-01  
Reviewed branch: `work/sonora-19-repository-transformation`  
Baseline: `main@44700bbb30ac1bba03140cdd656acf83c8e5a42b`

## Executive summary

The audio processor upgrades are already integrated into the repository's `main` baseline through PRs #70–#78. The current Sonora transformation branch is based on that baseline and has deliberately kept DSP and audio-engine behavior unchanged during the first UI-focused passes.

Do not re-import the old local audio tree wholesale. First compare any local-only change against the integrated source and its tests; several of the old working-tree files are from an earlier base and may now be obsolete or duplicate.

## Source-of-truth documents

- [PROCESSORS.md](../../PROCESSORS.md) — current processor behavior, controls, presets, compatibility notes and engineering limits.
- [AUDIO_ENGINE.md](../../AUDIO_ENGINE.md) — real-time/offline signal flow, latency, oversampling, loudness, true peak, A/B rendering, export and processor integration.
- [TESTING.md](../../TESTING.md) — automated DSP coverage and the remaining browser/audio-device checklist.
- [DSP_REFERENCES.md](../../DSP_REFERENCES.md) — engineering references and explicit limitations for oversampling, saturation, clipping, loudness, true peak, reverb, delay and sample-rate conversion.
- [Transformation progress](PROGRESS.md) — current transformation validation and scope.
- [Transformation decisions](DECISION-LOG.md) — decision to preserve the audio processing code during the initial UI passes.

## Integrated processor upgrades

| PR | Processor area | Integrated improvements |
|---|---|---|
| [#70](https://github.com/cynokronik-coder/sonora-reference-studio/pull/70) | Parametric EQ and filters | Bounded hostile/imported parameters; stable RBJ shelf slope; smoothed minimum-phase coefficients and output trim; symmetric 513-tap linear-phase FIR with 256-sample latency; corrected overlap-add tails; immutable FFT-plan caching; sample-rate-aware response views and Mid/Side curves. Existing parameter schema retained. |
| [#71](https://github.com/cynokronik-coder/sonora-reference-studio/pull/71) | Stereo compressor | Independent L/R peak/RMS detector, sidechain-filter and gain-reduction state; defined dual-mono to linked-stereo behavior; smoothed link, makeup and mix; external sidechain support; exact rounded lookahead latency reported to renderer compensation. |
| [#72](https://github.com/cynokronik-coder/sonora-reference-studio/pull/72) | Multiband compressor | Three LR4 bands; separate programme and external-key crossovers; band-matched detection; per-band controls/linking; solo and meters; smoothed crossover/solo/bypass/output changes; allocation-conscious coefficient reuse; defaults for older projects. |
| [#73](https://github.com/cynokronik-coder/sonora-reference-studio/pull/73) | Dynamic EQ | Four bell bands; independent L/R detection; Peak/RMS modes; adjustable stereo link; frequency-aware external keys; per-band attack/release and gain-reduction reporting; smoothed detector/EQ changes; backwards-compatible defaults; external keys routed to master as well as track and bus chains. |
| [#74](https://github.com/cynokronik-coder/sonora-reference-studio/pull/74) | Resonance suppressor and de-esser | Independent stereo detection and adjustable linking; smoothed notch/crossover/mode/mix/output updates; reset-safe state; true parallel dry/wet blend; LR4 split-band and wideband de-essing; compatibility defaults for existing projects. |
| [#75](https://github.com/cynokronik-coder/sonora-reference-studio/pull/75) | Transient shaper and gate | Separate fast/slow transient envelopes; stereo linking and bounded dB gain; smoothed controls; independent gate channel detection and gain reduction; hard/soft-knee expansion; explicit legacy-curve migration to preserve older gate behavior. |
| [#76](https://github.com/cynokronik-coder/sonora-reference-studio/pull/76) | Saturation and Exciter | Six saturation curves (Tape, Tube, Console, Soft clip, Hard clip, Wavefold); independent stereo state; prepared dry/wet and alignment buffers; 1x/2x/4x processing; smoothed nonlinear controls and DC removal. Exciter isolates the upper band with a fourth-order high-pass, shapes harmonics and adds a phase-matched harmonic delta while preserving the original low-frequency path. |
| [#77](https://github.com/cynokronik-coder/sonora-reference-studio/pull/77) | Clipper | Soft, Hard and Tanh curves; independent stereo IIR oversampling; matched dry/wet reference; prepared buffers and capacity checks; smoothed drive/ceiling/style/mix/output; separate L/R peak and reduction meters; editable starting presets. |
| [#78](https://github.com/cynokronik-coder/sonora-reference-studio/pull/78) | Limiter and mastering peak control | Stereo lookahead limiter with 0–10 ms exact latency reporting and a matching sliding-maximum detector window; smoothed input gain, output trim and ceiling; 4x IIR true-peak protection estimate with a conservative 0.5 dB guard; independent L/R output peaks; bypass-state reset; chain/renderer latency-compensation tests and mastering presets. |

## Other audio-engine improvements documented on the current baseline

The current audio-engine documentation also describes work beyond individual effects:

- A shared `ProjectRenderer` for realtime AudioWorklet playback and offline rendering.
- Track and bus path latency compensation, including linear-phase EQ and limiter lookahead.
- External sidechain routing for track, bus and master processor chains.
- BS.1770-5 / EBU programme-loudness analysis and a separate offline Annex 2 FIR true-peak path.
- Export verification that re-decodes the encoded file and measures the delivered audio rather than reusing the realtime limiter estimate.
- Reference Match A/B audition using aligned render paths and measured loudness matching.
- Offline-render allocation and cancellation safeguards, plus explicit polyphase sample-rate conversion.

The above are descriptions of the current code/documentation baseline; they are not claims that the current UI transformation reimplemented these systems.

## Important engineering limitations

1. **Realtime limiter true peak:** the limiter uses a 4x IIR estimate and a 0.5 dB safety guard. The documentation explicitly does not claim that this is a certified BS.1770-5 Annex 2 true-peak meter. Use the offline Annex 2 analysis and an independent standards-compliant meter when delivery requirements demand it.
2. **Post-limiter output trim:** output trim occurs after limiting and can raise the final signal above the limiter ceiling. Keep it at 0 dB when relying on the limiter's internal ceiling.
3. **IIR oversampling:** it reduces aliasing but does not eliminate it; its phase shift is frequency-dependent and it is not linear-phase. Saturation, Exciter and Clipper dry/wet paths account for matching filter history.
4. **Reverb:** this is a Freeverb-derived algorithmic reverb, not convolution and not a captured or physically modelled room.
5. **Haas widening:** the stereo processor's Haas option is delay-based and can reduce mono compatibility/localisation. Check mono and correlation.
6. **Listening QA:** synthetic tests and build success do not replace auditioning representative real recordings on an actual browser/audio device.

## Validation evidence and remaining QA

The PR descriptions record the following test/build evidence:

- #70: 60 tests, production build and `git diff --check` passed.
- #71: complete suite reported 45 tests across 6 files; production build and `git diff --check` passed. Lookahead automation across parallel paths remained unverified.
- #72: complete suite reported 59 tests; production build and `git diff --check` passed.
- #73: 52 tests; production build and `git diff --check` passed.
- #74: 62 tests; production build and `git diff --check` passed.
- #75: 48 tests; production build and `git diff --check` passed.
- #76–#78: PR descriptions enumerate synthetic regression coverage; browser/audio-device listening QA remains a separate manual release check.

The transformation progress log reports a later repository-wide CI run on 2026-11-30 with 43 test files / 376 tests, a TypeScript/Vite production build, and Chromium + WebKit browser smoke passing. The same progress log explicitly says that no DSP, audio-engine or transport behavior changed in that transformation pass.

## Recommended next steps

1. Keep the existing DSP implementations unchanged while completing the UI transformation.
2. In the clean transformation worktree, run `npm test` and `npm run build` as a fresh baseline before any audio changes.
3. Complete the documented real-audio QA: audition each processor with representative programme material, compare level-matched bypass, check stereo/mono compatibility, verify automation and latency-sensitive parallel paths, and re-check exported files.
4. Revisit an old local audio modification only when a specific behavior is absent from the current baseline and a focused regression test can demonstrate the improvement.
5. Do not copy older JavaScript/TypeScript trees, processor files or documentation over the current baseline as a bulk operation.

## Conclusion

The processor upgrades are not waiting to be re-integrated: PRs #70–#78 are merged into the current main baseline. The outstanding work is chiefly real-world audio/listening verification and selective review of any genuinely unique local changes—not another wholesale DSP merge.


## Additional focused effect commits

These effect changes are also present in the current baseline and are documented in `PROCESSORS.md`. They are separate focused commits, so they should not be overlooked when reviewing the audio history.

### Delay

- [`925c6bc`](https://github.com/cynokronik-coder/sonora-reference-studio/commit/925c6bcb00cbc35e2bc92fb4826270456eb8cd04) upgrades the stereo tempo delay: Stereo, Ping-pong, Slapback and Multi-tap modes; note-value sync against project BPM; up to 3 seconds base delay and 9 seconds of preallocated ring-buffer capacity for three taps; fractional interpolation; feedback below unity; independent L/R damping and feedback-filter state; and 20 ms smoothing for timing, feedback, width, mix and output.
- [`44e9f83`](https://github.com/cynokronik-coder/sonora-reference-studio/commit/44e9f8309da2e9812d7d90dedcb22a142f58becf) adds impulse-based tests for timing, tempo sync, modes, taps, feedback and stability.
- [`af3b5ee`](https://github.com/cynokronik-coder/sonora-reference-studio/commit/af3b5ee48e4d6ed80fd4a23ecc30943c6876dd4a) tightens the BPM timing assertion and checks the maximum third-tap boundary.

### Reverb

- [`cfa7c34`](https://github.com/cynokronik-coder/sonora-reference-studio/commit/cfa7c34cd6af82560d617adccd966834a28da166) upgrades the Freeverb-derived stereo network: eight parallel damped combs and four serial allpass diffusers per channel; feedback coefficients derived from the requested RT60; independent stereo histories; fractional pre-delay covering 0–250 ms; and smoothed decay, damping, diffusion, pre-delay, wet mix, width, output and tone controls.
- [`e742a8d`](https://github.com/cynokronik-coder/sonora-reference-studio/commit/e742a8d211f9d80e94892d820a0ae06532b3770c) ensures Room/Hall/Plate/Spring styles change damping, diffusion and suggested pre-delay without secretly changing the displayed RT60 target.
- [`9254196`](https://github.com/cynokronik-coder/sonora-reference-studio/commit/92541965dc14cf16fdeaf603bd84cd459f58570a) applies the initial parameter snapshot immediately before the first processed block, while later changes use ramps; this avoids losing an initial impulse while a pre-delay read position is gliding.
- [`efce3c3`](https://github.com/cynokronik-coder/sonora-reference-studio/commit/efce3c3a7e088ad1bd4c1bd251624aedf44a4344) adds RT60, pre-delay, width and preset regression coverage.

### Stereo imaging

- [`a6992c2`](https://github.com/cynokronik-coder/sonora-reference-studio/commit/a6992c2f852412385561c2e829b5d7f1e9feaabc) upgrades frequency-dependent M/S width after LR4 low/mid/high splitting, low-band mono-maker, prepared split buffers, independent controls and smoothed gains.
- [`3fa3d5d`](https://github.com/cynokronik-coder/sonora-reference-studio/commit/3fa3d5de82586b102f137b7ffea90cb10e0f0956) smooths mono-maker amount and Haas delay transitions and restores crossover state on reset.
- [`1843535`](https://github.com/cynokronik-coder/sonora-reference-studio/commit/1843535586ec4207603d684c4c728d33d57e681c) adds tests for mono-maker, Haas, width and presets; [`47e34ab`](https://github.com/cynokronik-coder/sonora-reference-studio/commit/47e34ab36e6e76c359adcdd74c9bf27fad41d7c6) strengthens measurements against stereo crossover and Haas reference paths.
