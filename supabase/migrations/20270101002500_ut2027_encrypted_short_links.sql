create table public.ut2027_short_links (
  id text primary key check (id ~ '^[a-f0-9]{64}$'),
  ciphertext text not null check (char_length(ciphertext) between 38 and 16384 and ciphertext ~ '^[A-Za-z0-9_-]+$'),
  rate_tag text not null check (rate_tag ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now()
);
create index ut2027_short_links_rate on public.ut2027_short_links(rate_tag,created_at);
alter table public.ut2027_short_links enable row level security;
revoke all on public.ut2027_short_links from public, anon, authenticated, service_role;
grant select,insert on public.ut2027_short_links to service_role;
create function public.ut2027_short_create_v1(p_id text,p_ciphertext text,p_rate_tag text)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_rate_tag,0));
  if (select count(*) from public.ut2027_short_links where rate_tag=p_rate_tag and created_at > now()-interval '1 day') >= 50 then
    return false;
  end if;
  insert into public.ut2027_short_links(id,ciphertext,rate_tag) values(p_id,p_ciphertext,p_rate_tag);
  return true;
end;
$$;
revoke all on function public.ut2027_short_create_v1(text,text,text) from public,anon,authenticated;
grant execute on function public.ut2027_short_create_v1(text,text,text) to service_role;