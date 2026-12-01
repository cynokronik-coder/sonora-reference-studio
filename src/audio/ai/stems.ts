import { getAuthAccessToken } from '../../lib/auth';

export const DISBAND_STEMS = [
  'vocals',
  'instrumental.drums',
  'instrumental.bass',
  'instrumental.guitar',
  'instrumental.piano',
  'instrumental.other',
] as const;

export type DisbandStemId = (typeof DISBAND_STEMS)[number];

export interface StemSeparationCreated {
  id: string;
  status: string;
  jobToken: string;
  expiresAt: string | null;
}

export interface SeparatedStem {
  id: DisbandStemId;
  silent: boolean;
  downloadable: boolean;
  bytes: number | null;
}

export interface StemSeparationStatus {
  id: string;
  status: 'uploading' | 'queued' | 'processing' | 'ready' | 'failed' | string;
  duration: number | null;
  position: number | null;
  expiresAt: string | null;
  problem: string | null;
  stems: SeparatedStem[];
}

/** Internal provider-cost estimate: 10 provider credits per minute, rounded up, minimum 10. */
export function estimateSixStemCredits(durationSeconds: number): number {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    throw new RangeError('Audio duration must be a positive finite number.');
  }
  return Math.max(10, Math.ceil((durationSeconds / 60) * 10));
}

async function authHeaders(jobToken?: string): Promise<Record<string, string>> {
  const accessToken = await getAuthAccessToken();
  return {
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    ...(jobToken ? { 'X-Sonora-Job-Token': jobToken } : {}),
  };
}

async function parseResponse<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => null) as (T & { error?: string; message?: string }) | null;
  if (!response.ok || !payload) {
    const message = payload?.error || payload?.message || `Stem separation request failed (${response.status}).`;
    throw new Error(message);
  }
  return payload;
}

/** Sends audio to Sonora's authenticated backend. The provider key never enters the browser. */
export async function createStemSeparation(
  file: File,
  signal?: AbortSignal,
): Promise<StemSeparationCreated> {
  const response = await fetch('/api/stems/separations', {
    method: 'POST',
    headers: {
      ...(await authHeaders()),
      'Content-Type': 'application/octet-stream',
      'X-Sonora-Filename': file.name,
    },
    body: file,
    signal,
  });
  const payload = await parseResponse<{
    id: string;
    status: string;
    job_token: string;
    expires_at?: string;
  }>(response);
  if (!/^sep_[A-Za-z0-9_-]{3,100}$/.test(payload.id) || typeof payload.job_token !== 'string' || payload.job_token.length < 32) {
    throw new Error('Sonora returned an invalid separation session. Please try again.');
  }
  return {
    id: payload.id,
    status: payload.status,
    jobToken: payload.job_token,
    expiresAt: payload.expires_at ?? null,
  };
}

export async function getStemSeparationStatus(
  id: string,
  jobToken: string,
  signal?: AbortSignal,
): Promise<StemSeparationStatus> {
  const response = await fetch(`/api/stems/separations/${encodeURIComponent(id)}`, {
    headers: await authHeaders(jobToken),
    signal,
  });
  const payload = await parseResponse<{
    id: string;
    status: string;
    duration?: number;
    position?: number;
    expires_at?: string;
    problem?: { message?: string } | string;
    stems?: Record<string, { silent?: boolean; downloadable?: boolean; bytes?: number | null }>;
  }>(response);

  const stems = Object.entries(payload.stems ?? {})
    .filter(([id]) => (DISBAND_STEMS as readonly string[]).includes(id))
    .map(([id, stem]) => ({
      id: id as DisbandStemId,
      silent: Boolean(stem?.silent),
      downloadable: Boolean(stem?.downloadable),
      bytes: Number.isFinite(stem?.bytes) ? Number(stem.bytes) : null,
    }));

  return {
    id: payload.id,
    status: payload.status,
    duration: Number.isFinite(payload.duration) ? Number(payload.duration) : null,
    position: Number.isFinite(payload.position) ? Number(payload.position) : null,
    expiresAt: payload.expires_at ?? null,
    problem: typeof payload.problem === 'string' ? payload.problem : payload.problem?.message ?? null,
    stems,
  };
}

/** Downloads a stem through Sonora's backend to avoid exposing signed vendor URLs or relying on CORS. */
export async function downloadSeparatedStem(
  separationId: string,
  stemId: DisbandStemId,
  jobToken: string,
  signal?: AbortSignal,
): Promise<Blob> {
  const response = await fetch(
    `/api/stems/separations/${encodeURIComponent(separationId)}/stems/${encodeURIComponent(stemId)}`,
    { headers: await authHeaders(jobToken), signal },
  );
  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(payload?.error || `Could not download the ${disbandStemLabel(stemId)} stem (${response.status}).`);
  }
  const blob = await response.blob();
  if (blob.size === 0) throw new Error('The stem provider returned an empty audio file.');
  return blob;
}

export function disbandStemLabel(id: DisbandStemId): string {
  const labels: Record<DisbandStemId, string> = {
    vocals: 'Vocals',
    'instrumental.drums': 'Drums',
    'instrumental.bass': 'Bass',
    'instrumental.guitar': 'Guitar',
    'instrumental.piano': 'Piano',
    'instrumental.other': 'Other instruments',
  };
  return labels[id];
}
