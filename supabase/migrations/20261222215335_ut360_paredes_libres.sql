-- The visitor definer can write only within its scope and an eligible physical exhibit.
-- The curator's existing published catalogue is authoritative on every read and write.
create function ut360_wall.exhibit(p_wall text) returns boolean
language sql immutable strict set search_path='' as $$
  select (p_wall ~ '^[1-8]{3}$' and p_wall not in ('111','112','113','114','115','148','427','777','814')
        or p_wall ~ '^(111|112|113|114|115|148|427|777|814)[1-8]$')
    and p_wall not in ('732','877','7771','7777','7778','1481','1484','4271','116','117','861','866',
        '1121','123','1111','1116','1117','1118','1131','1132','1141','1145','1147','1151','1156')
$$;

create function ut360_wall.free_walls(p_room text) returns text[]
language plpgsql stable security definer set search_path='' as $$
declare
  counts integer[] := array_fill(0,array[8]); candidates integer[]; walls integer[];
  row record; digit integer; dest integer; groups integer := 0;
  catalog jsonb;
begin
  select array_agg(i order by i) into walls from generate_series(1,8) i
    where ut360_wall.exhibit(p_room || i);
  if walls is null then return '{}'; end if;
  candidates := walls;
  -- recorrido.arrange temporarily allocates grouped works onto 814 and moves them
  -- to the least occupied physical exhibit in 81 after distributing all groups.
  if p_room='81' then candidates := array_append(walls,4); end if;
  catalog := public.ut_map_selection_v1();
  if jsonb_typeof(catalog) is distinct from 'array' then return '{}'; end if;
  for row in
    select distinct on (p->>'slug') p->>'slug' as slug,p->>'address' as addr
    from jsonb_array_elements(catalog) with ordinality as v(p,ord)
    where coalesce(p->>'slug','') not in ('','poetry')
    order by p->>'slug',ord
  loop
    if row.addr=p_room and p_room ~ '^[1-8]{2}$' then groups := groups+1;
    elsif row.slug <> 'obra-3' and left(row.addr,-1)=p_room and row.addr ~ '[1-8]$' then
      digit := right(row.addr,1)::integer;
      if digit=any(walls) then counts[digit] := counts[digit]+1; end if;
    end if;
  end loop;
  -- All two-digit assignments have equal weight. Their order only changes which
  -- project is in a slot, never whether that slot is occupied.
  for j in 1..groups loop
    select i into dest from unnest(candidates) i order by counts[i],i limit 1;
    counts[dest] := counts[dest]+1;
  end loop;
  if p_room='81' and counts[4]>0 then
    select i into dest from unnest(walls) i order by counts[i],i limit 1;
    counts[dest] := counts[dest]+counts[4];
  end if;
  return array(select p_room||i from unnest(walls) i where counts[i]=0 order by i);
end $$;
revoke all on function ut360_wall.exhibit(text),ut360_wall.free_walls(text) from public,anon,authenticated,service_role;
grant execute on function ut360_wall.exhibit(text),ut360_wall.free_walls(text) to ut360_wall_api;

alter table ut360_wall.notes drop constraint notes_wall_check;
alter table ut360_wall.notes add constraint notes_wall_check check (ut360_wall.exhibit(wall));
alter policy wall_insert_for_scope on ut360_wall.notes with check
  (scope=(select ut360_wall.scope()) and wall=any(ut360_wall.free_walls(left(wall,-1))));
create or replace function ut360_wall.visit(p_scope text,p_wall text,p_op text,p_ref uuid,p_rate text,p_body text,p_alias text,p_consent boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare existing ut360_wall.notes%rowtype; free text[];
begin
  if ut360_wall.scope() is distinct from p_scope or p_scope is null then
    raise insufficient_privilege;
  end if;
  if p_op='room' then
    free := ut360_wall.free_walls(p_wall);
    return jsonb_build_object('walls',coalesce((
      select jsonb_object_agg(w.code,case when n.id is not null then
        jsonb_build_object('id',n.id,'body',n.body,'alias',n.alias) end)
      from unnest(free) w(code) left join ut360_wall.notes n
        on n.scope=p_scope and n.wall=w.code and n.withdrawn_at is null), '{}'::jsonb));
  end if;
  if p_wall is null or not (p_wall=any(ut360_wall.free_walls(left(p_wall,-1)))) then return '{"error":"closed"}'; end if;
  if p_op = 'write' then
    if p_ref is null or p_consent is not true or p_rate is null or p_rate !~ '^[a-f0-9]{64}$'
       or p_body is null or length(trim(p_body)) not between 2 and 140 or p_alias is null or length(p_alias)>24
       or (p_body || ' ' || p_alias) ~* '[<>@[:cntrl:]]|https?:|www[.]|([0-9][ .()+-]*){7}'
    then return '{"error":"invalid"}'; end if;
    -- Request, wall and visitor locks use separate namespaces and a fixed order.
    perform pg_advisory_xact_lock(3601,hashtext(p_scope || p_ref));
    perform pg_advisory_xact_lock(3602,hashtext(p_scope || p_wall));
    perform pg_advisory_xact_lock(3603,hashtext(p_scope || p_rate));
    select * into existing from ut360_wall.notes where scope=p_scope and request_id=p_ref;
    if found then
      if existing.withdrawn_at is not null or existing.wall<>p_wall or existing.body<>p_body or existing.alias<>p_alias or existing.rate_tag<>p_rate then return '{"error":"changed"}'; end if;
    else
      if exists (select 1 from ut360_wall.notes where scope=p_scope and wall=p_wall and withdrawn_at is null)
        then return '{"error":"occupied"}'; end if;
      if exists (select 1 from ut360_wall.notes where scope=p_scope and rate_tag=p_rate and created_at>now()-interval '1 minute')
        or (select count(*) from ut360_wall.notes where scope=p_scope and rate_tag=p_rate and created_at>now()-interval '24 hours') >= 3
        then return '{"error":"wait"}'; end if;
      insert into ut360_wall.notes(scope,wall,request_id,rate_tag,body,alias)
        values(p_scope,p_wall,p_ref,p_rate,p_body,p_alias);
    end if;
  elsif p_op = 'report' then
    insert into ut360_wall.reports(scope,note_id)
      select scope,id from ut360_wall.notes where scope=p_scope and wall=p_wall and id=p_ref and withdrawn_at is null
      on conflict do nothing;
  elsif p_op is distinct from 'read' then return '{"error":"invalid"}';
  end if;
  return jsonb_build_object('note',(select jsonb_build_object('id',id,'body',body,'alias',alias)
    from ut360_wall.notes where scope=p_scope and wall=p_wall and withdrawn_at is null));
end $$;

-- Reuse the staff SQL Editor. Expected ID prevents replacing a message that
-- arrived since the owner reviewed the wall. Both versions stay in history.
create function ut360_wall.curate(p_scope text,p_wall text,p_expected uuid,p_body text,p_alias text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare prior uuid; next_id uuid;
begin
  perform pg_advisory_xact_lock(3602,hashtext(p_scope || p_wall));
  if p_scope not in ('staging','live') or p_wall is null
    or not (p_wall=any(ut360_wall.free_walls(left(p_wall,-1)))) then raise exception 'closed'; end if;
  if p_body is null or length(trim(p_body)) not between 2 and 140 or p_alias is null or length(p_alias)>24
    or (p_body || ' ' || p_alias) ~* '[<>@[:cntrl:]]|https?:|www[.]|([0-9][ .()+-]*){7}' then raise exception 'invalid'; end if;
  select id into prior from ut360_wall.notes where scope=p_scope and wall=p_wall and withdrawn_at is null for update;
  if prior is distinct from p_expected then raise exception 'changed'; end if;
  update ut360_wall.notes set withdrawn_at=now() where id=prior;
  insert into ut360_wall.notes(scope,wall,request_id,rate_tag,body,alias,verdict,reviewed_at)
    values(p_scope,p_wall,gen_random_uuid(),repeat('0',64),trim(p_body),trim(p_alias),'internal',now()) returning id into next_id;
  return next_id;
end $$;
revoke all on function ut360_wall.curate(text,text,uuid,text,text) from public,anon,authenticated,service_role,ut360_wall_api;

drop trigger wall828_mail on ut360_wall.notes;
create trigger wall_publication_mail after insert on ut360_wall.notes for each row
  when (new.scope='live' and new.withdrawn_at is null and new.verdict is distinct from 'internal')
  execute function ut360_wall.new_mail();

create or replace function ut360_wall.lease_mail(p_id uuid,p_manual boolean default false) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare m ut360_wall.mail_events%rowtype; ticket text;
begin
  select * into m from ut360_wall.mail_events where id=p_id and (p_manual or attempts < 4)
    and (state='pending' or (state='failed' and (p_manual or attempted_at<now()-interval '30 seconds'))
      or (state in ('queued','sending') and attempted_at<now()-interval '2 minutes')) for update;
  if not found then return null; end if;
  if m.note_id is not null and not exists (
    select 1 from ut360_wall.notes where id=m.note_id and scope='live'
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
    return jsonb_build_object('state','claimed','check',m.note_id is null,'created_at',m.created_at,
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
  return result;
end $$;

drop function ut360_wall.catalog_allows();
