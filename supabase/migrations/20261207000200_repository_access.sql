begin;
-- Provision a separate login as a member of this non-login role during deployment.
create role gister_repository_writer nologin nobypassrls;
grant usage on schema public, gister_private to gister_repository_writer;

alter table public.repositories
  add column description text,
  add column language text,
  add column default_branch text,
  add column visibility text check (visibility = 'public'),
  add column github_updated_at timestamptz,
  add column stars bigint check (stars >= 0),
  add column forks bigint check (forks >= 0),
  add column synced_at timestamptz;
create index repositories_owner_name_idx on public.repositories(owner_id,full_name,id);

create table gister_private.github_credentials (
  owner_id uuid primary key,
  github_user_id text not null,
  ciphertext text not null,
  foreign key(owner_id,github_user_id) references public.github_connections(owner_id,github_user_id) on delete cascade
);
alter table gister_private.github_credentials enable row level security;
revoke all on gister_private.github_credentials from public, anon, authenticated;
grant select, insert, update, delete on gister_private.github_credentials, public.repositories to gister_repository_writer;
create policy writer_credentials on gister_private.github_credentials to gister_repository_writer
  using(owner_id = nullif(current_setting('gister.user_id',true),'')::uuid)
  with check(owner_id = nullif(current_setting('gister.user_id',true),'')::uuid);
create policy writer_repositories on public.repositories to gister_repository_writer
  using(owner_id = nullif(current_setting('gister.user_id',true),'')::uuid)
  with check(owner_id = nullif(current_setting('gister.user_id',true),'')::uuid);

-- Repeated provider sign-ins may touch identity columns without changing the account.
drop trigger gister_identity on auth.identities;
create trigger gister_identity after insert or delete on auth.identities
for each row execute function gister_private.sync_identity();
create trigger gister_identity_changed after update of provider, provider_id, user_id on auth.identities
for each row when ((old.provider,old.provider_id,old.user_id) is distinct from (new.provider,new.provider_id,new.user_id))
execute function gister_private.sync_identity();

-- Preserve the local ID and review history across repeat imports. A stale sync cannot
-- recreate a concurrently removed record or overwrite a newer snapshot.
create function gister_private.save_repository(
  p_owner uuid, p_local uuid, p_github_id bigint, p_name text, p_description text,
  p_language text, p_branch text, p_updated timestamptz, p_stars bigint, p_forks bigint, p_synced timestamptz
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare saved uuid;
begin
  if p_local is not null then
    update public.repositories set full_name=p_name, description=p_description, language=p_language,
      default_branch=p_branch, visibility='public', github_updated_at=p_updated, stars=p_stars, forks=p_forks, synced_at=p_synced
      where id=p_local and owner_id=p_owner and github_repository_id=p_github_id and (synced_at is null or synced_at<=p_synced)
      returning id into saved;
  else
    insert into public.repositories as repo(owner_id,github_repository_id,full_name,description,language,default_branch,visibility,github_updated_at,stars,forks,synced_at)
      values(p_owner,p_github_id,p_name,p_description,p_language,p_branch,'public',p_updated,p_stars,p_forks,p_synced)
      on conflict(owner_id,github_repository_id) do update set full_name=excluded.full_name,description=excluded.description,
        language=excluded.language,default_branch=excluded.default_branch,visibility='public',github_updated_at=excluded.github_updated_at,
        stars=excluded.stars,forks=excluded.forks,synced_at=excluded.synced_at
      where repo.synced_at is null or repo.synced_at<=excluded.synced_at returning id into saved;
  end if;
  return saved;
end $$;
revoke all on function gister_private.save_repository(uuid,uuid,bigint,text,text,text,text,timestamptz,bigint,bigint,timestamptz) from public,anon,authenticated;
grant execute on function gister_private.save_repository(uuid,uuid,bigint,text,text,text,text,timestamptz,bigint,bigint,timestamptz) to gister_repository_writer;
commit;
