-- Avoid a PL/pgSQL record/table-alias ambiguity in the operator queue.
begin;
create or replace function ut_habito.operator(p_op text,p_ref uuid,p_day integer) returns jsonb
language plpgsql security definer set search_path='' as $$
declare rows jsonb; enrollment_row ut_habito.enrollments%rowtype; today int;
begin
  if not ut_habito.allowed('operator') then raise insufficient_privilege; end if;
  if p_op='sent' then
    perform pg_advisory_xact_lock(40620,hashtext(p_ref::text));
    select * into enrollment_row from ut_habito.enrollments where id=p_ref and channel<>'self';
    if not found then return '{"error":"missing"}'; end if;
    today:=(now() at time zone enrollment_row.timezone)::date-enrollment_row.start_on+1;
    if p_day is null or p_day<>today or today not between 1 and 7 then return '{"error":"invalid"}'; end if;
    insert into ut_habito.deliveries(enrollment_id,day_index) values(p_ref,p_day) on conflict do nothing;
  elsif p_op='stop' then
    perform pg_advisory_xact_lock(40620,hashtext(p_ref::text));
    update ut_habito.enrollments set channel='self',contact=null,preferred_time=null,contact_stopped_at=now() where id=p_ref and channel<>'self';
    if not found then return '{"error":"missing"}'; end if;
  elsif p_op='reviewed' then
    update ut_habito.notices set state='reviewed',updated_at=now() where enrollment_id=p_ref and (state in ('pending','failed','uncertain') or (state='claimed' and updated_at<now()-interval '5 minutes'));
    if not found then return '{"error":"missing"}'; end if;
  elsif p_op is distinct from 'read' then return '{"error":"invalid"}'; end if;
  with current_day as (select e.id,e.discipline,e.category,e.minutes,e.motivation,e.exercises,e.channel,e.contact,e.preferred_time,e.timezone,e.created_at,
      ((now() at time zone e.timezone)::date-e.start_on+1) as day_index,
      ((now() at time zone e.timezone)::date+e.preferred_time) at time zone e.timezone as due_at
      from ut_habito.enrollments e where e.channel<>'self' and e.start_on>=current_date-8),
    filtered as (select c.*, d.marked_at, p.recorded_at from current_day c
      left join ut_habito.deliveries d on d.enrollment_id=c.id and d.day_index=c.day_index
      left join ut_habito.practices p on p.enrollment_id=c.id and p.day_index=c.day_index
      where c.day_index between 1 and 7 order by c.due_at,c.created_at limit 600)
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'discipline',discipline,'category',category,'minutes',minutes,'motivation',motivation,'exercises',exercises,'channel',channel,'contact',contact,'day',day_index,'time',preferred_time,'timezone',timezone,'dueAt',due_at,'createdAt',created_at,'state',case when marked_at is not null then 'sent' when recorded_at is not null then 'practiced' when due_at<=now() then 'pending' else 'upcoming' end) order by due_at,created_at),'[]'::jsonb) into rows from filtered;
  return jsonb_build_object('rows',rows,'serverTime',now(),'new24h',(select count(*) from ut_habito.enrollments where created_at>=now()-interval '24 hours'),'notices',(select coalesce(jsonb_agg(jsonb_build_object('id',n.enrollment_id,'state',n.state,'createdAt',n.created_at,'discipline',e.discipline,'channel',e.channel) order by n.created_at),'[]'::jsonb) from (select * from ut_habito.notices where state in ('pending','failed','uncertain') or (state='claimed' and updated_at<now()-interval '5 minutes') order by created_at limit 200) n join ut_habito.enrollments e on e.id=n.enrollment_id));
end $$;
commit;
