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
      'details',(select jsonb_build_object('nombre',e.nombre,'tema',e.tema,'comentario',e.comentario,'sala',e.pared)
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