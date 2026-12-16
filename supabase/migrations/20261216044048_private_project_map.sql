create schema project_map;
revoke all on schema project_map from public, anon, authenticated;
grant usage on schema project_map to service_role;

create table project_map.project_locations (
 project_id text primary key references operativo.projects(id) on delete cascade,
 address text check (address ~ '^[0-8]{2,3}$'),
 bridge text check (bridge ~ '^[0-8]{2}$'),
 confirmed boolean not null default false,
 note text not null default '' check(length(note)<=500),
 resources jsonb not null default '[]'::jsonb check(jsonb_typeof(resources)='array'),
 revision integer not null default 1 check(revision>0),
 check (bridge is null or (address is not null and left(address,2)<>bridge))
);
alter table project_map.project_locations enable row level security;
revoke all on project_map.project_locations from public, anon, authenticated;
grant select,insert,update(address,bridge,confirmed,revision) on project_map.project_locations to service_role;
create trigger project_locations_history after insert or update or delete on project_map.project_locations for each row execute function operativo.audit_change();

create function public.ut_project_map_read_v1() returns jsonb
language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(x) order by x.project_id),'[]'::jsonb) from project_map.project_locations x;
$$;
create function public.ut_project_map_place_v1(p_id text,p_address text,p_bridge text,p_revision integer,p_actor text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare placed project_map.project_locations;
begin
 if p_id is null or length(p_id) not between 1 and 80 or p_revision is null or p_revision < 0 or nullif(btrim(p_actor),'') is null or length(p_actor)>320 then
  raise exception using errcode='22023',message='Invalid map input';
 end if;
 perform set_config('undertango.actor',p_actor,true);
 if p_revision=0 then
  insert into project_map.project_locations(project_id,address,bridge,confirmed)
   values(p_id,p_address,p_bridge,p_address is not null) on conflict do nothing returning * into placed;
 else
  update project_map.project_locations set address=p_address, bridge=p_bridge, confirmed=p_address is not null,revision=revision+1
   where project_id=p_id and revision=p_revision returning * into placed;
 end if;
 if placed.project_id is null then raise exception using errcode='PT409',message='Map entry changed'; end if;
 return to_jsonb(placed);
end;
$$;
revoke all on function public.ut_project_map_read_v1() from public,anon,authenticated;
revoke all on function public.ut_project_map_place_v1(text,text,text,integer,text) from public,anon,authenticated;
grant execute on function public.ut_project_map_read_v1() to service_role;
grant execute on function public.ut_project_map_place_v1(text,text,text,integer,text) to service_role;