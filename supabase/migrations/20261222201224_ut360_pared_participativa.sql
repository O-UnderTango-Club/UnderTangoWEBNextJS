-- Separate capabilities for staging and live. Only their SHA-256 digests live here.
create schema ut360_wall;
revoke all on schema ut360_wall from public, anon, authenticated, service_role;
create role ut360_wall_api nologin;
grant ut360_wall_api to postgres;
grant usage on schema ut360_wall to anon, ut360_wall_api;

create table ut360_wall.keys (
  scope text primary key check (scope in ('staging', 'live')),
  digest bytea not null unique check (octet_length(digest) = 32)
);
create table ut360_wall.notes (
  id uuid primary key default gen_random_uuid(),
  scope text not null references ut360_wall.keys(scope),
  wall text not null check (wall = '828'),
  request_id uuid not null,
  rate_tag text not null check (rate_tag ~ '^[a-f0-9]{64}$'),
  body text not null check (length(body) between 2 and 140),
  alias text not null check (length(alias) <= 24),
  created_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  verdict text check (verdict in ('visitor','internal')),
  reviewed_at timestamptz,
  unique (scope,request_id),
  unique (scope,id)
);
create unique index ut360_wall_one_visible on ut360_wall.notes(scope,wall) where withdrawn_at is null;
create index ut360_wall_rate on ut360_wall.notes(scope,rate_tag,created_at);
create table ut360_wall.reports (
  scope text not null,
  note_id uuid primary key,
  reported_at timestamptz not null default now(),
  foreign key (scope,note_id) references ut360_wall.notes(scope,id)
);
alter table ut360_wall.keys enable row level security;
alter table ut360_wall.notes enable row level security;
alter table ut360_wall.reports enable row level security;
revoke all on all tables in schema ut360_wall from public, anon, authenticated, service_role;

create function ut360_wall.scope() returns text
language sql stable security definer set search_path='' as $$
  select scope from ut360_wall.keys
  where digest = pg_catalog.sha256(convert_to(current_setting('request.headers',true)::jsonb ->> 'x-wall-capability','UTF8'))
$$;

-- The approved exhibition in Moda is attached to 82 and displayed at 821.
-- A new placement in this room suspends the pilot until the new layout is reviewed.
create function ut360_wall.catalog_allows() returns boolean
language sql stable security definer set search_path='' as $$
  select count(*) = 1 and coalesce(bool_and(p->>'address' = '82' and p->>'slug' = 'obra-59'),false)
  from jsonb_array_elements(public.ut_map_selection_v1()) p where p->>'address' like '82%'
$$;
revoke all on function ut360_wall.scope(), ut360_wall.catalog_allows() from public, anon, authenticated, service_role;
grant execute on function ut360_wall.scope(), ut360_wall.catalog_allows() to ut360_wall_api;

create policy wall_read_for_scope on ut360_wall.notes for select to ut360_wall_api
  using (scope = (select ut360_wall.scope()));
create policy wall_insert_for_scope on ut360_wall.notes for insert to ut360_wall_api
  with check (scope = (select ut360_wall.scope()) and wall = '828' and (select ut360_wall.catalog_allows()));
create policy wall_report_for_scope on ut360_wall.reports for insert to ut360_wall_api
  with check (scope = (select ut360_wall.scope()));
grant select on ut360_wall.notes to ut360_wall_api;
grant insert (scope,wall,request_id,rate_tag,body,alias) on ut360_wall.notes to ut360_wall_api;
grant insert (scope,note_id) on ut360_wall.reports to ut360_wall_api;

create function ut360_wall.visit(p_scope text,p_wall text,p_op text,p_ref uuid,p_rate text,p_body text,p_alias text,p_consent boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare n ut360_wall.notes%rowtype;
begin
  if ut360_wall.scope() is distinct from p_scope or p_scope is null then
    raise insufficient_privilege;
  end if;
  if p_wall is distinct from '828' or not ut360_wall.catalog_allows() then return '{"error":"closed"}'; end if;
  if p_op = 'write' then
    if p_ref is null or p_consent is not true or p_rate is null or p_rate !~ '^[a-f0-9]{64}$'
       or p_body is null or length(trim(p_body)) not between 2 and 140 or p_alias is null or length(p_alias)>24
       or (p_body || ' ' || p_alias) ~* '[<>@[:cntrl:]]|https?:|www[.]|([0-9][ .()+-]*){7}'
    then return '{"error":"invalid"}'; end if;
    -- Serialize occupancy, retries and rate checks for this single pilot wall.
    perform pg_advisory_xact_lock(828, case when p_scope='live' then 1 else 0 end);
    select * into n from ut360_wall.notes where scope=p_scope and request_id=p_ref;
    if found then
      if n.withdrawn_at is not null or n.body<>p_body or n.alias<>p_alias then return '{"error":"changed"}'; end if;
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
grant create on schema ut360_wall to ut360_wall_api;
alter function ut360_wall.visit(text,text,text,uuid,text,text,text,boolean) owner to ut360_wall_api;
revoke create on schema ut360_wall from ut360_wall_api;
revoke all on function ut360_wall.visit(text,text,text,uuid,text,text,text,boolean) from public,anon,authenticated,service_role;
grant execute on function ut360_wall.visit(text,text,text,uuid,text,text,text,boolean) to anon;

create function public.ut360_wall_v1(p_scope text,p_wall text,p_op text,p_ref uuid default null,p_rate text default null,
  p_body text default null,p_alias text default null,p_consent boolean default false)
returns jsonb language sql security invoker set search_path='' as $$
  select ut360_wall.visit(p_scope,p_wall,p_op,p_ref,p_rate,p_body,p_alias,p_consent)
$$;
revoke all on function public.ut360_wall_v1(text,text,text,uuid,text,text,text,boolean) from public,anon,authenticated,service_role;
grant execute on function public.ut360_wall_v1(text,text,text,uuid,text,text,text,boolean) to anon;

-- Staff review in SQL Editor only. The visitor role has no UPDATE or DELETE.
-- A live row alone is only a candidate. Staging can never become the signal.
create view ut360_wall.review with (security_invoker=true) as
  select n.id,n.scope,n.wall,n.created_at,n.withdrawn_at,n.verdict,n.reviewed_at,r.reported_at
  from ut360_wall.notes n left join ut360_wall.reports r on r.note_id=n.id;
revoke all on ut360_wall.review from public,anon,authenticated,service_role,ut360_wall_api;
