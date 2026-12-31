-- Private data stays outside the Data API. Only the site server calls these RPCs.
create table ut2027.visits (
  country text primary key check (country ~ '^[A-Z]{2}$'),
  visits bigint not null check (visits > 0)
);
create table ut2027.ideas (
  id bigint generated always as identity primary key,
  message text not null check(length(btrim(message)) between 1 and 500),
  created_at timestamptz not null default now(),
  mailed_at timestamptz
);
create table ut2027.subscriptions (
  id bigint generated always as identity primary key,
  email text not null unique check (length(email) between 5 and 254 and email=lower(email)),
  created_at timestamptz not null default now()
);
-- Short-lived abuse protection is never joined to a message or an email address.
create table ut2027.limits (
  tag text primary key check(tag ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz not null, hits int not null
);
create index ut2027_limits_expiry on ut2027.limits(expires_at);
alter table ut2027.visits enable row level security;
alter table ut2027.ideas enable row level security;
alter table ut2027.subscriptions enable row level security;
alter table ut2027.limits enable row level security;
revoke all on ut2027.ideas,ut2027.subscriptions,ut2027.visits,ut2027.limits from public,anon,authenticated,service_role;
grant usage on schema ut2027 to service_role;
grant select,insert on ut2027.ideas,ut2027.subscriptions to service_role;
grant insert,update,select on ut2027.visits to service_role;
grant select,insert,update,delete on ut2027.limits to service_role;
grant usage on sequence ut2027.ideas_id_seq,ut2027.subscriptions_id_seq to service_role;

create function public.ut2027_visits_v1(p_country text)
returns jsonb language plpgsql security invoker set search_path='' as $$
begin
  if p_country is not null then
    insert into ut2027.visits as v(country,visits) values (p_country,1)
    on conflict (country) do update set visits=v.visits+1;
  end if;
  return (select jsonb_build_object('total',coalesce(sum(visits),0),
    'countries',coalesce(jsonb_object_agg(country,visits),'{}'::jsonb)) from ut2027.visits);
end $$;

create function public.ut2027_form_v1(p_kind text,p_value text,p_tag text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare n int;
begin
  delete from ut2027.limits where expires_at<=now();
  insert into ut2027.limits as l values(p_tag,now()+interval '10 minutes',1)
    on conflict(tag) do update set hits=l.hits+1 returning hits into n;
  if n>5 then return false; end if;
  if p_kind='idea' then
    insert into ut2027.ideas(message) values(p_value);
  elsif p_kind='subscribe' then
    insert into ut2027.subscriptions(email) values(lower(p_value)) on conflict(email) do nothing;
  else raise exception 'invalid kind';
  end if;
  return true;
end $$;

create function public.ut2027_inbox_v1(p_kind text,p_before bigint)
returns jsonb language sql stable security invoker set search_path='' as $$
  select coalesce(jsonb_agg(t order by t.id desc),'[]'::jsonb) from (
    select id,message as value,created_at from ut2027.ideas where p_kind='idea' and (p_before is null or id<p_before)
    union all
    select id,email,created_at from ut2027.subscriptions where p_kind='subscribe' and (p_before is null or id<p_before)
    order by id desc limit 51
  ) t
$$;
revoke all on function public.ut2027_visits_v1(text),public.ut2027_form_v1(text,text,text),public.ut2027_inbox_v1(text,bigint) from public,anon,authenticated;
grant execute on function public.ut2027_visits_v1(text),public.ut2027_form_v1(text,text,text),public.ut2027_inbox_v1(text,bigint) to service_role;
