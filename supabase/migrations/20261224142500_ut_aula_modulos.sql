-- Private workshop feedback. Browser roles have no direct access.
create table public.ut_aula_modulos (
 id uuid primary key default gen_random_uuid(),
 titular text not null check (length(titular) between 35 and 70),
 modulo text not null check (modulo ~ '^[a-z-]{3,30}$'),
 devolucion text not null check (char_length(trim(devolucion)) between 1 and 1200),
 nombre text check (char_length(nombre) between 1 and 90),
 correo text check (char_length(correo) between 3 and 254),
 objetivo text check (char_length(objetivo) between 1 and 600),
 solicitud timestamptz,
 dias smallint[] not null default '{}' check (dias <@ array[1,2,3,4,5,6,7]::smallint[] and cardinality(dias)<=7),
 creado timestamptz not null default now(),
 actualizado timestamptz not null default now(),
 revision integer not null default 0,
 origen_hash text not null,
 unique(titular,modulo),
 check (num_nonnulls(nombre,correo,objetivo,solicitud) in (0,4))
);
create index ut_aula_ingreso on public.ut_aula_modulos(creado desc);
create index ut_aula_limite on public.ut_aula_modulos(origen_hash,creado);
alter table public.ut_aula_modulos enable row level security;
revoke all on public.ut_aula_modulos from public,anon,authenticated;
grant select,insert,update on public.ut_aula_modulos to service_role;
comment on table public.ut_aula_modulos is 'Devoluciones privadas, acceso promocional por módulo y seguimiento voluntario. Sin altas automáticas de contacto en 731.';
notify pgrst,'reload schema';
