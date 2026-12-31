create table if not exists operativo.reserve_exchange_rate_history (
 id uuid primary key default gen_random_uuid(),
 currency text not null check(currency in ('BRL','USD','PYG')),
 rate_ars numeric(21,6) not null check(rate_ars>0 and rate_ars<1000000000000000),
 actor text not null check(length(actor) between 1 and 320),
 recorded_at timestamptz not null default clock_timestamp()
);
alter table operativo.reserve_exchange_rate_history enable row level security;
revoke all on operativo.reserve_exchange_rate_history from public,anon,authenticated,service_role;
create index if not exists reserve_exchange_rate_latest_idx on operativo.reserve_exchange_rate_history(currency,recorded_at desc,id desc);
create or replace function public.ut_reserve_rates_v1() returns jsonb
language sql stable security definer set search_path=pg_catalog,pg_temp as $$
 select coalesce(jsonb_object_agg(currency,trim_scale(rate_ars)::text),'{}'::jsonb)
 from (select distinct on(currency) currency,rate_ars from operativo.reserve_exchange_rate_history order by currency,recorded_at desc,id desc) r
$$;
revoke all on function public.ut_reserve_rates_v1() from public,anon,authenticated,service_role;
grant execute on function public.ut_reserve_rates_v1() to service_role;
create or replace function public.ut_reserve_rate_save_v1(p_currency text,p_rate text,p_actor text) returns jsonb
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare r numeric; previous numeric;
begin
 if p_currency is null or p_currency not in ('BRL','USD','PYG') or p_rate is null or p_rate !~ '^(0|[1-9][0-9]{0,14})(\.[0-9]{1,6})?$' or p_actor is null or length(p_actor) not between 1 and 320 then raise exception using errcode='22023',message='Invalid rate'; end if;
 r:=p_rate::numeric;
 if r<=0 then raise exception using errcode='22023',message='Invalid rate'; end if;
 perform pg_advisory_xact_lock(hashtext('ut-reserve-rate:'||p_currency));
 select rate_ars into previous from operativo.reserve_exchange_rate_history where currency=p_currency order by recorded_at desc,id desc limit 1;
 if previous is distinct from r then
 insert into operativo.reserve_exchange_rate_history(currency,rate_ars,actor) values(p_currency,r,p_actor);
 end if;
 return jsonb_build_object('ok',true,'currency',p_currency,'rate',trim_scale(r)::text);
end $$;
revoke all on function public.ut_reserve_rate_save_v1(text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.ut_reserve_rate_save_v1(text,text,text) to service_role;
