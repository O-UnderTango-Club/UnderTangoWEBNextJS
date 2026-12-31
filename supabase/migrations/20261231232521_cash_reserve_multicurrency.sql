-- Preserve the previous ARS-only contract and snapshot history.
alter table operativo.cash_reserve_snapshots add column if not exists currency_breakdown jsonb;
create or replace function public.ut_reserve_record_v2(p_id uuid,p_breakdown jsonb,p_expected_watermark bigint,p_expected_snapshot uuid,p_actor text) returns jsonb
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare c text; item jsonb; a numeric; r numeric; total numeric:=0; saved operativo.cash_reserve_snapshots%rowtype; previous operativo.cash_reserve_snapshots%rowtype; w bigint;
begin
 if p_id is null or p_actor is null or length(p_actor) not between 1 and 320 or p_expected_watermark is null
 or jsonb_typeof(p_breakdown) is distinct from 'object' then raise exception using errcode='22023',message='Invalid reserve'; end if;
 if (select count(*) from jsonb_object_keys(p_breakdown))<>4 then raise exception using errcode='22023',message='Invalid currencies'; end if;
 foreach c in array array['ARS','BRL','USD','PYG'] loop
  item:=p_breakdown->c;
  if jsonb_typeof(item) is distinct from 'object' or jsonb_typeof(item->'amount') is distinct from 'string'
  or (item->>'amount') !~ '^(0|[1-9][0-9]{0,14})(\.[0-9]{1,2})?$' then raise exception using errcode='22023',message='Invalid amount'; end if;
  a:=(item->>'amount')::numeric;
  if c='ARS' then r:=1;
   if item->>'rate' is distinct from '1' then raise exception using errcode='22023',message='Invalid ARS rate'; end if;
  elsif item->'rate'='null'::jsonb and a=0 then r:=0;
  else
   if jsonb_typeof(item->'rate') is distinct from 'string' or (item->>'rate') !~ '^(0|[1-9][0-9]{0,14})(\.[0-9]{1,6})?$' then raise exception using errcode='22023',message='Invalid exchange rate'; end if;
   r:=(item->>'rate')::numeric;
   if r<=0 then raise exception using errcode='22023',message='Positive exchange rate required'; end if;
  end if;
  total:=total+a*r;
 end loop;
 total:=round(total,2);
 if total>=1000000000000000 then raise exception using errcode='22023',message='Reserve total exceeds limit'; end if;
 perform 1 from operativo.migration_control where singleton and status='active' for update;
 if not found then raise exception using errcode='55000',message='Operational database not active'; end if;
 select * into saved from operativo.cash_reserve_snapshots where id=p_id;
 if found then
  if saved.currency_breakdown is distinct from p_breakdown or saved.actor<>p_actor or saved.finance_watermark<>p_expected_watermark then raise exception using errcode='23505',message='Reserve request conflict'; end if;
  return jsonb_build_object('ok',true,'id',saved.id::text);
 end if;
 w:=operativo.cash_finance_watermark();
 select * into previous from operativo.cash_reserve_snapshots order by recorded_at desc,id desc limit 1;
 if w<>p_expected_watermark or previous.id is distinct from p_expected_snapshot then raise exception using errcode='23505',message='Reserve changed; refresh before confirming'; end if;
 insert into operativo.cash_reserve_snapshots(id,amount_ars,actor,finance_watermark,currency_breakdown) values(p_id,total,p_actor,w,p_breakdown);
 return jsonb_build_object('ok',true,'id',p_id::text);
end $$;
revoke all on function public.ut_reserve_record_v2(uuid,jsonb,bigint,uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.ut_reserve_record_v2(uuid,jsonb,bigint,uuid,text) to service_role;
create or replace function public.ut_reserve_snapshot_v2() returns jsonb
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare v jsonb; b jsonb;
begin
 v:=public.ut_reserve_snapshot_v1();
 if v->'snapshot'<>'null'::jsonb then
 select currency_breakdown into b from operativo.cash_reserve_snapshots where id=(v->'snapshot'->>'id')::uuid;
 v:=jsonb_set(v,'{snapshot,breakdown}',coalesce(b,'null'::jsonb),true);
 end if;
 return v;
end $$;
revoke all on function public.ut_reserve_snapshot_v2() from public,anon,authenticated,service_role;
grant execute on function public.ut_reserve_snapshot_v2() to service_role;
