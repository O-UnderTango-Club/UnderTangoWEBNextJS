create table public.ut2027_plans (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 plan jsonb not null check (jsonb_typeof(plan)='object' and octet_length(plan::text)<16384)
);
create index ut2027_plans_by_user on public.ut2027_plans(user_id,created_at desc);
alter table public.ut2027_plans enable row level security;
revoke all on public.ut2027_plans from public, anon, authenticated, service_role;
grant select,insert,delete on public.ut2027_plans to service_role;
