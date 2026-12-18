create table ut_social.targets (
  slot text primary key, label text not null, handle text unique,
  constraint valid_target check(handle ~ '^[a-z0-9_.]{1,30}$')
);
alter table ut_social.targets enable row level security;
revoke all on ut_social.targets from public,anon,authenticated;
grant select on ut_social.targets to service_role;
create function public.ut_social_targets_v1() returns jsonb language sql stable security invoker set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('slot',slot,'label',label,'handle',handle) order by slot),'[]'::jsonb) from ut_social.targets;
$$;
revoke all on function public.ut_social_targets_v1() from public,anon,authenticated;
grant execute on function public.ut_social_targets_v1() to service_role;
notify pgrst, 'reload schema';
