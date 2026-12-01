alter table public.ut_860_light_sessions add column elapsed_ms integer, add column held boolean;
create function public.ut_860_lighting_backup(
  p_action text, p_session uuid, p_key text, p_receiver text, p_scene integer, p_sequence integer, p_level integer, p_elapsed integer, p_held boolean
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
      set elapsed_ms = p_elapsed, held = p_held, level = p_level, scene = p_scene, sequence = p_sequence, sent_at = clock_timestamp()
      where id = p_session and expires_at > now() and sequence < p_sequence;
    select * into entry from public.ut_860_light_sessions
      where id = p_session and expires_at > now();
    if not found then raise sqlstate 'PT404'; end if;
  else
    raise sqlstate 'PT400';
  end if;

  return jsonb_build_object('scene', entry.scene, 'sequence', entry.sequence, 'sentAt', entry.sent_at, 'level', entry.level, 'elapsed', entry.elapsed_ms, 'held', entry.held);
end;
$$;

revoke all on function public.ut_860_lighting_backup(text, uuid, text, text, integer, integer, integer, integer, boolean) from public, anon, authenticated;
grant execute on function public.ut_860_lighting_backup(text, uuid, text, text, integer, integer, integer, integer, boolean) to service_role;
notify pgrst, 'reload schema';
