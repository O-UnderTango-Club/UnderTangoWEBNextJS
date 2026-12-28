create table if not exists public.ut_membership_requests (
 id uuid primary key,
 name text not null check (char_length(name) between 2 and 100),
 contact text check (contact is null or char_length(contact) between 1 and 200),
 location text check (location is null or char_length(location) <= 120),
 discipline text check (discipline is null or char_length(discipline) <= 300),
 language text not null check (language in ('es','en','pt')),
 consent boolean not null check (consent),
 status text not null default 'pending' check (status in ('pending','accepted','declined')),
 created_at timestamptz not null default now()
);
alter table public.ut_membership_requests enable row level security;
revoke all on public.ut_membership_requests from public, anon, authenticated;
grant select, insert, update on public.ut_membership_requests to service_role;
comment on table public.ut_membership_requests is 'Solicitudes voluntarias de ingreso a la red UnderTango. No otorgan acceso privado ni constituyen pagos; revisión por coordinación.';
