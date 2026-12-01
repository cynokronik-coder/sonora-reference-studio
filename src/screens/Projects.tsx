import { useI18n } from '../i18n';
import { useState } from 'react';
import { useApp } from '../state/store';
import { AUDIO_ACCEPT, Badge, Button, EmptyState, Panel, useFilePicker } from '../ui/Primitives';
import { Icon } from '../ui/Icon';
import { T } from '../i18n';
import { DawSessionImportDialog } from '../ui/DawSessionImportDialog';

export default function Projects() {
  const { t } = useI18n();
  const projects = useApp((state) => state.projects);
  const createProject = useApp((state) => state.createProject);
  const openProject = useApp((state) => state.openProject);
  const deleteProjectById = useApp((state) => state.deleteProjectById);
  const duplicateProjectById = useApp((state) => state.duplicateProjectById);
  const importFiles = useApp((state) => state.importFiles);
  const picker = useFilePicker();
  const [search, setSearch] = useState('');
  const [dawImportOpen, setDawImportOpen] = useState(false);
  const importSong = () => picker.open(AUDIO_ACCEPT, true, (files) => void importFiles(files, 'target'));
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const filtered = projects.filter((project) => project.name.toLowerCase().includes(search.toLowerCase()));

  if (projects.length === 0) {
    return (
      <>
      <div className="mx-auto flex min-h-full w-full max-w-[1400px] items-center justify-center p-5 sm:p-6 lg:p-7">
        <div data-project-empty-panel className="w-full max-w-2xl">
          <Panel dense dataTour="projects-list" className="w-full">
          <div className="flex flex-col items-center gap-4 px-6 py-9 text-center sm:px-10 sm:py-12">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#A77AFF]/25 bg-[#8957FF]/15 text-[#C4A2FF]">
              <Icon name="audio-lines" size={26} />
            </div>
            <div className="max-w-lg">
              <h1 className="text-2xl font-semibold tracking-[-.025em] text-ink-100"><T message="Projects" /></h1>
              <p className="mt-2 text-sm leading-6 text-ink-400">Start a new project by importing the song you want to improve, or create an empty workspace and add audio later. Your original audio stays untouched.</p>
            </div>
            <div data-tour="projects-create" className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <Button variant="primary" onClick={importSong}>Import a song</Button>
              <Button onClick={() => setDawImportOpen(true)}>Import DAW session</Button>
              <Button onClick={() => void createProject()}><T message="Create blank project" /></Button>
            </div>
          </div>
          </Panel>
        </div>
      </div>
      <DawSessionImportDialog open={dawImportOpen} onClose={() => setDawImportOpen(false)} />
      </>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-5 p-5 sm:p-6 lg:p-7">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink-100"><T message="Projects" /></h1>
          <p className="mt-1 text-sm text-ink-400"><T message="Stored locally in this browser, including the original audio files." /></p>
        </div>
        {projects.length > 0 && (
          <div data-tour="projects-create" className="flex w-full flex-wrap gap-2 sm:w-auto sm:flex-nowrap">
            <label className="sr-only" htmlFor="project-search">Search projects</label>
            <input
              id="project-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("Search projects…")}
              className="focus-ring min-h-11 min-w-0 flex-1 rounded-xl border border-ink-600 bg-ink-900 px-3 text-sm text-ink-100 placeholder:text-ink-500 sm:w-56 sm:flex-none"
            />
            <Button onClick={() => setDawImportOpen(true)}>Import DAW session</Button>
            <Button variant="primary" onClick={() => void createProject()}>
              New project
            </Button>
          </div>
        )}
      </header>

      <Panel dataTour="projects-list">
        {filtered.length === 0 ? (
          <EmptyState
            title={projects.length ? 'No matching projects' : 'No projects yet'}
            description={
              projects.length
                ? 'Try a different search term.'
                : 'Start with a song you want to improve, or create an empty workspace and add audio later. Your original audio stays untouched.'
            }
            action={
              projects.length ? (
                <Button size="sm" variant="primary" onClick={() => setSearch('')}>
                  Clear search
                </Button>
              ) : (
                <div data-tour={projects.length === 0 ? "projects-create" : undefined} className="flex flex-wrap items-center justify-center gap-2">
                  <Button variant="primary" onClick={importSong}>
                    Import a song
                  </Button>
                  <Button onClick={() => void createProject()}>
                    <T message="Create blank project" />
                  </Button>
                </div>
              )
            }
          />
        ) : (
          <div className="divide-y divide-ink-700">
            {filtered.map((entry) => (
              <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <button type="button" className="min-w-0 text-left" onClick={() => void openProject(entry.id)}>
                  <div className="flex items-center gap-2">
                    <span className="truncate text-xs text-ink-100">{entry.name}</span>
                    {entry.hasReference && <Badge tone="info">reference</Badge>}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-ink-400">
                    <span>Edited {new Date(entry.updatedAt).toLocaleDateString()}</span>
                    <span>{entry.trackCount} tracks</span>
                  </div>
                </button>
                <div className="flex gap-1.5">
                  <Button size="sm" onClick={() => void openProject(entry.id)}>
                    Open
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => void duplicateProjectById(entry.id)}>
                    <T message="Duplicate" />
                  </Button>
                  {pendingDelete === entry.id ? (
                    <>
                      <Button size="sm" variant="danger" onClick={() => void deleteProjectById(entry.id)}>
                        Confirm delete
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setPendingDelete(null)}>
                        <T message="Cancel" />
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" variant="ghost" onClick={() => setPendingDelete(entry.id)}>
                      Delete
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
      <p className="text-2xs leading-relaxed text-ink-500">
        Deleting a project removes its audio assets and renders from this browser. Duplicated projects currently share the
        same stored audio blobs to avoid duplicating large files; project settings and chains are independent.
      </p>
      <DawSessionImportDialog open={dawImportOpen} onClose={() => setDawImportOpen(false)} />
    </div>
  );
}
