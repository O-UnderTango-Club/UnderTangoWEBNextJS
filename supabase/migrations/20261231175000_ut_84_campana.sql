-- One shared campaign ledger. Only the server validates the device and calls the RPC.
create table ut_social.campaign_2027 (
  singleton boolean primary key default true check (singleton),
  revision integer not null default 0,
  ledger jsonb not null default '{"extra":[],"entries":[]}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table ut_social.campaign_2027 enable row level security;
revoke all on ut_social.campaign_2027 from public, anon, authenticated;
insert into ut_social.campaign_2027 (singleton) values (true);

create function public.ut_84_campaign_v1(expected integer, payload jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare snapshot jsonb;
begin
  if payload is not null then
    if jsonb_typeof(payload->'extra') is distinct from 'array'
       or jsonb_typeof(payload->'entries') is distinct from 'array'
       or octet_length(payload::text) > 400000 then
      raise exception 'Invalid campaign data';
    end if;
    update ut_social.campaign_2027
       set ledger=payload, revision=revision+1, updated_at=now()
     where singleton and revision=expected;
    if not found then return jsonb_build_object('conflict',true); end if;
  end if;
  select ledger || jsonb_build_object('revision', revision) into snapshot
    from ut_social.campaign_2027 where singleton;
  return snapshot;
end;
$$;
revoke all on function public.ut_84_campaign_v1(integer,jsonb) from public,anon,authenticated;
grant execute on function public.ut_84_campaign_v1(integer,jsonb) to service_role;
