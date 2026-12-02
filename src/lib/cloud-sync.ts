import type { AnalysisReport } from '../audio/analysis/analyze';
import type { AudioAssetMeta, ExportRecord, ProjectState } from '../audio/model/types';
import * as db from './db';
import { getAuthSession } from './auth';
import { getSupabaseConfig } from './auth';

export const CLOUD_PROJECT_BUCKET = 'sonora-cloud-projects';

export interface CloudProjectSummary {
  projectId: string;
  projectName: string;
  revision: number;
  updatedAt: string;
}

export interface CloudSyncProgress {
  phase: 'upload' | 'download' | 'commit';
  completedFiles: number;
  totalFiles: number;
  currentFile?: string;
}

interface CloudObject {
  path: string;
  size: number;
  contentType: string;
}

interface CloudAsset {
  meta: AudioAssetMeta;
  object: CloudObject;
}

interface CloudExport {
  record: ExportRecord;
  object: CloudObject;
}

interface CloudProjectManifest {
  version: 1;
  project: ProjectState;
  assets: CloudAsset[];
  analyses: Record<string, AnalysisReport>;
  exports: CloudExport[];
  savedAt: string;
}

interface CloudProjectRow {
  project_id: string;
  project_name: string;
  revision: number;
  updated_at: string;
  manifest?: CloudProjectManifest;
}

interface SyncCheckpoint {
  revision: number;
}

interface SupabaseContext {
  baseUrl: string;
  storageUrl: string;
  anonKey: string;
  accessToken: string;
  userId: string;
}

const CHUNK_SIZE = 6 * 1024 * 1024;
const TUS_RETRY_DELAYS = [1000, 3000, 5000, 10000, 20000];

function checkpointKey(projectId: string): string {
  return `sonora:cloud-sync:v1:${projectId}`;
}

function readCheckpoint(projectId: string): SyncCheckpoint | null {
  try {
    const raw = window.localStorage.getItem(checkpointKey(projectId));
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<SyncCheckpoint>;
    return Number.isSafeInteger(value.revision) && Number(value.revision) > 0
      ? { revision: Number(value.revision) }
      : null;
  } catch {
    return null;
  }
}

function writeCheckpoint(projectId: string, revision: number): void {
  try {
    window.localStorage.setItem(checkpointKey(projectId), JSON.stringify({ revision }));
  } catch {
    // Cloud data remains safe; a missing checkpoint causes a restore-first conflict next time.
  }
}

async function getContext(): Promise<SupabaseContext> {
  const config = getSupabaseConfig();
  if (!config.configured) {
    throw new Error('Cloud storage is not configured for this deployment.');
  }
  const session = await getAuthSession();
  if (!session?.access_token || !session.user?.id) {
    throw new Error('Sign in to Sonora to enable cloud backup.');
  }

  const parsed = new URL(config.url);
  // Supabase's dedicated Storage hostname improves large TUS transfers. Custom/self-hosted
  // URLs continue to use their configured origin.
  const storageUrl = parsed.hostname.endsWith('.supabase.co')
    ? `${parsed.protocol}//${parsed.hostname.replace(/\.supabase\.co$/, '.storage.supabase.co')}`
    : config.url;

  return {
    baseUrl: config.url,
    storageUrl,
    anonKey: config.anonKey,
    accessToken: session.access_token,
    userId: session.user.id,
  };
}

function apiHeaders(context: SupabaseContext): Record<string, string> {
  return {
    apikey: context.anonKey,
    Authorization: `Bearer ${context.accessToken}`,
    Accept: 'application/json',
  };
}

function encodePath(path: string): string {
  return path.split('/').map((part) => encodeURIComponent(part)).join('/');
}

function encodeBase64(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (let index = 0; index < bytes.length; index += 1) binary += String.fromCharCode(bytes[index]);
  return btoa(binary);
}

async function readError(response: Response): Promise<string> {
  const payload = await response.json().catch(() => null) as { message?: string; error?: string; hint?: string } | null;
  return payload?.message || payload?.error || payload?.hint || `Supabase request failed (${response.status}).`;
}

async function cloudRequest<T>(context: SupabaseContext, path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${context.baseUrl}${path}`, {
    ...init,
    headers: {
      ...apiHeaders(context),
      ...(init?.headers as Record<string, string> | undefined),
    },
  });
  if (!response.ok) throw new Error(await readError(response));
  if (response.status === 204) return undefined as T;
  return await response.json() as T;
}

function projectQuery(projectId: string): string {
  const query = new URLSearchParams({
    select: 'project_id,project_name,revision,updated_at,manifest',
    project_id: `eq.${projectId}`,
    limit: '1',
  });
  return `?${query.toString()}`;
}

async function getCloudRow(context: SupabaseContext, projectId: string): Promise<CloudProjectRow | null> {
  const rows = await cloudRequest<CloudProjectRow[]>(
    context,
    `/rest/v1/sonora_cloud_projects${projectQuery(projectId)}`,
  );
  return rows[0] ?? null;
}

function toSummary(row: CloudProjectRow): CloudProjectSummary {
  return {
    projectId: row.project_id,
    projectName: row.project_name,
    revision: Number(row.revision),
    updatedAt: row.updated_at,
  };
}

export async function listCloudProjects(): Promise<CloudProjectSummary[]> {
  const context = await getContext();
  const query = new URLSearchParams({
    select: 'project_id,project_name,revision,updated_at',
    order: 'updated_at.desc',
  });
  const rows = await cloudRequest<CloudProjectRow[]>(
    context,
    `/rest/v1/sonora_cloud_projects?${query.toString()}`,
  );
  return rows.map(toSummary);
}

export function isOwnedCloudObjectPath(path: string, userId: string, projectId: string): boolean {
  const segments = path.split('/');
  return segments.length === 5
    && segments[0] === userId
    && segments[1] === projectId
    && segments.every((segment) => Boolean(segment) && segment !== '.' && segment !== '..' && !/[\\/\\\\]/.test(segment));
}

function safeSegment(value: string): string {
  if (!value || value.length > 180 || value === '.' || value === '..' || /[\\/\\\\]/.test(value)) {
    throw new Error('The project contains an invalid cloud storage identifier.');
  }
  return value;
}

function objectPath(userId: string, projectId: string, snapshotId: string, kind: 'assets' | 'exports', id: string): string {
  return [
    safeSegment(userId),
    safeSegment(projectId),
    safeSegment(snapshotId),
    kind,
    safeSegment(id),
  ].join('/');
}

async function uploadTus(
  context: SupabaseContext,
  path: string,
  blob: Blob,
  contentType: string,
): Promise<void> {
  if (blob.size <= 0) throw new Error('A project file is empty and cannot be backed up.');

  const uploadMetadata = [
    `bucketName ${encodeBase64(CLOUD_PROJECT_BUCKET)}`,
    `objectName ${encodeBase64(path)}`,
    `contentType ${encodeBase64(contentType || 'application/octet-stream')}`,
    `cacheControl ${encodeBase64('3600')}`,
  ].join(',');

  const created = await fetch(`${context.storageUrl}/storage/v1/upload/resumable`, {
    method: 'POST',
    headers: {
      ...apiHeaders(context),
      'Tus-Resumable': '1.0.0',
      'Upload-Length': String(blob.size),
      'Upload-Metadata': uploadMetadata,
      'x-upsert': 'true',
    },
  });
  if (created.status !== 201) throw new Error(await readError(created));

  const location = created.headers.get('Location');
  if (!location) throw new Error('Supabase Storage did not return a resumable upload URL.');
  const uploadUrl = new URL(location, context.storageUrl);
  if (uploadUrl.origin !== new URL(context.storageUrl).origin || uploadUrl.protocol !== 'https:') {
    throw new Error('Supabase Storage returned an unexpected upload origin.');
  }

  const readOffset = async (): Promise<number> => {
    const head = await fetch(uploadUrl, {
      method: 'HEAD',
      headers: { ...apiHeaders(context), 'Tus-Resumable': '1.0.0' },
    });
    if (!head.ok) throw new Error(await readError(head));
    const offset = Number(head.headers.get('Upload-Offset'));
    if (!Number.isSafeInteger(offset) || offset < 0 || offset > blob.size) {
      throw new Error('Supabase Storage returned an invalid upload offset.');
    }
    return offset;
  };

  let offset = await readOffset();
  while (offset < blob.size) {
    const chunk = blob.slice(offset, Math.min(offset + CHUNK_SIZE, blob.size));
    let lastError: Error | null = null;
    let advanced = false;

    for (let attempt = 0; attempt <= TUS_RETRY_DELAYS.length; attempt += 1) {
      if (attempt > 0) {
        await new Promise((resolve) => setTimeout(resolve, TUS_RETRY_DELAYS[attempt - 1]));
        try {
          const latestOffset = await readOffset();
          if (latestOffset > offset) {
            offset = latestOffset;
            advanced = true;
            break;
          }
          offset = latestOffset;
        } catch (reason) {
          lastError = reason instanceof Error ? reason : new Error(String(reason));
          continue;
        }
      }

      try {
        const response = await fetch(uploadUrl, {
          method: 'PATCH',
          headers: {
            ...apiHeaders(context),
            'Tus-Resumable': '1.0.0',
            'Upload-Offset': String(offset),
            'Content-Type': 'application/offset+octet-stream',
          },
          body: chunk,
        });
        if (!response.ok) throw new Error(await readError(response));
        const nextOffset = Number(response.headers.get('Upload-Offset'));
        if (!Number.isSafeInteger(nextOffset) || nextOffset <= offset || nextOffset > blob.size) {
          throw new Error('Supabase Storage did not confirm the uploaded chunk.');
        }
        offset = nextOffset;
        advanced = true;
        break;
      } catch (reason) {
        lastError = reason instanceof Error ? reason : new Error(String(reason));
      }
    }

    if (!advanced && offset < blob.size) {
      throw lastError ?? new Error('The cloud upload could not be completed.');
    }
  }
}

async function downloadObject(context: SupabaseContext, object: CloudObject): Promise<Blob> {
  if (!object.path.startsWith(`${context.userId}/`)) {
    throw new Error('A cloud file does not belong to the signed-in Sonora account.');
  }
  const url = `${context.baseUrl}/storage/v1/object/authenticated/${encodeURIComponent(CLOUD_PROJECT_BUCKET)}/${encodePath(object.path)}`;
  const response = await fetch(url, { headers: apiHeaders(context) });
  if (!response.ok) throw new Error(await readError(response));
  const blob = await response.blob();
  if (blob.size !== object.size) throw new Error('A downloaded cloud file did not match its saved size.');
  return blob;
}

function validateManifest(row: CloudProjectRow, context: SupabaseContext): CloudProjectManifest {
  const manifest = row.manifest as CloudProjectManifest | undefined;
  if (!manifest || manifest.version !== 1 || manifest.project?.id !== row.project_id ||
      !Array.isArray(manifest.assets) || !Array.isArray(manifest.exports) ||
      !manifest.analyses || typeof manifest.analyses !== 'object') {
    throw new Error('This cloud project snapshot is incomplete or uses an unsupported format.');
  }
  const prefix = `${context.userId}/${safeSegment(row.project_id)}/`;
  const objects = [
    ...manifest.assets.map((item) => item.object),
    ...manifest.exports.map((item) => item.object),
  ];
  for (const object of objects) {
    if (!object || typeof object.path !== 'string' || !isOwnedCloudObjectPath(object.path, context.userId, row.project_id) ||
        !Number.isSafeInteger(object.size) || object.size < 0) {
      throw new Error('A cloud project file has invalid ownership or metadata.');
    }
  }
  return manifest;
}

export async function backupProjectToCloud(
  projectId: string,
  onProgress?: (progress: CloudSyncProgress) => void,
): Promise<CloudProjectSummary> {
  const context = await getContext();
  const project = await db.getProject(projectId);
  if (!project) throw new Error('Open or save a local project before backing it up.');

  const [assets, exports] = await Promise.all([db.listAssets(projectId), db.listExports(projectId)]);
  const analyses = await db.loadAnalyses(assets.map((asset) => asset.id));
  const totalFiles = assets.length + exports.length;
  const remote = await getCloudRow(context, projectId);
  const checkpoint = readCheckpoint(projectId);

  let expectedRevision = 0;
  if (remote) {
    if (!checkpoint) {
      throw new Error('A cloud version already exists for this project. Restore it to this device before backing up, so Sonora does not overwrite another device’s work.');
    }
    if (checkpoint.revision !== Number(remote.revision)) {
      throw new Error('The cloud backup has changed on another device. Restore the newer cloud version before backing up from this device.');
    }
    expectedRevision = Number(remote.revision);
  } else if (checkpoint) {
    throw new Error('The previous cloud backup is no longer available. Create a new local project or contact support before continuing.');
  }

  const snapshotId = crypto.randomUUID();
  let completedFiles = 0;
  const cloudAssets: CloudAsset[] = [];
  const cloudExports: CloudExport[] = [];

  for (const meta of assets) {
    const blob = await db.getAssetBlob(meta.id);
    if (!blob) throw new Error(`The local audio file “${meta.name}” is missing. Restore or re-import it before backing up.`);
    const path = objectPath(context.userId, projectId, snapshotId, 'assets', meta.id);
    const contentType = meta.mimeType || blob.type || 'application/octet-stream';
    onProgress?.({ phase: 'upload', completedFiles, totalFiles, currentFile: meta.name });
    await uploadTus(context, path, blob, contentType);
    cloudAssets.push({ meta, object: { path, size: blob.size, contentType } });
    completedFiles += 1;
    onProgress?.({ phase: 'upload', completedFiles, totalFiles, currentFile: meta.name });
  }

  for (const record of exports) {
    const blob = await db.getExportBlob(record.id);
    if (!blob) throw new Error(`The local export “${record.name}” is missing. Download or re-render it before backing up.`);
    const path = objectPath(context.userId, projectId, snapshotId, 'exports', record.id);
    const contentType = blob.type || 'application/octet-stream';
    onProgress?.({ phase: 'upload', completedFiles, totalFiles, currentFile: record.name });
    await uploadTus(context, path, blob, contentType);
    cloudExports.push({ record, object: { path, size: blob.size, contentType } });
    completedFiles += 1;
    onProgress?.({ phase: 'upload', completedFiles, totalFiles, currentFile: record.name });
  }

  const manifest: CloudProjectManifest = {
    version: 1,
    project: structuredClone(project),
    assets: cloudAssets,
    analyses,
    exports: cloudExports,
    savedAt: new Date().toISOString(),
  };

  onProgress?.({ phase: 'commit', completedFiles, totalFiles, currentFile: project.name });
  const result = await cloudRequest<{
    ok?: boolean;
    conflict?: boolean;
    revision?: number;
    updated_at?: string;
  }>(context, '/rest/v1/rpc/sonora_sync_project_snapshot', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      p_project_id: projectId,
      p_project_name: project.name,
      p_manifest: manifest,
      p_expected_revision: expectedRevision,
    }),
  });

  if (!result?.ok || !Number.isSafeInteger(result.revision)) {
    throw new Error(result?.conflict
      ? 'The cloud backup changed on another device. Restore the latest version before trying again.'
      : 'Sonora could not commit the cloud project snapshot.');
  }
  writeCheckpoint(projectId, Number(result.revision));
  return {
    projectId,
    projectName: project.name,
    revision: Number(result.revision),
    updatedAt: result.updated_at || new Date().toISOString(),
  };
}

export async function restoreCloudProjectToDevice(
  projectId: string,
  onProgress?: (progress: CloudSyncProgress) => void,
): Promise<void> {
  const context = await getContext();
  const row = await getCloudRow(context, projectId);
  if (!row) throw new Error('This cloud project is no longer available.');
  const manifest = validateManifest(row, context);
  const totalFiles = manifest.assets.length + manifest.exports.length;
  let completedFiles = 0;

  const downloadedAssets: Array<{ meta: AudioAssetMeta; blob: Blob }> = [];
  for (const item of manifest.assets) {
    onProgress?.({ phase: 'download', completedFiles, totalFiles, currentFile: item.meta.name });
    const blob = await downloadObject(context, item.object);
    downloadedAssets.push({ meta: item.meta, blob });
    completedFiles += 1;
    onProgress?.({ phase: 'download', completedFiles, totalFiles, currentFile: item.meta.name });
  }

  const downloadedExports: Array<{ record: ExportRecord; blob: Blob }> = [];
  for (const item of manifest.exports) {
    onProgress?.({ phase: 'download', completedFiles, totalFiles, currentFile: item.record.name });
    const blob = await downloadObject(context, item.object);
    downloadedExports.push({ record: item.record, blob });
    completedFiles += 1;
    onProgress?.({ phase: 'download', completedFiles, totalFiles, currentFile: item.record.name });
  }

  // Download and validate every object before changing local data.
  const existingAssets = await db.listAssets(projectId);
  const existingExports = await db.listExports(projectId);
  await db.saveProject(manifest.project);
  for (const item of downloadedAssets) await db.saveAsset(item.meta, item.blob);
  for (const [assetId, report] of Object.entries(manifest.analyses)) {
    await db.saveAnalysis(assetId, report);
  }
  for (const item of downloadedExports) await db.saveExport(item.record, item.blob);

  const keepAssetIds = new Set(downloadedAssets.map((item) => item.meta.id));
  const keepExportIds = new Set(downloadedExports.map((item) => item.record.id));
  for (const asset of existingAssets) {
    if (!keepAssetIds.has(asset.id)) await db.deleteAsset(asset.id);
  }
  for (const record of existingExports) {
    if (!keepExportIds.has(record.id)) await db.deleteExport(record.id);
  }

  writeCheckpoint(projectId, Number(row.revision));
}

export function forgetCloudSyncCheckpoint(projectId: string): void {
  try {
    window.localStorage.removeItem(checkpointKey(projectId));
  } catch {
    // Nothing else needs to change.
  }
}
