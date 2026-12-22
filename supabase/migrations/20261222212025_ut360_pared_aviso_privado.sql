-- The publishing transaction returns one private delivery ticket to Vercel.
-- Vercel starts delivery immediately and keeps it running after responding to the visitor.
alter table ut360_wall.mail_events add column attempts integer not null default 0;

create or replace function ut360_wall.new_mail() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  insert into ut360_wall.mail_events(note_id,created_at) values(new.id,new.created_at);
  return null;
end $$;
drop function ut360_wall.queue_mail(uuid);

create function ut360_wall.lease_mail(p_id uuid,p_manual boolean default false) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare m ut360_wall.mail_events%rowtype; ticket text;
begin
  select * into m from ut360_wall.mail_events where id=p_id and (p_manual or attempts < 4)
    and (state='pending' or (state='failed' and (p_manual or attempted_at<now()-interval '30 seconds'))
      or (state in ('queued','sending') and attempted_at<now()-interval '2 minutes')) for update;
  if not found then return null; end if;
  if m.note_id is not null and not exists (
    select 1 from ut360_wall.notes where id=m.note_id and scope='live' and wall='828'
      and withdrawn_at is null and verdict is distinct from 'internal'
  ) then
    update ut360_wall.mail_events set state='canceled',finished_at=now(),receipt_hash=null where id=p_id;
    return null;
  end if;
  ticket := encode(extensions.gen_random_bytes(32),'hex');
  update ut360_wall.mail_events set state='queued',attempted_at=now(),attempts=attempts+1,
    receipt_hash=sha256(convert_to(ticket,'UTF8')) where id=p_id;
  return jsonb_build_object('id',p_id,'receipt',ticket);
end $$;
revoke all on function ut360_wall.lease_mail(uuid,boolean) from public,anon,authenticated,service_role,ut360_wall_api;

create function ut360_wall.mail_for_note(p_note uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare event_id uuid;
begin
  if ut360_wall.scope() is distinct from 'live' then raise insufficient_privilege; end if;
  select id into event_id from ut360_wall.mail_events where note_id=p_note
    and state in ('pending','failed','queued','sending');
  if event_id is null then return null; end if;
  return ut360_wall.lease_mail(event_id);
end $$;
revoke all on function ut360_wall.mail_for_note(uuid) from public,anon,authenticated,service_role,ut360_wall_api;
grant execute on function ut360_wall.mail_for_note(uuid) to anon;

create or replace function public.ut360_wall_v1(p_scope text,p_wall text,p_op text,p_ref uuid default null,
  p_rate text default null,p_body text default null,p_alias text default null,p_consent boolean default false)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare result jsonb; ticket jsonb;
begin
  result := ut360_wall.visit(p_scope,p_wall,p_op,p_ref,p_rate,p_body,p_alias,p_consent);
  if p_scope='live' and p_op in ('write','read') and result->'note'->>'id' is not null then
    ticket := ut360_wall.mail_for_note((result->'note'->>'id')::uuid);
    if ticket is not null then result := result || jsonb_build_object('_mail',ticket); end if;
  end if;
  return result;
end $$;

-- This extension was introduced for this pilot. Keep any independent work if it has appeared.
do $$
declare introduced boolean := true;
begin
  if to_regclass('ut360_wall.mail_net_setup') is not null then
    select s.introduced into introduced from ut360_wall.mail_net_setup s;
    drop table ut360_wall.mail_net_setup;
  end if;
  if introduced and exists(select 1 from pg_extension where extname='pg_net') then
    if exists(select 1 from net.http_request_queue) or exists(select 1 from net._http_response) then
      raise exception 'The network queue has activity. Review it before removing pg_net.';
    end if;
    execute 'drop extension pg_net restrict';
  end if;
end $$;
