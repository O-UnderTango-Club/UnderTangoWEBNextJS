-- Habit program: isolated, server-capability-gated RPCs and no direct public table access.
begin;
create schema ut_habito;
revoke all on schema ut_habito from public, anon, authenticated, service_role;
grant usage on schema ut_habito to anon;
create table ut_habito.capabilities (
  purpose text primary key check (purpose in ('participant','operator')),
  key_hash text not null check (key_hash ~ '^[a-f0-9]{64}$')
);
create table ut_habito.enrollments (
  id uuid primary key,
  access_hash text not null unique check (access_hash ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now(),
  discipline text not null check (length(discipline) between 1 and 100),
  category text not null check (category in ('painting','writing','music','movement','study','other')),
  minutes integer not null check (minutes in (5,10,15,20,30,45,60)),
  motivation text not null default '' check (length(motivation)<=240),
  exercises boolean not null,
  timezone text not null,
  start_on date not null,
  preferred_time time,
  channel text not null check (channel in ('self','email','whatsapp')),
  contact text,
  consent_at timestamptz not null default now(),
  contact_stopped_at timestamptz,
  constraint channel_contact_ok check (case when channel='self' then contact is null and preferred_time is null else contact is not null and preferred_time is not null end)
);
create table ut_habito.rate_events (
  rate_tag text not null check(rate_tag ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now()
);
create index habit_rate_events_tag on ut_habito.rate_events(rate_tag,created_at desc);
create index habit_rate_events_created on ut_habito.rate_events(created_at desc);
create index habit_enrollments_created on ut_habito.enrollments(created_at desc);
create index habit_enrollments_active on ut_habito.enrollments(start_on) where channel <> 'self';
create table ut_habito.practices (
  enrollment_id uuid not null references ut_habito.enrollments(id) on delete cascade,
  day_index integer not null check(day_index between 1 and 7),
  recorded_at timestamptz not null default now(),
  primary key(enrollment_id,day_index)
);
create table ut_habito.deliveries (
  enrollment_id uuid not null references ut_habito.enrollments(id) on delete cascade,
  day_index integer not null check(day_index between 1 and 7),
  marked_at timestamptz not null default now(),
  primary key(enrollment_id,day_index)
);
alter table ut_habito.capabilities enable row level security;
alter table ut_habito.enrollments enable row level security;
alter table ut_habito.rate_events enable row level security;
alter table ut_habito.practices enable row level security;
alter table ut_habito.deliveries enable row level security;
revoke all on all tables in schema ut_habito from public, anon, authenticated, service_role;

create function ut_habito.allowed(purpose_arg text) returns boolean language sql stable security definer set search_path='' as $$
  select exists (select 1 from ut_habito.capabilities c where c.purpose=purpose_arg
    and c.key_hash=encode(extensions.digest(coalesce(current_setting('request.headers',true)::jsonb->>'x-habit-capability',''),'sha256'),'hex'))
$$;
revoke all on function ut_habito.allowed(text) from public, anon, authenticated, service_role;

create function ut_habito.participant(p_op text,p_ref uuid,p_access text,p_rate text,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare e ut_habito.enrollments%rowtype; d int; day_now int; completed jsonb; chan text; contact_val text; clock_val time;
begin
  if not ut_habito.allowed('participant') then raise insufficient_privilege; end if;
  if p_ref is null or p_access is null or p_access !~ '^[a-f0-9]{64}$' then return '{"error":"invalid"}'; end if;
  perform pg_advisory_xact_lock(40620,hashtext(p_ref::text));
  select * into e from ut_habito.enrollments where id=p_ref and access_hash=p_access;
  if p_op='enroll' and not found then
    if p_rate is null or p_rate !~ '^[a-f0-9]{64}$' or p_data->>'consent' is distinct from 'true'
      or length(p_data->>'discipline') not between 1 and 100 or length(coalesce(p_data->>'motivation',''))>240
      or coalesce(p_data->>'category','') not in ('painting','writing','music','movement','study','other')
      or coalesce(p_data->>'minutes','') not in ('5','10','15','20','30','45','60')
      or coalesce(p_data->>'exercises','') not in ('true','false')
      or not exists(select 1 from pg_catalog.pg_timezone_names where name=p_data->>'timezone')
      or coalesce(p_data->>'channel','') not in ('self','email','whatsapp')
      or exists(select 1 from ut_habito.enrollments where id=p_ref or access_hash=p_access)
      then return '{"error":"invalid"}'; end if;
    chan:=p_data->>'channel'; contact_val:=null; clock_val:=null;
    if chan<>'self' then
      if p_data->>'contactConsent' is distinct from 'true' or coalesce(p_data->>'time','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then return '{"error":"invalid"}'; end if;
      contact_val:=p_data->>'contact'; clock_val:=(p_data->>'time')::time;
      if contact_val is null or (chan='email' and (length(contact_val)>254 or contact_val !~ '^[^[:space:]@<>]+@[^[:space:]@<>]+[.][^[:space:]@<>]+$'))
        or (chan='whatsapp' and contact_val !~ '^\+[1-9][0-9]{7,14}$') then return '{"error":"invalid"}'; end if;
    end if;
    perform pg_advisory_xact_lock(40621,hashtext(p_rate));
    perform pg_advisory_xact_lock(40622,0);
    delete from ut_habito.rate_events where created_at<now()-interval '48 hours';
    if (select count(*) from ut_habito.rate_events where rate_tag=p_rate and created_at>now()-interval '24 hours')>=5
      or (select count(*) from ut_habito.rate_events where created_at>now()-interval '24 hours')>=200 then return '{"error":"wait"}'; end if;
    insert into ut_habito.rate_events(rate_tag) values(p_rate);
    insert into ut_habito.enrollments(id,access_hash,discipline,category,minutes,motivation,exercises,timezone,start_on,preferred_time,channel,contact)
      values(p_ref,p_access,p_data->>'discipline',p_data->>'category',(p_data->>'minutes')::int,coalesce(p_data->>'motivation',''),(p_data->>'exercises')::boolean,p_data->>'timezone',(now() at time zone (p_data->>'timezone'))::date,clock_val,chan,contact_val) returning * into e;
  elsif not found then return '{"error":"missing"}';
  end if;
  day_now:=greatest(1,least(7,(now() at time zone e.timezone)::date-e.start_on+1));
  if p_op='practice' then
    if coalesce(p_data->>'day','') !~ '^[1-7]$' or p_data->>'done' not in ('true','false') then return '{"error":"invalid"}'; end if;
    d:=(p_data->>'day')::int;
    if d>day_now then return '{"error":"invalid"}'; end if;
    if p_data->>'done'='true' then insert into ut_habito.practices(enrollment_id,day_index) values(e.id,d) on conflict do nothing;
    else delete from ut_habito.practices where enrollment_id=e.id and day_index=d; end if;
  elsif p_op='stop' then
    update ut_habito.enrollments set channel='self',contact=null,preferred_time=null,contact_stopped_at=now() where id=e.id returning * into e;
  elsif p_op='remove' then
    delete from ut_habito.enrollments where id=e.id; return '{"removed":true}';
  elsif p_op not in ('enroll','read') then return '{"error":"invalid"}'; end if;
  select coalesce(jsonb_agg(day_index order by day_index),'[]'::jsonb) into completed from ut_habito.practices where enrollment_id=e.id;
  return jsonb_build_object('id',e.id,'discipline',e.discipline,'category',e.category,'minutes',e.minutes,'motivation',e.motivation,'exercises',e.exercises,'timezone',e.timezone,'start',e.start_on,'today',day_now,'expired',((now() at time zone e.timezone)::date>e.start_on+6),'channel',e.channel,'time',e.preferred_time,'done',completed);
end $$;
revoke all on function ut_habito.participant(text,uuid,text,text,jsonb) from public, anon, authenticated, service_role;
grant execute on function ut_habito.participant(text,uuid,text,text,jsonb) to anon;
create function public.ut_habito_participant_v1(p_op text,p_ref uuid,p_access text,p_rate text default null,p_data jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path='' as $$ select ut_habito.participant(p_op,p_ref,p_access,p_rate,p_data) $$;
revoke all on function public.ut_habito_participant_v1(text,uuid,text,text,jsonb) from public, anon, authenticated, service_role;
grant execute on function public.ut_habito_participant_v1(text,uuid,text,text,jsonb) to anon;

create function ut_habito.operator(p_op text,p_ref uuid,p_day integer) returns jsonb
language plpgsql security definer set search_path='' as $$
declare rows jsonb; e ut_habito.enrollments%rowtype; today int;
begin
  if not ut_habito.allowed('operator') then raise insufficient_privilege; end if;
  if p_op='sent' then
    perform pg_advisory_xact_lock(40620,hashtext(p_ref::text));
    select * into e from ut_habito.enrollments where id=p_ref and channel<>'self';
    if not found then return '{"error":"missing"}'; end if;
    today:=(now() at time zone e.timezone)::date-e.start_on+1;
    if p_day is null or p_day<>today or today not between 1 and 7 then return '{"error":"invalid"}'; end if;
    insert into ut_habito.deliveries(enrollment_id,day_index) values(p_ref,p_day) on conflict do nothing;
  elsif p_op='stop' then
    perform pg_advisory_xact_lock(40620,hashtext(p_ref::text));
    update ut_habito.enrollments set channel='self',contact=null,preferred_time=null,contact_stopped_at=now() where id=p_ref and channel<>'self';
    if not found then return '{"error":"missing"}'; end if;
  elsif p_op is distinct from 'read' then return '{"error":"invalid"}'; end if;
  with current_day as (select e.id,e.discipline,e.category,e.minutes,e.motivation,e.exercises,e.channel,e.contact,e.preferred_time,e.timezone,e.created_at,
      ((now() at time zone e.timezone)::date-e.start_on+1) as day_index,
      ((now() at time zone e.timezone)::date+e.preferred_time) at time zone e.timezone as due_at
      from ut_habito.enrollments e where e.channel<>'self' and e.start_on>=current_date-8),
    filtered as (select c.*, d.marked_at, p.recorded_at from current_day c
      left join ut_habito.deliveries d on d.enrollment_id=c.id and d.day_index=c.day_index
      left join ut_habito.practices p on p.enrollment_id=c.id and p.day_index=c.day_index
      where c.day_index between 1 and 7 order by c.due_at,c.created_at limit 600)
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'discipline',discipline,'category',category,'minutes',minutes,'motivation',motivation,'exercises',exercises,'channel',channel,'contact',contact,'day',day_index,'time',preferred_time,'timezone',timezone,'dueAt',due_at,'createdAt',created_at,'state',case when marked_at is not null then 'sent' when recorded_at is not null then 'practiced' when due_at<=now() then 'pending' else 'upcoming' end) order by due_at,created_at),'[]'::jsonb) into rows from filtered;
  return jsonb_build_object('rows',rows,'serverTime',now(),'new24h',(select count(*) from ut_habito.enrollments where created_at>=now()-interval '24 hours'));
end $$;
revoke all on function ut_habito.operator(text,uuid,integer) from public, anon, authenticated, service_role;
grant execute on function ut_habito.operator(text,uuid,integer) to anon;
create function public.ut_habito_operator_v1(p_op text,p_ref uuid default null,p_day integer default null)
returns jsonb language sql security invoker set search_path='' as $$ select ut_habito.operator(p_op,p_ref,p_day) $$;
revoke all on function public.ut_habito_operator_v1(text,uuid,integer) from public, anon, authenticated, service_role;
grant execute on function public.ut_habito_operator_v1(text,uuid,integer) to anon;
commit;
