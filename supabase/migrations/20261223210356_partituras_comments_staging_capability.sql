-- Separate short-lived capability for preview tests. It cannot authorize scope live.
begin;
create table ut_partituras.preview_capabilities (
  digest bytea primary key check(octet_length(digest)=32),
  expires_at timestamptz not null
);
alter table ut_partituras.preview_capabilities enable row level security;
revoke all on ut_partituras.preview_capabilities from public, anon, authenticated, service_role;
create or replace function ut_partituras.visit(p_scope text,p_op text,p_ref uuid,p_rate text,p_alias text,p_body text,p_offset integer,p_consent boolean)
returns jsonb language plpgsql security definer set search_path='' as $f$
declare prev ut_partituras.comments%rowtype; result jsonb; n int; authorized boolean;
begin
  authorized := ut360_wall.scope() is not distinct from p_scope;
  if not authorized and p_scope='staging' then
    select exists (
      select 1 from ut_partituras.preview_capabilities c
      where c.expires_at>now() and c.digest=pg_catalog.sha256(convert_to(current_setting('request.headers',true)::jsonb ->> 'x-wall-capability','UTF8'))
    ) into authorized;
  end if;
  if p_scope is null or p_scope not in ('live','staging') or not authorized then
    raise insufficient_privilege;
  end if;
  if p_op='write' then
    if p_ref is null or p_rate is null or p_rate !~ '^[a-f0-9]{64}$' or p_consent is not true
       or p_alias is null or p_body is null or length(trim(p_alias)) not between 1 and 40
       or length(trim(p_body)) not between 2 and 350
       or (p_alias||' '||p_body) ~* '[<>@[:cntrl:]]|https?:|www[.]|[[:alnum:]_-]+[.](com|net|org|ar|io)([^[:alnum:]]|$)|([0-9][ .()+-]*){7}'
       then return '{"error":"invalid"}'; end if;
    perform pg_advisory_xact_lock(3611,hashtext(p_scope || p_ref::text));
    perform pg_advisory_xact_lock(3612,hashtext(p_scope || p_rate));
    select * into prev from ut_partituras.comments where scope=p_scope and request_id=p_ref;
    if found then
      if prev.hidden_at is not null or prev.body<>p_body or prev.alias<>p_alias or prev.rate_tag<>p_rate then
        return '{"error":"changed"}';
      end if;
    else
      if exists (select 1 from ut_partituras.comments where scope=p_scope and rate_tag=p_rate and created_at>now()-interval '1 minute')
        or (select count(*) from ut_partituras.comments where scope=p_scope and rate_tag=p_rate and created_at>now()-interval '24 hours') >= 3
        or (select count(*) from ut_partituras.comments where scope=p_scope and created_at>now()-interval '24 hours') >= 200
        then return '{"error":"wait"}'; end if;
      if exists (select 1 from ut_partituras.comments where scope=p_scope and rate_tag=p_rate and lower(body)=lower(p_body) and created_at>now()-interval '24 hours')
        then return '{"error":"changed"}'; end if;
      insert into ut_partituras.comments(scope,request_id,rate_tag,alias,body) values(p_scope,p_ref,p_rate,p_alias,p_body);
    end if;
    p_offset:=0;
  elsif p_op='report' then
    if p_ref is null or p_rate is null or p_rate !~ '^[a-f0-9]{64}$' then return '{"error":"invalid"}'; end if;
    perform pg_advisory_xact_lock(3613,hashtext(p_scope || p_ref::text));
    perform pg_advisory_xact_lock(3614,hashtext(p_scope || p_rate));
    if (select count(*) from ut_partituras.reports where rate_tag=p_rate and created_at>now()-interval '24 hours')>=10
      then return '{"error":"wait"}'; end if;
    insert into ut_partituras.reports(comment_id,rate_tag)
      select id,p_rate from ut_partituras.comments where id=p_ref and scope=p_scope and hidden_at is null
      on conflict do nothing;
    select count(*) into n from ut_partituras.reports where comment_id=p_ref;
    if n>=3 then update ut_partituras.comments set hidden_at=now() where scope=p_scope and id=p_ref and hidden_at is null; end if;
    p_offset:=0;
  elsif p_op is distinct from 'read' then return '{"error":"invalid"}'; end if;
  if p_offset is null or p_offset not between 0 and 10000 then return '{"error":"invalid"}'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'alias',r.alias,'body',r.body) order by r.created_at desc,r.id desc),'[]'::jsonb)
  into result from (select id,alias,body,created_at from ut_partituras.comments where scope=p_scope and hidden_at is null order by created_at desc,id desc limit 31 offset p_offset) r;
  return jsonb_build_object('rows',result - 30,'more',jsonb_array_length(result)>30);
end
$f$;

commit;