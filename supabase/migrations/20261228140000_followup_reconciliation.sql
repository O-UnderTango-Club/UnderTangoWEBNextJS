-- Private, historical observations of external schedules. This table is a mirror, never an execution queue.
create table operativo.scheduler_inventory_snapshots (
  source text not null check (source in ('chloe','codex_other','codex_desktop_visible')),
  checked_at timestamptz not null default now(),
  item_count integer not null check (item_count between 0 and 500),
  items jsonb not null default '[]'::jsonb check (
    jsonb_typeof(items)='array' and jsonb_array_length(items)<=500 and octet_length(items::text)<=160000
  ),
  primary key (source, checked_at)
);
alter table operativo.scheduler_inventory_snapshots enable row level security;
revoke all on operativo.scheduler_inventory_snapshots from public, anon, authenticated, service_role;

create function public.ut_followup_inventory_v1() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'checkedAt',now(),
    'monitors',coalesce((select jsonb_agg(jsonb_build_object(
      'id',m.id,'name',m.monitoreo,'category',m.categoria,'status',m.estado,
      'frequency',m.frecuencia,'intervalDays',m.intervalo_dias,'suggestedDay',m.dia_sugerido,
      'nextCheck',m.proxima_revision,'lastCheck',m.ultima_revision
    ) order by m.proxima_revision nulls last,m.monitoreo) from operativo.recurring_monitors m),'[]'::jsonb),
    'external',coalesce((select jsonb_agg(jsonb_build_object(
        'source',s.source,'checked_at',s.checked_at,'item_count',s.item_count,
        'items',coalesce((select jsonb_agg(jsonb_build_object(
          'id',left(i->>'id',160),'title',left(i->>'title',240),'status',left(i->>'status',80),
          'next',left(i->>'next',80),'frequency',left(i->>'frequency',160)
        )) from jsonb_array_elements(s.items) i),'[]'::jsonb)
      ) order by s.source) from
      (select distinct on (source) source,checked_at,item_count,items
       from operativo.scheduler_inventory_snapshots order by source,checked_at desc) s),'[]'::jsonb)
  )
$$;
revoke all on function public.ut_followup_inventory_v1() from public, anon, authenticated;
grant execute on function public.ut_followup_inventory_v1() to service_role;

-- Only an observation from the desktop UI; never changes or creates an actual scheduled task.
create function public.ut_followup_desktop_observation_v1(p_count integer,p_title text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_count is null or p_count < 0 or p_count > 500 or length(coalesce(p_title,'')) > 240 then
    raise exception 'Invalid observation';
  end if;
  insert into operativo.scheduler_inventory_snapshots(source,item_count,items)
  values ('codex_desktop_visible',p_count,
    case when p_count=1 and nullif(trim(p_title),'') is not null then jsonb_build_array(jsonb_build_object('title',trim(p_title))) else '[]'::jsonb end);
end;
$$;
revoke all on function public.ut_followup_desktop_observation_v1(integer,text) from public, anon, authenticated;
grant execute on function public.ut_followup_desktop_observation_v1(integer,text) to service_role;