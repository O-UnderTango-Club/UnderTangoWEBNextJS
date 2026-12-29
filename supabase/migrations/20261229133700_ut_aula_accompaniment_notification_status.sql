alter table public.ut_aula_modulos
 add column acomp_mail_state text check (acomp_mail_state in ('pending','sending','sent','failed','uncertain','manual')),
 add column acomp_mail_attempts integer not null default 0 check (acomp_mail_attempts>=0),
 add column acomp_mail_attempted_at timestamptz,
 add column acomp_mail_sent_at timestamptz;
-- A previously missed notice was recovered manually in Gmail on 29 Dec.
update public.ut_aula_modulos set acomp_mail_state=case
 when modulo='piano-sin-piano' and solicitud='2026-12-27 19:16:40.84+00'::timestamptz then 'manual'
 else 'pending' end where solicitud is not null;
create function public.ut_aula_mark_notice() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if new.solicitud is not null then
   if tg_op='INSERT' then new.acomp_mail_state:='pending';
   elsif old.solicitud is null then new.acomp_mail_state:='pending';
   end if;
 end if;
 return new;
end; $$;
revoke execute on function public.ut_aula_mark_notice() from public,anon,authenticated;
create trigger ut_aula_mark_notice before insert or update of solicitud on public.ut_aula_modulos
for each row execute function public.ut_aula_mark_notice();
