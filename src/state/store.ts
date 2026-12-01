import { create } from 'zustand';
import type { AnalysisReport } from '../audio/analysis/analyze';
import { decodeAudioFile, resampleToRate } from '../audio/io/decode';
import { parseAiffHeader, parseWavHeader } from '../audio/io/wav';
import {
  estimateVerificationWorkingSetBytes,
  formatMemoryEstimate,
  MAX_VERIFY_WORKING_SET_BYTES,
  shouldDeferVerification,
} from '../audio/io/verification-memory';
import { encodeAiff, encodeWav, writeAiffToWritable, writeWavToWritable, type SequentialPcmWritable, type WavBitDepth } from '../audio/io/wav';
import { fillStereoPcm16Block } from '../audio/io/mp3';
import { analyzeLoudness, analyzeLoudnessAsync, normalizeToTruePeakAsync } from '../audio/analysis/loudness';
import { startAnalysisWorker } from '../audio/analysis/analysis-worker-client';
import { generateMatchPlan, planToNodes, type MatchPlan } from '../audio/analysis/match';
import { interpretCommand, suggestionsFor, type AssistantProposal } from '../audio/ai/assistant';
import { requestSonoraAi } from '../audio/ai/client';
import { buildAssistantContext } from '../audio/ai/context';
import { createValidatedAiProposal } from '../audio/ai/proposals';
import { realtimeHost, shouldPauseTransport } from '../audio/engine/realtime';
import type { AuditionMode } from '../audio/engine/audition';
import type { EngineAsset } from '../audio/engine/renderer';
import type { ProcessorMeterSnapshot } from '../audio/dsp/types';
import { createProcessorNode, createProject as newProject, createTrack, createClip, createBus, defaultMatchSettings, uid } from '../audio/model/defaults';
import { migrateLegacyGateParams, migrateProjectProcessorNodes } from '../audio/model/migrations';
import type {
  AudioAssetMeta,
  BusState,
  ExportRecord,
  MatchSettings,
  ProcessorNodeState,
  ProjectState,
  ProjectSummary,
  TrackKind,
  TrackState,
} from '../audio/model/types';
import { allAssetIds, chainFor, cloneProject, findTrack, type ChainScope } from '../audio/model/project';
import { BUILT_IN_PRESETS, createPreset, type PresetCategory, type PresetDefinition } from '../audio/presets/library';
import { computePeaks } from '../lib/peaks';
import * as db from '../lib/db';
import { ProjectSaveQueue } from '../lib/project-save-queue';
import { computeMatchPreview } from '../audio/analysis/preview';
import { loudnessMatchedMonitorGain } from '../audio/analysis/ab';

export type Screen =
  | 'dashboard'
  | 'projects'
  | 'studio'
  | 'reference'
  | 'mastering'
  | 'presets'
  | 'analysis'
  | 'export'
  | 'learn'
  | 'settings'
  | 'plans'
  | 'account';

export type Mode = 'beginner' | 'advanced';

export interface AssetBuffer {
  L: Float32Array;
  R: Float32Array;
  sampleRate: number;
  peaks: Float32Array;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  detail?: string[];
  proposalId?: string;
}

export interface ABSlot {
  id: string;
  label: string;
  processors: ProcessorNodeState[];
  volumeDb: number;
  /** Integrated loudness measured from an offline render of this snapshot. */
  lufs: number | null;
  /** Annex 2 true peak measured from the same offline render. */
  truePeakDb: number | null;
  /** Measurements no longer describe the current track and bus mix. */
  stale?: boolean;
  createdAt: number;
}

export interface ABWorkingMix {
  projectId: string;
  processors: ProcessorNodeState[];
  volumeDb: number;
}

export interface MatchAuditionState {
  mode: AuditionMode;
  loudnessMatch: boolean;
  comparisonDb: number;
  before: RenderStats;
  after: RenderStats;
}

export interface BusyState {
  kind: 'import' | 'load' | 'analyze' | 'render' | 'match' | 'decode' | 'assistant';
  label: string;
  progress: number;
  cancel?: () => void;
}

export interface ExportSettings {
  format: 'wav' | 'aiff' | 'mp3';
  bitDepth: WavBitDepth;
  sampleRate: number;
  startSec: number;
  endSec: number;
  mode: 'master' | 'track';
  trackId?: string;
  dither: boolean;
  normalize: boolean;
  filename: string;
  metadata: { title: string; artist: string; comment: string };
}

interface RenderStats {
  lufs: number;
  truePeakDb: number;
  samplePeakDb: number;
  lra: number;
  crestDb: number;
  duration: number;
  elapsedMs: number;
}

interface AppState {
  screen: Screen;
  mode: Mode;
  projects: ProjectSummary[];
  project: ProjectState | null;
  assets: AudioAssetMeta[];
  assetBuffers: Record<string, AssetBuffer>;
  analyses: Record<string, AnalysisReport>;
  matchPlan: MatchPlan | null;
  matchPreview: { before: number[]; after: number[] } | null;
  matchAudition: MatchAuditionState | null;
  presets: PresetDefinition[];
  exports: ExportRecord[];
  selectedTrackId: string | null;
  selectedProcessorId: string | null;
  selectedAssetId: string | null;
  assistantOpen: boolean;
  assistantScope: 'master' | 'track';
  chat: ChatMessage[];
  assistantProposal: AssistantProposal | null;
  busy: BusyState | null;
  toast: string | null;
  transport: {
    playing: boolean;
    position: number;
    loopEnabled: boolean;
    loopStart: number;
    loopEnd: number;
    duration: number;
  };
  abSlots: ABSlot[];
  activeSlot: string | null;
  workingMix: ABWorkingMix | null;
  loudnessMatch: boolean;
  comparisonDb: number;
  monitorDb: number;
  history: ProjectState[];
  future: ProjectState[];
  lastCoalesceKey: string | null;
  lastCoalesceAt: number;
  lastSavedAt: number | null;
  lastRenderStats: RenderStats | null;
  engineError: string | null;
  storageError: string | null;
  verifying: boolean;

  init: () => Promise<void>;
  setScreen: (screen: Screen) => void;
  setMode: (mode: Mode) => void;
  createProject: (name?: string) => Promise<void>;
  openProject: (id: string) => Promise<void>;
  closeProject: () => void;
  deleteProjectById: (id: string) => Promise<void>;
  duplicateProjectById: (id: string) => Promise<void>;
  importFiles: (files: File[], role: 'target' | 'reference' | 'stem') => Promise<void>;
  analyzeAsset: (assetId: string) => Promise<AnalysisReport | null>;
  analyzeProjectAssets: () => Promise<void>;
  removeReference: (assetId: string) => void;
  selectTrack: (id: string | null) => void;
  selectProcessor: (id: string | null) => void;
  selectAsset: (id: string | null) => void;
  setToast: (message: string | null) => void;
  clearBusy: () => void;

  mutate: (mutator: (project: ProjectState) => void, options?: { coalesce?: string; preserveAb?: boolean; skipPersist?: boolean; skipHistory?: boolean }) => void;
  undo: () => void;
  redo: () => void;
  saveNow: () => Promise<void>;

  addProcessor: (scope: ChainScope, trackId: string | null, type: string, params?: Record<string, number>) => void;
  updateProcessorParams: (scope: ChainScope, trackId: string | null, processorId: string, params: Record<string, number>) => void;
  toggleProcessor: (scope: ChainScope, trackId: string | null, processorId: string) => void;
  removeProcessor: (scope: ChainScope, trackId: string | null, processorId: string) => void;
  duplicateProcessor: (scope: ChainScope, trackId: string | null, processorId: string) => void;
  moveProcessor: (scope: ChainScope, trackId: string | null, from: number, to: number) => void;
  resetProcessor: (scope: ChainScope, trackId: string | null, processorId: string) => void;
  setProcessorSidechain: (scope: ChainScope, trackId: string | null, processorId: string, sourceTrackId: string | null) => void;

  addTrack: (kind: TrackKind, name?: string) => void;
  removeTrack: (trackId: string) => void;
  updateTrack: (trackId: string, patch: Partial<TrackState>) => void;
  addBus: (name: string) => void;
  removeBus: (busId: string) => void;
  updateBus: (busId: string, patch: Partial<BusState>) => void;
  addSend: (trackId: string, busId: string) => void;
  removeSend: (trackId: string, busId: string) => void;
  updateSend: (trackId: string, busId: string, patch: { levelDb?: number; preFader?: boolean }) => void;
  setMasterVolume: (db: number) => void;
  updateMatchSettings: (patch: Partial<MatchSettings>) => void;

  togglePlay: () => Promise<void>;
  stop: () => void;
  seek: (seconds: number) => void;
  setLoop: (enabled: boolean, start?: number, end?: number) => void;
  setMonitorDb: (db: number) => void;

  generateMatch: () => Promise<void>;
  prepareMatchAudition: (proposalIds?: string[]) => Promise<void>;
  setMatchAuditionMode: (mode: AuditionMode) => void;
  setMatchAuditionLoudnessMatch: (on: boolean) => void;
  clearMatchAudition: () => void;
  applyMatchPlan: (proposalIds?: string[]) => void;
  clearMatchPlan: () => void;
  verifyMaster: () => Promise<void>;

  setAssistantScope: (scope: 'master' | 'track') => void;
  sendAssistantMessage: (text: string) => Promise<void>;
  applyAssistantProposal: () => void;
  rejectAssistantProposal: () => void;
  toggleAssistant: () => void;

  applyPreset: (presetId: string, scope: 'master' | 'track', trackId?: string | null) => void;
  savePreset: (name: string, category: PresetCategory, description: string, scope: 'master' | 'track', trackId?: string | null) => Promise<void>;
  deleteUserPreset: (id: string) => Promise<void>;

  captureSlot: (label: string) => Promise<void>;
  recallSlot: (id: string) => void;
  deleteSlot: (id: string) => void;
  restoreWorkingMix: () => void;
  setLoudnessMatch: (on: boolean) => void;

  exportMix: (settings: ExportSettings) => Promise<void>;
  refreshExports: () => Promise<void>;
  downloadExport: (id: string) => Promise<void>;
  deleteExportById: (id: string) => Promise<void>;
  setTargets: (lufs: number, truePeak: number) => void;
  clearAllData: () => Promise<void>;
}

const projectSaveQueue = new ProjectSaveQueue<ProjectState>((project) => db.saveProject(project), 700);
let engineTimer: ReturnType<typeof setTimeout> | null = null;
let activeProjectLoadToken = 0;
let persistenceLifecycleAttached = false;
let realtimeListenersAttached = false;

function reportProjectSaveError(error: unknown): void {
  const detail = error instanceof Error ? error.message : String(error);
  useApp.setState({
    storageError: describeStorageError(error),
    toast: `Project autosave failed: ${detail}`,
  });
}

const projectSaveLifecycle = {
  onSaved: (snapshot: ProjectState) => {
    const active = useApp.getState().project;
    if (active?.id === snapshot.id && active.updatedAt <= snapshot.updatedAt) {
      useApp.setState({ lastSavedAt: Date.now() });
    }
  },
  onError: (error: unknown) => reportProjectSaveError(error),
};

function schedulePersist(project: ProjectState): void {
  projectSaveQueue.schedule(project, projectSaveLifecycle);
}

function flushPendingProjectSaves(): void {
  void projectSaveQueue.flushAll().catch(reportProjectSaveError);
}

function attachPersistenceLifecycle(): void {
  if (persistenceLifecycleAttached || typeof window === 'undefined') return;
  persistenceLifecycleAttached = true;
  window.addEventListener('pagehide', flushPendingProjectSaves);
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushPendingProjectSaves();
    });
  }
}

function engineAssets(project: ProjectState, buffers: Record<string, AssetBuffer>): EngineAsset[] {
  const out: EngineAsset[] = [];
  for (const assetId of allAssetIds(project)) {
    const buffer = buffers[assetId];
    if (!buffer) continue;
    out.push({
      id: assetId,
      length: buffer.L.length,
      sampleRate: project.sampleRate,
      L: buffer.L,
      R: buffer.R,
    });
  }
  return out;
}

function syncEngine(project: ProjectState, buffers: Record<string, AssetBuffer>): void {
  if (engineTimer) clearTimeout(engineTimer);
  engineTimer = setTimeout(() => {
    try {
      realtimeHost.syncAssets(engineAssets(project, buffers));
      realtimeHost.pushProject(project);
    } catch (error) {
      useApp.setState({ engineError: error instanceof Error ? error.message : String(error) });
    }
  }, 45);
}

function parseAssistantToolArguments(value: unknown): Record<string, unknown> {
  let parsed: unknown = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch {
      throw new Error('The AI returned invalid tool arguments.');
    }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('The AI returned invalid tool arguments.');
  }
  return parsed as Record<string, unknown>;
}

function describeSessionOnlyStorage(reason: string | null): string {
  return `Sonora cannot save to this browser's database (${reason ?? 'storage unavailable'}), so it is running in session-only mode. You can create a project and work normally, but everything is lost when you reload. Open Sonora in a normal browser tab to keep your work.`;
}

function describeStorageError(error: unknown): string {
  const detail = error instanceof Error ? error.message : String(error);
  return `Sonora cannot use this browser's local storage, so projects cannot be saved. Open Sonora in its own browser tab and turn off strict storage blocking. (${detail})`;
}

function emptyProject(): ProjectState {
  const project = newProject('Untitled project', 48000);
  return project;
}

export const useApp = create<AppState>((set, get) => ({
  screen: 'dashboard',
  mode: 'advanced',
  projects: [],
  project: null,
  assets: [],
  assetBuffers: {},
  analyses: {},
  matchPlan: null,
  matchPreview: null,
  matchAudition: null,
  presets: [...BUILT_IN_PRESETS],
  exports: [],
  selectedTrackId: null,
  selectedProcessorId: null,
  selectedAssetId: null,
  assistantOpen: false,
  assistantScope: 'master',
  chat: [],
  assistantProposal: null,
  busy: null,
  toast: null,
  transport: { playing: false, position: 0, loopEnabled: false, loopStart: 0, loopEnd: 0, duration: 0 },
  abSlots: [],
  activeSlot: null,
  workingMix: null,
  loudnessMatch: false,
  comparisonDb: 0,
  monitorDb: 0,
  history: [],
  future: [],
  lastCoalesceKey: null,
  lastCoalesceAt: 0,
  lastSavedAt: null,
  lastRenderStats: null,
  engineError: null,
  storageError: null,
  verifying: false,

  init: async () => {
    attachPersistenceLifecycle();
    let mode: Mode = 'advanced';
    try {
      mode = (localStorage.getItem('sonora:mode') as Mode) ?? 'advanced';
    } catch {
      // Storage can be blocked in embedded views and strict privacy modes.
    }
    try {
      const projects = await db.listProjects();
      const userPresets = await db.listUserPresets();
      const storage = db.storageStatus();
      set({
        projects,
        presets: [...BUILT_IN_PRESETS, ...userPresets],
        mode,
        storageError: storage.persistent ? null : describeSessionOnlyStorage(storage.reason),
      });
    } catch (error) {
      set({ mode, storageError: describeStorageError(error) });
    }
    if (!realtimeListenersAttached) {
      realtimeHost.onPosition((position, playing) => {
        set((state) => ({ transport: { ...state.transport, position, playing } }));
      });
      realtimeHost.onEnded(() => {
        set((state) => ({ transport: { ...state.transport, playing: false, position: 0 } }));
      });
      realtimeHost.onMeters(() => {
        // Meters are pulled by the UI at animation rate through the host's last
        // message; the canvas components read from the exposed global below.
        const meters = realtimeHost.lastMeters;
        if (meters) latestMeters = meters;
      });
      realtimeHost.onError((message) => {
        set((state) => ({
          engineError: message,
          toast: 'Audio stopped unexpectedly. Your project remains saved; press Play to rebuild the engine.',
          matchAudition: null,
          transport: { ...state.transport, playing: false },
        }));
      });
      realtimeListenersAttached = true;
    }
  },

  setScreen: (screen) => {
    if (get().screen === 'reference' && screen !== 'reference') get().clearMatchAudition();
    set({ screen });
  },
  setMode: (mode) => {
    try {
      localStorage.setItem('sonora:mode', mode);
    } catch {
      // Keep the choice for this session even when it cannot be persisted.
    }
    set({ mode });
  },
  setToast: (toast) => set({ toast }),
  clearBusy: () => set({ busy: null }),
  selectTrack: (selectedTrackId) => set({ selectedTrackId, selectedProcessorId: null }),
  selectProcessor: (selectedProcessorId) => set({ selectedProcessorId }),
  selectAsset: (selectedAssetId) => set({ selectedAssetId }),

  createProject: async (name) => {
    activeProjectLoadToken += 1;
    try {
      await realtimeHost.initialise();
    } catch (error) {
      set({ engineError: error instanceof Error ? error.message : String(error) });
    }
    const rate = realtimeHost.sampleRate;
    const project = newProject(name ?? 'Untitled project', rate);
    project.match = defaultMatchSettings();
    try {
      await db.saveProject(project);
    } catch (error) {
      set({ storageError: describeStorageError(error), toast: 'Could not create the project: this browser is blocking local storage.' });
      return;
    }
    realtimeHost.stop();
    realtimeHost.setComparisonGain(0);
    realtimeHost.setMatchAudition(false);
    realtimeHost.clearMatchAuditionBuffers();
    realtimeHost.syncAssets([]);
    set({
      project,
      assets: [],
      assetBuffers: {},
      analyses: {},
      matchPlan: null,
      matchPreview: null,
      matchAudition: null,
      selectedTrackId: null,
      selectedProcessorId: null,
      exports: [],
      abSlots: [],
      activeSlot: null,
      workingMix: null,
      loudnessMatch: false,
      comparisonDb: 0,
      history: [],
      future: [],
      transport: { playing: false, position: 0, loopEnabled: false, loopStart: 0, loopEnd: 0, duration: 0 },
      screen: 'studio',
    });
    await get().init();
    syncEngine(project, {});
  },


  openProject: async (id) => {
    const loadToken = ++activeProjectLoadToken;
    const isCurrentLoad = () => loadToken === activeProjectLoadToken;
    set({ busy: { kind: 'load', label: 'Opening project', progress: 0 } });
    if (get().project?.id !== id) {
      // Drop the previous project's worklet PCM before decoding a new session.
      realtimeHost.stop();
      realtimeHost.setMatchAudition(false);
      realtimeHost.clearMatchAuditionBuffers();
      realtimeHost.syncAssets([]);
      set((state) => ({ transport: { ...state.transport, playing: false } }));
    }
    try {
      await realtimeHost.initialise().catch((error) => {
        set({ engineError: error instanceof Error ? error.message : String(error) });
      });
      if (!isCurrentLoad()) return;
      const targetRate = realtimeHost.sampleRate;

      // Finish a pending autosave before reading the stored copy. This prevents
      // reopening a project from racing its own delayed, newer edits.
      await projectSaveQueue.flushPending(id);
      if (!isCurrentLoad()) return;

      const project = await db.getProject(id);
      if (!isCurrentLoad()) return;
      if (!project) throw new Error('Project not found');
      migrateProjectProcessorNodes(project);

      // Metadata is quick to fetch. Show the project as soon as this completes;
      // audio decoding/resampling continues in the background, one asset at a time.
      const [assets, exports] = await Promise.all([
        db.listAssets(id),
        db.listExports(id),
      ]);
      if (!isCurrentLoad()) return;
      const analyses = await db.loadAnalyses(assets.map((asset) => asset.id));
      if (!isCurrentLoad()) return;

      project.sampleRate = targetRate || project.sampleRate;
      await db.saveProject(project);
      if (!isCurrentLoad()) return;

      realtimeHost.setComparisonGain(0);
      realtimeHost.setMatchAudition(false);
      realtimeHost.clearMatchAuditionBuffers();

      const sessionEnd = Math.max(
        0,
        ...project.tracks.flatMap((track) => track.clips.map((clip) => clip.start + clip.duration)),
      );
      set({
        project,
        assets,
        analyses,
        exports,
        abSlots: [],
        activeSlot: null,
        workingMix: null,
        loudnessMatch: false,
        comparisonDb: 0,
        assetBuffers: {},
        selectedTrackId: project.tracks[0]?.id ?? null,
        selectedProcessorId: null,
        selectedAssetId: assets[0]?.id ?? null,
        screen: 'studio',
        busy: assets.length
          ? { kind: 'decode', label: 'Preparing audio for playback', progress: 0 }
          : null,
        history: [],
        future: [],
        matchPlan: null,
        matchAudition: null,
        transport: {
          playing: false,
          position: 0,
          loopEnabled: false,
          loopStart: 0,
          loopEnd: sessionEnd,
          duration: sessionEnd,
        },
      });

      // Configure the project immediately. Each decoded/resampled file is then
      // transferred separately so the Studio can be used while the rest load.
      realtimeHost.syncAssets([]);
      realtimeHost.pushProject(project);
      void get().init();

      const buffers: Record<string, AssetBuffer> = {};
      let count = 0;
      const total = Math.max(1, assets.length);

      for (const meta of assets) {
        if (!isCurrentLoad()) return;

        set({
          busy: {
            kind: 'decode',
            label: `Loading audio ${count + 1}/${assets.length}: ${meta.name}`,
            progress: count / total,
          },
        });

        try {
          const blob = await db.getAssetBlob(meta.id);
          if (!isCurrentLoad()) return;
          if (!blob) {
            count += 1;
            set({
              busy: {
                kind: 'decode',
                label: `Loading audio ${count}/${assets.length}`,
                progress: count / total,
              },
            });
            continue;
          }

          const file = new File([blob], meta.name, { type: meta.mimeType });
          const decoded = await decodeAudioFile(file);
          if (!isCurrentLoad()) return;

          const converted = decoded.sampleRate === project.sampleRate
            ? { L: decoded.L, R: decoded.R }
            : await resampleToRate(decoded.L, decoded.R, decoded.sampleRate, project.sampleRate, {
                onProgress: (fraction) => {
                  if (!isCurrentLoad()) return;
                  set({
                    busy: {
                      kind: 'decode',
                      label: `Resampling ${meta.name} to ${project.sampleRate.toLocaleString()} Hz`,
                      progress: (count + fraction) / total,
                    },
                  });
                },
              });
          if (!isCurrentLoad()) return;

          const buffer: AssetBuffer = {
            L: converted.L,
            R: converted.R,
            sampleRate: project.sampleRate,
            peaks: computePeaks(converted.L, converted.R),
          };
          buffers[meta.id] = buffer;

          // Keep the main-thread buffer and AudioWorklet in sync as soon as
          // this asset is ready; previously loaded assets are not recopied.
          realtimeHost.loadAssets([{
            id: meta.id,
            length: buffer.L.length,
            sampleRate: buffer.sampleRate,
            L: buffer.L,
            R: buffer.R,
          }]);
          set((state) => {
            if (state.project?.id !== id || !isCurrentLoad()) return {};
            return {
              assetBuffers: { ...state.assetBuffers, [meta.id]: buffer },
              busy: {
                kind: 'decode',
                label: `Loaded ${count + 1}/${assets.length}: ${meta.name}`,
                progress: (count + 1) / total,
              },
            };
          });
        } catch (error) {
          if (!isCurrentLoad()) return;
          set({ toast: `Could not restore ${meta.name}: ${error instanceof Error ? error.message : String(error)}` });
        }

        count += 1;
      }

      if (isCurrentLoad()) set({ busy: null });
    } catch (error) {
      if (isCurrentLoad()) set({ busy: null, toast: error instanceof Error ? error.message : String(error) });
    }
  },

  closeProject: () => {
    activeProjectLoadToken += 1;
    realtimeHost.stop();
    realtimeHost.setComparisonGain(0);
    realtimeHost.setMatchAudition(false);
    realtimeHost.clearMatchAuditionBuffers();
    // Release the worklet's transferred PCM as well as the main-thread buffers.
    realtimeHost.syncAssets([]);
    set({ project: null, assets: [], assetBuffers: {}, analyses: {}, matchPlan: null, matchPreview: null, matchAudition: null, abSlots: [], activeSlot: null, workingMix: null, loudnessMatch: false, comparisonDb: 0, screen: 'projects' });
  },

  deleteProjectById: async (id) => {
    projectSaveQueue.cancel(id);
    await projectSaveQueue.drain();
    await db.deleteProject(id);
    if (get().project?.id === id) get().closeProject();
    await get().init();
    set({ toast: 'Project deleted.' });
  },

  duplicateProjectById: async (id) => {
    const project = await db.getProject(id);
    if (!project) return;
    await db.duplicateProject(project, uid('prj'));
    await get().init();
    set({ toast: 'Project duplicated (audio assets are shared references in this build).' });
  },

  importFiles: async (files, role) => {
    if (!files.length) return;
    if (!get().project) {
      await get().createProject();
    }
    const project = get().project!;
    const targetRate = project.sampleRate || realtimeHost.sampleRate;
    const createdAssets: AudioAssetMeta[] = [];
    const newBuffers: Record<string, AssetBuffer> = {};
    try {
      for (let index = 0; index < files.length; index++) {
        const file = files[index];
        set({
          busy: {
            kind: 'import',
            label: `Decoding ${file.name}`,
            progress: index / files.length,
          },
        });
        const decoded = await decodeAudioFile(file);
        const converted =
          decoded.sampleRate === targetRate
            ? { L: decoded.L, R: decoded.R }
            : await resampleToRate(decoded.L, decoded.R, decoded.sampleRate, targetRate, {
                onProgress: (fraction) => set({
                  busy: {
                    kind: 'import',
                    label: `Resampling ${file.name}`,
                    progress: (index + fraction) / Math.max(1, files.length),
                  },
                }),
              });
        const id = uid('asset');
        const peaks = computePeaks(converted.L, converted.R);
        const meta: AudioAssetMeta = {
          id,
          projectId: project.id,
          name: file.name.replace(/\.[^.]+$/, ''),
          role,
          mimeType: file.type || 'application/octet-stream',
          fileSize: file.size,
          duration: converted.L.length / targetRate,
          sampleRate: decoded.sampleRate,
          channels: decoded.channels,
          bitDepth: decoded.header?.bitDepth ?? null,
          peakDb: (() => {
            let p = 0;
            for (let i = 0; i < converted.L.length; i++) p = Math.max(p, Math.abs(converted.L[i]), Math.abs(converted.R[i]));
            return p > 0 ? 20 * Math.log10(p) : -Infinity;
          })(),
          lufs: null,
          createdAt: Date.now(),
          decodedOnly: decoded.decodedOnly,
        };
        await db.saveAsset(meta, file);
        createdAssets.push(meta);
        newBuffers[id] = { L: converted.L, R: converted.R, sampleRate: targetRate, peaks };
        if (decoded.warnings.length) set({ toast: decoded.warnings.join(' ') });
      }

      const assets = [...get().assets, ...createdAssets];
      const buffers = { ...get().assetBuffers, ...newBuffers };
      set({
        assets,
        assetBuffers: buffers,
        matchPlan: null,
        matchPreview: null,
      });

      get().mutate((next) => {
        for (const meta of createdAssets) {
          if (role === 'reference') {
            next.referenceAssetIds.push(meta.id);
            const track = createTrack('reference', `REF · ${meta.name}`, next.tracks.length);
            track.color = '#5ad1e6';
            track.muted = true;
            track.clips.push(createClip(meta.id, meta.duration));
            track.height = 56;
            next.tracks.push(track);
          } else if (role === 'stem') {
            const track = createTrack('stem', meta.name, next.tracks.length);
            track.clips.push(createClip(meta.id, meta.duration));
            next.tracks.push(track);
            // Keep the original target available but muted once stems exist.
            for (const t of next.tracks) if (t.kind === 'audio') t.muted = true;
          } else {
            next.targetAssetIds.push(meta.id);
            const track = createTrack('audio', meta.name, next.tracks.length);
            track.clips.push(createClip(meta.id, meta.duration));
            next.tracks.push(track);
          }
        }
        const duration = Math.max(
          0,
          ...next.tracks.flatMap((t) => t.clips.map((c) => c.start + c.duration)),
        );
        set((state) => ({
          transport: { ...state.transport, duration, loopStart: 0, loopEnd: duration },
        }));
      });
      const nextProject = get().project!;
      syncEngine(nextProject, buffers);
      set({ busy: null, toast: `${files.length} file${files.length > 1 ? 's' : ''} imported at ${targetRate} Hz.` });
      if (role === 'target' || role === 'reference') {
        for (const meta of createdAssets) {
          const report = await get().analyzeAsset(meta.id);
          if (!report) break;
        }
      }
    } catch (error) {
      set({ busy: null, toast: error instanceof Error ? error.message : String(error) });
    }
  },

  analyzeAsset: async (assetId) => {
    const buffer = get().assetBuffers[assetId];
    if (!buffer) {
      set({ toast: 'Audio is still loading.' });
      return null;
    }
    set({ busy: { kind: 'analyze', label: 'Starting audio analysis', progress: 0 } });
    try {
      const worker = new Worker(new URL('../audio/analysis/analysis.worker.ts', import.meta.url), { type: 'module' });
      const L = buffer.L.slice();
      const R = buffer.R.slice();
      let cancelAnalysis = () => {};
      const task = startAnalysisWorker(
        worker,
        { type: 'analyze', assetId, L, R, sampleRate: buffer.sampleRate, includeSections: true },
        [L.buffer, R.buffer],
        (stage, progress) => set({
          busy: {
            kind: 'analyze',
            label: stage,
            progress,
            cancel: cancelAnalysis,
          },
        }),
      );
      cancelAnalysis = task.cancel;
      set({
        busy: {
          kind: 'analyze',
          label: 'Measuring audio',
          progress: 0,
          cancel: task.cancel,
        },
      });
      const report = await task.promise;
      set({ busy: { kind: 'analyze', label: 'Saving analysis', progress: 0.98 } });
      const analyses = { ...get().analyses, [assetId]: report };
      await db.saveAnalysis(assetId, report);
      const current = get();
      const latestProject = current.project;
      let updatedProject: ProjectState | null = null;
      if (latestProject) {
        const targetSelectionStale =
          latestProject.targetAssetIds[0] === assetId && latestProject.match.targetSectionIndex !== undefined;
        const referenceSelectionStale =
          latestProject.referenceAssetIds.includes(assetId) &&
          latestProject.match.referenceSectionIndices?.[assetId] !== undefined;
        if (targetSelectionStale || referenceSelectionStale) {
          updatedProject = cloneProject(latestProject);
          if (targetSelectionStale) updatedProject.match.targetSectionIndex = undefined;
          if (referenceSelectionStale) {
            const selectedSections = { ...(updatedProject.match.referenceSectionIndices ?? {}) };
            delete selectedSections[assetId];
            updatedProject.match.referenceSectionIndices = selectedSections;
          }
          updatedProject.updatedAt = Date.now();
        }
      }
      if (updatedProject && current.matchAudition) get().clearMatchAudition();
      const assets = get().assets.map((a) =>
        a.id === assetId ? { ...a, lufs: report.loudness.integratedLufs, peakDb: report.loudness.samplePeakDb } : a,
      );
      set({
        assets,
        analyses,
        busy: null,
        ...(updatedProject ? { project: updatedProject, matchPlan: null, matchPreview: null } : {}),
      });
      if (updatedProject) schedulePersist(updatedProject);
      return report;
    } catch (error) {
      const cancelled = error instanceof Error && error.name === 'AbortError';
      set({
        busy: null,
        toast: cancelled
          ? 'Analysis cancelled.'
          : error instanceof Error
            ? `Analysis failed: ${error.message}`
            : 'Analysis failed',
      });
      return null;
    }
  },
  analyzeProjectAssets: async () => {
    const ids = allAssetIds(get().project ?? emptyProject());
    for (const id of ids) {
      const report = get().analyses[id];
      // Re-run older cached reports once so the new per-section metric payload
      // is available without discarding the user's projects or imported PCM.
      if (!report || report.sectionMetricsVersion !== 5) {
        const updated = await get().analyzeAsset(id);
        if (!updated) break;
      }
    }
  },

  removeReference: (assetId) => {
    get().mutate((project) => {
      project.referenceAssetIds = project.referenceAssetIds.filter((id) => id !== assetId);
      project.tracks = project.tracks.filter((t) => !(t.kind === 'reference' && t.clips.some((c) => c.assetId === assetId)));
    });
    const stillUsed = Boolean(get().project && allAssetIds(get().project!).includes(assetId));
    set((state) => {
      const analyses = { ...state.analyses };
      if (!stillUsed) delete analyses[assetId];
      const assets = stillUsed ? state.assets : state.assets.filter((asset) => asset.id !== assetId);
      const assetBuffers = { ...state.assetBuffers };
      if (!stillUsed) delete assetBuffers[assetId];
      return { analyses, assets, assetBuffers, matchPlan: null, matchPreview: null };
    });
    if (!stillUsed) {
      void db.deleteAsset(assetId).catch((error) => {
        useApp.setState({ toast: `Could not release removed reference audio: ${error instanceof Error ? error.message : String(error)}` });
      });
    }
  },

  mutate: (mutator, options) => {
    let state = get();
    if (!state.project) return;
    if (state.matchAudition) {
      get().clearMatchAudition();
      state = get();
      if (!state.project) return;
    }
    const project = state.project;
    const previous = cloneProject(project);
    const next = cloneProject(project);
    mutator(next);
    const projectContentChanged = JSON.stringify(previous) !== JSON.stringify(next);
    const mixContextChanged = JSON.stringify(previous.tracks) !== JSON.stringify(next.tracks) ||
      JSON.stringify(previous.buses) !== JSON.stringify(next.buses) ||
      previous.tempo !== next.tempo || previous.sampleRate !== next.sampleRate;
    const masterChanged = JSON.stringify(previous.master) !== JSON.stringify(next.master);
    const clearAudition = projectContentChanged && state.activeSlot !== null && !options?.preserveAb;
    // A/B recalls are temporary views. Keep history and the persisted project
    // anchored to the user's working master, not to the auditioned snapshot.
    if (state.activeSlot !== null && state.workingMix?.projectId === project.id) {
      previous.master.processors = structuredClone(state.workingMix.processors);
      previous.master.volumeDb = state.workingMix.volumeDb;
      if (clearAudition && !masterChanged) {
        next.master.processors = structuredClone(state.workingMix.processors);
        next.master.volumeDb = state.workingMix.volumeDb;
      }
    }
    next.updatedAt = Date.now();
    const coalesce = options?.coalesce;
    const shouldCoalesce =
      Boolean(coalesce) && state.lastCoalesceKey === coalesce && Date.now() - state.lastCoalesceAt < 800;
    set({
      project: next,
      history: options?.skipHistory ? state.history : shouldCoalesce ? state.history : [...state.history.slice(-49), previous],
      future: [],
      lastCoalesceKey: coalesce ?? null,
      lastCoalesceAt: Date.now(),
      ...(mixContextChanged && state.abSlots.length ? { abSlots: state.abSlots.map((slot) => ({ ...slot, stale: true })) } : {}),
      ...(clearAudition ? { activeSlot: null, workingMix: null, comparisonDb: 0 } : {}),
      ...(projectContentChanged && state.matchAudition ? { matchAudition: null } : {}),
    });
    if (clearAudition) realtimeHost.setComparisonGain(0);
    if (projectContentChanged && state.matchAudition) {
      realtimeHost.clearMatchAuditionBuffers();
      realtimeHost.setMatchAudition(false);
      realtimeHost.setComparisonGain(state.comparisonDb);
    }
    if (!options?.skipPersist && !(state.activeSlot !== null && !projectContentChanged)) schedulePersist(next);
    syncEngine(next, get().assetBuffers);
  },

  undo: () => {
    if (get().matchAudition) get().clearMatchAudition();
    if (get().activeSlot !== null) {
      get().restoreWorkingMix();
      return;
    }
    const { history, project, future } = get();
    if (!history.length || !project) return;
    const previous = history[history.length - 1];
    set({
      project: previous,
      history: history.slice(0, -1),
      future: [project, ...future].slice(0, 50),
      selectedProcessorId: null,
      matchAudition: null,
      activeSlot: null,
      workingMix: null,
      comparisonDb: 0,
    });
    schedulePersist(previous);
    realtimeHost.setComparisonGain(0);
    realtimeHost.setMatchAudition(false);
    realtimeHost.clearMatchAuditionBuffers();
    syncEngine(previous, get().assetBuffers);
  },

  redo: () => {
    if (get().matchAudition) get().clearMatchAudition();
    if (get().activeSlot !== null) {
      get().restoreWorkingMix();
      return;
    }
    const { future, project, history } = get();
    if (!future.length || !project) return;
    const next = future[0];
    set({
      project: next,
      future: future.slice(1),
      history: [...history, project].slice(-50),
      selectedProcessorId: null,
      matchAudition: null,
      activeSlot: null,
      workingMix: null,
      comparisonDb: 0,
    });
    schedulePersist(next);
    realtimeHost.setComparisonGain(0);
    realtimeHost.setMatchAudition(false);
    realtimeHost.clearMatchAuditionBuffers();
    syncEngine(next, get().assetBuffers);
  },

  saveNow: async () => {
    const state = get();
    if (!state.project) return;
    const project = cloneProject(state.project);
    if (state.activeSlot !== null && state.workingMix?.projectId === project.id) {
      project.master.processors = structuredClone(state.workingMix.processors);
      project.master.volumeDb = state.workingMix.volumeDb;
    }
    await projectSaveQueue.flush(project, projectSaveLifecycle);
    set({ lastSavedAt: Date.now() });
  },

  addProcessor: (scope, trackId, type, params) => {
    const node = createProcessorNode(type, params);
    get().mutate((project) => {
      const chain = chainFor(project, scope, trackId);
      if (!chain) return;
      chain.push(node);
    });
    set({ selectedProcessorId: node.id });
  },

  updateProcessorParams: (scope, trackId, processorId, params) => {
    get().mutate(
      (project) => {
        const chain = chainFor(project, scope, trackId);
        const node = chain?.find((p) => p.id === processorId);
        if (node) node.params = { ...node.params, ...params };
      },
      { coalesce: `param:${processorId}` },
    );
  },

  toggleProcessor: (scope, trackId, processorId) => {
    get().mutate((project) => {
      const node = chainFor(project, scope, trackId)?.find((p) => p.id === processorId);
      if (node) node.enabled = !node.enabled;
    });
  },

  removeProcessor: (scope, trackId, processorId) => {
    get().mutate((project) => {
      const chain = chainFor(project, scope, trackId);
      if (!chain) return;
      const index = chain.findIndex((p) => p.id === processorId);
      if (index >= 0) chain.splice(index, 1);
    });
    if (get().selectedProcessorId === processorId) set({ selectedProcessorId: null });
  },

  duplicateProcessor: (scope, trackId, processorId) => {
    get().mutate((project) => {
      const chain = chainFor(project, scope, trackId);
      if (!chain) return;
      const index = chain.findIndex((p) => p.id === processorId);
      if (index < 0) return;
      const copy: ProcessorNodeState = {
        ...structuredClone(chain[index]),
        id: uid('proc'),
        enabled: true,
      };
      chain.splice(index + 1, 0, copy);
    });
  },

  moveProcessor: (scope, trackId, from, to) => {
    get().mutate((project) => {
      const chain = chainFor(project, scope, trackId);
      if (!chain || from < 0 || from >= chain.length) return;
      const [node] = chain.splice(from, 1);
      chain.splice(Math.max(0, Math.min(chain.length, to)), 0, node);
    });
  },

  resetProcessor: (scope, trackId, processorId) => {
    get().mutate((project) => {
      const node = chainFor(project, scope, trackId)?.find((p) => p.id === processorId);
      if (!node) return;
      const fresh = createProcessorNode(node.type);
      node.params = fresh.params;
      node.version = fresh.version;
    });
  },

  setProcessorSidechain: (scope, trackId, processorId, sourceTrackId) => {
    get().mutate((project) => {
      const node = chainFor(project, scope, trackId)?.find((p) => p.id === processorId);
      if (node) node.sidechainFrom = sourceTrackId;
    });
  },

  addTrack: (kind, name) => {
    get().mutate((project) => {
      const track = createTrack(kind, name ?? `${kind[0].toUpperCase()}${kind.slice(1)} ${project.tracks.length + 1}`, project.tracks.length);
      project.tracks.push(track);
      set({ selectedTrackId: track.id });
    });
  },

  removeTrack: (trackId) => {
    get().mutate((project) => {
      project.tracks = project.tracks.filter((t) => t.id !== trackId);
    });
    if (get().selectedTrackId === trackId) set({ selectedTrackId: null });
  },

  updateTrack: (trackId, patch) => {
    get().mutate((project) => {
      const track = findTrack(project, trackId);
      if (track) Object.assign(track, patch);
    });
  },

  addBus: (name) => {
    get().mutate((project) => {
      project.buses.push(createBus(name, project.buses.length));
    });
  },

  removeBus: (busId) => {
    get().mutate((project) => {
      project.buses = project.buses.filter((b) => b.id !== busId);
      for (const track of project.tracks) {
        track.sends = track.sends.filter((s) => s.busId !== busId);
        if (track.output === busId) track.output = null;
      }
    });
  },

  updateBus: (busId, patch) => {
    get().mutate((project) => {
      const bus = project.buses.find((b) => b.id === busId);
      if (bus) Object.assign(bus, patch);
    });
  },

  addSend: (trackId, busId) => {
    get().mutate((project) => {
      const track = findTrack(project, trackId);
      if (!track || track.sends.some((s) => s.busId === busId)) return;
      track.sends.push({ busId, levelDb: -12, preFader: false });
    });
  },

  removeSend: (trackId, busId) => {
    get().mutate((project) => {
      const track = findTrack(project, trackId);
      if (track) track.sends = track.sends.filter((s) => s.busId !== busId);
    });
  },

  updateSend: (trackId, busId, patch) => {
    get().mutate((project) => {
      const send = findTrack(project, trackId)?.sends.find((s) => s.busId === busId);
      if (send) Object.assign(send, patch);
    });
  },

  setMasterVolume: (dbValue) => {
    get().mutate((project) => {
      project.master.volumeDb = dbValue;
    });
  },

  updateMatchSettings: (patch) => {
    get().mutate((project) => {
      project.match = { ...project.match, ...patch };
    });
    const project = get().project;
    if (project && get().matchPlan) {
      const preview = computeMatchPreview(project, get().analyses);
      set({ matchPreview: preview });
    }
  },

  setTargets: (lufs, truePeak) => {
    get().mutate((project) => {
      project.targetLufs = lufs;
      project.targetTruePeak = truePeak;
    });
  },

  togglePlay: async () => {
    const { project, assetBuffers, transport } = get();
    if (!project) return;
    try {
      await realtimeHost.initialise();
      realtimeHost.syncAssets(engineAssets(project, assetBuffers));
      realtimeHost.pushProject(project);
      realtimeHost.setMonitorGain(get().monitorDb);
      realtimeHost.setComparisonGain(get().matchAudition?.comparisonDb ?? get().comparisonDb);
      realtimeHost.setLoop(transport.loopEnabled, transport.loopStart, transport.loopEnd);
      if (shouldPauseTransport(transport.playing, realtimeHost.contextState)) {
        realtimeHost.pause();
        set((state) => ({ transport: { ...state.transport, playing: false } }));
      } else {
        // A suspended/interrupted/closed context must be resumed/rebuilt from
        // the last UI playhead, not mistaken for a normal pause request.
        await realtimeHost.play(transport.position);
        set((state) => ({
          engineError: null,
          transport: { ...state.transport, playing: true },
        }));
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      set((state) => ({
        engineError: message,
        toast: `Audio engine could not start: ${message}`,
        transport: { ...state.transport, playing: false },
      }));
    }
  },

  stop: () => {
    realtimeHost.stop();
    set((state) => ({ transport: { ...state.transport, playing: false, position: 0 } }));
  },

  seek: (seconds) => {
    realtimeHost.seek(Math.max(0, seconds));
    set((state) => ({ transport: { ...state.transport, position: Math.max(0, seconds) } }));
  },

  setLoop: (enabled, start, end) => {
    set((state) => {
      const loopStart = start ?? state.transport.loopStart;
      const loopEnd = end ?? state.transport.loopEnd;
      realtimeHost.setLoop(enabled, loopStart, loopEnd);
      return { transport: { ...state.transport, loopEnabled: enabled, loopStart, loopEnd } };
    });
  },

  setMonitorDb: (dbValue) => {
    realtimeHost.setMonitorGain(dbValue);
    set({ monitorDb: dbValue });
  },

  generateMatch: async () => {
    get().clearMatchAudition();
    const { project, analyses, assets } = get();
    if (!project) return;
    const targetId = project.targetAssetIds[0];
    if (!targetId || !analyses[targetId]) {
      set({ toast: 'Analyse a target song first.' });
      return;
    }
    if (analyses[targetId].sectionMetricsVersion !== 5) {
      set({ toast: 'Update the analyses to enable the complete section-level measurements.' });
      return;
    }
    const outdatedReferences = project.referenceAssetIds.filter(
      (id) => analyses[id] && analyses[id].sectionMetricsVersion !== 5,
    );
    if (outdatedReferences.length) {
      set({ toast: 'Update all reference analyses before generating a section-accurate match.' });
      return;
    }
    const references = project.referenceAssetIds
      .filter((id) => analyses[id])
      .map((id) => ({
        assetId: id,
        report: analyses[id],
        weight: project.match.referenceWeights?.[id] ?? 100,
        sectionIndex: project.match.referenceSectionIndices?.[id],
      }));
    if (!references.length) {
      set({ toast: 'Analyse at least one reference track first.' });
      return;
    }
    set({ busy: { kind: 'match', label: 'Comparing measurements', progress: 0.4 } });
    try {
      const plan = generateMatchPlan({
        settings: project.match,
        target: analyses[targetId],
        references,
        targetTruePeakDb: project.targetTruePeak,
      });
      const preview = computeMatchPreview(project, analyses);
      set({ matchPlan: plan, matchPreview: preview, busy: null });
    } catch (error) {
      set({ busy: null, toast: error instanceof Error ? error.message : 'Matching failed.' });
    }
    void assets;
  },

  prepareMatchAudition: async (proposalIds) => {
    const initial = get();
    if (!initial.project || !initial.matchPlan) {
      set({ toast: 'Generate a Reference Match processing chain first.' });
      return;
    }
    if (initial.busy) {
      set({ toast: 'Finish the current task before preparing the audio comparison.' });
      return;
    }
    const selectedPlan = proposalIds
      ? { ...initial.matchPlan, proposals: initial.matchPlan.proposals.filter((proposal) => proposalIds.includes(proposal.id)) }
      : initial.matchPlan;
    if (!selectedPlan.proposals.length) {
      set({ toast: 'Select at least one proposed processor before preparing the audition.' });
      return;
    }

    const projectSnapshot = cloneProject(initial.project);
    const projectSignature = JSON.stringify(projectSnapshot);
    const planSignature = JSON.stringify(initial.matchPlan);
    const projectId = projectSnapshot.id;
    const startPosition = initial.transport.playing ? realtimeHost.position : initial.transport.position;
    get().clearMatchAudition();

    try {
      await realtimeHost.initialise();
      if (realtimeHost.playing) realtimeHost.pause();
      set((state) => ({
        transport: { ...state.transport, playing: false, position: startPosition },
      }));

      const beforeProject = cloneProject(projectSnapshot);
      const afterProject = cloneProject(projectSnapshot);
      afterProject.master.processors = planToNodes(selectedPlan);
      afterProject.match.enabled = true;
      const endSec = timelineDuration(projectSnapshot);

      const beforeResult = await renderProject(get, {
        mode: 'master', startSec: 0, endSec,
        label: 'Measuring original mix for A/B audition',
        projectOverride: beforeProject, statsOnly: true,
      });
      const afterResult = await renderProject(get, {
        mode: 'master', startSec: 0, endSec,
        label: 'Measuring matched mix for A/B audition',
        projectOverride: afterProject, statsOnly: true,
      });

      const current = get();
      if (
        current.screen !== 'reference' ||
        !current.project ||
        current.project.id !== projectId ||
        JSON.stringify(current.project) !== projectSignature ||
        !current.matchPlan ||
        JSON.stringify(current.matchPlan) !== planSignature
      ) {
        set({ busy: null, toast: 'The project or match plan changed during rendering. Prepare the A/B audition again.' });
        return;
      }
      if (
        beforeResult.sampleRate !== realtimeHost.sampleRate ||
        beforeResult.sampleRate !== afterResult.sampleRate ||
        Math.abs(beforeResult.stats.duration - afterResult.stats.duration) > 1 / beforeResult.sampleRate
      ) {
        throw new Error('The original and matched renders do not share the same sample timeline.');
      }

      realtimeHost.syncAssets(engineAssets(current.project, current.assetBuffers));
      realtimeHost.pushProject(current.project);
      realtimeHost.setMatchAuditionProjects({ before: beforeProject, after: afterProject });
      const comparisonDb = loudnessMatchedMonitorGain([
        { id: 'before', lufs: beforeResult.stats.lufs },
        { id: 'after', lufs: afterResult.stats.lufs },
      ], 'before');
      realtimeHost.setMatchAudition(true, 'before');
      realtimeHost.setMonitorGain(current.monitorDb);
      realtimeHost.setComparisonGain(comparisonDb);
      realtimeHost.setLoop(current.transport.loopEnabled, current.transport.loopStart, current.transport.loopEnd);
      realtimeHost.seek(Math.min(startPosition, beforeResult.stats.duration));
      set({
        matchAudition: {
          mode: 'before',
          loudnessMatch: true,
          comparisonDb,
          before: beforeResult.stats,
          after: afterResult.stats,
        },
        transport: {
          ...get().transport,
          playing: false,
          position: Math.min(startPosition, beforeResult.stats.duration),
          duration: beforeResult.stats.duration,
        },
        busy: null,
        toast: 'A/B audition ready. Press Play, then switch between A (original) and B (Reference Match).',
      });
    } catch (error) {
      realtimeHost.setMatchAudition(false);
      realtimeHost.clearMatchAuditionBuffers();
      realtimeHost.setComparisonGain(get().comparisonDb);
      set({
        busy: null,
        matchAudition: null,
        toast: error instanceof Error ? `Could not prepare the A/B audition: ${error.message}` : 'Could not prepare the A/B audition.',
      });
    }
  },

  setMatchAuditionMode: (mode) => {
    const audition = get().matchAudition;
    if (!audition) return;
    const comparisonDb = audition.loudnessMatch
      ? loudnessMatchedMonitorGain([
          { id: 'before', lufs: audition.before.lufs },
          { id: 'after', lufs: audition.after.lufs },
        ], mode)
      : 0;
    realtimeHost.setMatchAudition(true, mode);
    realtimeHost.setComparisonGain(comparisonDb);
    set({ matchAudition: { ...audition, mode, comparisonDb } });
  },

  setMatchAuditionLoudnessMatch: (on) => {
    const audition = get().matchAudition;
    if (!audition) return;
    const comparisonDb = on
      ? loudnessMatchedMonitorGain([
          { id: 'before', lufs: audition.before.lufs },
          { id: 'after', lufs: audition.after.lufs },
        ], audition.mode)
      : 0;
    realtimeHost.setComparisonGain(comparisonDb);
    set({ matchAudition: { ...audition, loudnessMatch: on, comparisonDb } });
  },

  clearMatchAudition: () => {
    const state = get();
    if (!state.matchAudition) return;
    if (state.transport.playing || realtimeHost.playing) {
      realtimeHost.pause();
      set((current) => ({
        transport: { ...current.transport, playing: false, position: realtimeHost.position },
      }));
    }
    realtimeHost.setMatchAudition(false);
    realtimeHost.clearMatchAuditionBuffers();
    realtimeHost.setComparisonGain(state.comparisonDb);
    set({ matchAudition: null });
  },

  applyMatchPlan: (proposalIds) => {
    const plan = get().matchPlan;
    if (!plan) return;
    const selectedPlan = proposalIds
      ? { ...plan, proposals: plan.proposals.filter((p) => proposalIds.includes(p.id)) }
      : plan;
    get().mutate((project) => {
      project.master.processors = planToNodes(selectedPlan);
      project.match.enabled = true;
    });
    set({
      toast: `Applied ${selectedPlan.proposals.length} processor${selectedPlan.proposals.length === 1 ? '' : 's'} to the master chain. Every parameter is editable.`,
    });
  },

  clearMatchPlan: () => {
    get().clearMatchAudition();
    set({ matchPlan: null, matchPreview: null });
  },

  verifyMaster: async () => {
    const { project } = get();
    if (!project) return;
    set({ verifying: true, busy: { kind: 'render', label: 'Rendering master for verification', progress: 0 } });
    try {
      const result = await renderProject(get, {
        mode: 'master',
        startSec: 0,
        endSec: timelineDuration(project),
      });
      const targetId = project.targetAssetIds[0];
      const targetReport = targetId ? get().analyses[targetId] : undefined;
      if (targetReport) {
        const before = targetReport.loudness.integratedLufs;
        set({
          toast: `Measured master: ${result.stats.lufs.toFixed(1)} LUFS, ${result.stats.truePeakDb.toFixed(1)} dBTP (source was ${before.toFixed(1)} LUFS).`,
          lastRenderStats: result.stats,
        });
      } else {
        set({ toast: `Measured master: ${result.stats.lufs.toFixed(1)} LUFS, ${result.stats.truePeakDb.toFixed(1)} dBTP.` });
      }
      set({ verifying: false, busy: null });
    } catch (error) {
      set({ verifying: false, busy: null, toast: error instanceof Error ? error.message : 'Verification failed.' });
    }
  },

  toggleAssistant: () => set((state) => ({ assistantOpen: !state.assistantOpen })),

  setAssistantScope: (scope) => set({ assistantScope: scope, assistantProposal: null }),

  sendAssistantMessage: async (text) => {
    const initial = get();
    if (!initial.project || !text.trim()) return;

    const userMessage: ChatMessage = { id: uid('msg'), role: 'user', text: text.trim() };
    const priorMessages = initial.chat.slice(-14);
    const conversation = [
      ...priorMessages.map((message) => ({ role: message.role, content: message.text })),
      { role: 'user', content: text.trim() },
    ];
    set({
      chat: [...initial.chat, userMessage],
      busy: { kind: 'assistant', label: 'Sonora AI is thinking', progress: 0.08 },
      toast: null,
    });

    const makeContext = () => {
      const state = get();
      if (!state.project) throw new Error('The project was closed while the assistant was working.');
      return buildAssistantContext({
        project: state.project,
        assets: state.assets,
        analyses: state.analyses,
        mode: state.mode,
        scope: state.assistantScope,
        selectedTrackId: state.selectedTrackId,
        matchPlan: state.matchPlan,
        lastRenderStats: state.lastRenderStats,
      });
    };

    const offlineReply = (reason: string) => {
      const state = get();
      const project = state.project;
      if (!project) return;
      const track = findTrack(project, state.selectedTrackId);
      const scope = state.assistantScope === 'track' && track ? 'track' : 'master';
      const processors = scope === 'master' ? project.master.processors : track?.processors ?? [];
      const proposal = interpretCommand(
        text,
        {
          scope,
          trackId: track?.id,
          trackName: track?.name,
          trackKind: track?.kind,
          processors,
          hasReference: project.referenceAssetIds.length > 0,
          multiTrack: project.tracks.filter((item) => item.clips.length > 0 && item.kind !== 'reference').length > 1,
        },
        state.assistantProposal,
      );
      const assistantMessage: ChatMessage = {
        id: uid('msg'),
        role: 'assistant',
        text: `Offline assistant used. ${reason} ${proposal.message}`,
        detail: [...proposal.explanation, 'The offline assistant recognizes a limited set of mixing commands. Configure the server-side AI key to enable natural-language reasoning.'],
        proposalId: proposal.operations.length ? proposal.id : undefined,
      };
      set((current) => ({
        chat: [...current.chat, assistantMessage],
        assistantProposal: proposal.operations.length ? proposal : proposal.requiresReference ? proposal : null,
        busy: null,
      }));
    };

    try {
      let input: unknown[] = conversation;
      let response = await requestSonoraAi(input, makeContext());
      let finalText = '';
      let proposalCreated = false;
      let analysisRequests = 0;

      for (let cycle = 0; cycle < 4; cycle++) {
        const calls = response.output.filter((item) => item.type === 'function_call');
        if (!calls.length) {
          finalText = response.outputText;
          break;
        }

        set({ busy: { kind: 'assistant', label: 'Checking Sonora audio tools', progress: 0.2 + cycle * 0.15 } });
        const outputs: Record<string, unknown>[] = [];
        const analysisCalls = calls.filter((call) => call.name === 'request_audio_analysis');
        const proposalCalls = calls.filter((call) => call.name === 'propose_processor_changes');

        for (const call of analysisCalls) {
          let output: Record<string, unknown>;
          try {
            const args = parseAssistantToolArguments(call.arguments);
            const assetId = typeof args.assetId === 'string' ? args.assetId : '';
            const state = get();
            const asset = state.assets.find((item) => item.id === assetId);
            if (!asset) throw new Error('That asset is not part of the current project.');
            let report: AnalysisReport | undefined = state.analyses[assetId];
            if (!report) {
              if (++analysisRequests > 3) throw new Error('The assistant may request analysis for at most three assets per turn.');
              const analyzed = await get().analyzeAsset(assetId);
              report = analyzed ?? undefined;
            }
            if (!report) throw new Error('Sonora could not produce an analysis report for that audio.');
            output = {
              ok: true,
              assetId,
              assetName: asset.name,
              integratedLufs: report.loudness.integratedLufs,
              truePeakDbtp: report.loudness.truePeakDb,
              message: 'Local audio analysis completed. The refreshed project context contains the full measured report.',
            };
          } catch (error) {
            output = { ok: false, error: error instanceof Error ? error.message : 'Audio analysis failed.' };
          }
          outputs.push({
            type: 'function_call_output',
            call_id: call.call_id,
            output: JSON.stringify(output),
          });
        }

        // If analysis was requested in this response, force a fresh reasoning pass
        // before accepting any simultaneously returned proposal.
        if (analysisCalls.length > 0) {
          for (const call of proposalCalls) {
            outputs.push({
              type: 'function_call_output',
              call_id: call.call_id,
              output: JSON.stringify({ ok: false, message: 'Audio analysis was just requested. Re-evaluate the refreshed analysis context before creating a proposal.' }),
            });
          }
        } else {
          for (const call of proposalCalls) {
            let output: Record<string, unknown>;
            try {
              const args = parseAssistantToolArguments(call.arguments);
              const currentProject = get().project;
              if (!currentProject) throw new Error('No project is open.');
              const proposal = createValidatedAiProposal(args, currentProject);
              set({ assistantProposal: proposal });
              proposalCreated = true;
              output = {
                ok: true,
                proposalId: proposal.id,
                operationCount: proposal.operations.length,
                message: 'A validated preview proposal is now waiting for user approval. No project changes have been applied.',
              };
            } catch (error) {
              output = { ok: false, error: error instanceof Error ? error.message : 'The proposal failed validation.' };
            }
            outputs.push({
              type: 'function_call_output',
              call_id: call.call_id,
              output: JSON.stringify(output),
            });
          }
        }

        const handledCalls = analysisCalls.length + proposalCalls.length;
        const unknownCalls = calls.filter((call) =>
          call.name !== 'request_audio_analysis' && call.name !== 'propose_processor_changes',
        );
        for (const call of unknownCalls) {
          outputs.push({
            type: 'function_call_output',
            call_id: call.call_id,
            output: JSON.stringify({ ok: false, error: 'This tool is not available in Sonora.' }),
          });
        }

        if (outputs.length === 0 || handledCalls === 0 && unknownCalls.length === 0) {
          finalText = response.outputText;
          break;
        }
        input = [...input, ...response.output, ...outputs];
        response = await requestSonoraAi(input, makeContext());
        if (cycle === 3) finalText = response.outputText;
      }

      if (!finalText.trim()) {
        finalText = proposalCreated
          ? 'I prepared a validated processing preview. Review the proposed operations below before accepting them.'
          : 'I checked the available project context. Please tell me which part of the sound you would like to improve.';
      }
      const assistantMessage: ChatMessage = {
        id: uid('msg'),
        role: 'assistant',
        text: finalText,
        detail: proposalCreated ? ['A processing preview is ready. Nothing has changed until you accept it.'] : undefined,
        proposalId: get().assistantProposal?.id,
      };
      set((state) => ({ chat: [...state.chat, assistantMessage], busy: null }));
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'The AI service is unavailable.';
      offlineReply(`AI backend unavailable (${reason}).`);
    }
  },

  applyAssistantProposal: () => {
    const proposal = get().assistantProposal;
    if (!proposal) return;
    const scaleValue = (base: Record<string, number> | undefined, params: Record<string, number>, factor: number): Record<string, number> => {
      if (!base || factor === 1) return params;
      const merged = { ...params };
      for (const key of Object.keys(params)) {
        const before = base[key];
        const after = params[key];
        if (typeof before === 'number' && typeof after === 'number') {
          merged[key] = before + (after - before) * factor;
        }
      }
      return merged;
    };
    get().mutate((project) => {
      const idMap = new Map<string, string>();
      const operationKey = (op: AssistantProposal['operations'][number]) =>
        `${op.scope}:${op.trackId ?? 'master'}:${op.processorId ?? ''}`;
      for (const op of proposal.operations) {
        const chain = chainFor(project, op.scope, op.trackId ?? null);
        if (!chain) continue;
        const key = operationKey(op);
        if (op.kind === 'add') {
          const params = scaleValue(op.base, op.params ?? {}, proposal.scale ?? 1);
          const node = createProcessorNode(op.processorType ?? 'eq', params);
          node.note = op.note;
          idMap.set(key, node.id);
          chain.push(node);
        } else if (op.kind === 'update') {
          const realId = idMap.get(key) ?? op.processorId;
          const node = chain.find((processor) => processor.id === realId);
          if (node) node.params = { ...node.params, ...scaleValue(op.base, op.params ?? {}, proposal.scale ?? 1) };
        } else if (op.kind === 'remove') {
          const realId = idMap.get(key) ?? op.processorId;
          const index = chain.findIndex((processor) => processor.id === realId);
          if (index >= 0) chain.splice(index, 1);
        } else if (op.kind === 'bypass' || op.kind === 'enable') {
          const realId = idMap.get(key) ?? op.processorId;
          const node = chain.find((processor) => processor.id === realId);
          if (node) node.enabled = op.kind === 'enable';
        }
      }
    });
    set((state) => ({
      chat: [
        ...state.chat,
        {
          id: uid('msg'),
          role: 'assistant',
          text: proposal.operations.length
            ? `Applied ${proposal.operations.length} change${proposal.operations.length > 1 ? 's' : ''}. Use undo if it is not what you wanted.`
            : 'Nothing was applied.',
        },
      ],
      assistantProposal: null,
    }));
  },

  rejectAssistantProposal: () => set({ assistantProposal: null }),

  applyPreset: (presetId, scope, trackId) => {
    const preset = get().presets.find((p) => p.id === presetId);
    if (!preset) return;
    get().mutate((project) => {
      const chain = chainFor(project, scope, trackId ?? null);
      if (!chain) return;
      const legacyPreset = !preset.builtIn && (preset.version ?? 1) < 2;
      chain.splice(
        0,
        chain.length,
        ...preset.processors.map((p) =>
          createProcessorNode(p.type, legacyPreset && p.type === 'gate' ? migrateLegacyGateParams(p.params) : p.params),
        ),
      );
    });
    set({ toast: `Preset "${preset.name}" loaded. All parameters remain editable.` });
  },

  savePreset: async (name, category, description, scope, trackId) => {
    const project = get().project;
    if (!project) return;
    const chain = chainFor(project, scope, trackId ?? null);
    if (!chain) return;
    const preset = createPreset(
      name,
      category,
      description,
      chain.map((node) => ({ type: node.type, params: { ...node.params } })),
    );
    await db.savePreset(preset);
    set((state) => ({ presets: [...state.presets, preset], toast: 'Preset saved to your library.' }));
  },

  deleteUserPreset: async (id) => {
    await db.deletePreset(id);
    set((state) => ({ presets: state.presets.filter((p) => p.id !== id) }));
  },

  captureSlot: async (label) => {
    const initial = get();
    const project = initial.project;
    if (!project) return;
    if (initial.busy) {
      set({ toast: 'Finish the current task before measuring an A/B version.' });
      return;
    }
    const capturedProject = cloneProject(project);
    const projectId = project.id;
    try {
      const result = await renderProject(get, {
        mode: 'master',
        startSec: 0,
        endSec: timelineDuration(capturedProject),
        label: `Measuring version ${label}`,
      });
      const currentProject = get().project;
      if (!currentProject || currentProject.id !== projectId) {
        set({ busy: null, toast: 'A/B capture discarded because the open project changed.' });
        return;
      }
      const slot: ABSlot = {
        id: uid('slot'),
        label,
        processors: structuredClone(capturedProject.master.processors),
        volumeDb: capturedProject.master.volumeDb,
        lufs: Number.isFinite(result.stats.lufs) ? result.stats.lufs : null,
        truePeakDb: Number.isFinite(result.stats.truePeakDb) ? result.stats.truePeakDb : null,
        createdAt: Date.now(),
      };
      const state = get();
      const nextSlots = [...state.abSlots.filter((item) => item.label !== label), slot].slice(-8);
      const mixContextUnchanged = JSON.stringify(currentProject.tracks) === JSON.stringify(capturedProject.tracks) &&
        JSON.stringify(currentProject.buses) === JSON.stringify(capturedProject.buses) &&
        currentProject.tempo === capturedProject.tempo && currentProject.sampleRate === capturedProject.sampleRate;
      const masterUnchanged = JSON.stringify(currentProject.master) === JSON.stringify(capturedProject.master);
      const canAutoSelect = mixContextUnchanged && masterUnchanged;
      slot.stale = !mixContextUnchanged;
      const nextActiveSlot = canAutoSelect
        ? slot.id
        : (nextSlots.some((item) => item.id === state.activeSlot) ? state.activeSlot : null);
      const nextWorkingMix = state.workingMix ?? (canAutoSelect && state.activeSlot === null
        ? {
            projectId,
            processors: structuredClone(currentProject.master.processors),
            volumeDb: currentProject.master.volumeDb,
          }
        : null);
      const comparisonDb = state.loudnessMatch
        ? loudnessMatchedMonitorGain(nextSlots, nextActiveSlot)
        : 0;
      realtimeHost.setComparisonGain(comparisonDb);
      set({
        abSlots: nextSlots,
        activeSlot: nextActiveSlot,
        workingMix: nextWorkingMix,
        comparisonDb,
        ...(canAutoSelect ? { lastRenderStats: result.stats } : {}),
        busy: null,
        toast: canAutoSelect
          ? `Captured version ${label}: ${slot.lufs !== null ? slot.lufs.toFixed(1) + ' LUFS' : 'loudness unavailable'}.`
          : !mixContextUnchanged
            ? `Version ${label} was saved, but the track or bus mix changed during capture. Its loudness measurement is marked stale; recapture it for level matching.`
            : `Version ${label} was measured and saved. The live master chain changed during capture, so select the slot to audition it.`,
      });
    } catch (error) {
      set({ busy: null, toast: error instanceof Error ? `A/B capture failed: ${error.message}` : 'A/B capture failed.' });
    }
  },

  recallSlot: (id) => {
    const state = get();
    const slot = state.abSlots.find((item) => item.id === id);
    const project = state.project;
    if (!slot || !project) return;
    const workingMix = state.workingMix ?? (state.activeSlot === null
      ? {
          projectId: project.id,
          processors: structuredClone(project.master.processors),
          volumeDb: project.master.volumeDb,
        }
      : null);
    if (workingMix) set({ workingMix });
    get().mutate((next) => {
      next.master.processors = structuredClone(slot.processors);
      next.master.volumeDb = slot.volumeDb;
    }, { preserveAb: true, skipPersist: true, skipHistory: true });
    const comparisonDb = get().loudnessMatch
      ? loudnessMatchedMonitorGain(get().abSlots, slot.id)
      : 0;
    realtimeHost.setComparisonGain(comparisonDb);
    set({ activeSlot: slot.id, comparisonDb });
  },

  deleteSlot: (id) => {
    const state = get();
    const nextSlots = state.abSlots.filter((slot) => slot.id !== id);
    if (state.activeSlot === id) {
      get().restoreWorkingMix();
    }
    const current = get();
    const comparisonDb = current.loudnessMatch
      ? loudnessMatchedMonitorGain(nextSlots, current.activeSlot)
      : 0;
    realtimeHost.setComparisonGain(comparisonDb);
    set({
      abSlots: nextSlots,
      activeSlot: current.activeSlot === id ? null : current.activeSlot,
      comparisonDb: current.activeSlot === id ? 0 : comparisonDb,
    });
  },

  restoreWorkingMix: () => {
    const state = get();
    const project = state.project;
    const workingMix = state.workingMix;
    if (project && workingMix && project.id === workingMix.projectId) {
      get().mutate((next) => {
        next.master.processors = structuredClone(workingMix.processors);
        next.master.volumeDb = workingMix.volumeDb;
      }, { preserveAb: true, skipHistory: true });
    }
    realtimeHost.setComparisonGain(0);
    set({ activeSlot: null, workingMix: null, comparisonDb: 0 });
  },

  setLoudnessMatch: (on) => {
    const state = get();
    const comparisonDb = on
      ? loudnessMatchedMonitorGain(state.abSlots, state.activeSlot)
      : 0;
    realtimeHost.setComparisonGain(comparisonDb);
    set({ loudnessMatch: on, comparisonDb });
  },

  exportMix: async (settings) => {
    const project = get().project;
    if (!project) return;
    if (settings.format === 'aiff' && settings.bitDepth === 32) {
      set({ toast: 'AIFF export supports 16 or 24-bit. Choose WAV for 32-bit float.' });
      return;
    }
    set({ busy: { kind: 'render', label: 'Preparing export destination', progress: 0 } });
    try {
      const filename = sanitizeFilename(settings.filename || project.name);
      const suggestedName = `${filename}.${settings.format}`;

      // The native picker must be requested directly from the button action,
      // before the offline render introduces any asynchronous work.
      const directHandle = settings.format === 'wav' || settings.format === 'aiff'
        ? await chooseDirectExportFile(suggestedName, settings.format)
        : null;

      set({ busy: { kind: 'render', label: 'Rendering offline', progress: 0 } });
      const result = await renderProject(get, {
        mode: settings.mode,
        trackId: settings.trackId,
        startSec: settings.startSec,
        endSec: settings.endSec,
      });
      let L = result.L;
      let R = result.R;
      let sampleRate = result.sampleRate;
      const processingController = new AbortController();
      const cancelProcessing = () => processingController.abort();

      // Convert to the requested delivery rate first. True-peak normalization
      // must operate on the final PCM rate, because SRC can change the
      // reconstructed inter-sample maximum. The converter yields between
      // bounded output blocks and can be cancelled without a browser-wide
      // OfflineAudioBuffer allocation.
      if (settings.sampleRate !== sampleRate) {
        const label = `Resampling to ${settings.sampleRate} Hz`;
        set({ busy: { kind: 'render', label, progress: 0.9, cancel: cancelProcessing } });
        const resampled = await resampleToRate(L, R, sampleRate, settings.sampleRate, {
          signal: processingController.signal,
          onProgress: (fraction) => set({
            busy: {
              kind: 'render',
              label,
              progress: 0.9 + fraction * 0.025,
              cancel: cancelProcessing,
            },
          }),
        });
        L = resampled.L;
        R = resampled.R;
        sampleRate = settings.sampleRate;
      }

      if (settings.normalize) {
        const label = 'Normalising to the true-peak target';
        set({ busy: { kind: 'render', label, progress: 0.93, cancel: cancelProcessing } });
        await normalizeToTruePeakAsync(L, R, project.targetTruePeak ?? -1, {
          signal: processingController.signal,
          onProgress: (fraction) => set({
            busy: {
              kind: 'render',
              label,
              progress: 0.93 + fraction * 0.02,
              cancel: cancelProcessing,
            },
          }),
        });
      }

      const loudnessLabel = 'Measuring final PCM loudness';
      set({ busy: { kind: 'render', label: loudnessLabel, progress: 0.95, cancel: cancelProcessing } });
      const pcmReport = await analyzeLoudnessAsync(L, R, sampleRate, {
        signal: processingController.signal,
        onProgress: (fraction) => set({
          busy: {
            kind: 'render',
            label: loudnessLabel,
            progress: 0.95 + fraction * 0.025,
            cancel: cancelProcessing,
          },
        }),
      });
      let finalStats: RenderStats = {
        ...result.stats,
        lufs: pcmReport.integratedLufs,
        truePeakDb: pcmReport.truePeakDb,
        samplePeakDb: pcmReport.samplePeakDb,
        lra: pcmReport.lra,
        crestDb: pcmReport.crestDb,
        duration: L.length / sampleRate,
      };

      const extension = settings.format === 'mp3' ? 'mp3' : settings.format;
      let exportName = `${filename}.${extension}`;
      let outputBlob: Blob;

      if (directHandle) {
        // On supporting browsers, encoded PCM is written sequentially to the
        // user-selected file. No complete encoded Blob is assembled in-page.
        const savedFile = await writeDirectExportFile(directHandle, L, R, sampleRate, settings);
        outputBlob = savedFile;
        exportName = savedFile.name || directHandle.name || exportName;
      } else if (settings.format === 'wav') {
        outputBlob = encodeWav(L, R, {
          sampleRate,
          bitDepth: settings.bitDepth,
          dither: settings.dither,
          metadata: {
            title: settings.metadata.title || project.name,
            artist: settings.metadata.artist,
            comment: settings.metadata.comment,
            software: 'Sonora Reference Studio',
          },
        });
        downloadBlob(outputBlob, exportName);
      } else if (settings.format === 'aiff') {
        outputBlob = encodeAiff(L, R, sampleRate, settings.bitDepth === 16 ? 16 : 24);
        downloadBlob(outputBlob, exportName);
      } else {
        outputBlob = await encodeMp3(L, R, sampleRate);
        downloadBlob(outputBlob, exportName);
      }

      let encodedVerification: EncodedFileMeasurements | null = null;
      let verificationWarning: string | null = null;
      try {
        set({ busy: { kind: 'render', label: 'Verifying encoded delivery file', progress: 0.98 } });
        encodedVerification = await verifyEncodedBlob(outputBlob);
      } catch (error) {
        verificationWarning = error instanceof Error ? error.message : String(error);
      }

      if (encodedVerification) {
        finalStats = {
          ...finalStats,
          lufs: encodedVerification.lufs,
          truePeakDb: encodedVerification.truePeakDb,
          samplePeakDb: encodedVerification.samplePeakDb,
          lra: encodedVerification.lra,
          crestDb: encodedVerification.crestDb,
          duration: encodedVerification.duration,
        };
      }

      const record: ExportRecord = {
        id: uid('export'),
        projectId: project.id,
        name: exportName,
        createdAt: Date.now(),
        format: settings.format.toUpperCase(),
        sampleRate,
        bitDepth: settings.format === 'mp3' ? 16 : settings.bitDepth,
        duration: finalStats.duration,
        lufs: finalStats.lufs,
        truePeak: finalStats.truePeakDb,
        sizeBytes: outputBlob.size,
        settings: { ...settings },
        verifiedLufs: encodedVerification?.lufs ?? null,
        verifiedTruePeakDb: encodedVerification?.truePeakDb ?? null,
        verificationNote: verificationWarning ?? undefined,
      };
      // File objects are Blobs, so the existing durable export history remains
      // available for Download and Verify after a direct-to-file write.
      await db.saveExport(record, outputBlob);
      const measuredText = `${finalStats.lufs.toFixed(1)} LUFS · ${finalStats.truePeakDb.toFixed(1)} dBTP`;
      const delivery = directHandle ? 'Saved directly to file' : 'Exported';
      const toast = verificationWarning
        ? `${delivery} ${record.name} · pre-encode measurement ${measuredText}. Encoded-file verification unavailable: ${verificationWarning}`
        : `${delivery} and verified ${record.name} · ${measuredText}`;
      set((state) => ({
        exports: [record, ...state.exports],
        lastRenderStats: finalStats,
        busy: null,
        toast,
      }));
      if (settings.mode === 'master') {
        const masterVersion = {
          id: uid('master'),
          name: filename,
          createdAt: Date.now(),
          lufs: finalStats.lufs,
          truePeak: finalStats.truePeakDb,
          processors: structuredClone(project.master.processors),
        };
        get().mutate((p) => {
          p.masters.push(masterVersion);
        });
      }
    } catch (error) {
      const cancelled = error instanceof Error && error.name === 'AbortError';
      set({ busy: null, toast: cancelled ? 'Export cancelled.' : error instanceof Error ? error.message : 'Export failed.' });
    }
  },

  refreshExports: async () => {
    const project = get().project;
    if (!project) return;
    const exports = await db.listExports(project.id);
    set({ exports });
  },

  downloadExport: async (id) => {
    const blob = await db.getExportBlob(id);
    const record = get().exports.find((e) => e.id === id);
    if (!blob || !record) return;
    downloadBlob(blob, record.name);
  },

  deleteExportById: async (id) => {
    await db.deleteExport(id);
    set((state) => ({ exports: state.exports.filter((e) => e.id !== id) }));
  },

  clearAllData: async () => {
    activeProjectLoadToken += 1;
    realtimeHost.stop();
    realtimeHost.setComparisonGain(0);
    realtimeHost.setMatchAudition(false);
    realtimeHost.clearMatchAuditionBuffers();
    realtimeHost.syncAssets([]);
    projectSaveQueue.cancelAll();
    await projectSaveQueue.drain();
    await db.clearAllData();
    set({
      projects: [],
      project: null,
      assets: [],
      assetBuffers: {},
      analyses: {},
      matchPlan: null,
      matchPreview: null,
      matchAudition: null,
      exports: [],
      presets: [...BUILT_IN_PRESETS],
      screen: 'dashboard',
      abSlots: [],
      activeSlot: null,
      workingMix: null,
      loudnessMatch: false,
      comparisonDb: 0,
      toast: 'All local project data was deleted.',
    });
  },
}));

export let latestMeters: ProcessorMeterSnapshot = {};

function timelineDuration(project: ProjectState): number {
  let end = 0;
  for (const track of project.tracks) for (const clip of track.clips) end = Math.max(end, clip.start + clip.duration);
  return end || 30;
}

async function renderProject(
  get: () => AppState,
  options: { mode: 'master' | 'track'; trackId?: string; startSec: number; endSec: number; label?: string; projectOverride?: ProjectState; statsOnly?: boolean },
): Promise<{ L: Float32Array; R: Float32Array; sampleRate: number; stats: RenderStats }> {
  const state = get();
  const project = options.projectOverride ?? state.project;
  if (!project) throw new Error('No project open.');
  let renderProjectState = cloneProject(project);
  if (options.mode === 'track' && options.trackId) {
    // Stem render: keep only the selected track, and bypass the master chain so
    // the result is the processed track rather than a master of the whole mix.
    renderProjectState.tracks = renderProjectState.tracks.map((t) => ({
      ...t,
      muted: t.id === options.trackId ? false : true,
      soloed: false,
    }));
    renderProjectState.master.processors = [];
    renderProjectState.master.volumeDb = 0;
  }
  renderProjectState.tracks = renderProjectState.tracks.map((t) => ({ ...t, soloed: false }));
  const assets: EngineAsset[] = [];
  for (const assetId of allAssetIds(renderProjectState)) {
    const buffer = state.assetBuffers[assetId];
    if (!buffer) continue;
    assets.push({
      id: assetId,
      length: buffer.L.length,
      sampleRate: renderProjectState.sampleRate,
      L: buffer.L,
      R: buffer.R,
    });
  }
  const worker = new Worker(new URL('../audio/engine/offline.worker.ts', import.meta.url), { type: 'module' });
  try {
    return await new Promise((resolve, reject) => {
      const cancel = () => worker.postMessage({ type: 'cancel' });
      useApp.setState({
        busy: {
          kind: 'render',
          label: options.label ?? 'Rendering offline',
          progress: 0,
          cancel,
        },
      });
      worker.onmessage = (event: MessageEvent) => {
        const message = event.data;
        if (message.type === 'progress') {
          useApp.setState({
            busy: {
              kind: 'render',
              label: typeof message.stage === 'string' ? message.stage : options.label ?? 'Rendering offline',
              progress: message.progress as number,
              cancel,
            },
          });
        } else if (message.type === 'done') {
          resolve({
            L: message.L as Float32Array,
            R: message.R as Float32Array,
            sampleRate: message.sampleRate as number,
            stats: message.stats as RenderStats,
          });
        } else if (message.type === 'cancelled') {
          const error = new Error('The offline render was cancelled.');
          error.name = 'AbortError';
          reject(error);
        } else if (message.type === 'error') {
          reject(new Error(message.message as string));
        }
      };
      worker.onerror = () => reject(new Error('The offline render worker crashed.'));
      worker.postMessage({
        type: 'render',
        project: renderProjectState,
        assets,
        sampleRate: renderProjectState.sampleRate,
        startSec: options.startSec,
        endSec: options.endSec,
        statsOnly: options.statsOnly,
      });
    });
  } finally {
    worker.terminate();
  }
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-z0-9-_ ]/gi, '').trim().replace(/\s+/g, '-').slice(0, 80) || 'sonora-master';
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

interface DirectExportWritable extends SequentialPcmWritable {
  close(): Promise<void>;
  abort(reason?: unknown): Promise<void>;
}

interface DirectExportFileHandle {
  readonly name: string;
  createWritable(): Promise<DirectExportWritable>;
  getFile(): Promise<File>;
}

interface SaveFilePickerOptions {
  suggestedName: string;
  types: { description: string; accept: Record<string, string[]> }[];
}

interface SaveFilePickerWindow extends Window {
  showSaveFilePicker?: (options: SaveFilePickerOptions) => Promise<DirectExportFileHandle>;
}

/** Request the destination while the Export button's user activation is still active. */
async function chooseDirectExportFile(
  suggestedName: string,
  format: 'wav' | 'aiff',
): Promise<DirectExportFileHandle | null> {
  if (typeof window === 'undefined' || !window.isSecureContext) return null;
  const picker = (window as SaveFilePickerWindow).showSaveFilePicker;
  if (!picker) return null;
  const type: SaveFilePickerOptions['types'][number] = format === 'wav'
    ? { description: 'WAV audio', accept: { 'audio/wav': ['.wav'] } }
    : { description: 'AIFF audio', accept: { 'audio/aiff': ['.aiff', '.aif'] } };
  return picker.call(window, { suggestedName, types: [type] });
}

async function writeDirectExportFile(
  handle: DirectExportFileHandle,
  L: Float32Array,
  R: Float32Array,
  sampleRate: number,
  settings: ExportSettings,
): Promise<File> {
  if (settings.format !== 'wav' && settings.format !== 'aiff') {
    throw new Error('Direct file writing is available for WAV and AIFF only.');
  }
  const writable = await handle.createWritable();
  const controller = new AbortController();
  let abortPromise: Promise<void> | null = null;
  const cancel = () => {
    controller.abort();
    if (!abortPromise) abortPromise = writable.abort('Export cancelled.').catch(() => undefined);
  };
  const label = settings.format === 'wav' ? 'Writing WAV directly to file' : 'Writing AIFF directly to file';
  const onProgress = (progress: number) => {
    useApp.setState({
      busy: {
        kind: 'render',
        label,
        progress: 0.91 + Math.min(1, Math.max(0, progress)) * 0.06,
        cancel,
      },
    });
  };

  try {
    if (settings.format === 'wav') {
      await writeWavToWritable(L, R, {
        sampleRate,
        bitDepth: settings.bitDepth,
        dither: settings.dither,
        metadata: {
          title: settings.metadata.title,
          artist: settings.metadata.artist,
          comment: settings.metadata.comment,
          software: 'Sonora Reference Studio',
        },
      }, writable, { signal: controller.signal, onProgress });
    } else {
      if (settings.bitDepth === 32) {
        throw new Error('AIFF export supports 16 or 24-bit. Choose WAV for 32-bit float.');
      }
      await writeAiffToWritable(
        L, R, sampleRate, settings.bitDepth === 16 ? 16 : 24,
        writable, { signal: controller.signal, onProgress },
      );
    }
    if (controller.signal.aborted) throw new DOMException('The export was cancelled.', 'AbortError');
    useApp.setState({ busy: { kind: 'render', label: 'Finalizing saved file', progress: 0.98 } });
    await writable.close();
  } catch (error) {
    if (!abortPromise) abortPromise = writable.abort(error).catch(() => undefined);
    await abortPromise;
    throw error;
  }

  return handle.getFile();
}

async function encodeMp3(L: Float32Array, R: Float32Array, sampleRate: number): Promise<Blob> {
  if (sampleRate !== 44100 && sampleRate !== 48000) {
    throw new Error('MP3 encoding supports 44.1 kHz and 48 kHz. Choose WAV/AIFF for other sample rates.');
  }
  const lameModule = await import('@breezystack/lamejs');
  const lame = (lameModule as unknown as { default?: unknown }).default ?? lameModule;
  const Mp3Encoder = (lame as { Mp3Encoder: new (channels: number, sampleRate: number, bitrate: number) => {
    encodeBuffer: (left: Int16Array, right: Int16Array) => Int8Array;
    flush: () => Int8Array;
  } }).Mp3Encoder;
  if (!Mp3Encoder) throw new Error('MP3 encoder failed to load.');
  const encoder = new Mp3Encoder(2, sampleRate, 320);
  const chunkSize = 1152;
  // Reuse bounded scratch buffers instead of allocating a full-song Int16 pair.
  const left = new Int16Array(chunkSize);
  const right = new Int16Array(chunkSize);
  const chunks: BlobPart[] = [];
  for (let offset = 0; offset < L.length; offset += chunkSize) {
    const frames = Math.min(chunkSize, L.length - offset);
    fillStereoPcm16Block(L, R, offset, frames, left, right);
    const l = left.subarray(0, frames);
    const r = right.subarray(0, frames);
    const encoded = encoder.encodeBuffer(l, r);
    if (encoded.length) chunks.push(new Uint8Array(encoded.slice()));
  }
  const tail = encoder.flush();
  if (tail.length) chunks.push(new Uint8Array(tail.slice()));
  return new Blob(chunks, { type: 'audio/mpeg' });
}

export interface EncodedFileMeasurements {
  lufs: number;
  truePeakDb: number;
  samplePeakDb: number;
  lra: number;
  crestDb: number;
  duration: number;
}

/**
 * Estimate verification memory from a short container-header read before
 * decodeAudioFile can materialize whole-file and decoded PCM copies.
 */
export async function estimateEncodedVerificationMemory(blob: Blob): Promise<number> {
  const mime = blob.type.toLowerCase();
  if (mime.includes('wav') || mime.includes('wave')) {
    const header = await blob.slice(0, Math.min(blob.size, 256 * 1024)).arrayBuffer();
    const info = parseWavHeader(header);
    if (info?.lengthFrames !== null && info?.lengthFrames !== undefined) {
      return estimateVerificationWorkingSetBytes({
        encodedBytes: blob.size,
        decodedFrames: info.lengthFrames,
        channels: info.channels || 2,
      });
    }
  } else if (mime.includes('aiff') || mime.includes('aif')) {
    const header = await blob.slice(0, Math.min(blob.size, 256 * 1024)).arrayBuffer();
    const info = parseAiffHeader(header);
    if (info?.lengthFrames !== null && info?.lengthFrames !== undefined) {
      return estimateVerificationWorkingSetBytes({
        encodedBytes: blob.size,
        decodedFrames: info.lengthFrames,
        channels: info.channels || 2,
      });
    }
  }

  // Compressed streams (including MP3) may decode to many times their stored
  // size. Use a conservative multiplier when a trusted duration is unavailable.
  return estimateVerificationWorkingSetBytes({ encodedBytes: blob.size });
}

/** Decode and re-measure only when a conservative memory preflight allows it. */
export async function verifyEncodedBlob(blob: Blob): Promise<EncodedFileMeasurements> {
  const estimatedBytes = await estimateEncodedVerificationMemory(blob);
  if (shouldDeferVerification(estimatedBytes)) {
    throw new Error(
      `Encoded-file verification was deferred to protect browser memory (${formatMemoryEstimate(estimatedBytes)} estimated; limit ${formatMemoryEstimate(MAX_VERIFY_WORKING_SET_BYTES)}). The export is saved, and the displayed measurements remain the pre-encode PCM analysis.`,
    );
  }

  const file = new File([blob], 'verification.wav', { type: blob.type });
  const decoded = await decodeAudioFile(file);
  const report = await analyzeLoudnessAsync(decoded.L, decoded.R, decoded.sampleRate);
  return {
    lufs: report.integratedLufs,
    truePeakDb: report.truePeakDb,
    samplePeakDb: report.samplePeakDb,
    lra: report.lra,
    crestDb: report.crestDb,
    duration: decoded.duration,
  };
}

export function assistantSuggestions(): string[] {
  const state = useApp.getState();
  if (!state.project) return [];
  const processors = state.project.master.processors;
  const isStereo = state.project.tracks.filter((t) => t.kind !== 'reference' && t.clips.length > 0).length <= 1;
  return suggestionsFor(processors, isStereo);
}

void emptyProject;
void verifyEncodedBlob;
