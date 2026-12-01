# Task 46 — Sonora-managed AI stem separation

## Product behaviour

AI stem separation is a native Sonora feature. A user only needs a Sonora account; they must never register with Disband, buy provider credits, or enter a third-party API key.

Sonora owns one Disband account and server-side API key. The key is configured once as the server environment secret DISBAND_API_KEY. It is never included in the frontend bundle, browser storage, user-visible form, URL, logs, project data, or response payload. The browser sends the source mix and the user's Sonora access token to the same-origin Sonora API. The server verifies the Sonora account, authenticates to Disband using its own secret, creates the separation, checks its status and proxies each WAV download back to the authenticated user.

## User flow

1. Import a target mix into a project.
2. Open Studio → Add audio → AI stem separation.
3. Confirm that the user has rights to process the recording and agrees to send a temporary copy for separation.
4. Sonora submits the mix and monitors the separation job.
5. The six returned stems (vocals, drums, bass, guitar, piano, other) are downloaded through the Sonora API and imported as editable stem tracks.
6. If one import fails after separation has completed, the panel allows that track to be retried while the provider's one-hour result window remains open.

The original target file remains in the project. Existing Sonora import behaviour is used to create normal stem assets/tracks and to keep the original mix available.

## Provider economics

Disband currently lists 200 free provider credits per day. Six stems cost 10 provider credits per audio minute, rounded up, with a 10-credit minimum. Its current $5 pack supplies 2,500 credits; a 3:30 six-stem separation costs 35 credits, or roughly $0.07 at the smallest pack price. The $100 pack has a lower per-credit cost. These are Sonora's costs, not a payment or API key requirement for each Sonora user.

The provider's free lane supports one concurrent job, audio up to 10 minutes and 100 MB. This Sonora implementation intentionally preserves those conservative limits for memory safety on the current deployment. Files above the limit, paid-lane reserved uploads, batch processing and long-running background recovery are not implemented.

## Privacy and legal

Disband's current limits page says uploaded audio is removed once read, generated stems expire one hour after the job ends, and audio is not used to train its models. The UI requires explicit user consent, keeps the original asset local, and informs the user that a temporary copy is sent to Sonora's processing provider. Users must have the rights required to process and upload the source material. The provider terms and privacy policy apply to that processing step.

## Security

- DISBAND_API_KEY is server-only and must never be prefixed with VITE_.
- Server routes require an authenticated Sonora user in production. When Supabase auth is not configured in production, the route fails closed.
- The API key is not accepted from the browser; it is read only from the server environment.
- A per-job HMAC token is returned to the user who created the job. Status and download requests require both the Sonora session and that signed token.
- Signed provider download URLs are not returned to the browser. The server retrieves the signed URL from the provider and proxies the WAV bytes after validating HTTPS.
- Only a fixed allow-list of separation IDs and stem IDs is accepted.
- Source uploads are capped at 100 MB; individual WAV downloads are capped at 120 MiB to allow for uncompressed 44.1 kHz / 16-bit stereo output at the 10-minute source limit. Filenames are stripped of path separators and unsafe characters.
- Separation creation is rate-limited per Sonora user; status checks and downloads have separate rate limits.
- No Stripe prices, checkout, Sonora AI credits, billing entitlements or Render service settings are modified by this code phase.

## Owner setup required before the feature can run

Create one Disband account for Sonora, create an API key in its API Keys page, then add that value to the Sonora preview service's Render environment as DISBAND_API_KEY. Do not send the key in chat, commit it, put it in .env files checked into Git, or expose it through Vite. Restart/redeploy the preview service after adding it. The same secret must later be configured separately in the production service only after the owner has approved the production release.

## Known limitations

- The browser retains the per-job HMAC token only for the current open panel; a page reload loses the token. The provider result expires after one hour anyway. Persistent recovery is a later enhancement.
- Rate-limit counters are process-local and reset on service restart. The provider account's credit balance remains the hard global spend boundary.
- Current integration is single-mix, six-stem, 100 MB / 10-minute maximum.
- Import uses existing Sonora stem track behaviour; this does not create an AAF/DAW session or preserve third-party plugin state, automation or routing.
- The UI can retry failed individual stem imports while the provider result remains available.
- Provider-backed acceptance requires the owner-configured server secret and a disposable audio fixture; CI must never contain a real provider key.

## Verification

Run the repository unit suite, TypeScript production build, and the Chromium and WebKit browser-smoke workflows. The browser smoke must confirm that users are never asked for a provider key and that the server fails closed when DISBAND_API_KEY is absent. A provider-backed acceptance test can only run after the owner configures the secret in the private Render environment.
