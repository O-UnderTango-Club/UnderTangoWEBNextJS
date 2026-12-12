-- UnderTango Analytics. Messages share the short-lived camera window.
create table multiversos_votos.mensajes_publico (
  id uuid primary key default gen_random_uuid(),
  sesion uuid not null references multiversos_votos.ventanas_camara(sesion) on delete cascade,
  navegador text not null check (navegador ~ '^[a-f0-9]{64}$'),
  texto text not null check (char_length(btrim(texto)) between 1 and 72),
  vence timestamptz not null,
  unique(sesion,navegador)
);
alter table multiversos_votos.mensajes_publico enable row level security;
revoke all on multiversos_votos.mensajes_publico from public,anon,authenticated;
grant select,insert,delete on multiversos_votos.mensajes_publico to service_role;

create function public.ut_860_mensajes(
  p_action text,p_session uuid,p_reader text,p_host text,p_clip uuid,p_text text
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  anfitrion text;
  ahora timestamptz;
begin
  if p_action is null or p_action not in ('message','messages','removeMessage') or p_session is null then
    raise sqlstate 'PT400' using message='Solicitud inválida';
  end if;
  select conductor into anfitrion from multiversos_votos.sesiones
    where id=p_session and vence>clock_timestamp();
  if anfitrion is null then raise sqlstate 'PT404' using message='Función ausente'; end if;
  if p_action='message' then
    if p_reader is null or p_reader !~ '^[a-f0-9]{64}$' or p_text is null or
       char_length(btrim(p_text)) not between 1 and 72 or p_text ~ '[[:cntrl:]]' then
      raise sqlstate 'PT400' using message='Mensaje inválido';
    end if;
  elsif p_host is distinct from anfitrion then
    raise sqlstate 'PT403' using message='Cabina requerida';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('860-clips:' || p_session::text,0));
  ahora:=clock_timestamp();
  if not exists(select 1 from multiversos_votos.ventanas_camara where sesion=p_session and hasta>ahora) then
    raise sqlstate 'PT409' using message='Envío cerrado';
  end if;
  delete from multiversos_votos.mensajes_publico where sesion=p_session and vence<=ahora;
  if p_action='message' then
    if (select count(*) from multiversos_votos.mensajes_publico where sesion=p_session)>=24 then
      raise sqlstate 'PT429' using message='Cola completa';
    end if;
    insert into multiversos_votos.mensajes_publico(sesion,navegador,texto,vence)
      values(p_session,p_reader,btrim(p_text),ahora+interval '120 seconds')
      on conflict (sesion,navegador) do nothing;
    if not found then raise sqlstate 'PT429' using message='Mensaje pendiente'; end if;
    return jsonb_build_object('received',true);
  end if;
  if p_action='removeMessage' then
    delete from multiversos_votos.mensajes_publico where sesion=p_session and id=p_clip;
    if not found then raise sqlstate 'PT404' using message='Mensaje ausente'; end if;
  end if;
  return jsonb_build_object('items',(
    select coalesce(jsonb_agg(jsonb_build_object('id',id,'text',texto) order by vence,id),'[]'::jsonb)
    from multiversos_votos.mensajes_publico where sesion=p_session
  ));
end $$;
revoke all on function public.ut_860_mensajes(text,uuid,text,text,uuid,text) from public,anon,authenticated;
grant execute on function public.ut_860_mensajes(text,uuid,text,text,uuid,text) to service_role;
notify pgrst, 'reload schema';
