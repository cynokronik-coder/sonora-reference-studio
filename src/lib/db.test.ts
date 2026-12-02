import { beforeEach, describe, expect, it } from 'vitest';
import * as db from './db';
import type { AnalysisReport } from '../audio/analysis/analyze';
import type { AudioAssetMeta, ExportRecord, ProjectState } from '../audio/model/types';

function project(id: string, name: string, updatedAt: number): ProjectState {
  return {
    id,
    name,
    updatedAt,
    createdAt: updatedAt,
    folder: '',
    tracks: [],
    referenceAssetIds: [],
  } as unknown as ProjectState;
}

function asset(id: string, projectId: string): AudioAssetMeta {
  return {
    id,
    projectId,
    name: id + '.wav',
    role: 'target',
    mimeType: 'audio/wav',
    fileSize: 4,
    duration: 1,
    sampleRate: 48000,
    channels: 2,
    bitDepth: 16,
    peakDb: -1,
    lufs: -14,
    createdAt: 1,
    decodedOnly: false,
  };
}

function exportRecord(id: string, projectId: string): ExportRecord {
  return {
    id,
    projectId,
    name: id + '.wav',
    createdAt: 1,
    format: 'wav',
    sampleRate: 48000,
    bitDepth: 24,
    duration: 1,
    lufs: -14,
    truePeak: -1,
    sizeBytes: 4,
    settings: {},
  };
}

describe('local project snapshot restore', () => {
  beforeEach(async () => {
    await db.clearAllData();
  });

  it('replaces one project, its assets, analyses and exports without touching other projects', async () => {
    await db.saveProject(project('project-a', 'Old local copy', 1));
    await db.saveProject(project('project-b', 'Other local project', 1));
    await db.saveAsset(asset('old-audio', 'project-a'), new Blob(['old!'], { type: 'audio/wav' }));
    await db.saveAsset(asset('other-audio', 'project-b'), new Blob(['keep'], { type: 'audio/wav' }));
    await db.saveAnalysis('old-audio', { marker: 'old' } as unknown as AnalysisReport);
    await db.saveExport(exportRecord('old-export', 'project-a'), new Blob(['old!'], { type: 'audio/wav' }));
    await db.saveExport(exportRecord('other-export', 'project-b'), new Blob(['keep'], { type: 'audio/wav' }));

    const restoredProject = project('project-a', 'Restored cloud copy', 20);
    const restoredAsset = asset('restored-audio', 'project-a');
    const restoredExport = exportRecord('restored-export', 'project-a');
    const restoredAnalysis = { marker: 'restored' } as unknown as AnalysisReport;

    await db.replaceProjectSnapshot(
      restoredProject,
      [{ meta: restoredAsset, blob: new Blob(['new!'], { type: 'audio/wav' }) }],
      { 'restored-audio': restoredAnalysis },
      [{ record: restoredExport, blob: new Blob(['new!'], { type: 'audio/wav' }) }],
    );

    expect((await db.getProject('project-a'))?.name).toBe('Restored cloud copy');
    expect((await db.listAssets('project-a')).map((item) => item.id)).toEqual(['restored-audio']);
    expect(await db.getAssetBlob('old-audio')).toBeNull();
    expect(await db.getAssetBlob('restored-audio')).not.toBeNull();
    expect(Object.keys(await db.loadAnalyses(['old-audio', 'restored-audio']))).toEqual(['restored-audio']);
    expect((await db.listExports('project-a')).map((item) => item.id)).toEqual(['restored-export']);
    expect(await db.getExportBlob('old-export')).toBeNull();
    expect(await db.getExportBlob('restored-export')).not.toBeNull();

    expect((await db.getProject('project-b'))?.name).toBe('Other local project');
    expect((await db.listAssets('project-b')).map((item) => item.id)).toEqual(['other-audio']);
    expect((await db.listExports('project-b')).map((item) => item.id)).toEqual(['other-export']);
  });
});
