create table operativo.ut360_lights(
 visitor uuid primary key, room text not null, x real not null,y real not null,z real not null, seen timestamptz not null);
create table operativo.ut360_pairs(
 a uuid,b uuid,primary key(a,b), armed boolean not null default false,away timestamptz);
create table operativo.ut360_meetings(
 phase int primary key check(phase in (1,2)),a uuid not null,b uuid not null,met timestamptz default now(), check(a<b));
alter table operativo.ut360_lights enable row level security;
alter table operativo.ut360_pairs enable row level security;
alter table operativo.ut360_meetings enable row level security;
revoke all on operativo.ut360_lights,operativo.ut360_pairs,operativo.ut360_meetings from public,anon,authenticated;
create function public.ut360_pulse(v uuid,r text,px real,py real,pz real) returns jsonb
language plpgsql security definer set search_path='' as $$
declare other record; lo uuid; hi uuid; n int; t timestamptz; label text; dist real;
begin
 perform pg_advisory_xact_lock(3601111);
 t:=clock_timestamp();
 delete from operativo.ut360_lights where seen<t-interval '15 seconds' or (visitor=v and r is null);
 delete from operativo.ut360_pairs p where not exists(select from operativo.ut360_lights where visitor=p.a) or not exists(select from operativo.ut360_lights where visitor=p.b);
 if r is null then return '{}'::jsonb; end if;
 insert into operativo.ut360_lights values(v,r,px,py,pz,t) on conflict(visitor) do update set room=r,x=px,y=py,z=pz,seen=t;
 select count(*)+1 into n from operativo.ut360_meetings;
 if n<=2 then
 for other in select * from operativo.ut360_lights where visitor<>v and seen>t-interval '6 seconds' order by seen desc loop
  lo:=least(v,other.visitor); hi:=greatest(v,other.visitor);
  dist:=case when r<>other.room then 100 else (px-other.x)^2+(py-other.y)^2+(pz-other.z)^2 end;
  if dist>=9 then
   insert into operativo.ut360_pairs values(lo,hi,true,t) on conflict(a,b) do update set armed=true,away=coalesce(ut360_pairs.away,t);
  elsif dist<=2.25 then
   if exists(select from operativo.ut360_pairs where a=lo and b=hi and armed and away<=t-interval '3 seconds') then
    update operativo.ut360_pairs set armed=false,away=null;
    insert into operativo.ut360_meetings values(n,lo,hi,t);
    label:=case n when 1 then 'Ø 360 · Primer encuentro azul · Desarrollar avatares' else 'Ø 360 · Segundo encuentro verde · Desarrollar chat temporal' end;
    if not exists(select from operativo.follow_ups where seguimiento=label) then
     insert into operativo.follow_ups(seguimiento,tarea,responsable,prioridad,vencimiento,estado_de_accion,frente_de_accion,posicion_de_accion,department_code)
     select label,'Dos visitantes se encontraron en Ø 360. Logro entregado a ambos. Revisar el hito e iniciar la fase indicada.', 'ChatGPT / Pablo Cieslik','Alta',(t at time zone 'America/Argentina/Cordoba')::date,'Acción inmediata','Secundario',coalesce(max(posicion_de_accion),0)+1,'80' from operativo.follow_ups where frente_de_accion='Secundario' and estado not in ('Hecho','Cancelado');
    end if;
    exit;
   end if;
   update operativo.ut360_pairs set armed=false,away=null where a=lo and b=hi;
  end if;
 end loop;
 end if;
 return jsonb_build_object('lights',coalesce((select jsonb_agg(jsonb_build_array(room,x,y,z)) from operativo.ut360_lights where visitor<>v),'[]'::jsonb),
 'awards',coalesce((select jsonb_agg(phase order by phase) from operativo.ut360_meetings where v in(a,b)),'[]'::jsonb));
end $$;
revoke all on function public.ut360_pulse(uuid,text,real,real,real) from public,anon,authenticated;
grant execute on function public.ut360_pulse(uuid,text,real,real,real) to service_role;