-- Invitations in Academia and the audiovisual gallery. Archive without deleting attendees.
create schema ut360_invitacion;
revoke all on schema ut360_invitacion from public,anon,authenticated,service_role;
create role ut360_invitacion_api nologin;
grant ut360_invitacion_api to postgres;
grant usage on schema ut360_invitacion to anon,ut360_invitacion_api;
grant usage on schema ut360_wall to ut360_invitacion_api;
grant execute on function ut360_wall.scope() to ut360_invitacion_api;

create table ut360_invitacion.event (
  scope text not null check (scope in ('live','staging')),
  pared text not null check (pared in ('8146','833')),
  primary key (scope,pared),
  active boolean not null default false,
  closes_at timestamptz not null default '2026-12-28 00:00:00-03'
);
insert into ut360_invitacion.event(scope,pared) values ('live','8146'),('staging','8146'),('live','833'),('staging','833');
create table ut360_invitacion.entries (
  scope text not null,
  pared text not null,
  foreign key (scope,pared) references ut360_invitacion.event,
  numero integer not null check (numero > 0),
  request_id uuid not null,
  created_at timestamptz not null default now(),
  nombre text not null check (length(trim(nombre)) between 1 and 70),
  comentario text not null check (length(comentario)<=240),
  tema text not null check (length(tema)<=100),
  consent_version smallint not null check (consent_version=1),
  rate_tag text not null check (rate_tag ~ '^[a-f0-9]{64}$'),
  primary key (scope,pared,numero), unique (scope,pared,request_id)
);
create index milonga_rate on ut360_invitacion.entries(scope,pared,rate_tag,created_at);
alter table ut360_invitacion.entries enable row level security;
alter table ut360_invitacion.event enable row level security;
revoke all on all tables in schema ut360_invitacion from public,anon,authenticated,service_role;
grant select,insert on ut360_invitacion.entries to ut360_invitacion_api;
create policy scoped_entries on ut360_invitacion.entries for select to ut360_invitacion_api
  using (scope=(select ut360_wall.scope()));
create policy scoped_registration on ut360_invitacion.entries for insert to ut360_invitacion_api
  with check (scope=(select ut360_wall.scope()));

alter function ut360_wall.free_walls(text) rename to catalog_walls;
create function ut360_invitacion.enabled(p_scope text,p_wall text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from ut360_invitacion.event where scope=p_scope and pared=p_wall and active and now()<closes_at)
$$;
create function ut360_invitacion.visible(p_scope text,p_wall text) returns boolean
language plpgsql stable security definer set search_path='' as $$
begin
  if p_scope is distinct from ut360_wall.scope() or p_scope is null then raise insufficient_privilege; end if;
  if not ut360_invitacion.enabled(p_scope,p_wall) then return false; end if;
  return p_wall=any(ut360_wall.catalog_walls(left(p_wall,-1)))
    and not exists(select 1 from ut360_wall.notes where scope=p_scope and wall=p_wall and withdrawn_at is null);
end $$;
create function ut360_wall.free_walls(p_room text) returns text[]
language plpgsql stable security definer set search_path='' as $$
declare walls text[] := ut360_wall.catalog_walls(p_room); target text := case p_room when '814' then '8146' when '83' then '833' end;
begin
  if target is not null and ut360_invitacion.enabled(coalesce(ut360_wall.scope(),'live'),target) then
    return array_remove(walls,target);
  end if;
  return walls;
end $$;
revoke all on function ut360_wall.free_walls(text) from public,anon,authenticated,service_role;
grant execute on function ut360_wall.free_walls(text) to ut360_wall_api;
alter policy wall_insert_for_scope on ut360_wall.notes with check
  (scope=(select ut360_wall.scope()) and wall=any(ut360_wall.free_walls(left(wall,-1))));

-- Serialise the reservation with a visitor already publishing on this exact wall.
create function ut360_invitacion.set_active(p_scope text,p_wall text,p_active boolean) returns void
language plpgsql security invoker set search_path='' as $$
begin
  if p_wall is null or p_wall not in ('8146','833') or p_scope not in ('live','staging') or p_scope is null or p_active is null then raise exception 'invalid'; end if;
  perform pg_advisory_xact_lock(3602,hashtext(p_scope||p_wall));
  if p_active and (not (p_wall=any(ut360_wall.catalog_walls(left(p_wall,-1))))
    or exists(select 1 from ut360_wall.notes where scope=p_scope and wall=p_wall and withdrawn_at is null)
    or not exists(select 1 from ut360_invitacion.event where scope=p_scope and pared=p_wall and now()<closes_at))
    then raise exception 'The wall is occupied or the event has ended'; end if;
  update ut360_invitacion.event set active=p_active where scope=p_scope and pared=p_wall;
end $$;
create or replace function ut360_wall.curate(p_scope text,p_wall text,p_expected uuid,p_body text,p_alias text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare prior uuid; next_id uuid;
begin
  perform pg_advisory_xact_lock(3602,hashtext(p_scope || p_wall));
  if p_scope not in ('staging','live') or p_wall is null
    or not (p_wall=any(ut360_wall.catalog_walls(left(p_wall,-1))))
    or (p_wall in ('833','8146') and ut360_invitacion.enabled(p_scope,p_wall)) then raise exception 'closed'; end if;
  if p_body is null or length(trim(p_body)) not between 2 and 140 or p_alias is null or length(p_alias)>24
    or (p_body || ' ' || p_alias) ~* '[<>@[:cntrl:]]|https?:|www[.]|([0-9][ .()+-]*){7}' then raise exception 'invalid'; end if;
  select id into prior from ut360_wall.notes where scope=p_scope and wall=p_wall and withdrawn_at is null for update;
  if prior is distinct from p_expected then raise exception 'changed'; end if;
  update ut360_wall.notes set withdrawn_at=now() where id=prior;
  insert into ut360_wall.notes(scope,wall,request_id,rate_tag,body,alias,verdict,reviewed_at)
    values(p_scope,p_wall,gen_random_uuid(),repeat('0',64),trim(p_body),trim(p_alias),'internal',now()) returning id into next_id;
  return next_id;
end $$;
create function ut360_invitacion.guard_wall() returns trigger language plpgsql security definer set search_path='' as $$
begin
  perform pg_advisory_xact_lock(3602,hashtext(new.scope||new.wall));
  if exists(select 1 from ut360_invitacion.event where scope=new.scope and pared=new.wall and active and now()<closes_at)
    then raise exception 'The wall is reserved'; end if;
  return new;
end $$;
create trigger milonga_reserved before insert on ut360_wall.notes for each row
  when (new.wall in ('8146','833')) execute function ut360_invitacion.guard_wall();

alter table ut360_wall.mail_events add column event_type text not null default 'wall'
  check (event_type in ('wall','milonga','gaia')), add column entrada integer;
alter table ut360_wall.mail_events add check (
  (event_type='wall' and entrada is null) or (event_type in ('milonga','gaia') and note_id is null and (entrada is null or entrada>0)));
create unique index milonga_one_notice on ut360_wall.mail_events(event_type,entrada) where event_type<>'wall';
create function ut360_invitacion.queue_notice() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into ut360_wall.mail_events(event_type,entrada,created_at) values (case new.pared when '833' then 'gaia' else 'milonga' end,new.numero,new.created_at);
  return null;
end $$;
create trigger milonga_notice after insert on ut360_invitacion.entries for each row
  when (new.scope='live') execute function ut360_invitacion.queue_notice();
create function ut360_invitacion.entry_mail(p_wall text,p_ref uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare notice uuid;
begin
  if ut360_wall.scope() is distinct from 'live' then raise insufficient_privilege; end if;
  select m.id into notice from ut360_wall.mail_events m join ut360_invitacion.entries e
    on e.scope='live' and e.pared=p_wall and e.numero=m.entrada where e.request_id=p_ref
    and m.event_type=case p_wall when '833' then 'gaia' else 'milonga' end;
  return ut360_wall.lease_mail(notice);
end $$;

create function ut360_invitacion.register(p_scope text,p_wall text,p_ref uuid,p_rate text,p_nombre text,p_comentario text,p_tema text,p_consent boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare e ut360_invitacion.entries%rowtype; n integer; ticket jsonb;
begin
  if p_scope is null or p_scope is distinct from ut360_wall.scope() then raise insufficient_privilege; end if;
  if p_ref is null or p_consent is not true or p_rate is null or p_rate !~ '^[a-f0-9]{64}$'
    or p_nombre is null or length(trim(p_nombre)) not between 1 and 70
    or p_comentario is null or length(p_comentario)>240 or p_tema is null or length(p_tema)>100
    or concat(p_nombre,' ',p_comentario,' ',p_tema) ~* '[<>@[:cntrl:]]|https?:|www[.]|([0-9][ .()+-]*){7}'
    then return '{"error":"invalid"}'; end if;
  perform pg_advisory_xact_lock(3602,hashtext(p_scope||p_wall));
  select * into e from ut360_invitacion.entries where scope=p_scope and pared=p_wall and request_id=p_ref;
  if found then
    if (e.nombre,e.comentario,e.tema) is distinct from (p_nombre,p_comentario,p_tema) then return '{"error":"changed"}'; end if;
    n := e.numero;
  else
    if not ut360_invitacion.visible(p_scope,p_wall) then return '{"error":"closed"}'; end if;
    if (select count(*) from ut360_invitacion.entries where scope=p_scope and pared=p_wall and rate_tag=p_rate and created_at>now()-interval '1 minute')>=3
      or (select count(*) from ut360_invitacion.entries where scope=p_scope and pared=p_wall and rate_tag=p_rate)>=10 then return '{"error":"wait"}'; end if;
    select coalesce(max(numero),0)+1 into n from ut360_invitacion.entries where scope=p_scope and pared=p_wall;
    insert into ut360_invitacion.entries(scope,pared,numero,request_id,rate_tag,nombre,comentario,tema,consent_version)
      values(p_scope,p_wall,n,p_ref,p_rate,p_nombre,p_comentario,p_tema,1);
  end if;
  if p_scope='live' then ticket := ut360_invitacion.entry_mail(p_wall,p_ref); end if;
  return jsonb_build_object('number',n,'_mail',ticket);
end $$;
grant create on schema ut360_invitacion to ut360_invitacion_api;
alter function ut360_invitacion.register(text,text,uuid,text,text,text,text,boolean) owner to ut360_invitacion_api;
revoke create on schema ut360_invitacion from ut360_invitacion_api;
create function public.ut360_invitacion_v1(p_scope text,p_wall text,p_ref uuid,p_rate text,p_nombre text,p_comentario text,p_tema text,p_consent boolean)
returns jsonb language sql security invoker set search_path='' as $$
  select ut360_invitacion.register(p_scope,p_wall,p_ref,p_rate,p_nombre,p_comentario,p_tema,p_consent)
$$;
create view ut360_invitacion.asistentes with (security_invoker=true) as
  select pared,case pared when '833' then 'gaia' else 'milonga' end as evento,numero,created_at as fecha,nombre,comentario,tema from ut360_invitacion.entries where scope='live';
create view ut360_invitacion.milonga with (security_invoker=true) as
  select numero,fecha,nombre,comentario,tema from ut360_invitacion.asistentes where evento='milonga';
create view ut360_invitacion.gaia with (security_invoker=true) as
  select numero,fecha,nombre,comentario,tema from ut360_invitacion.asistentes where evento='gaia';
revoke all on ut360_invitacion.milonga,ut360_invitacion.gaia,ut360_invitacion.asistentes from public,anon,authenticated,service_role,ut360_invitacion_api;
revoke all on all functions in schema ut360_invitacion from public,anon,authenticated,service_role;
revoke all on function public.ut360_invitacion_v1(text,text,uuid,text,text,text,text,boolean) from public,anon,authenticated,service_role;
grant execute on function ut360_invitacion.visible(text,text) to anon,ut360_invitacion_api;
grant execute on function ut360_invitacion.entry_mail(text,uuid) to ut360_invitacion_api;
grant execute on function ut360_invitacion.register(text,text,uuid,text,text,text,text,boolean),
  public.ut360_invitacion_v1(text,text,uuid,text,text,text,text,boolean) to anon;

create or replace function public.ut360_wall_mail_v1(p_id uuid,p_receipt text,p_op text) returns jsonb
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
      select 1 from ut360_wall.notes where id=m.note_id and scope='live'
      and withdrawn_at is null and verdict is distinct from 'internal'
    ) then
      update ut360_wall.mail_events set state='canceled',finished_at=now(),receipt_hash=null where id=p_id;
      return '{"state":"skip"}';
    end if;
    update ut360_wall.mail_events set state='sending' where id=p_id;
    return jsonb_build_object('state','claimed','check',m.note_id is null and m.entrada is null, 'event',m.event_type,'number',m.entrada,'created_at',m.created_at,
      'wall',coalesce((select wall from ut360_wall.notes where id=m.note_id),'828'));
  end if;
  if m.state='sending' and p_op in ('sent','failed','uncertain') then
    update ut360_wall.mail_events set state=p_op,finished_at=now(),receipt_hash=null where id=p_id;
    return jsonb_build_object('state',p_op);
  end if;
  return '{"state":"skip"}';
end $$;
create or replace function public.ut360_wall_v1(p_scope text,p_wall text,p_op text,p_ref uuid default null,
  p_rate text default null,p_body text default null,p_alias text default null,p_consent boolean default false)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare result jsonb; ticket jsonb; note jsonb; tickets jsonb := '[]';
begin
  result := ut360_wall.visit(p_scope,p_wall,p_op,p_ref,p_rate,p_body,p_alias,p_consent);
  if p_scope='live' and p_op in ('write','read') and result->'note'->>'id' is not null then
    ticket := ut360_wall.mail_for_note((result->'note'->>'id')::uuid);
    if ticket is not null then result := result || jsonb_build_object('_mail',ticket); end if;
  end if;
  if p_scope='live' and p_op='room' then
    for note in select value from jsonb_each(result->'walls') where value->>'id' is not null loop
      ticket := ut360_wall.mail_for_note((note->>'id')::uuid);
      if ticket is not null then tickets := tickets || jsonb_build_array(ticket); end if;
    end loop;
    if tickets <> '[]' then result := result || jsonb_build_object('_tickets',tickets); end if;
  end if;
  if p_op='room' and p_wall in ('814','83') then
    result := result || jsonb_build_object('invitation',ut360_invitacion.visible(p_scope,case p_wall when '814' then '8146' else '833' end));
  end if;
  return result;
end $$;

