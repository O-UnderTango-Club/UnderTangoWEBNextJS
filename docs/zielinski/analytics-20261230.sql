create table zielinski.avisos (
 id uuid primary key default gen_random_uuid(), fecha timestamptz not null default now(),
 tipo text not null check(tipo in ('board','note','summary')),
 entrada uuid unique references zielinski.pizarra(id) on delete cascade,
 ficha text, mensaje text, contacto text, red text,
 estado text not null default 'pending' check(estado in ('pending','sending','sent','failed','uncertain')),
 intento int not null default 0, actualizado timestamptz not null default now()
);
create index avisos_red on zielinski.avisos(red,fecha);
create table zielinski.actividad (
 dia date not null, evento text not null, sesion text not null, primary key(dia,evento,sesion)
);
alter table zielinski.avisos enable row level security;
alter table zielinski.actividad enable row level security;
revoke all on zielinski.avisos,zielinski.actividad from public,anon,authenticated;
grant select,insert,update on zielinski.avisos to service_role;
grant select,insert,delete on zielinski.actividad to service_role;
create function zielinski.aviso_pizarra() returns trigger language plpgsql set search_path='' as $$
begin
 if not new.oculto then
 insert into zielinski.avisos(tipo,entrada,red) values ('board',new.id,new.origen);
 end if;
 return new;
end $$;
revoke all on function zielinski.aviso_pizarra() from public,anon,authenticated;
grant execute on function zielinski.aviso_pizarra() to service_role;
create trigger avisar_pizarra after insert on zielinski.pizarra for each row execute function zielinski.aviso_pizarra();
create function public.zielinski_museo_v1(op text, p jsonb)
returns jsonb language plpgsql set search_path='' as $$
declare
 d date := (now() at time zone 'America/Argentina/Cordoba')::date;
 a zielinski.avisos;
begin
 if op='count' and p->>'event' in ('visit','estella','baku','wilno','board','whatsapp') and p->>'session' ~ '^[0-9a-f]{64}$' then
   insert into zielinski.actividad values(d,p->>'event',p->>'session') on conflict do nothing;
   delete from zielinski.actividad where dia<d-90;
 elsif op='note' and length(p->>'message') between 1 and 1000 and length(p->>'topic') between 1 and 150 and length(p->>'contact')<=120 and p->>'net' ~ '^[0-9a-f]{64}$' then
   perform pg_advisory_xact_lock(hashtext('museo'),hashtext(p->>'net'));
   if exists(select 1 from zielinski.avisos where tipo='note' and red=p->>'net' and mensaje=p->>'message' and ficha=p->>'topic' and fecha>now()-interval '1 day') then return '{"ok":true}'::jsonb; end if;
   if (select count(*) from zielinski.avisos where tipo='note' and red=p->>'net' and fecha>now()-interval '1 hour')>=5 then return '{"error":"wait"}'::jsonb; end if;
   insert into zielinski.avisos(tipo,ficha,mensaje,contacto,red) values('note',p->>'topic',p->>'message',p->>'contact',p->>'net');
 elsif op='claim' then
   update zielinski.avisos set estado='sending',intento=intento+1,actualizado=now()
   where id=(select v.id from zielinski.avisos v
    where v.intento<4 and (v.estado='pending' or (v.estado in ('failed','sending') and v.actualizado<now()-interval '2 minutes'))
      and (v.tipo<>'board' or exists(select 1 from zielinski.pizarra b where b.id=v.entrada and not b.oculto))
    order by v.fecha for update skip locked limit 1) returning * into a;
   if not found then return '{}'::jsonb; end if;
   return to_jsonb(a)-'red'-'entrada';
 elsif op='finish' and p->>'state' in ('sent','failed','uncertain') then
   update zielinski.avisos set estado=p->>'state',actualizado=now()
    where id=(p->>'id')::uuid and estado='sending' and intento=(p->>'attempt')::int;
 else return '{"error":"invalid"}'::jsonb;
 end if;
 return '{"ok":true}'::jsonb;
end $$;
revoke all on function public.zielinski_museo_v1(text,jsonb) from public,anon,authenticated;
grant execute on function public.zielinski_museo_v1(text,jsonb) to service_role;