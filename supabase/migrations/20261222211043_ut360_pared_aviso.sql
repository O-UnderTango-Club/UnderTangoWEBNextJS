-- The worker starts requests only after the publishing transaction commits.
-- Save ownership of the temporary extension for replay on a different database.
create table ut360_wall.mail_net_setup (introduced boolean not null);
revoke all on ut360_wall.mail_net_setup from public,anon,authenticated,service_role;
insert into ut360_wall.mail_net_setup select not exists(select 1 from pg_extension where extname='pg_net');
create extension if not exists pg_net with schema extensions;
do $$ begin
  if (select introduced from ut360_wall.mail_net_setup) then
    revoke usage on schema net from public,anon,authenticated;
    revoke select on net.http_request_queue,net._http_response from public,anon,authenticated;
  end if;
end $$;

create table ut360_wall.mail_events (
  id uuid primary key default gen_random_uuid(),
  note_id uuid unique references ut360_wall.notes(id),
  created_at timestamptz not null default now(),
  state text not null default 'pending' check (state in ('pending','queued','sending','sent','failed','uncertain','canceled')),
  attempted_at timestamptz,
  finished_at timestamptz,
  receipt_hash bytea,
  request_id bigint
);
alter table ut360_wall.mail_events enable row level security;
revoke all on ut360_wall.mail_events from public,anon,authenticated,service_role,ut360_wall_api;

-- Staff may replay a failed dispatch using its existing ID. MailApp deduplicates that ID.
create function ut360_wall.queue_mail(p_id uuid) returns bigint
language plpgsql security invoker set search_path='' as $$
declare
  m ut360_wall.mail_events%rowtype;
  ticket text;
  request bigint;
begin
  select * into m from ut360_wall.mail_events where id=p_id for update;
  if not found or m.state in ('sent','uncertain','canceled') or
     (m.state in ('queued','sending') and m.attempted_at > now()-interval '2 minutes') then return null; end if;
  if m.note_id is not null and not exists (
    select 1 from ut360_wall.notes where id=m.note_id and scope='live' and wall='828'
    and withdrawn_at is null and verdict is distinct from 'internal'
  ) then
    update ut360_wall.mail_events set state='canceled',finished_at=now(),receipt_hash=null where id=p_id;
    return null;
  end if;
  ticket := encode(extensions.gen_random_bytes(32),'hex');
  begin
    request := net.http_post(
      url=>'https://www.undertangoclub.com/api/pared360/aviso',
      body=>jsonb_build_object('id',p_id,'receipt',ticket),
      headers=>'{"Content-Type":"application/json"}'::jsonb,
      timeout_milliseconds=>48000);
    update ut360_wall.mail_events set state='queued',attempted_at=now(),request_id=request,
      receipt_hash=sha256(convert_to(ticket,'UTF8')) where id=p_id;
  exception when others then
    update ut360_wall.mail_events set state='failed',attempted_at=now(),receipt_hash=null where id=p_id;
  end;
  return request;
end $$;
revoke all on function ut360_wall.queue_mail(uuid) from public,anon,authenticated,service_role,ut360_wall_api;

create function ut360_wall.new_mail() returns trigger
language plpgsql security definer set search_path='' as $$
declare event_id uuid;
begin
  insert into ut360_wall.mail_events(note_id,created_at) values(new.id,new.created_at) returning id into event_id;
  perform ut360_wall.queue_mail(event_id);
  return null;
end $$;
revoke all on function ut360_wall.new_mail() from public,anon,authenticated,service_role,ut360_wall_api;
create trigger wall828_mail after insert on ut360_wall.notes for each row
  when (new.scope='live' and new.wall='828' and new.withdrawn_at is null and new.verdict is distinct from 'internal')
  execute function ut360_wall.new_mail();

-- A server capability and the per-event receipt are both required. No visitor content leaves the database.
create function public.ut360_wall_mail_v1(p_id uuid,p_receipt text,p_op text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare m ut360_wall.mail_events%rowtype;
begin
  if ut360_wall.scope() is distinct from 'live' then raise insufficient_privilege; end if;
  if p_receipt is null or p_receipt !~ '^[0-9a-f]{64}$' then return '{"state":"skip"}'; end if;
  select * into m from ut360_wall.mail_events where id=p_id
    and receipt_hash=sha256(convert_to(p_receipt,'UTF8')) for update;
  if not found then return '{"state":"skip"}'; end if;
  if p_op='claim' and m.state='queued' then
    if m.note_id is not null and not exists (
      select 1 from ut360_wall.notes where id=m.note_id and scope='live' and wall='828'
      and withdrawn_at is null and verdict is distinct from 'internal'
    ) then
      update ut360_wall.mail_events set state='canceled',finished_at=now(),receipt_hash=null where id=p_id;
      return '{"state":"skip"}';
    end if;
    update ut360_wall.mail_events set state='sending' where id=p_id;
    return jsonb_build_object('state','claimed','check',m.note_id is null,'created_at',m.created_at);
  end if;
  if m.state='sending' and p_op in ('sent','failed','uncertain') then
    update ut360_wall.mail_events set state=p_op,finished_at=now(),receipt_hash=null where id=p_id;
    return jsonb_build_object('state',p_op);
  end if;
  return '{"state":"skip"}';
end $$;
revoke all on function public.ut360_wall_mail_v1(uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function public.ut360_wall_mail_v1(uuid,text,text) to anon;
