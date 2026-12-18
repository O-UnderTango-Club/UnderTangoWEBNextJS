CREATE OR REPLACE FUNCTION public.ut_central_latest_v1(p_actor text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
  select jsonb_build_object(
    'requestId', r.request_id,
    'taskId', r.intent->>'id',
    'operation', r.intent->>'centralAction'
  )
  from operativo.panel_receipts r
  where r.actor = p_actor and r.intent->>'origin' = 'central-control'
    and r.intent->>'kind' = 'task'
    and r.intent->>'centralAction' in ('finish', 'doneToday', 'weekdays', 'activation')
    and not exists (
      select 1 from operativo.panel_receipts u
      where u.actor = r.actor and u.intent->>'kind' = 'centralUndo'
        and u.intent->>'originalId' = r.request_id::text
    )
  order by r.created_at desc, r.request_id desc
  limit 1;
$function$
;
