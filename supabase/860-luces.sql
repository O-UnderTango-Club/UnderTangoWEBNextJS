create table public.ut_860_light_sessions (
  id uuid primary key,
  sender_hash text not null,
  receiver_hash text not null,
  scene smallint check (scene between 0 and 110),
  sequence integer not null default 0 check (sequence >= 0),
  sent_at timestamptz,
  expires_at timestamptz not null default (now() + interval '8 hours')
);

alter table public.ut_860_light_sessions enable row level security;
revoke all on public.ut_860_light_sessions from public, anon, authenticated;
grant select, insert, update, delete on public.ut_860_light_sessions to service_role;

create function public.ut_860_lighting(
  p_action text, p_session uuid, p_key text, p_receiver text, p_scene integer, p_sequence integer
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare entry public.ut_860_light_sessions%rowtype;
begin
  if p_action = 'create' then
    delete from public.ut_860_light_sessions where expires_at <= now();
    insert into public.ut_860_light_sessions (id, sender_hash, receiver_hash) values (p_session, p_key, p_receiver);
    return '{}'::jsonb;
  end if;

  select * into entry from public.ut_860_light_sessions
    where id = p_session and expires_at > now();
  if not found then raise sqlstate 'PT404'; end if;

  if p_action = 'read' then
    if p_key is distinct from entry.receiver_hash then raise sqlstate 'PT403'; end if;
  elsif p_action in ('send', 'close') then
    if p_key is distinct from entry.sender_hash then raise sqlstate 'PT403'; end if;
    if p_action = 'close' then
      delete from public.ut_860_light_sessions where id = p_session;
      return '{}'::jsonb;
    end if;
    update public.ut_860_light_sessions
      set scene = p_scene, sequence = p_sequence, sent_at = clock_timestamp()
      where id = p_session and expires_at > now() and sequence < p_sequence;
    select * into entry from public.ut_860_light_sessions
      where id = p_session and expires_at > now();
    if not found then raise sqlstate 'PT404'; end if;
  else
    raise sqlstate 'PT400';
  end if;

  return jsonb_build_object('scene', entry.scene, 'sequence', entry.sequence, 'sentAt', entry.sent_at);
end;
$$;

revoke all on function public.ut_860_lighting(text, uuid, text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.ut_860_lighting(text, uuid, text, text, integer, integer) to service_role;
notify pgrst, 'reload schema';
