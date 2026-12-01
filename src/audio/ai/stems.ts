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
  charge: number | null;
  expiresAt: string | null;
}

export interface SeparatedStem {
  id: DisbandStemId;
  silent: boolean;
  wavUrl: string | null;
  bytes: number | null;
}

export interface StemSeparationStatus {
  id: string;
  status: 'uploading' | 'queued' | 'processing' | 'ready' | 'failed' | string;
  charge: number | null;
  duration: number | null;
  position: number | null;
  expiresAt: string | null;
  problem: string | null;
  stems: SeparatedStem[];
}

/** Disband's six-stem model costs 10 credits per audio minute, rounded up, minimum 10. */
export function estimateSixStemCredits(durationSeconds: number): number {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    throw new RangeError('Audio duration must be a positive finite number.');
  }
  return Math.max(10, Math.ceil((durationSeconds / 60) * 10));
}

async function parseResponse<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => null) as (T & { error?: string; message?: string }) | null;
  if (!response.ok || !payload) {
    const message = payload?.error || payload?.message || `Stem separation request failed (${response.status}).`;
    throw new Error(message);
  }
  return payload;
}

function apiHeaders(apiKey: string): Record<string, string> {
  const key = apiKey.trim();
  if (key.length < 20 || key.length > 512 || /[\r\n]/.test(key)) {
    throw new Error('Enter a valid Disband API key. The key is kept only in this open panel and is not saved by Sonora.');
  }
  return { 'X-Disband-Key': key, Accept: 'application/json' };
}

export async function createStemSeparation(
  file: File,
  apiKey: string,
  signal?: AbortSignal,
): Promise<StemSeparationCreated> {
  const response = await fetch('/api/stems/separations', {
    method: 'POST',
    headers: {
      ...apiHeaders(apiKey),
      'Content-Type': 'application/octet-stream',
      'X-Sonora-Filename': file.name,
    },
    body: file,
    signal,
  });
  const payload = await parseResponse<{
    id: string;
    status: string;
    charge?: number;
    expires_at?: string;
  }>(response);
  return {
    id: payload.id,
    status: payload.status,
    charge: Number.isFinite(payload.charge) ? Number(payload.charge) : null,
    expiresAt: payload.expires_at ?? null,
  };
}

export async function getStemSeparationStatus(
  id: string,
  apiKey: string,
  signal?: AbortSignal,
): Promise<StemSeparationStatus> {
  const response = await fetch(`/api/stems/separations/${encodeURIComponent(id)}`, {
    headers: apiHeaders(apiKey),
    signal,
  });
  const payload = await parseResponse<{
    id: string;
    status: string;
    charge?: number;
    duration?: number;
    position?: number;
    expires_at?: string;
    problem?: { message?: string } | string;
    stems?: Record<string, { silent?: boolean; wavUrl?: string | null; bytes?: number | null }>;
  }>(response);

  const stems = Object.entries(payload.stems ?? {})
    .filter(([id]) => (DISBAND_STEMS as readonly string[]).includes(id))
    .map(([id, stem]) => ({
      id: id as DisbandStemId,
      silent: Boolean(stem?.silent),
      wavUrl: typeof stem?.wavUrl === 'string' ? stem.wavUrl : null,
      bytes: Number.isFinite(stem?.bytes) ? Number(stem.bytes) : null,
    }));

  return {
    id: payload.id,
    status: payload.status,
    charge: Number.isFinite(payload.charge) ? Number(payload.charge) : null,
    duration: Number.isFinite(payload.duration) ? Number(payload.duration) : null,
    position: Number.isFinite(payload.position) ? Number(payload.position) : null,
    expiresAt: payload.expires_at ?? null,
    problem: typeof payload.problem === 'string' ? payload.problem : payload.problem?.message ?? null,
    stems,
  };
}

/** Signed download URLs are fetched without the user's API key and expire at the provider's deadline. */
export async function downloadSeparatedStem(url: string, signal?: AbortSignal): Promise<Blob> {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:') throw new Error('The stem provider returned an unsafe download URL.');
  const response = await fetch(parsed.href, { signal });
  if (!response.ok) throw new Error(`Could not download a separated stem (${response.status}).`);
  const blob = await response.blob();
  if (blob.size === 0) throw new Error('The provider returned an empty stem file.');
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
