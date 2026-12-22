-- Only settled, explicitly attributed receipts. One anonymous light per MP transaction.
create function public.ut777_stars() returns bigint
language sql stable security definer set search_path='' as $$
 select count(distinct substring(notas from '\[UT777:([0-9]+)\]'))
 from operativo.movements
 where archived_at is null and tipo='Ingreso' and estado='Confirmado' and importe>0
 and notas like '%[UT777:%';
$$;
revoke all on function public.ut777_stars() from public,anon,authenticated;
grant execute on function public.ut777_stars() to service_role;
