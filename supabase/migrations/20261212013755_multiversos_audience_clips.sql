-- UnderTango Analytics. Only the show server can access frames.
create table multiversos_votos.ventanas_camara (
  sesion uuid primary key references multiversos_votos.sesiones(id) on delete cascade,
  hasta timestamptz not null
);

create table multiversos_votos.clips_publico (
  id uuid primary key default gen_random_uuid(),
  sesion uuid not null references multiversos_votos.ventanas_camara(sesion) on delete cascade,
  navegador text not null check (navegador ~ '^[a-f0-9]{64}$'),
  cuadros jsonb not null check (jsonb_typeof(cuadros) = 'array' and jsonb_array_length(cuadros) = 30),
  vence timestamptz not null,
  unique(sesion,navegador)
);

create index clips_publico_vencimiento on multiversos_votos.clips_publico(vence);
create index ventanas_camara_vencimiento on multiversos_votos.ventanas_camara(hasta);
alter table multiversos_votos.ventanas_camara enable row level security;
alter table multiversos_votos.clips_publico enable row level security;
revoke all on table multiversos_votos.ventanas_camara,multiversos_votos.clips_publico from public,anon,authenticated;
grant select,insert,update,delete on table multiversos_votos.ventanas_camara to service_role;
grant select,insert,delete on table multiversos_votos.clips_publico to service_role;

create function public.ut_860_clips(
  p_action text, p_session uuid, p_reader text, p_host text, p_clip uuid, p_frames jsonb
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  anfitrion text;
  fin_funcion timestamptz;
  ahora timestamptz;
  pendiente uuid;
  imagenes jsonb;
begin
  if p_session is null or p_action is null or p_action not in ('status','submit','open','read','discard','close') then
    raise sqlstate 'PT400' using message = 'Solicitud inválida';
  end if;
  select conductor,vence into anfitrion,fin_funcion from multiversos_votos.sesiones where id=p_session;
  if anfitrion is null or fin_funcion <= clock_timestamp() then
    raise sqlstate 'PT404' using message = 'Función ausente';
  end if;
  if p_action in ('status','submit') then
    if p_reader is null or p_reader !~ '^[a-f0-9]{64}$' then
      raise sqlstate 'PT400' using message = 'Navegador inválido';
    end if;
  elsif anfitrion is distinct from p_host then
    raise sqlstate 'PT403' using message = 'Cabina requerida';
  end if;

  if p_action = 'status' then
    return jsonb_build_object('open',exists (
      select 1 from multiversos_votos.ventanas_camara where sesion=p_session and hasta>clock_timestamp()
    ));
  end if;

  -- Serialize intake and queue changes for each performance. Expired windows
  -- become inaccessible immediately and are removed on the next host renewal.
  perform pg_advisory_xact_lock(hashtextextended('860-clips:' || p_session::text,0));
  ahora := clock_timestamp();
  if p_action = 'close' then
    delete from multiversos_votos.ventanas_camara where sesion=p_session;
    return jsonb_build_object('open',false);
  elsif p_action = 'open' then
    delete from multiversos_votos.ventanas_camara where hasta<=ahora;
    insert into multiversos_votos.ventanas_camara(sesion,hasta)
      values(p_session,least(fin_funcion,ahora + interval '35 seconds'))
      on conflict(sesion) do update set hasta=excluded.hasta;
    delete from multiversos_votos.clips_publico where vence<=ahora;
    return jsonb_build_object('open',true,'queue',(
      select coalesce(jsonb_agg(id order by vence,id),'[]'::jsonb)
      from multiversos_votos.clips_publico where sesion=p_session
    ));
  end if;

  if not exists (select 1 from multiversos_votos.ventanas_camara where sesion=p_session and hasta>ahora) then
    raise sqlstate 'PT409' using message = 'Envío cerrado';
  end if;
  if p_action = 'submit' then
    if jsonb_typeof(p_frames) is distinct from 'array' then
      raise sqlstate 'PT400' using message = 'Toma inválida';
    end if;
    if jsonb_array_length(p_frames) <> 30 or pg_column_size(p_frames) > 800000 then
      raise sqlstate 'PT400' using message = 'Toma inválida';
    end if;
    select id into pendiente from multiversos_votos.clips_publico
      where sesion=p_session and navegador=p_reader and vence>ahora;
    if pendiente is not null then return jsonb_build_object('accepted',true); end if;
    delete from multiversos_votos.clips_publico where sesion=p_session and vence<=ahora;
    if (select count(*) from multiversos_votos.clips_publico where sesion=p_session) >= 8 then
      raise sqlstate 'PT429' using message = 'Cola llena';
    end if;
    insert into multiversos_votos.clips_publico(sesion,navegador,cuadros,vence)
      values(p_session,p_reader,p_frames,least(fin_funcion,ahora + interval '2 minutes'));
    return jsonb_build_object('accepted',true);
  elsif p_action = 'read' then
    select cuadros into imagenes from multiversos_votos.clips_publico
      where sesion=p_session and id=p_clip and vence>ahora;
    if imagenes is null then raise sqlstate 'PT404' using message = 'Clip ausente'; end if;
    return jsonb_build_object('id',p_clip,'frames',imagenes);
  end if;

  delete from multiversos_votos.clips_publico where sesion=p_session and id=p_clip;
  return jsonb_build_object('discarded',true);
end
$$;

revoke all on function public.ut_860_clips(text,uuid,text,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.ut_860_clips(text,uuid,text,text,uuid,jsonb) to service_role;
notify pgrst, 'reload schema';
