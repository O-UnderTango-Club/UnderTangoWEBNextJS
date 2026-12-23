-- Public participation in the December bailongo. The private ticket and its number remain authoritative.
alter table ut360_invitacion.event add column lists_active boolean not null default false;

create function ut360_invitacion.lists_enabled(p_scope text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select from ut360_invitacion.event where scope=p_scope and pared='8146'
    and lists_active and active and closes_at>now())
$$;

create function ut360_invitacion.list_walls(p_scope text) returns text[]
language plpgsql stable security definer set search_path='' as $$
begin
  if p_scope is null or p_scope is distinct from ut360_wall.scope() then raise insufficient_privilege; end if;
  if not ut360_invitacion.lists_enabled(p_scope) then return '{}'; end if;
  return array(select w from unnest(array['8141','8144','8147']) w
    where w=any(ut360_wall.catalog_walls('814')) and not exists
    (select from ut360_wall.notes n where n.scope=p_scope and n.wall=w and n.withdrawn_at is null));
end $$;

create function ut360_invitacion.set_lists(p_scope text,p_active boolean) returns void
language plpgsql security invoker set search_path='' as $$
declare w text;
begin
  if p_scope is null or p_scope not in ('live','staging') or p_active is null then raise exception 'invalid'; end if;
  foreach w in array array['8141','8144','8146','8147'] loop
    perform pg_advisory_xact_lock(3602,hashtext(p_scope||w));
    if p_active and (not (w=any(ut360_wall.catalog_walls('814'))) or exists
      (select from ut360_wall.notes where scope=p_scope and wall=w and withdrawn_at is null)) then
      raise exception 'This event wall is occupied';
    end if;
  end loop;
  if p_active and not ut360_invitacion.enabled(p_scope,'8146') then raise exception 'The event is closed'; end if;
  update ut360_invitacion.event set lists_active=p_active where scope=p_scope and pared='8146';
end $$;

create or replace function ut360_wall.free_walls(p_room text) returns text[]
language plpgsql stable security definer set search_path='' as $$
declare walls text[]:=ut360_wall.catalog_walls(p_room); s text:=coalesce(ut360_wall.scope(),'live');
  target text:=case p_room when '814' then '8146' when '83' then '833' end;
begin
  if target is not null and ut360_invitacion.enabled(s,target) then walls:=array_remove(walls,target); end if;
  if p_room='814' and ut360_invitacion.lists_enabled(s) then
    return array_remove(array_remove(array_remove(walls,'8141'),'8144'),'8147');
  end if;
  return walls;
end $$;

create function ut360_invitacion.guard_list_wall() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  perform pg_advisory_xact_lock(3602,hashtext(new.scope||new.wall));
  if ut360_invitacion.lists_enabled(new.scope) then raise exception 'The wall is reserved'; end if;
  return new;
end $$;
create trigger bailongo_reserved before insert on ut360_wall.notes for each row
  when (new.wall in ('8141','8144','8147')) execute function ut360_invitacion.guard_list_wall();

-- Each public use records a separate, versioned consent. Anonymous texts use an independent shuffle key.
create table ut360_invitacion.board_posts (
  event_code text not null default 'milonga-2026-12-27' check(event_code='milonga-2026-12-27'),
  scope text not null check(scope in ('live','staging')),
  kind text not null check(kind in ('attendance','message','song')),
  ref uuid not null,
  source_wall text not null,
  ticket integer,
  name text,
  body text,
  consent_version smallint not null check(consent_version=1),
  show_name boolean not null default false,
  post_message boolean not null default false,
  created_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  rate_tag text not null check(rate_tag ~ '^[a-f0-9]{64}$'),
  shuffle uuid not null default gen_random_uuid(),
  primary key(scope,kind,ref),
  unique(scope,ticket),
  check(kind='attendance' or (not show_name and not post_message)),
  check (
    (kind='attendance' and source_wall in ('8141','8146') and ticket is not null and ticket>0 and name is null and body is null) or
    (kind='message' and source_wall in ('8144','8146') and ticket is null and name is null and body is not null and length(trim(body)) between 1 and 240) or
    (kind='song' and source_wall='8147' and ticket is null and name is not null and length(trim(name)) between 1 and 70 and body is not null and length(trim(body)) between 1 and 100)
  )
);
create index bailongo_public_rate on ut360_invitacion.board_posts(scope,kind,rate_tag,created_at);
create index bailongo_mural_order on ut360_invitacion.board_posts(scope,shuffle) where kind='message' and withdrawn_at is null;
alter table ut360_invitacion.board_posts enable row level security;
revoke all on ut360_invitacion.board_posts from public,anon,authenticated,service_role;
grant select,insert on ut360_invitacion.board_posts to ut360_invitacion_api;
create policy scoped_board_read on ut360_invitacion.board_posts for select to ut360_invitacion_api using (scope=(select ut360_wall.scope()));
create policy scoped_board_insert on ut360_invitacion.board_posts for insert to ut360_invitacion_api with check (scope=(select ut360_wall.scope()));

create function ut360_invitacion.board(p_scope text,p_wall text,p_op text,p_ref uuid,p_rate text,p_name text,p_body text,p_song text,p_version int,p_offset int,p_list_name boolean,p_post_message boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare rows_json jsonb; kind_key text; prior ut360_invitacion.board_posts%rowtype;
  entry ut360_invitacion.entries%rowtype; result jsonb;
begin
  if p_scope is null or p_scope is distinct from ut360_wall.scope() then raise insufficient_privilege; end if;
  if p_wall is null or p_wall not in ('8141','8144','8146','8147') then return '{"error":"closed"}'; end if;
  if p_op='read' then
    if not p_wall=any(ut360_invitacion.list_walls(p_scope)) then return '{"error":"closed"}'; end if;
    if p_offset is null or p_offset<0 then return '{"error":"invalid"}'; end if;
    if p_wall='8141' then
      select coalesce(jsonb_agg(jsonb_build_object('position',public_position,'name',nombre) order by public_position),'[]') into rows_json from
        (select row_number() over(order by b.shuffle) as public_position,e.nombre
           from ut360_invitacion.board_posts b join ut360_invitacion.entries e
             on e.scope=b.scope and e.pared='8146' and e.numero=b.ticket and e.request_id=b.ref
          where b.scope=p_scope and b.kind='attendance' and b.show_name and b.withdrawn_at is null
          order by b.shuffle limit 51 offset p_offset) page;
    elsif p_wall='8144' then
      select coalesce(jsonb_agg(body order by shuffle),'[]') into rows_json from
        (select b.body,b.shuffle from ut360_invitacion.board_posts b where scope=p_scope and kind='message'
          and withdrawn_at is null order by shuffle limit 51 offset p_offset) page;
    else
      select coalesce(jsonb_agg(jsonb_build_object('name',name,'song',body) order by created_at,shuffle),'[]') into rows_json from
        (select b.name,b.body,b.created_at,b.shuffle from ut360_invitacion.board_posts b where scope=p_scope and kind='song'
          and withdrawn_at is null order by created_at,shuffle limit 51 offset p_offset) page;
    end if;
    return jsonb_build_object('rows',rows_json-50,'more',jsonb_array_length(rows_json)>50);
  end if;
  if p_op is distinct from 'publish' or p_version is distinct from 1 or p_ref is null or p_list_name is null or p_post_message is null
    or p_rate is null or p_rate !~ '^[a-f0-9]{64}$' or p_name is null or p_body is null or p_song is null
    or length(p_name)>70 or length(p_body)>240 or length(p_song)>100
    or concat(p_name,' ',p_body,' ',p_song) ~* '[<>@[:cntrl:]]|https?:|www[.]|([0-9][ .()+-]*){7}'
    then return '{"error":"invalid"}'; end if;
  if p_wall in ('8141','8146') then
    if trim(p_name)='' or (p_wall='8141' and (p_body<>'' or p_song<>'' or p_post_message)) then return '{"error":"invalid"}'; end if;
    perform pg_advisory_xact_lock(3602,hashtext(p_scope||'8146'));
    select * into entry from ut360_invitacion.entries where scope=p_scope and pared='8146' and request_id=p_ref;
    if found then
      if entry.nombre<>p_name or (p_wall='8146' and (entry.comentario,entry.tema) is distinct from (p_body,p_song)) then return '{"error":"changed"}'; end if;
      select * into prior from ut360_invitacion.board_posts where scope=p_scope and kind='attendance' and ref=p_ref;
      if found and prior.source_wall=p_wall and (prior.show_name,prior.post_message) is distinct from (p_list_name,p_post_message) then
        return '{"error":"changed"}';
      end if;
      -- A retry through the short form can reuse a full ticket without reading private fields into its response.
      return ut360_invitacion.register(p_scope,'8146',p_ref,p_rate,entry.nombre,entry.comentario,entry.tema,true);
    end if;
    if p_wall='8141' and not p_wall=any(ut360_invitacion.list_walls(p_scope)) then return '{"error":"closed"}'; end if;
    result:=ut360_invitacion.register(p_scope,'8146',p_ref,p_rate,p_name,p_body,p_song,true);
    if not (result ? 'number') then return result; end if;
    insert into ut360_invitacion.board_posts(scope,kind,ref,source_wall,ticket,consent_version,show_name,post_message,rate_tag)
      values(p_scope,'attendance',p_ref,p_wall,(result->>'number')::integer,p_version,p_list_name,p_post_message,p_rate);
    if p_wall='8146' and p_post_message and p_body<>'' then
      insert into ut360_invitacion.board_posts(scope,kind,ref,source_wall,body,consent_version,rate_tag)
        values(p_scope,'message',p_ref,p_wall,p_body,p_version,p_rate);
    end if;
    return result;
  end if;
  if p_list_name or p_post_message then return '{"error":"invalid"}'; end if;
  kind_key:=case p_wall when '8147' then 'song' else 'message' end;
  if (p_wall='8147' and (trim(p_name)='' or trim(p_song)='' or p_body<>'')) or
     (p_wall='8144' and (p_name<>'' or p_song<>'' or trim(p_body)='')) then return '{"error":"invalid"}'; end if;
  perform pg_advisory_xact_lock(3602,hashtext(p_scope||p_wall));
  select * into prior from ut360_invitacion.board_posts where scope=p_scope and kind=kind_key and ref=p_ref;
  if found then
    if prior.source_wall<>p_wall or (prior.name,prior.body) is distinct from
       (nullif(p_name,''),case p_wall when '8147' then p_song else p_body end) then return '{"error":"changed"}'; end if;
    return '{"saved":true}';
  end if;
  if not p_wall=any(ut360_invitacion.list_walls(p_scope)) then return '{"error":"closed"}'; end if;
  if (select count(*) from ut360_invitacion.board_posts where scope=p_scope and kind=kind_key and rate_tag=p_rate and created_at>now()-interval '1 minute')>=3
    or (select count(*) from ut360_invitacion.board_posts where scope=p_scope and kind=kind_key and rate_tag=p_rate)>=10 then return '{"error":"wait"}'; end if;
  insert into ut360_invitacion.board_posts(scope,kind,ref,source_wall,name,body,consent_version,rate_tag)
    values(p_scope,kind_key,p_ref,p_wall,nullif(p_name,''),case p_wall when '8147' then p_song else p_body end,p_version,p_rate);
  return '{"saved":true}';
end $$;
grant create on schema ut360_invitacion to ut360_invitacion_api;
alter function ut360_invitacion.board(text,text,text,uuid,text,text,text,text,int,int,boolean,boolean) owner to ut360_invitacion_api;
revoke create on schema ut360_invitacion from ut360_invitacion_api;
create function public.ut360_listas_v1(p_scope text,p_wall text,p_op text,p_ref uuid default null,p_rate text default null,
  p_name text default '',p_body text default '',p_song text default '',p_version int default null,p_offset int default 0,p_list_name boolean default false,p_post_message boolean default false)
returns jsonb language sql security invoker set search_path='' as $$
  select ut360_invitacion.board(p_scope,p_wall,p_op,p_ref,p_rate,p_name,p_body,p_song,p_version,p_offset,p_list_name,p_post_message)
$$;
revoke all on function ut360_invitacion.guard_list_wall(),ut360_invitacion.lists_enabled(text),
  ut360_invitacion.list_walls(text),ut360_invitacion.set_lists(text,boolean),
  ut360_invitacion.board(text,text,text,uuid,text,text,text,text,int,int,boolean,boolean),
  public.ut360_listas_v1(text,text,text,uuid,text,text,text,text,int,int,boolean,boolean) from public,anon,authenticated,service_role;
grant execute on function ut360_invitacion.list_walls(text),ut360_invitacion.board(text,text,text,uuid,text,text,text,text,int,int,boolean,boolean) to anon,ut360_invitacion_api;
grant execute on function public.ut360_listas_v1(text,text,text,uuid,text,text,text,text,int,int,boolean,boolean) to anon;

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
  if p_op='room' and p_wall='814' then
    result:=result || jsonb_build_object('boards',ut360_invitacion.list_walls(p_scope));
  end if;
  return result;
end $$;
