-- Sonora private cloud project backups. Local IndexedDB remains the working copy.

create table if not exists public.sonora_cloud_projects (
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id text not null,
  project_name text not null,
  revision bigint not null default 1 check (revision > 0),
  manifest jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, project_id),
  check (length(project_id) between 1 and 180),
  check (length(project_name) between 1 and 200),
  check (pg_catalog.jsonb_typeof(manifest) = 'object')
);

create index if not exists sonora_cloud_projects_user_updated_idx
  on public.sonora_cloud_projects (user_id, updated_at desc);

alter table public.sonora_cloud_projects enable row level security;
revoke all on table public.sonora_cloud_projects from public, anon, authenticated;
grant select on table public.sonora_cloud_projects to authenticated;

drop policy if exists "Users can view their own Sonora cloud projects" on public.sonora_cloud_projects;
create policy "Users can view their own Sonora cloud projects"
  on public.sonora_cloud_projects
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- This is the only manifest write path. The owner is always auth.uid().
-- Empty search_path plus schema-qualified names prevents object shadowing.
create or replace function public.sonora_sync_project_snapshot(
  p_project_id text,
  p_project_name text,
  p_manifest jsonb,
  p_expected_revision bigint
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_current_revision bigint;
  v_new_revision bigint;
  v_updated_at timestamptz;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_project_id is null or length(p_project_id) < 1 or length(p_project_id) > 180
     or p_project_name is null or length(p_project_name) < 1 or length(p_project_name) > 200
     or p_manifest is null or pg_catalog.jsonb_typeof(p_manifest) <> 'object'
     or p_expected_revision is null or p_expected_revision < 0 then
    raise exception 'Invalid cloud project snapshot' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user_id::text || ':' || p_project_id, 0)
  );

  select revision into v_current_revision
    from public.sonora_cloud_projects
   where user_id = v_user_id and project_id = p_project_id
   for update;

  if not found then
    if p_expected_revision <> 0 then
      return pg_catalog.jsonb_build_object('ok', false, 'conflict', true, 'revision', 0);
    end if;
    insert into public.sonora_cloud_projects (
      user_id, project_id, project_name, revision, manifest
    ) values (
      v_user_id, p_project_id, p_project_name, 1, p_manifest
    )
    returning revision, updated_at into v_new_revision, v_updated_at;
    return pg_catalog.jsonb_build_object(
      'ok', true, 'conflict', false, 'revision', v_new_revision, 'updated_at', v_updated_at
    );
  end if;

  if v_current_revision <> p_expected_revision then
    return pg_catalog.jsonb_build_object(
      'ok', false, 'conflict', true, 'revision', v_current_revision
    );
  end if;

  update public.sonora_cloud_projects
     set project_name = p_project_name,
         manifest = p_manifest,
         revision = revision + 1,
         updated_at = now()
   where user_id = v_user_id and project_id = p_project_id
  returning revision, updated_at into v_new_revision, v_updated_at;

  return pg_catalog.jsonb_build_object(
    'ok', true, 'conflict', false, 'revision', v_new_revision, 'updated_at', v_updated_at
  );
end;
$$;

revoke all on function public.sonora_sync_project_snapshot(text, text, jsonb, bigint) from public, anon;
grant execute on function public.sonora_sync_project_snapshot(text, text, jsonb, bigint) to authenticated;

insert into storage.buckets (id, name, public)
values ('sonora-cloud-projects', 'sonora-cloud-projects', false)
on conflict (id) do update set public = false;

drop policy if exists "Users can read their own Sonora cloud project files" on storage.objects;
create policy "Users can read their own Sonora cloud project files"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'sonora-cloud-projects'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "Users can upload their own Sonora cloud project files" on storage.objects;
create policy "Users can upload their own Sonora cloud project files"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'sonora-cloud-projects'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "Users can update their own Sonora cloud project files" on storage.objects;
create policy "Users can update their own Sonora cloud project files"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'sonora-cloud-projects'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  )
  with check (
    bucket_id = 'sonora-cloud-projects'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "Users can delete their own Sonora cloud project files" on storage.objects;
create policy "Users can delete their own Sonora cloud project files"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'sonora-cloud-projects'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );
