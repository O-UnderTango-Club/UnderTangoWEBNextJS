create table operativo.ut360_poetry_versions (
 revision bigint generated always as identity primary key,
 address text not null check(address='1121'),
 body jsonb not null check(jsonb_typeof(body)='array' and jsonb_array_length(body) between 1 and 60),
 published boolean not null,
 author text not null default 'pablocieslik@gmail.com',
 saved_at timestamptz not null default now()
);
alter table operativo.ut360_poetry_versions enable row level security;
revoke all on operativo.ut360_poetry_versions from public, anon, authenticated;
insert into operativo.ut360_poetry_versions(address,body,published) values('1121','["Sé verlas al revéS","¡Oh!, tú, poeta","Eva y Adán, nada y ave.","sabiduría la de la enigmática grieta dimensional\ndimensional grieta enigmática la de la sabiduría","Eva y Adán, nada y ave.","¡Oh!, tú, poeta","Sé verlas al revéS"]',true);
create function public.ut360_poetry_v1(mode text, expected bigint default null, pages jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare current_revision bigint;
begin
 if mode in ('draft','publish') then
  lock table operativo.ut360_poetry_versions in share row exclusive mode;
  select max(revision) into current_revision from operativo.ut360_poetry_versions;
  if expected is distinct from current_revision then return '{"conflict":true}'::jsonb; end if;
  insert into operativo.ut360_poetry_versions(address,body,published) values('1121',pages,mode='publish');
 end if;
 if mode='public' then
  return (select jsonb_build_object('pages',body,'revision',revision) from operativo.ut360_poetry_versions where published order by revision desc limit 1);
 end if;
 return (select jsonb_agg(r order by r.revision desc) from (select revision,body as pages,published,saved_at from operativo.ut360_poetry_versions order by revision desc limit 30) r);
end
$fn$;
revoke all on function public.ut360_poetry_v1(text,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.ut360_poetry_v1(text,bigint,jsonb) to service_role;