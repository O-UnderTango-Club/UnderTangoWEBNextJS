-- Keep the two login flows independent, including single-use state cleanup.
alter table ut_social.accounts drop constraint accounts_provider_check,
  add constraint accounts_provider_check check(provider in ('threads','instagram'));
alter table ut_social.oauth_attempts drop constraint oauth_attempts_provider_check,
  add constraint oauth_attempts_provider_check check(provider in ('threads','instagram'));

CREATE OR REPLACE FUNCTION public.ut_social_threads_v1(op text, data jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare h text:=data->>'handle'; who text:=data->>'actor'; a ut_social.accounts; st ut_social.oauth_attempts; sid uuid;
begin
  if op='list' then
    return (select coalesce(jsonb_agg(jsonb_build_object('handle',handle,'verified',verified_at,'expires',expires_at)),'[]') from ut_social.accounts where provider='threads');
  elsif op='consume' then
    delete from ut_social.oauth_attempts where provider='threads' and digest=data->>'digest' and expires_at>now() returning * into st;
    if not found then return '{}'::jsonb; end if;
    return jsonb_build_object('handle',st.handle,'actor',st.actor);
  end if;
  if coalesce(h,'') !~ '^[a-z0-9_.]{1,30}$' or coalesce(who,'')='' then raise exception 'invalid account'; end if;
  if op='start' then
    delete from ut_social.oauth_attempts where provider='threads' and (expires_at<=now() or (handle=h and actor=who));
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
      delete from ut_social.oauth_attempts where provider='threads' and handle=h;
      delete from ut_social.accounts where secret_id=a.secret_id;
      delete from vault.secrets where id=a.secret_id;
    else raise exception 'invalid operation'; end if;
  end if;
  insert into ut_social.events(actor,provider,handle,action) values(who,'threads',h,op);
  return '{"ok":true}'::jsonb;
end $function$;

CREATE OR REPLACE FUNCTION public.ut_social_instagram_v1(op text, data jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare h text:=data->>'handle'; who text:=data->>'actor'; a ut_social.accounts; st ut_social.oauth_attempts; sid uuid;
begin
  if op='list' then
    return (select coalesce(jsonb_agg(jsonb_build_object('handle',handle,'verified',verified_at,'expires',expires_at)),'[]') from ut_social.accounts where provider='instagram');
  elsif op='consume' then
    delete from ut_social.oauth_attempts where provider='instagram' and digest=data->>'digest' and expires_at>now() returning * into st;
    if not found then return '{}'::jsonb; end if;
    return jsonb_build_object('handle',st.handle,'actor',st.actor);
  end if;
  if coalesce(h,'') !~ '^[a-z0-9_.]{1,30}$' or coalesce(who,'')='' then raise exception 'invalid account'; end if;
  if not exists(select 1 from ut_social.targets where handle=h) then raise exception 'unknown target'; end if;
  if op='start' then
    delete from ut_social.oauth_attempts where provider='instagram' and (expires_at<=now() or (handle=h and actor=who));
    insert into ut_social.oauth_attempts(digest,provider,handle,actor) values(data->>'digest','instagram',h,who);
  else
    select * into a from ut_social.accounts where provider='instagram' and handle=h for update;
    if op='read' then
      if a.secret_id is null or a.expires_at<=now() then return '{}'::jsonb; end if;
      return jsonb_build_object('token',(select decrypted_secret from vault.decrypted_secrets where id=a.secret_id),'id',a.external_id,'expires',a.expires_at,'version',a.verified_at);
    end if;
    if op<>'connected' and (a.secret_id is null or a.verified_at is distinct from (data->>'version')::timestamptz) then raise exception 'stale account'; end if;
    if op='connected' then
      if (data->>'expires')::timestamptz>now()+interval '61 days' or coalesce(length(data->>'token'),0)<12 or (data->>'expires')::timestamptz<=now() or (a.external_id is not null and a.external_id is distinct from data->>'id') then raise exception 'invalid identity'; end if;
      if a.secret_id is null then
        sid:=vault.create_secret(data->>'token');
        insert into ut_social.accounts(provider,handle,external_id,secret_id,expires_at)
        values('instagram',h,data->>'id',sid,(data->>'expires')::timestamptz);
      else
        perform vault.update_secret(a.secret_id,data->>'token');
        update ut_social.accounts set verified_at=clock_timestamp(),expires_at=(data->>'expires')::timestamptz where secret_id=a.secret_id;
      end if;
    elsif op='verified' then
      update ut_social.accounts set verified_at=clock_timestamp() where secret_id=a.secret_id;
    elsif op='removed' then
      delete from ut_social.oauth_attempts where provider='instagram' and handle=h;
      delete from ut_social.accounts where secret_id=a.secret_id;
      delete from vault.secrets where id=a.secret_id;
    else raise exception 'invalid operation'; end if;
  end if;
  insert into ut_social.events(actor,provider,handle,action) values(who,'instagram',h,op);
  return '{"ok":true}'::jsonb;
end $function$;
revoke all on function public.ut_social_instagram_v1(text,jsonb) from public,anon,authenticated;
grant execute on function public.ut_social_instagram_v1(text,jsonb) to service_role;
notify pgrst, 'reload schema';
