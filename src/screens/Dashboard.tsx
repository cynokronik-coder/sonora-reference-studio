import { useApp } from '../state/store';
import { AUDIO_ACCEPT, Badge, Button, EmptyState, HelpTip, Panel, useFilePicker } from '../ui/Primitives';
import { formatTime } from '../audio/dsp/util';
import { Icon, type SonoraIconName } from '../ui/Icon';

const FLOW = [
  {
    title: 'Import your song',
    text: 'Bring in the stereo mix you want to improve, or import separate stems when you want to mix individual parts.',
    action: 'Import song',
    destination: 'target' as const,
  },
  {
    title: 'Add a reference',
    text: 'Choose a released track whose tonal balance, punch or stereo image you want to learn from.',
    action: 'Add reference',
    destination: 'reference' as const,
  },
  {
    title: 'Match and refine',
    text: 'Review the measured differences, generate an editable processor chain, then refine it in Studio.',
    action: 'Build your match',
    destination: 'match' as const,
  },
  {
    title: 'Verify and export',
    text: 'Check loudness and true peak in Mastering, then render your finished file in Export.',
    action: 'Review master',
    destination: 'mastering' as const,
  },
];

const FEATURES = [
  { icon: 'headphones' as SonoraIconName, title: 'Mix', subtitle: 'Shape tracks, stems and buses', screen: 'studio' as const },
  { icon: 'audio-lines' as SonoraIconName, title: 'Reference match', subtitle: 'Learn the tonal character of a release', screen: 'reference' as const },
  { icon: 'equalizer' as SonoraIconName, title: 'Master', subtitle: 'Control dynamics, loudness and peaks', screen: 'mastering' as const },
];

export default function Dashboard() {
  const projects = useApp((state) => state.projects);
  const project = useApp((state) => state.project);
  const exports = useApp((state) => state.exports);
  const createProject = useApp((state) => state.createProject);
  const openProject = useApp((state) => state.openProject);
  const importFiles = useApp((state) => state.importFiles);
  const analyses = useApp((state) => state.analyses);
  const mode = useApp((state) => state.mode);
  const lastRenderStats = useApp((state) => state.lastRenderStats);
  const picker = useFilePicker();
  const analyzed = Object.keys(analyses).length;
  const hasTarget = Boolean(project?.targetAssetIds.length);
  const hasReference = Boolean(project?.referenceAssetIds.length);
  const hasChain = Boolean(project?.master.processors.length);
  const duration = Math.max(0, ...(project?.tracks.flatMap((track) => track.clips.map((clip) => clip.start + clip.duration)) ?? []));
  const stepsDone = [hasTarget, hasReference, hasChain || Boolean(lastRenderStats), exports.length > 0];
  const completed = stepsDone.filter(Boolean).length;

  const importTarget = () => picker.open(AUDIO_ACCEPT, true, (files) => void importFiles(files, 'target'));
  const importReference = () => picker.open(AUDIO_ACCEPT, true, (files) => void importFiles(files, 'reference'));
  const go = (screen: 'studio' | 'reference' | 'mastering' | 'analysis' | 'export') => useApp.getState().setScreen(screen);

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 p-5 sm:p-7 lg:p-8">
      <header className="flex flex-col gap-3 border-b border-ink-700/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-[-.025em] text-ink-100">Your studio</h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-300">
            Pick up a project or start with a mix. Your original audio stays untouched.
          </p>
        </div>
        <div data-tour="dashboard-import" className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={importTarget}><Icon name="upload" size={15} /> Import your song</Button>
          <Button onClick={() => void createProject()}>Create blank project</Button>
          {project && <Button variant="ghost" onClick={() => go('studio')}>Continue session</Button>}
        </div>
      </header>

      {project && (
        <section className="grid gap-3 md:grid-cols-4">
          <div className="rounded-2xl border border-ink-700 bg-ink-900/70 p-4">
            <div className="text-2xs text-ink-500">Active project</div>
            <div className="mt-1 truncate text-sm font-medium text-ink-100">{project.name}</div>
            <div className="mt-1 font-mono text-2xs text-ink-500">{project.sampleRate.toLocaleString()} Hz session</div>
          </div>
          <div className="rounded-2xl border border-ink-700 bg-ink-900/70 p-4">
            <div className="text-2xs text-ink-500">Arrangement</div>
            <div className="mt-1 text-sm font-medium text-ink-100">{project.tracks.length} tracks</div>
            <div className="mt-1 font-mono text-2xs text-ink-500">{formatTime(duration)} timeline length</div>
          </div>
          <div className="rounded-2xl border border-ink-700 bg-ink-900/70 p-4">
            <div className="text-2xs text-ink-500">Reference library</div>
            <div className="mt-1 text-sm font-medium text-ink-100">{project.referenceAssetIds.length} tracks</div>
            <div className="mt-1 font-mono text-2xs text-ink-500">{analyzed} assets analyzed</div>
          </div>
          <div className="rounded-2xl border border-ink-700 bg-ink-900/70 p-4">
            <div className="text-2xs text-ink-500">Latest measured master</div>
            <div className="mt-1 text-sm font-medium text-ink-100">{lastRenderStats ? `${lastRenderStats.lufs.toFixed(1)} LUFS` : 'Not rendered yet'}</div>
            <div className="mt-1 font-mono text-2xs text-ink-500">{lastRenderStats ? `${lastRenderStats.truePeakDb.toFixed(1)} dBTP` : 'Render to verify output'}</div>
          </div>
        </section>
      )}

      <section data-tour="dashboard-workflow" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-medium tracking-tight text-ink-100">From first upload to final export</h2>
            <p className="mt-1 text-[13px] leading-5 text-ink-400">Follow the steps in order, or open a workspace whenever you’re ready.</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge>{completed}/4 steps started</Badge>
            <HelpTip title="How Sonora works" steps={['Import the stereo mix you want to improve.', 'Add a released song as your sonic reference.', 'Review the measurements and create a suggested chain.', 'Listen, adjust, render and export your own master.']}>
              Reference matching compares measurable sound qualities. It does not copy the reference recording itself.
            </HelpTip>
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {FLOW.map((step, index) => {
            const done = stepsDone[index];
            const action = step.destination === 'target'
              ? importTarget
              : step.destination === 'reference'
                ? importReference
                : step.destination === 'match'
                  ? () => go('reference')
                  : () => go('mastering');
            return (
              <article key={step.title} className="group rounded-xl border border-ink-700 bg-gradient-to-br from-ink-800/80 to-ink-900/80 p-4 transition-colors hover:border-ink-500">
                <div className="flex min-h-5 items-center justify-end">
                  {done ? <Badge tone="accent">Ready</Badge> : <span className="text-xs text-ink-400">Next step</span>}
                </div>
                <h3 className="mt-4 text-sm font-semibold text-ink-100">{step.title}</h3>
                <p className="mt-2 min-h-[54px] text-[13px] leading-5 text-ink-300">{step.text}</p>
                <div className="mt-4 flex items-center justify-between">
                  <Button size="sm" variant={done ? 'ghost' : 'secondary'} onClick={action}>{step.action}</Button>
                  {index === 2 && <HelpTip title="What does the match do?">Sonora compares measured frequency balance, loudness, dynamics and stereo behaviour, then proposes real processors you can edit or remove.</HelpTip>}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section data-tour="dashboard-workspaces" className="grid gap-4 xl:grid-cols-[1.2fr_.8fr]">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-medium text-ink-100">Choose what you want to work on</h2>
            </div>
            <HelpTip title="Which workspace should I use?" steps={['Mixing Studio: balance multiple tracks, edit clips and build track effects.', 'Reference Match: compare your song with a professional release.', 'Mastering: process the complete mix and verify its final loudness.']}>
              Each workspace has a different job. You do not need to understand every control before getting started.
            </HelpTip>
          </div>
          <div className="grid gap-2 md:grid-cols-3">
            {FEATURES.map((feature) => (
              <button
                key={feature.screen}
                type="button"
                disabled={!project}
                onClick={() => go(feature.screen)}
                className="group rounded-xl border border-ink-700 bg-ink-900/80 p-4 text-left transition-[background-color,border-color] hover:border-ink-500 hover:bg-ink-800/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="flex items-center gap-3 text-ink-100">
                  <Icon name={feature.icon} size={18} />
                  <span className="text-sm font-semibold">{feature.title}</span>
                </span>
                <span className="mt-1 block text-xs leading-5 text-ink-400">{feature.subtitle}</span>
                <span className="mt-4 block text-2xs text-ink-300 group-hover:text-accent">{project ? 'Open workspace' : 'Create a project first'}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-medium text-ink-100">Recent projects</h2>
            </div>
            <Button size="sm" variant="ghost" onClick={() => useApp.getState().setScreen('projects')}>All projects</Button>
          </div>
          <div className="rounded-2xl border border-ink-700 bg-ink-900/70 p-4">
            {projects.length === 0 ? (
              <EmptyState
                title="Your studio starts here"
                description="Create a project or import your first song. Sonora will keep the original audio untouched."
                action={<Button size="sm" variant="primary" onClick={importTarget}>Import first song</Button>}
              />
            ) : (
              <div className="space-y-1">
                {projects.slice(0, 5).map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => void openProject(entry.id)}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-ink-800"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-medium text-ink-100">{entry.name}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-ink-400">
                        <span>Edited {new Date(entry.updatedAt).toLocaleDateString()}</span>
                        <span>{entry.trackCount} tracks</span>
                      </span>
                    </span>
                    {entry.hasReference ? <Badge tone="info">Reference</Badge> : <span className="text-ink-600">↗</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
          <Panel title="Recent exports" right={<HelpTip title="What is an export?">An export is a newly rendered audio file created from your current processing chain. The original uploaded file is not overwritten.</HelpTip>}>
            {exports.length === 0 ? (
              <p className="text-2xs leading-relaxed text-ink-500">Your finished WAV, AIFF or MP3 renders will appear here.</p>
            ) : (
              <div className="space-y-2">
                {exports.slice(0, 3).map((record) => (
                  <div key={record.id} className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-2xs text-ink-200">{record.name}</span>
                    <span className="shrink-0 font-mono text-2xs text-ink-500">{record.lufs !== null ? `${record.lufs.toFixed(1)} LUFS` : '—'}</span>
                  </div>
                ))}
                <Button size="sm" variant="ghost" onClick={() => go('export')}>Open export center</Button>
              </div>
            )}
          </Panel>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border border-ink-700 bg-ink-900/60 p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs font-semibold text-ink-100">New to mixing and mastering?</div>
            <Badge tone="info">{mode === 'beginner' ? 'Beginner mode' : 'Engineer mode'}</Badge>
          </div>
          <p className="mt-2 text-xs leading-5 text-ink-400">
            Start with Reference Match. You will see what differs between your song and the reference before any processing is applied.
            Every suggestion can be auditioned, changed or rejected.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="primary" title={!project ? 'Open a project first' : undefined} disabled={!project} onClick={() => go('reference')}>Start guided matching</Button>
            <HelpTip title="What should I listen for?" steps={['Is the vocal clear and easy to understand?', 'Does the bass feel controlled rather than boomy?', 'Can you hear the kick and snare clearly?', 'Does the master stay clean when it gets loud?']}>
              Compare at a similar listening volume. A louder version is not automatically a better mix.
            </HelpTip>
          </div>
          {!project && <p className="mt-2 text-xs text-ink-400">Open a project first to start guided matching.</p>}
        </div>
        <div className="rounded-2xl border border-ink-700 bg-ink-900/60 p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs font-semibold text-ink-100">Your progress</div>
            <span className="font-mono text-2xs text-ink-500">{completed}/4 milestones</span>
          </div>
          <div
            role="progressbar"
            aria-label="Project progress"
            aria-valuemin={0}
            aria-valuemax={4}
            aria-valuenow={completed}
            aria-valuetext={`${completed} of 4 milestones completed`}
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink-700"
          >
            <div className="h-full w-full origin-left rounded-full bg-accent transition-transform" style={{ transform: `scaleX(${completed / 4})` }} />
          </div>
          <div className="mt-3 grid grid-cols-4 gap-1 text-center">
            {[
              ['Song', hasTarget],
              ['Reference', hasReference],
              ['Chain', hasChain],
              ['Export', exports.length > 0],
            ].map(([label, done]) => (
              <div key={String(label)} className="rounded-lg bg-ink-850/70 px-1 py-2">
                <div className={`text-sm ${done ? 'text-accent' : 'text-ink-600'}`}>{done ? '✓' : '○'}</div>
                <div className="mt-1 text-[11px] text-ink-400">{String(label)}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
