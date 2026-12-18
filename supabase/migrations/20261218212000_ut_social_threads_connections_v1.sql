-- Central 84. No credentials, provider IDs or account handles in the repository.
create schema ut_social;
revoke all on schema ut_social from public,anon,authenticated;
grant usage on schema ut_social to service_role;

create table ut_social.oauth_attempts (
  digest text primary key check (digest ~ '^[a-f0-9]{64}$'),
  provider text not null check (provider='threads'),
  handle text not null check (handle ~ '^[a-z0-9_.]{1,30}$'),
  actor text not null,
  expires_at timestamptz not null default now() + interval '10 minutes'
);
create table ut_social.accounts (
  provider text not null check (provider='threads'),
  handle text not null check (handle ~ '^[a-z0-9_.]{1,30}$'),
  external_id text not null check (external_id ~ '^[0-9]{1,30}$'),
  secret_id uuid not null unique,
  verified_at timestamptz not null default now(),
  expires_at timestamptz not null,
  primary key(provider,handle), unique(provider,external_id)
);
create table ut_social.events (
  id uuid primary key default gen_random_uuid(), at timestamptz not null default now(),
  actor text not null, provider text not null, handle text not null,
  action text not null check(action in ('start','connected','verified','renewed','removed'))
);
alter table ut_social.oauth_attempts enable row level security;
alter table ut_social.accounts enable row level security;
alter table ut_social.events enable row level security;
revoke all on all tables in schema ut_social from public,anon,authenticated;
grant select,insert,delete on ut_social.oauth_attempts to service_role;
grant select,insert,update,delete on ut_social.accounts to service_role;
grant insert on ut_social.events to service_role;

create function public.ut_social_threads_v1(op text, data jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare h text:=data->>'handle'; who text:=data->>'actor'; a ut_social.accounts; st ut_social.oauth_attempts; sid uuid;
begin
  if op='list' then
    return (select coalesce(jsonb_agg(jsonb_build_object('handle',handle,'verified',verified_at,'expires',expires_at)),'[]') from ut_social.accounts where provider='threads');
  elsif op='consume' then
    delete from ut_social.oauth_attempts where digest=data->>'digest' and expires_at>now() returning * into st;
    if not found then return '{}'::jsonb; end if;
    return jsonb_build_object('handle',st.handle,'actor',st.actor);
  end if;
  if coalesce(h,'') !~ '^[a-z0-9_.]{1,30}$' or coalesce(who,'')='' then raise exception 'invalid account'; end if;
  if op='start' then
    delete from ut_social.oauth_attempts where expires_at<=now() or (handle=h and actor=who);
    insert into ut_social.oauth_attempts(digest,provider,handle,actor) values(data->>'digest','threads',h,who);
  else
    select * into a from ut_social.accounts where provider='threads' and handle=h for update;
    if op='read' then
      if a.secret_id is null or a.expires_at<=now() then return '{}'::jsonb; end if;
      return jsonb_build_object('token',(select decrypted_secret from vault.decrypted_secrets where id=a.secret_id),'id',a.external_id,'expires',a.expires_at,'version',a.verified_at);
    end if;
    if op<>'connected' and (a.secret_id is null or a.verified_at is distinct from (data->>'version')::timestamptz) then raise exception 'stale account'; end if;
    if op in ('connected','renewed') then
      if coalesce(length(data->>'token'),0)<12 or (data->>'expires')::timestamptz<=now() or (a.external_id is not null and a.external_id is distinct from data->>'id') then raise exception 'invalid identity'; end if;
      if a.secret_id is null then
        sid:=vault.create_secret(data->>'token');
        insert into ut_social.accounts(provider,handle,external_id,secret_id,expires_at)
        values('threads',h,data->>'id',sid,(data->>'expires')::timestamptz);
      else
        perform vault.update_secret(a.secret_id,data->>'token');
        update ut_social.accounts set verified_at=clock_timestamp(),expires_at=(data->>'expires')::timestamptz where secret_id=a.secret_id;
      end if;
    elsif op='verified' then
      update ut_social.accounts set verified_at=clock_timestamp() where secret_id=a.secret_id;
    elsif op='removed' then
      delete from ut_social.oauth_attempts where handle=h;
      delete from ut_social.accounts where secret_id=a.secret_id;
      delete from vault.secrets where id=a.secret_id;
    else raise exception 'invalid operation'; end if;
  end if;
  insert into ut_social.events(actor,provider,handle,action) values(who,'threads',h,op);
  return '{"ok":true}'::jsonb;
end $$;
revoke all on function public.ut_social_threads_v1(text,jsonb) from public,anon,authenticated;
grant execute on function public.ut_social_threads_v1(text,jsonb) to service_role;
notify pgrst, 'reload schema';
create table ut_social.targets (
  slot text primary key, label text not null, handle text unique,
  constraint valid_target check(handle ~ '^[a-z0-9_.]{1,30}$')
);
alter table ut_social.targets enable row level security;
revoke all on ut_social.targets from public,anon,authenticated;
grant select on ut_social.targets to service_role;
create function public.ut_social_targets_v1() returns jsonb language sql stable security invoker set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('slot',slot,'label',label,'handle',handle) order by slot),'[]'::jsonb) from ut_social.targets;
$$;
revoke all on function public.ut_social_targets_v1() from public,anon,authenticated;
grant execute on function public.ut_social_targets_v1() to service_role;
notify pgrst, 'reload schema';
