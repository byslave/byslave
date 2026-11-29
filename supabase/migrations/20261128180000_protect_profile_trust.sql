-- Trust columns on profiles are not self-service.
-- role and organizer_verified change only when current_user is postgres or
-- supabase_admin and this transaction has set pulse.profile_trust to on.
-- This file must be applied as postgres. It does not appoint the first admin.
-- Rollback and that manual appointment are documented beside this file.

do $migration_role$
begin
  if current_user is distinct from 'postgres' then
    raise exception
      'protect_profile_trust must run as postgres (current_user=%, session_user=%)',
      current_user,
      session_user
      using errcode = '42501';
  end if;
end
$migration_role$;

create or replace function public.protect_profile_trust()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  trust_changed boolean;
begin
  if tg_op = 'INSERT' then
    trust_changed :=
      new.role is distinct from 'member'
      or new.organizer_verified is distinct from false;
  elsif tg_op = 'UPDATE' then
    trust_changed :=
      new.role is distinct from old.role
      or new.organizer_verified is distinct from old.organizer_verified;
  else
    trust_changed := false;
  end if;

  if trust_changed
     and (
       current_user not in ('postgres', 'supabase_admin')
       or pg_catalog.current_setting('pulse.profile_trust', true) is distinct from 'on'
     )
  then
    raise exception
      'role and organizer verification require a trusted admin operation'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.protect_profile_trust() from public, anon, authenticated, service_role;
alter function public.protect_profile_trust() owner to postgres;

drop trigger if exists profiles_protect_trust on public.profiles;
create trigger profiles_protect_trust
  before insert or update on public.profiles
  for each row execute function public.protect_profile_trust();

create or replace function public.admin_set_profile_access(
  target_user uuid,
  next_role text,
  next_organizer_verified boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid;
  actor_role text;
  current_role text;
  current_organizer_verified boolean;
  admin_count integer;
begin
  if target_user is null
     or next_role is null
     or next_organizer_verified is null
  then
    raise exception 'target_user, next_role, and next_organizer_verified are required'
      using errcode = '22023';
  end if;

  if next_role not in ('member', 'admin') then
    raise exception 'next_role must be member or admin'
      using errcode = '22023';
  end if;

  actor := auth.uid();
  if actor is null then
    raise exception 'authentication required'
      using errcode = '42501';
  end if;

  if target_user = actor then
    raise exception 'admins cannot change their own access'
      using errcode = '42501';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(841120261745);

  select profiles.role
  into actor_role
  from public.profiles
  where profiles.id = actor
  for update;

  if actor_role is distinct from 'admin' then
    raise exception 'admin required'
      using errcode = '42501';
  end if;

  select profiles.role, profiles.organizer_verified
  into current_role, current_organizer_verified
  from public.profiles
  where profiles.id = target_user
  for update;

  if not found then
    raise exception 'profile not found'
      using errcode = 'P0002';
  end if;

  if current_role = 'admin' and next_role <> 'admin' then
    select count(*)::integer
    into admin_count
    from public.profiles
    where profiles.role = 'admin';

    if admin_count < 2 then
      raise exception 'the last admin cannot be removed'
        using errcode = '42501';
    end if;
  end if;

  perform pg_catalog.set_config('pulse.profile_trust', 'on', true);

  update public.profiles
  set role = next_role,
      organizer_verified = next_organizer_verified
  where profiles.id = target_user;

  perform pg_catalog.set_config('pulse.profile_trust', 'off', true);

  insert into public.moderation_log (actor_id, action, target_id, reason)
  values (
    actor,
    'set_profile_access',
    target_user::text,
    'role ' || current_role || ' -> ' || next_role
      || ', organizer_verified ' || current_organizer_verified::text
      || ' -> ' || next_organizer_verified::text
  );
end;
$$;

revoke all on function public.admin_set_profile_access(uuid, text, boolean) from public, anon, authenticated, service_role;
grant execute on function public.admin_set_profile_access(uuid, text, boolean) to authenticated;
alter function public.admin_set_profile_access(uuid, text, boolean) owner to postgres;

revoke all on table public.profiles from public, anon;
revoke insert, update on table public.profiles from authenticated;
grant select on table public.profiles to authenticated;
grant insert (
  id,
  display_name,
  birth_date,
  privacy,
  username,
  bio,
  avatar_path,
  privacy_saved_at
) on table public.profiles to authenticated;
grant update (
  display_name,
  birth_date,
  privacy,
  username,
  bio,
  avatar_path,
  privacy_saved_at
) on table public.profiles to authenticated;

revoke delete, truncate, references, trigger on table public.profiles from authenticated;
revoke delete, truncate, references, trigger on table public.profiles from service_role;

-- MAINTAIN exists only in PostgreSQL 17+. Dynamic SQL keeps this statement
-- from being parsed on PostgreSQL 16 and older.
do $revoke_maintain$
begin
  if pg_catalog.current_setting('server_version_num')::integer >= 170000 then
    execute 'revoke maintain on table public.profiles from authenticated, service_role';
  end if;
end
$revoke_maintain$;
