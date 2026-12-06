begin;

create schema if not exists gister_private;
revoke all on schema gister_private from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  provider_name text not null,
  display_name text check (length(trim(display_name)) between 1 and 80),
  created_at timestamptz not null default now()
);
create table public.github_connections (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  github_user_id text not null unique check (length(github_user_id) > 0),
  unique (owner_id, github_user_id),
  created_at timestamptz not null default now()
);
create table public.user_settings (
  id uuid primary key references auth.users on delete cascade,
  default_severity public.finding_severity,
  created_at timestamptz not null default now()
);

-- Bootstrap existing accounts and synchronize new Auth writes in the same transaction.
create function gister_private.sync_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, provider_name)
  values (new.id, left(coalesce(nullif(new.raw_user_meta_data->>'user_name',''), nullif(new.raw_user_meta_data->>'full_name',''), 'Gister user'), 80))
  on conflict (id) do update set provider_name = excluded.provider_name;
  insert into public.user_settings(id) values(new.id) on conflict do nothing;
  return new;
end $$;
create trigger gister_profile after insert or update of raw_user_meta_data on auth.users
for each row execute function gister_private.sync_profile();
insert into public.profiles(id, provider_name)
select id, left(coalesce(nullif(raw_user_meta_data->>'user_name',''), nullif(raw_user_meta_data->>'full_name',''), 'Gister user'), 80) from auth.users;
insert into public.user_settings(id) select id from auth.users;

create function gister_private.sync_identity() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op in ('DELETE','UPDATE') then
    if old.provider = 'github' then
      delete from public.github_connections where owner_id = old.user_id and github_user_id = old.provider_id;
    end if;
  end if;
  if tg_op <> 'DELETE' then
    if new.provider = 'github' then
      insert into public.github_connections(owner_id, github_user_id) values(new.user_id, new.provider_id);
    end if;
  end if;
  return null;
end $$;
create trigger gister_identity after insert or update of provider, provider_id, user_id or delete on auth.identities
for each row execute function gister_private.sync_identity();
insert into public.github_connections(owner_id, github_user_id)
select user_id, provider_id from auth.identities where provider = 'github';
revoke all on all functions in schema gister_private from public, anon, authenticated;

alter table public.review_runs rename to review_jobs;
alter table public.findings rename to review_findings;
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null unique references public.review_jobs on delete cascade,
  created_at timestamptz not null default now()
);
-- Preserve all old finding references, including any partial results from unfinished jobs.
insert into public.reviews(id, job_id, created_at)
select j.id, j.id, coalesce(j.finished_at,j.created_at) from public.review_jobs j
where j.status = 'completed' or exists (select 1 from public.review_findings f where f.review_id = j.id);
alter table public.review_findings drop constraint findings_review_id_fkey,
  add foreign key(review_id) references public.reviews on delete cascade;
drop policy "Owners read their findings" on public.review_findings;

create table public.quality_scores (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews on delete cascade,
  category text not null check(length(trim(category)) between 1 and 80),
  score smallint not null check(score between 0 and 100),
  created_at timestamptz not null default now(),
  unique(review_id, category)
);
create table public.security_findings (
  id uuid primary key default gen_random_uuid(),
  finding_id uuid not null unique references public.review_findings on delete cascade,
  rule_id text not null check(length(trim(rule_id)) between 1 and 256),
  created_at timestamptz not null default now()
);
create table public.pull_requests (
  id uuid primary key default gen_random_uuid(),
  repository_id uuid not null references public.repositories on delete cascade,
  number integer not null check(number > 0),
  title text not null check(length(trim(title)) between 1 and 512),
  state text not null check(state in ('open','closed','merged')),
  created_at timestamptz not null default now(),
  unique(repository_id, number)
);
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  title text not null check(length(trim(title)) between 1 and 256),
  created_at timestamptz not null default now()
);
create table public.conversation_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations on delete cascade,
  role text not null check(role in ('user','assistant')),
  body text not null check(length(body) between 1 and 65536),
  created_at timestamptz not null default now()
);
create table public.usage_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  event_type text not null check(length(trim(event_type)) between 1 and 80),
  units bigint not null check(units >= 0),
  created_at timestamptz not null default now()
);
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users on delete set null,
  action text not null check(length(trim(action)) between 1 and 128),
  created_at timestamptz not null default now()
);
create index on public.conversations(owner_id,created_at);
create index on public.conversation_messages(conversation_id,created_at);
create index on public.usage_events(owner_id,created_at);
create index on public.audit_logs(owner_id,created_at);

do $$
declare rel text;
begin
  foreach rel in array array['profiles','github_connections','reviews','review_findings','quality_scores','security_findings','pull_requests','conversations','conversation_messages','usage_events','user_settings','audit_logs','repositories','review_jobs'] loop
    execute format('alter table public.%I enable row level security',rel);
    execute format('revoke all on public.%I from public, anon, authenticated',rel);
    execute format('grant select on public.%I to authenticated',rel);
  end loop;
end $$;

create policy own_profiles on public.profiles for select to authenticated using(id = (select auth.uid()));
create policy own_settings on public.user_settings for select to authenticated using(id = (select auth.uid()));
create policy own_connections on public.github_connections for select to authenticated using(owner_id = (select auth.uid()));
create policy own_conversations on public.conversations for select to authenticated using(owner_id = (select auth.uid()));
create policy own_usage on public.usage_events for select to authenticated using(owner_id = (select auth.uid()));
create policy own_audit on public.audit_logs for select to authenticated using(owner_id = (select auth.uid()));
create policy own_messages on public.conversation_messages for select to authenticated using(exists(select from public.conversations c where c.id = conversation_id));
create policy own_reviews on public.reviews for select to authenticated using(exists(select from public.review_jobs j where j.id = job_id));
create policy own_findings on public.review_findings for select to authenticated using(exists(select from public.reviews r where r.id = review_id));
create policy own_scores on public.quality_scores for select to authenticated using(exists(select from public.reviews r where r.id = review_id));
create policy own_security on public.security_findings for select to authenticated using(exists(select from public.review_findings f where f.id = finding_id));
create policy own_prs on public.pull_requests for select to authenticated using(exists(select from public.repositories r where r.id = repository_id));

grant update(display_name) on public.profiles to authenticated;
grant update(default_severity) on public.user_settings to authenticated;
create policy edit_profile on public.profiles for update to authenticated using(id = (select auth.uid())) with check(id = (select auth.uid()));
create policy edit_settings on public.user_settings for update to authenticated using(id = (select auth.uid())) with check(id = (select auth.uid()));

commit;
