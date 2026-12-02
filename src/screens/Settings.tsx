import { useEffect, useState } from 'react';
import { useApp } from '../state/store';
import { Badge, Button, EmptyState, InfoRow, Panel, Tabs, Toggle } from '../ui/Primitives';
import { Icon } from '../ui/Icon';
import { getSonoraAiStatus, type SonoraAiStatus } from '../audio/ai/client';
import { realtimeHost } from '../audio/engine/realtime';
import { ScreenTransition } from '../ui/ScreenTransition';
import { SUPPORTED_LANGUAGES, type LanguageCode, useI18n } from '../i18n';
import { T } from '../i18n';
import { getAuthSession, subscribeToAuth } from '../lib/auth';
import { getSupabaseConfig } from '../lib/auth';
import { backupProjectToCloud, listCloudProjects, restoreCloudProjectToDevice, type CloudProjectSummary, type CloudSyncProgress } from '../lib/cloud-sync';

type SettingsSection = 'ai' | 'interface' | 'audio' | 'project' | 'storage' | 'about';

const NOT_IMPLEMENTED = [
  ['AI stem separation', 'Separating a stereo mix into vocals/drums/bass/other requires a source-separation model. Not included.'],
  ['Instrumental / vocal-only export', 'Depends on stem separation, so it is deliberately disabled rather than faked.'],
  ['Batch mastering', 'The export pipeline is single-project. A queue is not implemented.'],
  ['Real-time collaboration', 'Shared workspaces and simultaneous multi-user editing are not included.'],
  ['DAW session import', 'Only WAV/AIFF/FLAC/MP3/AAC/OGG imports and individual stems are supported.'],
  ['Hardware inserts', 'Not possible in a browser engine.'],
];

export default function Settings() {
  const { language, setLanguage, t } = useI18n();
  const project = useApp((state) => state.project);
  const mode = useApp((state) => state.mode);
  const setMode = useApp((state) => state.setMode);
  const mutate = useApp((state) => state.mutate);
  const clearAllData = useApp((state) => state.clearAllData);
  const engineError = useApp((state) => state.engineError);
  const storageError = useApp((state) => state.storageError);
  const projects = useApp((state) => state.projects);
  const assets = useApp((state) => state.assets);
  const exports = useApp((state) => state.exports);
  const analyses = useApp((state) => state.analyses);
  const saveNow = useApp((state) => state.saveNow);
  const [section, setSection] = useState<SettingsSection>('ai');
  const [confirmClear, setConfirmClear] = useState(false);
  const [aiStatus, setAiStatus] = useState<SonoraAiStatus | null>(null);
  const [aiStatusError, setAiStatusError] = useState<string | null>(null);
  const [cloudConfigured, setCloudConfigured] = useState(false);
  const [cloudUser, setCloudUser] = useState<string | null>(null);
  const [cloudProjects, setCloudProjects] = useState<CloudProjectSummary[]>([]);
  const [cloudBusy, setCloudBusy] = useState<'backup' | 'restore' | null>(null);
  const [cloudProgress, setCloudProgress] = useState<CloudSyncProgress | null>(null);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudNotice, setCloudNotice] = useState<string | null>(null);
  const [pendingRestoreId, setPendingRestoreId] = useState<string | null>(null);

  const refreshAiStatus = () => {
    void getSonoraAiStatus()
      .then((status) => { setAiStatus(status); setAiStatusError(null); })
      .catch((error) => setAiStatusError(error instanceof Error ? error.message : 'AI server unavailable.'));
  };

  useEffect(() => {
    refreshAiStatus();
  }, []);


  const refreshCloudProjects = async () => {
    const config = getSupabaseConfig();
    setCloudConfigured(config.configured);
    if (!config.configured) {
      setCloudUser(null);
      setCloudProjects([]);
      setCloudError(null);
      return;
    }
    const session = await getAuthSession();
    setCloudUser(session?.user?.email || null);
    if (!session) {
      setCloudProjects([]);
      setCloudError(null);
      return;
    }
    try {
      const remote = await listCloudProjects();
      setCloudProjects(remote);
      setCloudError(null);
    } catch (error) {
      setCloudProjects([]);
      setCloudError(error instanceof Error ? error.message : String(error));
    }
  };

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        await refreshCloudProjects();
      } catch (error) {
        if (active) setCloudError(error instanceof Error ? error.message : String(error));
      }
    };
    void refresh();
    const unsubscribe = subscribeToAuth(() => { void refresh(); });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [project?.id]);

  const handleCloudBackup = async () => {
    if (!project || cloudBusy) return;
    setCloudBusy('backup');
    setCloudError(null);
    setCloudNotice(null);
    setPendingRestoreId(null);
    setCloudProgress({ phase: 'upload', completedFiles: 0, totalFiles: 0 });
    try {
      await saveNow();
      await backupProjectToCloud(project.id, setCloudProgress);
      setCloudNotice(t('Backup complete.'));
      await refreshCloudProjects();
    } catch (error) {
      setCloudError(error instanceof Error ? error.message : String(error));
    } finally {
      setCloudBusy(null);
      setCloudProgress(null);
    }
  };

  const handleCloudRestore = async (projectId: string) => {
    if (cloudBusy) return;
    setCloudBusy('restore');
    setCloudError(null);
    setCloudNotice(null);
    setCloudProgress({ phase: 'download', completedFiles: 0, totalFiles: 0 });
    try {
      if (useApp.getState().project?.id === projectId) {
        // Flush the current local editor queue before replacing its IndexedDB snapshot.
        await saveNow();
      }
      await restoreCloudProjectToDevice(projectId, setCloudProgress);
      await useApp.getState().init();
      setPendingRestoreId(null);
      setCloudBusy(null);
      setCloudProgress(null);
      useApp.getState().setToast(t('Restore complete.'));
      // Load the restored project into the audio engine. Sonora then opens Studio.
      void useApp.getState().openProject(projectId);
      return;
    } catch (error) {
      setCloudError(error instanceof Error ? error.message : String(error));
    } finally {
      setCloudBusy(null);
      setCloudProgress(null);
    }
  };

  return (
    <div className="mx-auto max-w-[1350px] space-y-5 p-5 sm:p-6 lg:p-7">
      <header className="border-b border-white/[.06] pb-5">
        <p className="section-label"><T message="Configuration" /></p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-[-.025em] text-white"><T message="Settings" /></h1>
            <p className="mt-1 text-sm text-ink-400"><T message="Configure your workspace, audio engine and connected services." /></p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 rounded-xl border border-white/[.08] bg-[#0D0D1B]/70 px-2.5 py-1.5">
              <span className="text-2xs text-ink-500">{t('Language')}</span>
              <select
                aria-label={t('Language')}
                value={language}
                onChange={(event) => setLanguage(event.target.value as LanguageCode)}
                className="max-w-[170px] bg-transparent text-xs text-ink-100 outline-none"
              >
                {SUPPORTED_LANGUAGES.map((item) => (
                  <option key={item.code} value={item.code} className="bg-[#151426] text-white">{item.name}</option>
                ))}
              </select>
            </label>
            <Badge tone="neutral"><T message="Local-first workspace" /></Badge>
          </div>
        </div>
      </header>

      <div data-tour="settings-categories">
      <Tabs
        value={section}
        onChange={setSection}
        tabs={[
          { value: 'ai', label: t('AI assistant') },
          { value: 'interface', label: t('Interface') },
          { value: 'audio', label: t('Audio') },
          { value: 'project', label: t('Project') },
          { value: 'storage', label: t('Storage & privacy') },
          { value: 'about', label: t('About') },
        ]}
      />
      </div>

      <div data-tour="settings-content">
      <ScreenTransition transitionKey={section} enterDurationMs={280} exitDurationMs={220}>
      {section === 'ai' && (
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Panel title="Sonora AI assistant" subtitle="Connection status and safe processing workflow." right={<Badge tone={aiStatus?.configured ? 'accent' : 'neutral'}>{aiStatus?.configured ? t('Connected') : t('Offline fallback')}</Badge>}>
            <div className="space-y-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-white/[.07] bg-[#0D0D1B]/70 p-3">
                  <p className="text-[9px] font-semibold uppercase tracking-[.12em] text-ink-500">Provider</p>
                  <p className="mt-1 text-xs font-medium text-ink-100">{aiStatus?.configured ? aiStatus.provider : 'Built-in offline assistant'}</p>
                </div>
                <div className="rounded-xl border border-white/[.07] bg-[#0D0D1B]/70 p-3">
                  <p className="text-[9px] font-semibold uppercase tracking-[.12em] text-ink-500">Model</p>
                  <p className="mt-1 text-xs font-medium text-ink-100">{aiStatus?.configured ? aiStatus.model : 'Not configured'}</p>
                </div>
              </div>
              {aiStatusError && <p className="rounded-lg border border-signal-amber/20 bg-signal-amber/5 p-2.5 text-2xs text-signal-amber">{aiStatusError}</p>}
              {aiStatus?.configured ? (
                <p className="text-xs leading-relaxed text-ink-400">
                  The connected assistant reasons over project metadata and measured analysis. It can request local analysis and prepare validated processor changes, but it never receives raw PCM audio.
                </p>
              ) : (
                <div className="rounded-xl border border-white/[.07] bg-[#0D0D1B]/70 p-3 text-xs leading-relaxed text-ink-400">
                  To enable connected AI, copy <span className="font-mono text-ink-200">.env.example</span> to <span className="font-mono text-ink-200">.env.local</span>, add your key as <span className="font-mono text-ink-200">OPENAI_API_KEY</span>, and restart <span className="font-mono text-ink-200">npm run dev</span>. Keep the key on the server; never add it to a VITE variable or commit it.
                </div>
              )}
              <Button size="sm" variant="secondary" onClick={refreshAiStatus}>
                <Icon name="activity" size={14} /> <T message="Refresh connection" />
              </Button>
            </div>
          </Panel>

          <Panel title={t('Approval and privacy')} subtitle="AI suggestions remain under your control.">
            <div className="space-y-3">
              <div className="flex items-start gap-2">
                <Icon name="check" size={16} className="mt-0.5 text-signal-green" />
                <div><p className="text-xs font-medium text-ink-100"><T message="Preview before applying" /></p><p className="mt-0.5 text-2xs leading-relaxed text-ink-500"><T message="Processor changes require your explicit approval." /></p></div>
              </div>
              <div className="flex items-start gap-2">
                <Icon name="check" size={16} className="mt-0.5 text-signal-green" />
                <div><p className="text-xs font-medium text-ink-100"><T message="No raw audio sent to the model" /></p><p className="mt-0.5 text-2xs leading-relaxed text-ink-500"><T message="The connected assistant receives metadata and measured summaries, not PCM samples." /></p></div>
              </div>
              <div className="flex items-start gap-2">
                <Icon name="check" size={16} className="mt-0.5 text-signal-green" />
                <div><p className="text-xs font-medium text-ink-100"><T message="Offline fallback" /></p><p className="mt-0.5 text-2xs leading-relaxed text-ink-500">The built-in command assistant remains available without an API connection.</p></div>
              </div>
            </div>
          </Panel>
        </div>
      )}

      {section === 'interface' && (
        <div className="grid gap-3 lg:grid-cols-2">
          <Panel title={t('Interface mode')} subtitle="Choose how much technical detail Sonora displays.">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('beginner')}
                aria-pressed={mode === 'beginner'}
                className={`focus-ring rounded-xl border p-3 text-left transition-[background-color,border-color,box-shadow] duration-180 ${mode === 'beginner' ? 'border-[#A77AFF]/45 bg-[#8957FF]/[.10] shadow-violet-soft' : 'border-white/[.07] bg-[#0D0D1B]/65 hover:border-white/[.14]'}`}
              >
                <span className="block text-xs font-semibold text-ink-100"><T message="Beginner" /></span>
                <span className="mt-1 block text-2xs leading-relaxed text-ink-500">Hides advanced processor controls and keeps the signal chain legible.</span>
                {mode === 'beginner' && <Badge tone="accent" className="mt-3"><T message="Active" /></Badge>}
              </button>
              <button
                type="button"
                onClick={() => setMode('advanced')}
                aria-pressed={mode === 'advanced'}
                className={`focus-ring rounded-xl border p-3 text-left transition-all duration-180 ${mode === 'advanced' ? 'border-[#A77AFF]/45 bg-[#8957FF]/[.10] shadow-violet-soft' : 'border-white/[.07] bg-[#0D0D1B]/65 hover:border-white/[.14]'}`}
              >
                <span className="block text-xs font-semibold text-ink-100"><T message="Engineer" /></span>
                <span className="mt-1 block text-2xs leading-relaxed text-ink-500">Every parameter, sidechain routing, oversampling and linear phase.</span>
                {mode === 'advanced' && <Badge tone="accent" className="mt-3"><T message="Active" /></Badge>}
              </button>
            </div>
          </Panel>
          <Panel title="Visual preferences" subtitle="Current interface design system.">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[.07] bg-[#0D0D1B]/65 p-3">
              <div><p className="text-xs font-medium text-ink-100"><T message="Appearance" /></p><p className="mt-0.5 text-2xs text-ink-500">Sonora dark · navy and violet</p></div>
              <Badge tone="accent">Dark</Badge>
            </div>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {['#090914','#171727','#7545EA','#8957FF','#8EDB75'].map((color) => <span key={color} className="h-8 rounded-lg border border-white/[.10]" style={{ backgroundColor: color }} title={color} />)}
            </div>
            <p className="mt-2 text-2xs text-ink-500">Theme customization is not exposed in this build; these colors are the shared Sonora design tokens.</p>
          </Panel>
          {project && (
            <Panel title="Autosave" subtitle="Keep project edits persisted locally.">
              <Toggle checked={project.autosave} onChange={(value) => mutate((next) => { next.autosave = value; })} label="Autosave" description="Project settings persist to IndexedDB shortly after every edit." />
              <div className="mt-3 flex items-center gap-2"><Button size="sm" onClick={() => void saveNow()}><T message="Save now" /></Button><Badge tone="neutral">{projects.length} projects</Badge></div>
            </Panel>
          )}
        </div>
      )}

      {section === 'audio' && (
        <div className="grid gap-3 lg:grid-cols-[1fr_320px]">
          <Panel title={t("Audio engine")} subtitle="Live engine and session information.">
            <div className="grid gap-1 sm:grid-cols-2">
              <InfoRow label="Realtime sample rate" value={`${realtimeHost.sampleRate} Hz`} />
              <InfoRow label="Audio context" value={realtimeHost.contextState} />
              <InfoRow label="Engine ready" value={realtimeHost.isReady ? 'yes' : 'not started'} />
              <InfoRow label="Session rate" value={project ? `${project.sampleRate} Hz` : '—'} />
              <InfoRow label="Analysis reports" value={Object.keys(analyses).length} />
              <InfoRow label="Audio assets" value={assets.length} />
              <InfoRow label="Renders" value={exports.length} />
            </div>
            {engineError && <div className="mt-3 rounded-xl border border-signal-red/25 bg-signal-red/5 p-3 text-2xs leading-relaxed text-signal-red">Audio engine error: {engineError}</div>}
          </Panel>
          <Panel title="Signal path" subtitle="How Sonora processes audio.">
            <p className="text-xs leading-relaxed text-ink-400">Realtime playback and offline rendering share the same TypeScript processor graph. Realtime runs in an AudioWorklet; export runs in a Web Worker. Browser-native Web Audio nodes are not used for the core processing graph.</p>
          </Panel>
        </div>
      )}

      {section === 'project' && (
        project ? (
          <div className="grid gap-3 lg:grid-cols-[1fr_320px]">
            <Panel title="Project details" subtitle="Edit the active session information.">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-2xs font-medium text-ink-400">Name</span>
                  <input value={project.name} onChange={(event) => mutate((next) => { next.name = event.target.value; })} className="focus-ring w-full rounded-control border border-white/[.09] bg-[#0D0D1B] px-3 py-2 text-xs text-ink-100" />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-2xs font-medium text-ink-400">Folder</span>
                  <input value={project.folder} placeholder="Ungrouped" onChange={(event) => mutate((next) => { next.folder = event.target.value; })} className="focus-ring w-full rounded-control border border-white/[.09] bg-[#0D0D1B] px-3 py-2 text-xs text-ink-100" />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-1.5 block text-2xs font-medium text-ink-400">Project notes</span>
                  <textarea value={project.notes} rows={4} placeholder="Reference choices, revision notes, mix decisions…" onChange={(event) => mutate((next) => { next.notes = event.target.value; })} className="focus-ring w-full rounded-control border border-white/[.09] bg-[#0D0D1B] px-3 py-2 text-xs text-ink-100" />
                </label>
              </div>
              <div className="mt-3 flex items-center gap-2"><Button size="sm" onClick={() => void saveNow()}><T message="Save project" /></Button><Badge tone="neutral">{project.tracks.length} tracks</Badge></div>
            </Panel>
            <Panel title="Session summary">
              <InfoRow label="Tempo" value={`${project.tempo} BPM`} />
              <InfoRow label="Target" value={`${project.targetLufs ?? -14} LUFS / ${project.targetTruePeak ?? -1} dBTP`} />
              <InfoRow label="Master versions" value={project.masters.length} />
              <InfoRow label="Sample rate" value={`${project.sampleRate.toLocaleString()} Hz`} />
            </Panel>
          </div>
        ) : <Panel><EmptyState title={t('No project open')} description={t('Open a project to edit its settings.')} /></Panel>
      )}

      {section === 'storage' && (
        <div className="grid gap-3 lg:grid-cols-2">
          <Panel title={t('Local data')} subtitle="Projects and audio are stored in this browser profile.">
            <p className="text-xs leading-relaxed text-ink-400"><T message="Projects, original audio blobs, analyses, presets and rendered files are stored in this browser's IndexedDB. Cloud backups are separate copies in your private Sonora account. Clearing site data removes the local copy, not a cloud backup." /></p>
            {storageError && <p className="mt-3 rounded-lg border border-signal-amber/20 bg-signal-amber/5 p-2 text-2xs text-signal-amber">{storageError}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {confirmClear ? (
                <>
                  <Button variant="danger" onClick={() => void clearAllData()}>Yes, delete everything</Button>
                  <Button variant="ghost" onClick={() => setConfirmClear(false)}><T message="Cancel" /></Button>
                </>
              ) : <Button variant="danger" onClick={() => setConfirmClear(true)}><T message="Delete all local data" /></Button>}
            </div>
          </Panel>

          <Panel title={t('Cloud project sync')} subtitle={t('Back up your projects, audio, analyses and exports to your private Sonora account.')}>
            <p className="text-xs leading-relaxed text-ink-400"><T message="This is a private backup. Other users cannot view or download it." /></p>
            {!cloudConfigured ? (
              <p className="mt-3 rounded-lg border border-signal-amber/20 bg-signal-amber/5 p-3 text-2xs leading-relaxed text-signal-amber">
                <T message="Cloud storage is not configured for this deployment." />
              </p>
            ) : !cloudUser ? (
              <p className="mt-3 rounded-lg border border-white/[.07] bg-[#0D0D1B]/65 p-3 text-2xs leading-relaxed text-ink-400">
                <T message="Sign in to Sonora to enable cloud backup." />
              </p>
            ) : (
              <>
                <p className="mt-2 text-2xs text-ink-500">{cloudUser}</p>
                {project ? (
                  <div className="mt-3 rounded-xl border border-white/[.07] bg-[#0D0D1B]/65 p-3">
                    <p className="text-2xs font-medium text-ink-300"><T message="Current project" /></p>
                    <p className="mt-1 truncate text-sm font-semibold text-ink-100">{project.name}</p>
                    <Button className="mt-3 w-full" variant="primary" disabled={Boolean(cloudBusy)} onClick={() => void handleCloudBackup()}>
                      {cloudBusy === 'backup' ? <T message="Backing up…" /> : <T message="Back up current project" />}
                    </Button>
                  </div>
                ) : (
                  <p className="mt-3 text-2xs text-ink-500"><T message="No project is open. Open a project to back it up." /></p>
                )}
                {cloudProgress && (
                  <p role="status" aria-live="polite" className="mt-3 text-2xs text-accent">
                    {cloudProgress.phase === 'download'
                      ? t('Downloading cloud files…')
                      : cloudProgress.phase === 'commit'
                        ? t('Saving cloud project version…')
                        : t('Uploading project files…')}
                    {cloudProgress.totalFiles > 0 ? ' ' + cloudProgress.completedFiles + '/' + cloudProgress.totalFiles : ''}
                    {cloudProgress.currentFile ? ' · ' + cloudProgress.currentFile : ''}
                  </p>
                )}
                {cloudNotice && <p role="status" className="mt-3 rounded-lg border border-signal-green/20 bg-signal-green/5 p-2.5 text-2xs text-signal-green">{cloudNotice}</p>}
                {!cloudError && cloudProjects.length > 0 ? (
                  <div className="mt-4 space-y-2">
                    <p className="section-label"><T message="Cloud backups" /> · {cloudProjects.length}</p>
                    {cloudProjects.map((item) => {
                      const existsLocally = projects.some((entry) => entry.id === item.projectId);
                      const confirming = pendingRestoreId === item.projectId;
                      return (
                        <div key={item.projectId} className="rounded-xl border border-white/[.07] bg-[#0D0D1B]/55 p-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium text-ink-100">{item.projectName}</p>
                              <p className="mt-1 text-2xs text-ink-500">{new Date(item.updatedAt).toLocaleString()} · v{item.revision}</p>
                              {existsLocally && <p className="mt-1 text-2xs text-ink-500"><T message="A local copy already exists on this device." /></p>}
                            </div>
                            <Button size="sm" disabled={Boolean(cloudBusy)} onClick={() => {
                              if (existsLocally) setPendingRestoreId(confirming ? null : item.projectId);
                              else void handleCloudRestore(item.projectId);
                            }}>
                              {cloudBusy === 'restore' && confirming ? <T message="Restoring…" /> : existsLocally ? <T message="Restore cloud version" /> : <T message="Download to this device" />}
                            </Button>
                          </div>
                          {confirming && (
                            <div className="mt-3 rounded-lg border border-signal-amber/20 bg-signal-amber/5 p-3">
                              <p className="text-2xs leading-relaxed text-ink-300"><T message="Restore this version? The local copy will be replaced." /></p>
                              <div className="mt-2 flex flex-wrap gap-2">
                                <Button size="sm" variant="primary" disabled={Boolean(cloudBusy)} onClick={() => void handleCloudRestore(item.projectId)}><T message="Confirm restore" /></Button>
                                <Button size="sm" variant="ghost" disabled={Boolean(cloudBusy)} onClick={() => setPendingRestoreId(null)}><T message="Cancel" /></Button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : !cloudError ? (
                  <p className="mt-4 rounded-lg border border-white/[.07] bg-[#0D0D1B]/55 p-3 text-2xs text-ink-500"><T message="No cloud projects yet. Back up your first project." /></p>
                ) : null}
              </>
            )}
            {cloudError && <p role="alert" className="mt-3 rounded-lg border border-signal-amber/20 bg-signal-amber/5 p-2.5 text-2xs leading-relaxed text-signal-amber">{cloudError}</p>}
          </Panel>
          <Panel title={t('Accounts and privacy')} subtitle="Account and billing services are separate from local project storage.">
            <p className="text-xs leading-relaxed text-ink-400"><T message="Sign-in and billing use the connected account services. Cloud backups are private to your Sonora account and include the project, audio, analyses and exports. Shared workspaces and real-time collaboration are not included." /></p>
            <div className="mt-3 flex items-center gap-2"><Icon name="check" size={16} className="text-signal-green" /><span className="text-2xs text-ink-400"><T message="Original audio remains local unless you explicitly back it up or send it to a connected processing service." /></span></div>
          </Panel>
        </div>
      )}

      {section === 'about' && (
        <div className="space-y-3">
          <Panel title={t('Feature availability')} subtitle="Capabilities that are deliberately not presented as operational.">
            <p className="mb-3 text-xs leading-relaxed text-ink-400">These modules are part of the broader product direction but are not included in this build.</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {NOT_IMPLEMENTED.map(([title, detail]) => (
                <div key={title} className="rounded-xl border border-white/[.07] bg-[#0D0D1B]/65 p-3">
                  <div className="flex items-center justify-between gap-2"><span className="text-xs font-medium text-ink-200">{title}</span><Badge tone="warn"><T message="Unavailable" /></Badge></div>
                  <p className="mt-1.5 text-2xs leading-relaxed text-ink-500">{detail}</p>
                </div>
              ))}
            </div>
          </Panel>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[.06] bg-[#11111F]/75 px-4 py-3">
            <div><p className="text-xs font-medium text-ink-200">Sonora Reference Studio</p><p className="mt-0.5 text-2xs text-ink-500">Local build · {new Date().getFullYear()}</p></div>
            <Badge tone="neutral">v0.1</Badge>
          </div>
        </div>
      )}
      </ScreenTransition>
      </div>
    </div>
  );
}
