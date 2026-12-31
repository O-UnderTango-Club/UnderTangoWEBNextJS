-- Old posts have no owner. Do not infer ownership from a name or an IP.
alter table ut2027.posts add column edit_tag text check (edit_tag ~ '^[0-9a-f]{64}$');
grant update(alias,meaning,message) on ut2027.posts to ut2027_api;
create policy edit_own on ut2027.posts for update to ut2027_api
  using (scope=(select ut360_wall.scope()) and withdrawn_at is null and
    edit_tag = (select current_setting('request.headers',true)::jsonb->>'x-2027-editor'))
  with check (scope=(select ut360_wall.scope()) and withdrawn_at is null and
    edit_tag = (select current_setting('request.headers',true)::jsonb->>'x-2027-editor'));

create or replace function ut2027.wall(p_scope text,p_before bigint,p_post jsonb,p_rate text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  editor text := current_setting('request.headers',true)::jsonb->>'x-2027-editor';
  post_id bigint;
begin
  if p_scope is null or p_scope is distinct from ut360_wall.scope() then
    raise exception 'forbidden' using errcode='42501';
  end if;
  if p_post is null then
    return jsonb_build_object('posts',coalesce((
      select jsonb_agg(to_jsonb(t) order by t.id desc) from (
        select id,symbols,alias,meaning,message,coalesce(edit_tag=editor,false) as editable from ut2027.posts
        where scope=p_scope and withdrawn_at is null and (p_before is null or id<p_before)
        order by id desc limit 13
      ) t
    ),'[]'::jsonb));
  end if;

  -- For writes, p_before is the target ID only when editing.
  if p_before is not null then
    update ut2027.posts set alias=p_post->>'alias',meaning=p_post->>'meaning',message=p_post->>'message'
      where id=p_before and scope=p_scope and withdrawn_at is null and edit_tag=editor;
    if not found then return jsonb_build_object('error','forbidden'); end if;
    return jsonb_build_object('ok',true,'id',p_before);
  end if;
  perform pg_advisory_xact_lock(2027,hashtext(p_scope || p_rate));
  select id into post_id from ut2027.posts where scope=p_scope and rate_tag=p_rate and edit_tag is not distinct from editor
      and created_at > now()-interval '1 minute' and symbols=p_post->'symbols'
      and alias=p_post->>'alias' and meaning=p_post->>'meaning' and message=p_post->>'message' limit 1;
  if found then
    return jsonb_build_object('ok',true,'id',post_id);
  end if;
  if (select count(*) from ut2027.posts where scope=p_scope and rate_tag=p_rate
      and created_at > now()-interval '1 minute') >= 12 then
    return jsonb_build_object('error','wait');
  end if;
  insert into ut2027.posts(scope,symbols,alias,meaning,message,rate_tag,edit_tag)
    values(p_scope,p_post->'symbols',p_post->>'alias',p_post->>'meaning',p_post->>'message',p_rate,editor) returning id into post_id;
  return jsonb_build_object('ok',true,'id',post_id);
end $$;
