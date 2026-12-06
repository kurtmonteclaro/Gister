begin;

create type public.review_status as enum ('queued', 'running', 'completed', 'failed');
create type public.finding_severity as enum ('info', 'low', 'medium', 'high', 'critical');
create type public.finding_source as enum ('semgrep', 'gitleaks', 'gemini');

create table public.repositories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  github_repository_id bigint not null check (github_repository_id > 0),
  full_name text not null check (length(trim(full_name)) between 1 and 256),
  created_at timestamptz not null default now(),
  unique (owner_id, github_repository_id)
);

-- One row represents one requested review. The future worker owns state transitions.
create table public.review_runs (
  id uuid primary key default gen_random_uuid(),
  repository_id uuid not null references public.repositories(id) on delete cascade,
  request_key uuid not null,
  commit_sha text not null check (commit_sha ~ '^([0-9a-f]{40}|[0-9a-f]{64})$'),
  status public.review_status not null default 'queued',
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz,
  unique (repository_id, request_key),
  check (started_at is null or started_at >= created_at),
  check (finished_at is null or finished_at >= started_at),
  check (
    (status = 'queued' and started_at is null and finished_at is null)
    or (status = 'running' and started_at is not null and finished_at is null)
    or (status in ('completed', 'failed') and started_at is not null and finished_at is not null)
  )
);
create index review_runs_repository_created_idx on public.review_runs (repository_id, created_at desc);
create index review_runs_queue_idx on public.review_runs (created_at, id) where status = 'queued';

create table public.findings (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.review_runs(id) on delete cascade,
  source public.finding_source not null,
  severity public.finding_severity not null,
  title text not null check (length(trim(title)) between 1 and 512),
  file_path text not null check (length(trim(file_path)) between 1 and 4096),
  line_start integer check (line_start > 0),
  line_end integer check (line_end is null or (line_start is not null and line_end >= line_start)),
  created_at timestamptz not null default now()
);
create index findings_review_idx on public.findings (review_id);

alter table public.repositories enable row level security;
alter table public.review_runs enable row level security;
alter table public.findings enable row level security;

revoke all on public.repositories, public.review_runs, public.findings from public, anon, authenticated;
grant select on public.repositories, public.review_runs, public.findings to authenticated;
grant select, insert, update, delete on public.repositories, public.review_runs, public.findings to service_role;

create policy "Owners read their repositories" on public.repositories
  for select to authenticated using (owner_id = (select auth.uid()));

-- Parent queries inherit their own SELECT policies.
create policy "Owners read their reviews" on public.review_runs
  for select to authenticated using (
    exists (select 1 from public.repositories r where r.id = repository_id)
  );

create policy "Owners read their findings" on public.findings
  for select to authenticated using (
    exists (select 1 from public.review_runs r where r.id = review_id)
  );

commit;
