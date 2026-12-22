create table operativo.ut360_visits(
 id uuid primary key, entered_at timestamptz not null default clock_timestamp(), last_seen timestamptz not null default clock_timestamp(),
 entry text not null, room text not null, context jsonb not null, notice_id uuid, active_seconds integer not null default 0
);
create index ut360_visits_recent on operativo.ut360_visits(entered_at desc);
create table operativo.ut360_events(
 visit_id uuid references operativo.ut360_visits on delete cascade, seq integer, elapsed_ms integer not null, event text not null, primary key(visit_id,seq)
);
alter table operativo.ut360_visits enable row level security;
alter table operativo.ut360_events enable row level security;
revoke all on operativo.ut360_events,operativo.ut360_visits from public,anon,authenticated;
create function public.ut360_record(sid uuid, place text, meta jsonb, events jsonb, seconds_active integer) returns boolean
language plpgsql security definer set search_path='' as $$
declare owner_id uuid:='5a6ce3c1-f2bf-4c4f-9fd3-c2f14f0af484'; nid uuid; t timestamptz:=clock_timestamp();
begin
 insert into operativo.ut360_visits(id,entry,room,context,active_seconds) values(sid,coalesce(nullif(meta->>'entry',''),place),place,meta,seconds_active) on conflict do nothing;
 if found then
  insert into public.red_notices(title,body,target_user_id,created_by)
  values('Ø 360 · Nueva entrada',concat(to_char(t at time zone 'America/Argentina/Cordoba','DD/MM/YYYY HH24:MI:SS'),' AR · ',coalesce(nullif(meta->>'entry',''),place),' · ',meta->>'device',' · ',meta->>'country',' · ',meta->>'lang',' · Visita ',left(sid::text,8)),owner_id,owner_id) returning id into nid;
  update operativo.ut360_visits set notice_id=nid where id=sid;
 else
  update operativo.ut360_visits set room=case when seconds_active>=active_seconds then place else room end,last_seen=t,active_seconds=greatest(active_seconds,seconds_active) where id=sid;
 end if;
 insert into operativo.ut360_events(visit_id,seq,elapsed_ms,event)
 select sid,a.n,a.ms,a.label from jsonb_to_recordset(events) as a(n int,ms int,label text) on conflict do nothing;
 return true;
end $$;
create function public.ut360_recent() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(v) || jsonb_build_object('events',(select jsonb_agg(jsonb_build_array(e.elapsed_ms,e.event) order by e.seq) from (select * from operativo.ut360_events where visit_id=v.id order by seq desc limit 100) e)) order by entered_at desc),'[]'::jsonb)
 from (select id,entered_at,last_seen,entry,room,context,active_seconds from operativo.ut360_visits order by entered_at desc limit 100) v
$$;
revoke all on function public.ut360_record(uuid,text,jsonb,jsonb,integer),public.ut360_recent() from public,anon,authenticated;
grant execute on function public.ut360_record(uuid,text,jsonb,jsonb,integer),public.ut360_recent() to service_role;
