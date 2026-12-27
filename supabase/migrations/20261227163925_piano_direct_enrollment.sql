-- Preserve actual reviews; a direct piano enrollment is not a review.
alter table public.ut_aula_modulos alter column devolucion drop not null;
alter table public.ut_aula_modulos add constraint ut_aula_modulos_review_or_piano_request_check
check (devolucion is not null or (modulo = 'piano-sin-piano' and solicitud is not null));