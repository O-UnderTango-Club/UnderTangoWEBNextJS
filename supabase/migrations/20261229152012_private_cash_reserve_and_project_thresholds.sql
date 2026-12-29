-- Private cash availability, intentionally separate from the financial ledger.
create table if not exists operativo.cash_reserve_snapshots (
  id uuid primary key,
  amount_ars numeric(17,2) not null check (amount_ars>=0 and amount_ars<1000000000000000),
  recorded_at timestamptz not null default clock_timestamp(),
  actor text not null check (length(actor) between 1 and 320),
  finance_watermark bigint not null check (finance_watermark>=0)
);
create table if not exists operativo.project_cash_thresholds (
  project_id text primary key references operativo.projects(id) on delete restrict,
  threshold_ars numeric(17,2) not null check (threshold_ars>0 and threshold_ars<1000000000000000),
  updated_at timestamptz not null default clock_timestamp(),
  actor text not null check (length(actor) between 1 and 320)
);
alter table operativo.cash_reserve_snapshots enable row level security;
alter table operativo.project_cash_thresholds enable row level security;
revoke all on operativo.cash_reserve_snapshots,operativo.project_cash_thresholds from public,anon,authenticated,service_role;
create index if not exists ut_cash_reserve_latest_idx on operativo.cash_reserve_snapshots(recorded_at desc,id desc);
create or replace function operativo.cash_finance_watermark() returns bigint
language sql stable set search_path=pg_catalog,pg_temp as $$
 select coalesce(max(id),0) from operativo.change_audit
 where table_name in ('movements','obligations','link_obligations_movimientos')
$$;
revoke all on function operativo.cash_finance_watermark() from public,anon,authenticated,service_role;
create or replace function operativo.cash_gate_met(p_amount numeric,p_threshold numeric,p_current boolean) returns boolean
language sql immutable set search_path=pg_catalog,pg_temp as $$
 select coalesce(p_current and p_amount>=p_threshold,false)
$$;
revoke all on function operativo.cash_gate_met(numeric,numeric,boolean) from public,anon,authenticated,service_role;
-- Database callers and assistants consult the same derived, private state.
create or replace view operativo.project_cash_gate_status with(security_invoker=true) as
with current_snapshot as (
 select * from operativo.cash_reserve_snapshots order by recorded_at desc,id desc limit 1
), current_finance as (select operativo.cash_finance_watermark() watermark)
select p.id project_id,p.proyecto project_name,p.estado project_state,g.threshold_ars,
 s.amount_ars,s.recorded_at,
 case when s.id is null then 'sin_registro'
 when s.finance_watermark<>f.watermark then 'reconfirmar'
 when operativo.cash_gate_met(s.amount_ars,g.threshold_ars,true) then 'desbloqueado'
 else 'bloqueado' end gate_status,
 case when s.id is null or s.finance_watermark<>f.watermark then null
 else greatest(g.threshold_ars-s.amount_ars,0) end remaining_ars
from operativo.project_cash_thresholds g join operativo.projects p on p.id=g.project_id
left join current_snapshot s on true cross join current_finance f;
revoke all on operativo.project_cash_gate_status from public,anon,authenticated,service_role;
create or replace function public.ut_reserve_snapshot_v1() returns jsonb
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare s operativo.cash_reserve_snapshots%rowtype; w bigint;
begin
 perform 1 from operativo.migration_control where singleton and status='active' for share;
 if not found then raise exception using errcode='55000',message='Operational database not active'; end if;
 w:=operativo.cash_finance_watermark();
 select * into s from operativo.cash_reserve_snapshots order by recorded_at desc,id desc limit 1;
 return jsonb_build_object('contract',1,'currency','ARS','watermark',w::text,'snapshot',
   case when s.id is null then null else jsonb_build_object('id',s.id::text,'amount',s.amount_ars::text,'recordedAt',s.recorded_at,'current',s.finance_watermark=w) end,
   'gates',coalesce((select jsonb_agg(jsonb_build_object('projectId',g.project_id,'name',g.project_name,
    'projectState',g.project_state,'threshold',g.threshold_ars::text,'state',g.gate_status,
    'remaining',g.remaining_ars::text) order by g.threshold_ars,g.project_name) from operativo.project_cash_gate_status g),'[]'::jsonb),
   'eligibleProjects',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.proyecto) order by p.proyecto) from operativo.projects p where estado='En espera' and proyecto is not null),'[]'::jsonb)
 );
end $$;
revoke all on function public.ut_reserve_snapshot_v1() from public,anon,authenticated,service_role;
grant execute on function public.ut_reserve_snapshot_v1() to service_role;
create or replace function public.ut_reserve_record_v1(p_id uuid,p_amount numeric,p_expected_watermark bigint,p_expected_snapshot uuid,p_actor text) returns jsonb
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare previous operativo.cash_reserve_snapshots%rowtype; saved operativo.cash_reserve_snapshots%rowtype; w bigint;
begin
 if p_id is null or p_amount is null or p_amount<0 or p_amount>=1000000000000000 or p_amount<>round(p_amount,2) or p_actor is null or length(p_actor) not between 1 and 320 or p_expected_watermark is null
 then raise exception using errcode='22023',message='Invalid confirmed reserve'; end if;
 perform 1 from operativo.migration_control where singleton and status='active' for update;
 if not found then raise exception using errcode='55000',message='Operational database not active'; end if;
 select * into saved from operativo.cash_reserve_snapshots where id=p_id;
 if found then
   if saved.amount_ars<>p_amount or saved.actor<>p_actor or saved.finance_watermark<>p_expected_watermark then
     raise exception using errcode='23505',message='Reserve request conflict'; end if;
   return jsonb_build_object('ok',true,'id',saved.id::text);
 end if;
 w:=operativo.cash_finance_watermark();
 select * into previous from operativo.cash_reserve_snapshots order by recorded_at desc,id desc limit 1;
 if w<>p_expected_watermark or previous.id is distinct from p_expected_snapshot then
   raise exception using errcode='23505',message='Reserve changed; refresh before confirming'; end if;
 insert into operativo.cash_reserve_snapshots(id,amount_ars,actor,finance_watermark)
 values(p_id,p_amount,p_actor,w);
 return jsonb_build_object('ok',true,'id',p_id::text);
end $$;
revoke all on function public.ut_reserve_record_v1(uuid,numeric,bigint,uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.ut_reserve_record_v1(uuid,numeric,bigint,uuid,text) to service_role;
create or replace function public.ut_reserve_gate_v1(p_project text,p_threshold numeric,p_expected_threshold numeric,p_actor text) returns jsonb
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare old_threshold numeric;
begin
 if p_project is null or length(p_project)>100 or p_threshold is null or p_threshold<=0 or p_threshold>=1000000000000000 or p_threshold<>round(p_threshold,2) or p_actor is null or length(p_actor) not between 1 and 320
 then raise exception using errcode='22023',message='Invalid threshold'; end if;
 perform 1 from operativo.migration_control where singleton and status='active' for update;
 if not found then raise exception using errcode='55000',message='Operational database not active'; end if;
 select threshold_ars into old_threshold from operativo.project_cash_thresholds where project_id=p_project;
 if old_threshold=p_threshold then return jsonb_build_object('ok',true,'projectId',p_project); end if;
 if old_threshold is distinct from p_expected_threshold then raise exception using errcode='23505',message='Threshold changed; refresh'; end if;
 if not exists(select 1 from operativo.projects where id=p_project and estado='En espera') then
  raise exception using errcode='22023',message='Only waiting projects may be gated'; end if;
 insert into operativo.project_cash_thresholds(project_id,threshold_ars,actor) values(p_project,p_threshold,p_actor)
 on conflict(project_id) do update set threshold_ars=excluded.threshold_ars,actor=excluded.actor,updated_at=clock_timestamp();
 return jsonb_build_object('ok',true,'projectId',p_project);
end $$;
revoke all on function public.ut_reserve_gate_v1(text,numeric,numeric,text) from public,anon,authenticated,service_role;
grant execute on function public.ut_reserve_gate_v1(text,numeric,numeric,text) to service_role;
-- No implicit activation: a project becomes eligible for an explicit decision only.
create or replace function operativo.enforce_cash_project_activation() returns trigger
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
begin
 if old.estado is distinct from 'Activo' and new.estado='Activo'
 and exists(select 1 from operativo.project_cash_thresholds where project_id=new.id)
 and not exists(select 1 from operativo.project_cash_gate_status where project_id=new.id and gate_status='desbloqueado')
 then raise exception using errcode='23514',message='Proyecto bloqueado: falta confirmar el remanente suficiente';end if;
 return new;
end $$;
revoke all on function operativo.enforce_cash_project_activation() from public,anon,authenticated,service_role;
create trigger ut_enforce_cash_project_activation before update of estado on operativo.projects
for each row execute function operativo.enforce_cash_project_activation();
