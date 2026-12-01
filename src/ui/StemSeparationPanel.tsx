import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../state/store';
import * as db from '../lib/db';
import { Button, Panel } from './Primitives';
import { T, useI18n } from '../i18n';
import {
  createStemSeparation,
  disbandStemLabel,
  downloadSeparatedStem,
  estimateSixStemCredits,
  getStemSeparationStatus,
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
  const [apiKey, setApiKey] = useState('');
  const [consent, setConsent] = useState(false);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState<StemSeparationStatus | null>(null);
  const [downloadLinks, setDownloadLinks] = useState<{ label: string; url: string }[]>([]);

  useEffect(() => {
    if (!targetAssets.some((asset) => asset.id === assetId)) {
      setAssetId(targetAssets[0]?.id ?? '');
    }
  }, [targetAssets, assetId]);

  const selectedAsset = targetAssets.find((asset) => asset.id === assetId) ?? null;
  const estimatedCredits = selectedAsset && selectedAsset.duration > 0
    ? estimateSixStemCredits(selectedAsset.duration)
    : null;
  const overLimit = Boolean(
    selectedAsset && (
      selectedAsset.fileSize > MAX_STEM_BYTES
      || selectedAsset.duration > MAX_STEM_DURATION_SECONDS
    ),
  );

  const runSeparation = async () => {
    if (!selectedAsset || working) return;
    if (!consent) {
      setError(t('Confirm that you have the right to process this audio and agree to send it to Disband.'));
      return;
    }
    setError('');
    setMessage('');
    setStatus(null);
    setDownloadLinks([]);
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

      setMessage(t('Uploading audio securely to Disband…'));
      const created = await createStemSeparation(sourceFile, apiKey);
      setStatus({
        id: created.id,
        status: created.status,
        charge: created.charge,
        duration: null,
        position: null,
        expiresAt: created.expiresAt,
        problem: null,
        stems: [],
      });
      setMessage(
        created.charge === null
          ? t('Separation queued. Waiting for the provider…')
          : t('Separation queued. Actual charge: {credits} credits. Waiting for results…').replace('{credits}', String(created.charge)),
      );

      let latest = await getStemSeparationStatus(created.id, apiKey);
      while (WAITING_STATES.has(latest.status)) {
        setStatus(latest);
        setMessage(
          latest.status === 'queued' && latest.position
            ? t('Waiting in provider queue. Position: {position}.').replace('{position}', String(latest.position))
            : latest.status === 'uploading'
              ? t('Provider is receiving the audio…')
              : t('Provider is separating the six stems…'),
        );
        latest = await getStemSeparationStatus(created.id, apiKey);
      }
      setStatus(latest);
      if (latest.status === 'failed') {
        throw new Error(latest.problem || 'The provider could not separate this recording. Provider-side failures should have their credits returned.');
      }
      if (latest.status !== 'ready') {
        throw new Error(`The provider returned an unknown separation state: ${latest.status}.`);
      }

      const available = latest.stems.filter((stem) => !stem.silent && stem.wavUrl);
      if (available.length === 0) {
        setMessage(t('The separation completed, but all requested stems were marked silent.'));
        return;
      }

      const links = available.map((stem) => ({
        label: disbandStemLabel(stem.id),
        url: stem.wavUrl!,
      }));
      setDownloadLinks(links);
      setMessage(t('Downloading and adding separated tracks to your project…'));

      let imported = 0;
      for (const stem of available) {
        const before = useApp.getState().assets.length;
        const blob = await downloadSeparatedStem(stem.wavUrl!);
        const file = new File(
          [blob],
          `${selectedAsset.name} - ${disbandStemLabel(stem.id)}.wav`,
          { type: 'audio/wav' },
        );
        await importFiles([file], 'stem');
        const after = useApp.getState().assets.length;
        if (after <= before) {
          throw new Error(useApp.getState().toast || `Sonora could not import the ${disbandStemLabel(stem.id)} stem.`);
        }
        imported += 1;
        setMessage(t('Added {count} of {total} stems…')
          .replace('{count}', String(imported))
          .replace('{total}', String(available.length)));
      }
      setMessage(t('Finished. {count} stems were added as editable tracks.').replace('{count}', String(imported)));
      setApiKey('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setWorking(false);
    }
  };

  return (
    <Panel title="AI stem separation" subtitle="Split one imported mix into six editable audio tracks." className="mt-3">
      <div className="space-y-3">
        {targetAssets.length === 0 ? (
          <p className="text-xs leading-relaxed text-ink-400">
            <T message="Import a main mix first. Sonora will keep the source file in your local project and send a copy to Disband only after you confirm." />
          </p>
        ) : (
          <>
            <label className="block text-2xs font-medium text-ink-400">
              <T message="Source mix" />
              <select
                aria-label={t('Source mix')}
                value={assetId}
                onChange={(event) => setAssetId(event.target.value)}
                disabled={working}
                className="mt-1.5 w-full rounded-lg border border-white/[.1] bg-[#171727] px-3 py-2.5 text-xs text-ink-100"
              >
                {targetAssets.map((asset) => (
                  <option key={asset.id} value={asset.id}>
                    {asset.name} · {Math.ceil(asset.duration / 60)} min
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-2xs font-medium text-ink-400">
              <T message="Your Disband API key" />
              <input
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                placeholder="db_…"
                disabled={working}
                className="mt-1.5 w-full rounded-lg border border-white/[.1] bg-[#171727] px-3 py-2.5 text-xs text-ink-100 outline-none focus:border-[#A77AFF]/55"
              />
              <span className="mt-1 block font-normal leading-relaxed text-ink-500">
                <T message="Your key is used for these requests only. Sonora does not save it in the project or browser storage." />
              </span>
            </label>
            {selectedAsset && (
              <div className="rounded-lg border border-white/[.07] bg-black/20 p-3 text-2xs leading-relaxed text-ink-400">
                <div className="flex items-center justify-between gap-3">
                  <span><T message="Estimated provider charge" /></span>
                  <span className="font-mono font-semibold text-ink-100">
                    {estimatedCredits === null ? '—' : `≈ ${estimatedCredits} credits`}
                  </span>
                </div>
                <p className="mt-1">
                  <T message="Six stems: vocals, drums, bass, guitar, piano and other. The provider rounds the charge up to whole credits, with a 10-credit minimum." />
                </p>
                {overLimit && (
                  <p className="mt-2 text-signal-amber">
                    <T message="This integration currently accepts files up to 100 MB and 10 minutes. Larger paid-lane uploads are not implemented." />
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
                <T message="I have the rights to process this recording. I agree to send a copy to Disband for separation and understand that its terms and retention policy apply." />
              </span>
            </label>
            <p className="text-2xs leading-relaxed text-ink-500">
              <T message="Disband deletes the uploaded source after it is read and removes result files one hour after the separation ends. Results are not used to train its models according to its terms." />
              {' '}
              <a className="text-[#C4A2FF] underline underline-offset-2" href="https://disband.io/terms" target="_blank" rel="noreferrer">Disband terms</a>
              {' · '}
              <a className="text-[#C4A2FF] underline underline-offset-2" href="https://disband.io/docs" target="_blank" rel="noreferrer">API limits</a>
            </p>
            <Button
              block
              disabled={working || !selectedAsset || overLimit || !apiKey.trim() || !consent}
              onClick={() => void runSeparation()}
            >
              {working ? <T message="Separating stems…" /> : <T message="Separate six stems" />}
            </Button>
          </>
        )}

        {message && (
          <p role="status" aria-live="polite" className="rounded-lg border border-[#A77AFF]/15 bg-[#8957FF]/[.07] p-2.5 text-2xs leading-relaxed text-ink-200">
            {message}
            {status?.charge !== null && status?.charge !== undefined && (
              <span className="ml-1 font-mono text-[#C4A2FF]">({status.charge} credits)</span>
            )}
          </p>
        )}
        {status?.status === 'ready' && status.stems.length > 0 && (
          <div className="grid gap-1">
            {status.stems.map((stem) => (
              <div key={stem.id} className="flex items-center justify-between gap-3 text-2xs text-ink-400">
                <span>{disbandStemLabel(stem.id)}</span>
                <span>{stem.silent ? t('Silent in source') : t('Ready')}</span>
              </div>
            ))}
          </div>
        )}
        {error && <p role="alert" className="rounded-lg border border-signal-amber/25 bg-signal-amber/5 p-2.5 text-2xs leading-relaxed text-signal-amber">{error}</p>}
        {downloadLinks.length > 0 && error && (
          <div className="space-y-1">
            <p className="text-2xs text-ink-400"><T message="The separation is ready. Download any remaining stems here before the provider's one-hour expiry." /></p>
            {downloadLinks.map((link) => (
              <a key={link.url} href={link.url} target="_blank" rel="noreferrer" className="block text-2xs text-[#C4A2FF] underline underline-offset-2">
                {t('Download {stem}').replace('{stem}', link.label)}
              </a>
            ))}
          </div>
        )}
      </div>
    </Panel>
  );
}
