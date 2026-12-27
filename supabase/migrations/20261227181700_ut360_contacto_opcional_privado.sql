alter table ut360_invitacion.entries add column contacto text check (length(contacto) between 1 and 160 and contacto !~ '[[:cntrl:]<>]');
create function public.ut360_contacto_v1(p_scope text,p_wall text,p_ref uuid,p_rate text,p_name text,p_body text,p_song text,p_contact text,p_version integer,p_list_name boolean,p_post_message boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb; target text; previous text;
begin
 if p_scope is null or p_scope is distinct from ut360_wall.scope() then raise insufficient_privilege; end if;
 if p_wall is null or p_wall not in ('8146','8141','833') or p_contact is null or length(trim(p_contact)) not between 1 and 160 or p_contact ~ '[[:cntrl:]<>]' then return '{"error":"invalid"}'; end if;
 target:=case when p_wall='833' then '833' else '8146' end;
 perform pg_advisory_xact_lock(3602,hashtext(p_scope||target));
 select contacto into previous from ut360_invitacion.entries where scope=p_scope and pared=target and request_id=p_ref;
 if found and previous is distinct from trim(p_contact) then return '{"error":"changed"}'; end if;
 if p_wall='833' then
   result:=ut360_invitacion.register(p_scope,p_wall,p_ref,p_rate,p_name,p_body,p_song,true);
 else
   result:=ut360_invitacion.board(p_scope,p_wall,'publish',p_ref,p_rate,p_name,p_body,p_song,p_version,0,p_list_name,p_post_message);
 end if;
 if result ? 'number' and previous is null then
   update ut360_invitacion.entries set contacto=trim(p_contact) where scope=p_scope and pared=target and request_id=p_ref and numero=(result->>'number')::integer;
   if not found then raise exception 'missing entry'; end if;
 end if;
 return result;
end $$;
revoke all on function public.ut360_contacto_v1 from public,anon,authenticated,service_role;
grant execute on function public.ut360_contacto_v1 to anon;
CREATE OR REPLACE FUNCTION public.ut360_wall_mail_v1(p_id uuid, p_receipt text, p_op text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare m ut360_wall.mail_events%rowtype;
begin
  if ut360_wall.scope() is distinct from 'live' then raise insufficient_privilege; end if;
  if p_receipt is null or p_receipt !~ '^[0-9a-f]{64}$' then return '{"state":"skip"}'; end if;
  select * into m from ut360_wall.mail_events where id=p_id
    and receipt_hash=sha256(convert_to(p_receipt,'UTF8')) for update;
  if not found then return '{"state":"skip"}'; end if;
  if p_op='claim' and m.state='queued' then
    if m.note_id is not null and not exists (
      select 1 from ut360_wall.notes where id=m.note_id and scope='live'
      and withdrawn_at is null and verdict is distinct from 'internal'
    ) then
      update ut360_wall.mail_events set state='canceled',finished_at=now(),receipt_hash=null where id=p_id;
      return '{"state":"skip"}';
    end if;
    update ut360_wall.mail_events set state='sending' where id=p_id;
    return jsonb_build_object('state','claimed','check',m.note_id is null and m.entrada is null, 'event',m.event_type,'number',m.entrada,
      'details',(select jsonb_build_object('nombre',e.nombre,'tema',e.tema,'comentario',e.comentario,'sala',e.pared,'contacto',e.contacto)
        from ut360_invitacion.entries e where e.scope='live' and e.numero=m.entrada
        and e.pared=case m.event_type when 'milonga' then '8146' when 'gaia' then '833' end),'created_at',m.created_at,
      'wall',coalesce((select wall from ut360_wall.notes where id=m.note_id),'828'));
  end if;
  if m.state='sending' and p_op in ('sent','failed','uncertain') then
    update ut360_wall.mail_events set state=p_op,finished_at=now(),receipt_hash=null where id=p_id;
    return jsonb_build_object('state',p_op);
  end if;
  return '{"state":"skip"}';
end $function$
;
notify pgrst,'reload schema';