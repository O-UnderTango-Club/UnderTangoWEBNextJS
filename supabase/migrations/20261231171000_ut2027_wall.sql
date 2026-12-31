-- A separate wall for 2027. Access is scoped by the site's existing server credential.
create schema ut2027;
revoke all on schema ut2027 from public, anon, authenticated, service_role;
create role ut2027_api nologin;
grant ut2027_api to postgres;
grant usage on schema ut2027 to anon, ut2027_api;
grant usage on schema ut360_wall to ut2027_api;
grant execute on function ut360_wall.scope() to ut2027_api;

create table ut2027.posts (
  id bigint generated always as identity primary key,
  scope text not null check (scope in ('live','staging')),
  symbols jsonb not null check (jsonb_typeof(symbols)='array' and jsonb_array_length(symbols)=4),
  alias text not null check (length(alias) between 1 and 28),
  meaning text not null check (length(meaning) between 1 and 160),
  message text not null check (length(message)<=160),
  rate_tag text check (rate_tag ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now(),
  withdrawn_at timestamptz
);
create index ut2027_visible on ut2027.posts (scope,id desc) where withdrawn_at is null;
create index ut2027_rate on ut2027.posts (scope,rate_tag,created_at);
alter table ut2027.posts enable row level security;
revoke all on ut2027.posts from public,anon,authenticated,service_role;
grant select,insert on ut2027.posts to ut2027_api;
grant usage on sequence ut2027.posts_id_seq to ut2027_api;
create policy read_posts on ut2027.posts for select to ut2027_api
  using (scope=(select ut360_wall.scope()) and withdrawn_at is null);
create policy write_posts on ut2027.posts for insert to ut2027_api
  with check (scope=(select ut360_wall.scope()) and rate_tag is not null);

create function ut2027.wall(p_scope text,p_before bigint,p_post jsonb,p_rate text)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if p_scope is null or p_scope is distinct from ut360_wall.scope() then
    raise exception 'forbidden' using errcode='42501';
  end if;
  if p_post is null then
    return jsonb_build_object('posts',coalesce((
      select jsonb_agg(to_jsonb(t) order by t.id desc) from (
        select id,symbols,alias,meaning,message from ut2027.posts
        where scope=p_scope and withdrawn_at is null and (p_before is null or id<p_before)
        order by id desc limit 13
      ) t
    ),'[]'::jsonb));
  end if;

  perform pg_advisory_xact_lock(2027,hashtext(p_scope || p_rate));
  if exists (select 1 from ut2027.posts where scope=p_scope and rate_tag=p_rate
      and created_at > now()-interval '1 minute' and symbols=p_post->'symbols'
      and alias=p_post->>'alias' and meaning=p_post->>'meaning' and message=p_post->>'message') then
    return jsonb_build_object('ok',true);
  end if;
  if (select count(*) from ut2027.posts where scope=p_scope and rate_tag=p_rate
      and created_at > now()-interval '1 minute') >= 12 then
    return jsonb_build_object('error','wait');
  end if;
  insert into ut2027.posts(scope,symbols,alias,meaning,message,rate_tag)
    values(p_scope,p_post->'symbols',p_post->>'alias',p_post->>'meaning',p_post->>'message',p_rate);
  return jsonb_build_object('ok',true);
end $$;

grant create on schema ut2027 to ut2027_api;
alter function ut2027.wall(text,bigint,jsonb,text) owner to ut2027_api;
revoke create on schema ut2027 from ut2027_api;
revoke all on function ut2027.wall(text,bigint,jsonb,text) from public,anon,authenticated,service_role;
grant execute on function ut2027.wall(text,bigint,jsonb,text) to anon;

create function public.ut2027_wall_v1(p_scope text,p_before bigint,p_post jsonb,p_rate text)
returns jsonb language sql security invoker set search_path='' as $$
  select ut2027.wall(p_scope,p_before,p_post,p_rate)
$$;
revoke all on function public.ut2027_wall_v1(text,bigint,jsonb,text) from public,anon,authenticated,service_role;
grant execute on function public.ut2027_wall_v1(text,bigint,jsonb,text) to anon;
