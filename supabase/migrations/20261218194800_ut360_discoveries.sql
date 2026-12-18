-- Collectibles only. No balance, transfer, receipt or monetary conversion.
create table public.ut360_discoveries (
  user_id uuid not null references auth.users(id) on delete cascade,
  discovery text not null check (discovery in ('777','mota')),
  earned_at timestamptz not null default now(),
  primary key (user_id, discovery)
);
alter table public.ut360_discoveries enable row level security;
revoke all on public.ut360_discoveries from public, anon, authenticated, service_role;
grant select, insert on public.ut360_discoveries to service_role;
comment on table public.ut360_discoveries is 'Ø 360 · Una Under Tango Coin de juego por persona y hallazgo. Sin valor de canje.';
