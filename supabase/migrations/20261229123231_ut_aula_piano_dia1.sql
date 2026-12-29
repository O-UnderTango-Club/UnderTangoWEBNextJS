alter table public.ut_aula_modulos add column piano_dia1 jsonb,
 add column piano_dia1_token_hash text;
alter table public.ut_aula_modulos add constraint piano_dia1_module_check check (
 (piano_dia1 is null and piano_dia1_token_hash is null) or (modulo='piano-sin-piano' and solicitud is not null)
), add constraint piano_dia1_hash_check check (piano_dia1_token_hash is null or piano_dia1_token_hash ~ '^[0-9a-f]{64}$'),
 add constraint piano_dia1_object_check check (piano_dia1 is null or (jsonb_typeof(piano_dia1)='object' and octet_length(piano_dia1::text)<=5500));
create unique index ut_aula_piano_dia1_token_unico on public.ut_aula_modulos(piano_dia1_token_hash) where piano_dia1_token_hash is not null;
notify pgrst,'reload schema';