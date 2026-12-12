-- Solo señalización cifrada de la cámara de cabina. Sin imágenes ni audio.
create table multiversos_votos.enlaces_camara (
  sala uuid primary key,
  operador text not null check (operador ~ '^[a-f0-9]{64}$'),
  invitado text not null check (invitado ~ '^[a-f0-9]{64}$'),
  oferta text not null check (length(oferta) between 48 and 32000),
  respuesta text check (length(respuesta) between 48 and 32000),
  vence timestamptz not null default (now() + interval '3 minutes')
);
alter table multiversos_votos.enlaces_camara enable row level security;
revoke all on multiversos_votos.enlaces_camara from public, anon, authenticated;
grant usage on schema multiversos_votos to service_role;
grant select,insert,update,delete on multiversos_votos.enlaces_camara to service_role;

create function public.ut_860_enlace_camara(accion text, id_sala uuid, clave text, visitante text, datos text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  paquete text;
begin
  if accion = 'create' then
    delete from multiversos_votos.enlaces_camara where vence <= now();
    if (select count(*) from multiversos_votos.enlaces_camara) >= 100 then
      return jsonb_build_object('error','full');
    end if;
    insert into multiversos_votos.enlaces_camara(sala,operador,invitado,oferta)
      values (id_sala,clave,visitante,datos) on conflict do nothing;
  elsif accion = 'offer' then
    select oferta into paquete from multiversos_votos.enlaces_camara
      where sala=id_sala and invitado=clave and vence>now() and respuesta is null;
  elsif accion = 'answer' then
    update multiversos_votos.enlaces_camara set respuesta=datos
      where sala=id_sala and invitado=clave and vence>now() and respuesta is null;
  elsif accion = 'status' then
    select respuesta into paquete from multiversos_votos.enlaces_camara
      where sala=id_sala and operador=clave and vence>now();
  elsif accion = 'close' then
    delete from multiversos_votos.enlaces_camara where sala=id_sala and operador=clave;
  else
    return jsonb_build_object('error','invalid');
  end if;
  if not found then return jsonb_build_object('error','expired'); end if;
  return jsonb_build_object('packet',paquete);
end $$;
revoke all on function public.ut_860_enlace_camara(text,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.ut_860_enlace_camara(text,uuid,text,text,text) to service_role;
