# Task 46 — AI stem separation (Disband API)

## Delivery boundary

This phase adds an optional, user-key (BYOK) integration for six stems: vocals, drums, bass, guitar, piano and other. Sonora does not provide a shared service key, pay for provider credits, change Sonora plans/entitlements, or reserve Sonora AI credits.

The user enters their own Disband API key in the Studio Add-to-session panel. It remains in React component memory only, is sent to Sonora's same-origin API over HTTPS for each operation, and is never written to localStorage, IndexedDB, a project, logs or a URL. The server forwards it as the Disband Bearer token and does not persist it.

## User flow

1. Import a target mix into a project.
2. Open Studio → Add audio → AI stem separation.
3. Enter a personal Disband API key and select the target mix.
4. Review the estimated charge and explicitly confirm the right to process and upload the audio.
5. Sonora posts the original file to the provider, waits for completion, downloads each non-silent WAV and imports it as an editable stem track.
6. If a browser download/import fails, the panel exposes the provider's signed, short-lived download URLs as a manual recovery path.

The original target file remains in the project. The existing import pipeline creates normal Sonora audio assets and tracks for the separated files. The original mix is kept and is muted by the existing stem import behaviour.

## Pricing / limits

The Disband six-stem model lists 10 credits per minute, rounded up to a whole credit with a 10-credit minimum. The UI shows an estimate; the actual charge returned by the provider is shown after creation. All provider credit use belongs to the API-key owner. Sonora does not use or alter Sonora billing credits.

The integration intentionally caps uploads at 100 MB and 10 minutes. It does not implement Disband's reserved-upload path for files over 100 MB. The provider's free lane is documented as 100 MB / 10 minutes and one active job; paid lane limits can be larger but are not enabled by this implementation.

## Privacy and legal

Disband's terms state that only audio the user has rights to process may be uploaded, the user retains rights to source and stems, uploads are deleted after they have been read, results expire one hour after completion, and the provider does not use audio to train models. The UI requires explicit consent and links to the provider terms. Users are told that the source is sent to a third party.

## Security

- Production routes require a valid Supabase user when Supabase is configured; production is disabled if server-side Supabase auth is not configured.
- The API key is accepted only in the X-Disband-Key header, never query strings or response objects.
- File upload size is capped at 100 MB; filenames are stripped of paths, control characters and unsafe characters.
- Provider URLs are returned only after an authenticated status lookup and are accepted by the client only over HTTPS.
- Separation IDs are validated before they are inserted into the fixed provider API URL.
- Only a fixed allow-list of stem IDs is returned to the browser.
- Provider failures are mapped to JSON errors; credentials and request bodies are not logged.
- No new Supabase tables, billing functions, credits, Stripe code or Render settings are introduced.

## Known limitations

- API key entry is per open panel/session; after leaving/unmounting the panel the user must enter it again.
- The current endpoint uploads the file to Disband. This is not a local-only operation.
- Automatic cross-origin retrieval of provider WAV links depends on the provider's download host CORS policy; the signed links are exposed as a manual fallback.
- The UI can process one mix at a time; it does not implement batch separation or background job recovery after a page reload.
- This is not a DAW session splitter and does not preserve MIDI, plugin state, automation or track routing.
- The quality of source separation is recording-dependent and stems may contain bleed.
- A successful CI run does not replace a real provider-backed acceptance test with a user's own API key. No provider credentials are committed or added to Render.

## Verification

Run the repository unit suite, TypeScript production build, and the existing Chromium/WebKit browser-smoke workflows. Add a dedicated integration test only when a non-production test API key and disposable audio fixture are available; never put a real provider key in CI.
