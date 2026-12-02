# Task 48 — Private cloud project backups

## What is backed up

Sonora continues to work locally first. The user explicitly chooses **Settings → Storage & privacy → Cloud project sync → Back up current project**.

Each snapshot includes project state (tracks, buses, master chain and match settings), original imported audio assets, references, stems, analyses and export metadata plus rendered audio files. Binary files are stored as private Supabase Storage objects. A versioned Postgres manifest keeps the project state and object paths. A backup never deletes the local IndexedDB copy.

## Account privacy

There is no service-role key in the browser. Requests use the existing signed-in Sonora user's access token and the public Supabase publishable/anon key. Row Level Security restricts project metadata to `auth.uid()`; Storage object paths begin with that exact user id and have per-operation SELECT, INSERT, UPDATE and DELETE policies. Anonymous users cannot access the bucket or project table.

The snapshot RPC is the only write path for project manifests. It obtains the user id from `auth.uid()`, uses a restricted SECURITY DEFINER function with an empty search path and schema-qualified names, and never accepts a caller-supplied owner id.

## Version and conflict behaviour

Each backup replaces the current cloud manifest and increments its revision. The client remembers the revision it last downloaded or uploaded on that device. A write succeeds only if the expected revision is still current. Two devices cannot silently overwrite one another: if a newer cloud revision exists, the older device is asked to restore it before backing up. This task keeps one current manifest per project; it does not yet expose a browsable historical version list.

Restoring a cloud project requires an explicit confirmation when a local project with the same id already exists. Sonora downloads and validates every file before replacing local project data. Other local projects remain untouched.

Cloud backups are snapshots rather than live collaboration. Shared workspaces, presence indicators, concurrent editing and a merge editor are not included.

## Large-file transfers

Supabase TUS resumable uploads use 6 MiB chunks and retry failed chunks by checking the server's committed upload offset. This follows the current Supabase recommendation for large transfers and keeps audio binary data out of JSON payloads. Storage file-size and quota limits are still determined by the Supabase project's global settings and plan.

## Required Supabase setup

The owner must apply `supabase/migrations/20261202000100_cloud_project_sync.sql` once to the Sonora Supabase project, using the Supabase SQL Editor or the project's migration workflow. The migration creates the private bucket, metadata table, RLS policies and the atomic revision RPC.

No Render environment variable, service-role key, Stripe setting, billing entitlement or production service is changed by this PR. Existing `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` configuration is reused. The cloud panel explains when Supabase is not configured or the user is signed out.

## Known boundaries

- Backup and restore are user-initiated; autosave remains local and does not upload audio in the background.
- Each backup uploads a full new snapshot and switches the current manifest after the revision check succeeds. File objects from older snapshots are not automatically pruned in this task, so storage usage can grow until a future retention/cleanup policy is added.
- Storage plan quotas, upload limits and egress costs are controlled by the Supabase project.
- A failed upload can leave unreferenced objects from its incomplete snapshot; the manifest is not advanced, so those objects are never shown as a completed backup. Cleanup is a future maintenance task.
- This is account-private backup/restore, not real-time collaboration.

## Verification

Run the repository unit suite, server syntax check, TypeScript/Vite production build, and Chromium/WebKit browser-smoke workflows. CI verifies the cloud panel's configured/unconfigured states without private Supabase credentials. A true multi-device round trip and RLS-negative test require a dedicated Supabase test project and signed-in test users; those credentials must not be added to public CI.
