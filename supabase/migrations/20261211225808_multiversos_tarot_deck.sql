-- 860: draw from the published Tarot Argentino deck once per browser and performance.
create table multiversos_votos.tarot_cartas (
  sesion uuid not null references multiversos_votos.sesiones(id) on delete cascade,
  navegador text not null check (navegador ~ '^[a-f0-9]{64}$'),
  vuelta integer not null check (vuelta > 0),
  carta text not null check (carta ~ '^[a-z0-9-]{1,80}$'),
  primary key (sesion, navegador),
  unique (sesion, vuelta, carta)
);

alter table multiversos_votos.tarot_cartas enable row level security;
revoke all on table multiversos_votos.tarot_cartas from public, anon, authenticated;
grant select, insert on table multiversos_votos.tarot_cartas to service_role;

create function public.ut_860_tarot_draw(p_session uuid, p_reader text, p_cards text[])
returns text
language plpgsql security invoker set search_path = ''
as $$
declare
  picked text;
  current_cycle integer;
begin
  if p_session is null or p_reader is null or p_reader !~ '^[a-f0-9]{64}$'
      or p_cards is null or cardinality(p_cards) not between 2 and 128
      or exists (select 1 from unnest(p_cards) as deck(id) where id is null or id !~ '^[a-z0-9-]{1,80}$')
      or (select count(distinct id) from unnest(p_cards) as deck(id)) <> cardinality(p_cards) then
    raise sqlstate 'PT400' using message = 'Sorteo inválido';
  end if;

  -- Serialize draws only within this performance, independently of its voting rounds.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('ut_860_tarot:' || p_session::text, 0));
  perform 1 from multiversos_votos.sesiones
    where id = p_session and vence > clock_timestamp() for key share;
  if not found then
    raise sqlstate 'PT404' using message = 'Función ausente';
  end if;

  select carta into picked from multiversos_votos.tarot_cartas
    where sesion = p_session and navegador = p_reader;
  if found then return picked; end if;

  select coalesce(max(vuelta), 1) into current_cycle
    from multiversos_votos.tarot_cartas where sesion = p_session;
  select deck.id into picked from unnest(p_cards) as deck(id)
    where not exists (
      select 1 from multiversos_votos.tarot_cartas dealt
        where dealt.sesion = p_session and dealt.vuelta = current_cycle and dealt.carta = deck.id
    )
    order by random() limit 1;
  if picked is null then
    current_cycle := current_cycle + 1;
    picked := p_cards[1 + floor(random() * cardinality(p_cards))::integer];
  end if;

  insert into multiversos_votos.tarot_cartas (sesion, navegador, vuelta, carta)
    values (p_session, p_reader, current_cycle, picked);
  return picked;
end
$$;

revoke all on function public.ut_860_tarot_draw(uuid, text, text[]) from public, anon, authenticated;
grant execute on function public.ut_860_tarot_draw(uuid, text, text[]) to service_role;
notify pgrst, 'reload schema';
