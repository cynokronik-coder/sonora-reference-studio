import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../state/store';
import * as db from '../lib/db';
import { Button, Panel } from './Primitives';
import { T, useI18n } from '../i18n';
import {
  createStemSeparation,
  disbandStemLabel,
  downloadSeparatedStem,
  getStemSeparationStatus,
  type DisbandStemId,
  type StemSeparationStatus,
} from '../audio/ai/stems';

const MAX_STEM_BYTES = 100 * 1024 * 1024;
const MAX_STEM_DURATION_SECONDS = 10 * 60;
const WAITING_STATES = new Set(['uploading', 'queued', 'processing']);

function extensionFor(meta: { name: string; mimeType: string }): string {
  const byMime: Record<string, string> = {
    'audio/wav': 'wav',
    'audio/x-wav': 'wav',
    'audio/wave': 'wav',
    'audio/flac': 'flac',
    'audio/x-flac': 'flac',
    'audio/mpeg': 'mp3',
    'audio/mp3': 'mp3',
    'audio/mp4': 'm4a',
    'audio/aac': 'aac',
    'audio/ogg': 'ogg',
    'audio/opus': 'opus',
  };
  return byMime[meta.mimeType.toLowerCase()] ?? 'wav';
}

export function StemSeparationPanel() {
  const { t } = useI18n();
  const assets = useApp((state) => state.assets);
  const importFiles = useApp((state) => state.importFiles);
  const targetAssets = useMemo(() => assets.filter((asset) => asset.role === 'target'), [assets]);
  const [assetId, setAssetId] = useState('');
  const [consent, setConsent] = useState(false);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState<StemSeparationStatus | null>(null);
  const [jobToken, setJobToken] = useState<string | null>(null);
  const [importedStemIds, setImportedStemIds] = useState<DisbandStemId[]>([]);
  const [activeStemId, setActiveStemId] = useState<DisbandStemId | null>(null);

  useEffect(() => {
    if (!targetAssets.some((asset) => asset.id === assetId)) {
      setAssetId(targetAssets[0]?.id ?? '');
    }
  }, [targetAssets, assetId]);

  const selectedAsset = targetAssets.find((asset) => asset.id === assetId) ?? null;
  const overLimit = Boolean(
    selectedAsset && (
      selectedAsset.fileSize > MAX_STEM_BYTES
      || selectedAsset.duration > MAX_STEM_DURATION_SECONDS
    ),
  );

  const importStem = async (separationId: string, token: string, stemId: DisbandStemId, sourceName: string) => {
    if (importedStemIds.includes(stemId)) return;
    setActiveStemId(stemId);
    try {
      const blob = await downloadSeparatedStem(separationId, stemId, token);
      const file = new File(
        [blob],
        `${sourceName} - ${disbandStemLabel(stemId)}.wav`,
        { type: 'audio/wav' },
      );
      const before = useApp.getState().assets.length;
      await importFiles([file], 'stem');
      const after = useApp.getState().assets.length;
      if (after <= before) {
        throw new Error(useApp.getState().toast || `Sonora could not import the ${disbandStemLabel(stemId)} stem.`);
      }
      setImportedStemIds((current) => current.includes(stemId) ? current : [...current, stemId]);
    } finally {
      setActiveStemId(null);
    }
  };

  const runSeparation = async () => {
    if (!selectedAsset || working) return;
    if (!consent) {
      setError(t('Confirm that you have the right to process this audio and agree to send it for separation.'));
      return;
    }
    setError('');
    setMessage('');
    setStatus(null);
    setJobToken(null);
    setImportedStemIds([]);
    setWorking(true);

    try {
      const sourceBlob = await db.getAssetBlob(selectedAsset.id);
      if (!sourceBlob) throw new Error('The original audio file could not be found in local project storage.');
      const extension = extensionFor(selectedAsset);
      const sourceFile = new File(
        [sourceBlob],
        `${selectedAsset.name.replace(/[^a-zA-Z0-9._ -]/g, '_')}.${extension}`,
        { type: selectedAsset.mimeType || 'application/octet-stream' },
      );

      setMessage(t('Sending audio to Sonora’s secure separation service…'));
      const created = await createStemSeparation(sourceFile);
      setJobToken(created.jobToken);
      setStatus({
        id: created.id,
        status: created.status,
        duration: null,
        position: null,
        expiresAt: created.expiresAt,
        problem: null,
        stems: [],
      });
      setMessage(t('Your separation is queued. Sonora is processing your mix…'));

      const deadline = Date.now() + 20 * 60 * 1000;
      let latest = await getStemSeparationStatus(created.id, created.jobToken);
      while (WAITING_STATES.has(latest.status)) {
        if (Date.now() > deadline) {
          throw new Error('The separation is taking longer than expected. Reopen this panel and check again; the provider job may still be running.');
        }
        setStatus(latest);
        setMessage(
          latest.status === 'queued' && latest.position
            ? t('Your mix is waiting in the processing queue. Position: {position}.').replace('{position}', String(latest.position))
            : latest.status === 'uploading'
              ? t('Sonora is securely transferring the audio…')
              : t('Sonora is separating vocals and instruments…'),
        );
        latest = await getStemSeparationStatus(created.id, created.jobToken);
      }
      setStatus(latest);
      if (latest.status === 'failed') {
        throw new Error(latest.problem || 'Sonora could not separate this recording. Please try another audio file.');
      }
      if (latest.status !== 'ready') {
        throw new Error(`The separation service returned an unknown state: ${latest.status}.`);
      }

      const available = latest.stems.filter((stem) => !stem.silent && stem.downloadable);
      if (available.length === 0) {
        setMessage(t('The separation is complete, but no non-silent stems were returned.'));
        return;
      }

      setMessage(t('Importing your separated tracks into the project…'));
      let importedCount = 0;
      for (const stem of available) {
        await importStem(created.id, created.jobToken, stem.id, selectedAsset.name);
        importedCount += 1;
        setMessage(t('Added {count} of {total} stems…')
          .replace('{count}', String(importedCount))
          .replace('{total}', String(available.length)));
      }
      setMessage(t('Finished. Your separated stems are now editable tracks in Sonora.'));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setWorking(false);
    }
  };

  const retryImport = async (stemId: DisbandStemId) => {
    if (!status || !jobToken || !selectedAsset || activeStemId || working) return;
    setError('');
    try {
      await importStem(status.id, jobToken, stemId, selectedAsset.name);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  };

  return (
    <Panel title="AI stem separation" subtitle="Separate one mix into six editable audio tracks — included in Sonora." className="mt-3">
      <div className="space-y-3">
        <p className="text-2xs leading-relaxed text-ink-400">
          <T message="No external account or API key is needed. Sonora manages the processing service for you." />
        </p>
        {targetAssets.length === 0 ? (
          <p className="text-xs leading-relaxed text-ink-400">
            <T message="Import a main mix first. Sonora keeps the original in your local project and sends a temporary processing copy only after you confirm." />
          </p>
        ) : (
          <>
            <label className="block text-2xs font-medium text-ink-400">
              <T message="Source mix" />
              <select
                aria-label={t('Source mix')}
                value={assetId}
                onChange={(event) => setAssetId(event.target.value)}
                disabled={working || Boolean(status?.status === 'ready')}
                className="mt-1.5 w-full rounded-lg border border-white/[.1] bg-[#171727] px-3 py-2.5 text-xs text-ink-100"
              >
                {targetAssets.map((asset) => (
                  <option key={asset.id} value={asset.id}>
                    {asset.name} · {Math.ceil(asset.duration / 60)} min
                  </option>
                ))}
              </select>
            </label>
            {selectedAsset && (
              <div className="rounded-lg border border-white/[.07] bg-black/20 p-3 text-2xs leading-relaxed text-ink-400">
                <p><T message="Sonora separates vocals, drums, bass, guitar, piano and other instruments." /></p>
                {overLimit && (
                  <p className="mt-2 text-signal-amber">
                    <T message="This mix exceeds the current limit of 100 MB or 10 minutes. Use a shorter or smaller source mix." />
                  </p>
                )}
              </div>
            )}
            <label className="flex items-start gap-2 text-2xs leading-relaxed text-ink-400">
              <input
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                disabled={working}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#A77AFF]"
              />
              <span>
                <T message="I have the rights to process this recording. I agree to send a temporary copy to Sonora’s processing provider and understand that its retention policy applies." />
              </span>
            </label>
            <p className="text-2xs leading-relaxed text-ink-500">
              <T message="The processing provider deletes the uploaded source after reading it and removes result files one hour after the separation ends. Audio is not used to train its models according to its terms." />
            </p>
            <Button
              className="w-full"
              disabled={working || !selectedAsset || overLimit || !consent || status?.status === 'ready'}
              onClick={() => void runSeparation()}
            >
              {working ? <T message="Separating stems…" /> : <T message="Separate six stems" />}
            </Button>
          </>
        )}

        {message && (
          <p role="status" aria-live="polite" className="rounded-lg border border-[#A77AFF]/15 bg-[#8957FF]/[.07] p-2.5 text-2xs leading-relaxed text-ink-200">
            {message}
          </p>
        )}
        {status?.status === 'ready' && status.stems.length > 0 && (
          <div className="grid gap-1">
            {status.stems.map((stem) => {
              const imported = importedStemIds.includes(stem.id);
              return (
                <div key={stem.id} className="flex items-center justify-between gap-3 rounded-lg bg-white/[.025] px-2.5 py-2 text-2xs text-ink-400">
                  <span>{disbandStemLabel(stem.id)}</span>
                  {stem.silent ? (
                    <span><T message="Not present in source" /></span>
                  ) : imported ? (
                    <span className="text-signal-green"><T message="Added to project" /></span>
                  ) : stem.downloadable ? (
                    <Button size="sm" disabled={Boolean(activeStemId) || working} onClick={() => void retryImport(stem.id)}>
                      {activeStemId === stem.id ? <T message="Importing…" /> : <T message="Import track" />}
                    </Button>
                  ) : (
                    <span><T message="Unavailable" /></span>
                  )}
                </div>
              );
            })}
          </div>
        )}
        {error && <p role="alert" className="rounded-lg border border-signal-amber/25 bg-signal-amber/5 p-2.5 text-2xs leading-relaxed text-signal-amber">{error}</p>}
      </div>
    </Panel>
  );
}
