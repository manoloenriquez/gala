-- Gala — RPCs: discovery/search, post authoring, moderation, account deletion.

-- ---------------------------------------------------------------------------
-- Discovery + search. Security invoker: RLS still applies to every row read.
--
-- Ranking is intentionally simple and explainable (see docs/architecture/ranking.md):
--   engagement = ln(1 + saves)
--   freshness  = 2 · 0.5^(age_days / 7)          (7-day half-life)
--   relevance  = 4 · ts_rank + similarity(title)  (only when searching)
--   score      = engagement + freshness + relevance
-- ---------------------------------------------------------------------------
create or replace function public.search_posts(
  p_q text default null,
  p_category text default null,
  p_neighborhood text default null,
  p_tags text[] default null,
  p_occasion text default null,
  p_budget integer default null,
  p_lat double precision default null,
  p_lng double precision default null,
  p_radius integer default null,
  p_sort text default 'top',
  p_author uuid default null,
  p_place uuid default null,
  p_limit integer default 20,
  p_offset integer default 0
)
returns table (
  id uuid,
  title text,
  excerpt text,
  category_slug text,
  category_name text,
  published_at timestamptz,
  save_count integer,
  is_sample boolean,
  author_id uuid,
  author_username text,
  author_display_name text,
  author_avatar_path text,
  cover_path text,
  cover_width integer,
  cover_height integer,
  cover_color text,
  media_count integer,
  place_name text,
  place_slug text,
  neighborhood_name text,
  budget smallint,
  occasions text[],
  viewer_saved boolean,
  score double precision
)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  with params as (
    select
      public.to_prefix_tsquery(nullif(trim(p_q), '')) as tsq,
      nullif(trim(p_q), '') as q,
      case when p_lat is not null and p_lng is not null
        then extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography
      end as origin,
      least(greatest(coalesce(p_radius, 2000), 100), 10000) as radius,
      least(greatest(coalesce(p_limit, 20), 1), 50) as lim,
      least(greatest(coalesce(p_offset, 0), 0), 2000) as off
  ),
  matched as (
    select
      p.*,
      (
        ln(1 + p.save_count::double precision)
        + 2 * power(0.5::double precision, extract(epoch from (now() - p.published_at))::double precision / 86400 / 7)
        + case when prm.q is null then 0
            else 4 * coalesce(ts_rank(p.search, prm.tsq), 0) + similarity(p.title, prm.q) end
      )::double precision as score
    from public.posts p
    cross join params prm
    where p.status = 'published'
      and (prm.q is null or p.search @@ prm.tsq or p.title % prm.q
           or exists (
             select 1 from public.post_places pp join public.places pl on pl.id = pp.place_id
             where pp.post_id = p.id and pl.name % prm.q))
      and (p_category is null or p.category_id = (select c.id from public.categories c where c.slug = p_category))
      and (p_occasion is null or p.occasions @> array[p_occasion])
      and (p_budget is null or p.budget <= p_budget)
      and (p_author is null or p.author_id = p_author)
      and (p_place is null or exists (
        select 1 from public.post_places pp where pp.post_id = p.id and pp.place_id = p_place))
      and (p_neighborhood is null or exists (
        select 1 from public.post_places pp
        join public.places pl on pl.id = pp.place_id
        join public.neighborhoods n on n.id = pl.neighborhood_id
        where pp.post_id = p.id and n.slug = p_neighborhood))
      and (prm.origin is null or exists (
        select 1 from public.post_places pp
        join public.places pl on pl.id = pp.place_id
        where pp.post_id = p.id and extensions.st_dwithin(pl.location, prm.origin, prm.radius)))
      and (p_tags is null or cardinality(p_tags) = 0 or (
        select count(distinct t.slug) from public.post_tags pt join public.tags t on t.id = pt.tag_id
        where pt.post_id = p.id and t.slug = any(p_tags)
      ) = (select count(distinct x) from unnest(p_tags) x))
  )
  select
    m.id,
    m.title,
    left(m.caption, 160) as excerpt,
    c.slug,
    c.name,
    m.published_at,
    m.save_count,
    m.is_sample,
    a.id,
    a.username::text,
    a.display_name,
    a.avatar_path,
    cover.storage_path,
    cover.width,
    cover.height,
    cover.dominant_color,
    (select count(*)::int from public.post_media pm where pm.post_id = m.id),
    fp.name,
    fp.slug,
    fp.neighborhood_name,
    m.budget,
    m.occasions,
    exists (select 1 from public.post_saves s where s.post_id = m.id and s.user_id = (select auth.uid())),
    m.score
  from matched m
  join public.profiles a on a.id = m.author_id
  join public.categories c on c.id = m.category_id
  left join lateral (
    select pm.storage_path, pm.width, pm.height, pm.dominant_color
    from public.post_media pm where pm.post_id = m.id order by pm.position limit 1
  ) cover on true
  left join lateral (
    select pl.name, pl.slug, n.name as neighborhood_name
    from public.post_places pp
    join public.places pl on pl.id = pp.place_id
    left join public.neighborhoods n on n.id = pl.neighborhood_id
    where pp.post_id = m.id order by pp.position limit 1
  ) fp on true
  order by
    case when p_sort = 'new' then extract(epoch from m.published_at)::double precision else m.score end desc,
    m.id
  limit (select lim from params)
  offset (select off from params);
$$;

-- Lightweight place lookup for tagging and search suggestions.
create or replace function public.search_places(p_q text, p_limit integer default 8)
returns table (id uuid, slug text, name text, neighborhood_name text, category_name text, is_sample boolean)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  select pl.id, pl.slug, pl.name, n.name, c.name, pl.is_sample
  from public.places pl
  left join public.neighborhoods n on n.id = pl.neighborhood_id
  left join public.categories c on c.id = pl.category_id
  where pl.status = 'active'
    and (coalesce(trim(p_q), '') = ''
         or pl.search @@ public.to_prefix_tsquery(p_q)
         or pl.name % p_q)
  order by
    case when coalesce(trim(p_q), '') = '' then 0 else similarity(pl.name, p_q) end desc,
    pl.name
  limit least(greatest(coalesce(p_limit, 8), 1), 25);
$$;

-- ---------------------------------------------------------------------------
-- Authoring: one atomic, idempotent call creates or updates a draft/pending post.
-- The client generates p_post_id up front and uploads media to <uid>/<post_id>/…,
-- so a retried call updates the same post instead of creating a duplicate.
-- ---------------------------------------------------------------------------
create or replace function public.upsert_post(
  p_post_id uuid,
  p_title text,
  p_caption text,
  p_category_id smallint,
  p_occasions text[],
  p_budget smallint,
  p_tags text[],
  p_place_ids uuid[],
  p_media jsonb,
  p_submit boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_existing public.posts%rowtype;
  v_media jsonb;
  v_path text;
  v_tag text;
  v_pos integer := 0;
  v_status public.post_status := case when p_submit then 'pending' else 'draft' end;
begin
  if v_uid is null then
    raise exception 'Sign in required' using errcode = '42501';
  end if;
  if not public.is_active_user() then
    raise exception 'Your account can''t post right now' using errcode = '42501';
  end if;
  if p_post_id is null then
    raise exception 'Missing post id' using errcode = '22023';
  end if;
  if jsonb_typeof(p_media) <> 'array' or jsonb_array_length(p_media) not between 1 and 10 then
    raise exception 'Add between 1 and 10 photos' using errcode = '22023';
  end if;
  if cardinality(coalesce(p_tags, '{}')) > 10 then
    raise exception 'Up to 10 tags' using errcode = '22023';
  end if;
  if cardinality(coalesce(p_place_ids, '{}')) > 5 then
    raise exception 'Up to 5 places' using errcode = '22023';
  end if;
  if exists (
    select 1 from unnest(coalesce(p_place_ids, '{}')) pid
    where not exists (select 1 from public.places pl where pl.id = pid and pl.status = 'active')
  ) then
    raise exception 'Unknown place' using errcode = '22023';
  end if;
  if not exists (select 1 from public.categories c where c.id = p_category_id and c.is_active) then
    raise exception 'Unknown category' using errcode = '22023';
  end if;

  select * into v_existing from public.posts where id = p_post_id for update;
  if found then
    if v_existing.author_id <> v_uid then
      raise exception 'Not your post' using errcode = '42501';
    end if;
    if v_existing.status not in ('draft', 'pending', 'rejected') then
      raise exception 'Published posts can''t be edited' using errcode = '42501';
    end if;
    update public.posts set
      title = trim(p_title),
      caption = coalesce(trim(p_caption), ''),
      category_id = p_category_id,
      occasions = coalesce(p_occasions, '{}'),
      budget = p_budget,
      status = v_status,
      rejection_reason = null,
      submitted_at = case when p_submit then now() else submitted_at end
    where id = p_post_id;
  else
    perform public.enforce_rate_limit('post', 20, interval '1 hour');
    insert into public.posts (id, author_id, title, caption, category_id, occasions, budget, status, submitted_at)
    values (p_post_id, v_uid, trim(p_title), coalesce(trim(p_caption), ''), p_category_id,
            coalesce(p_occasions, '{}'), p_budget, v_status, case when p_submit then now() end);
  end if;

  -- Media: every path must live in the caller's folder for this post and already be uploaded.
  delete from public.post_media where post_id = p_post_id;
  for v_media in select value from jsonb_array_elements(p_media) loop
    v_path := v_media ->> 'storage_path';
    if v_path is null or v_path not like (v_uid::text || '/' || p_post_id::text || '/%') then
      raise exception 'Invalid media path' using errcode = '42501';
    end if;
    if not exists (select 1 from storage.objects o where o.bucket_id = 'post-media' and o.name = v_path) then
      raise exception 'Photo upload not found — try again' using errcode = '22023';
    end if;
    insert into public.post_media (post_id, position, storage_path, width, height, alt_text)
    values (p_post_id, v_pos, v_path, (v_media ->> 'width')::int, (v_media ->> 'height')::int,
            nullif(left(trim(v_media ->> 'alt_text'), 240), ''));
    v_pos := v_pos + 1;
  end loop;

  delete from public.post_tags where post_id = p_post_id;
  foreach v_tag in array coalesce(p_tags, '{}') loop
    v_tag := lower(trim(both '#' from trim(v_tag)));
    if v_tag !~ '^[[:alnum:]][[:alnum:]-]{0,29}$' then
      raise exception 'Invalid tag: %', v_tag using errcode = '22023';
    end if;
    insert into public.tags (slug) values (v_tag) on conflict (slug) do nothing;
    insert into public.post_tags (post_id, tag_id)
    select p_post_id, t.id from public.tags t where t.slug = v_tag
    on conflict do nothing;
  end loop;

  delete from public.post_places where post_id = p_post_id;
  insert into public.post_places (post_id, place_id, position)
  select p_post_id, pid, (ord - 1)::smallint
  from unnest(coalesce(p_place_ids, '{}')) with ordinality as x(pid, ord)
  on conflict do nothing;

  return p_post_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Moderation. Every RPC checks the trusted role table and writes the audit log.
-- ---------------------------------------------------------------------------
create or replace function public.require_moderator()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_moderator() then
    raise exception 'Moderator access required' using errcode = '42501';
  end if;
  return auth.uid();
end;
$$;

create or replace function public.moderate_post(p_post_id uuid, p_decision text, p_reason text default null)
returns public.post_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := public.require_moderator();
  v_post public.posts%rowtype;
  v_next public.post_status;
  v_action public.moderation_action_type;
begin
  select * into v_post from public.posts where id = p_post_id for update;
  if not found then
    raise exception 'Post not found' using errcode = 'P0002';
  end if;

  case p_decision
    when 'publish' then
      if v_post.status not in ('pending', 'rejected') then
        raise exception 'Only pending posts can be published' using errcode = '22023';
      end if;
      v_next := 'published'; v_action := 'post_published';
    when 'reject' then
      if v_post.status <> 'pending' then
        raise exception 'Only pending posts can be rejected' using errcode = '22023';
      end if;
      if coalesce(trim(p_reason), '') = '' then
        raise exception 'Give the author a reason' using errcode = '22023';
      end if;
      v_next := 'rejected'; v_action := 'post_rejected';
    when 'remove' then
      if v_post.status <> 'published' then
        raise exception 'Only published posts can be removed' using errcode = '22023';
      end if;
      if coalesce(trim(p_reason), '') = '' then
        raise exception 'A reason is required' using errcode = '22023';
      end if;
      v_next := 'removed'; v_action := 'post_removed';
    when 'restore' then
      if v_post.status <> 'removed' then
        raise exception 'Only removed posts can be restored' using errcode = '22023';
      end if;
      v_next := 'published'; v_action := 'post_restored';
    else
      raise exception 'Unknown decision' using errcode = '22023';
  end case;

  update public.posts set
    status = v_next,
    published_at = case when v_next = 'published' then coalesce(published_at, now()) else published_at end,
    rejection_reason = case when v_next in ('rejected', 'removed') then trim(p_reason) else null end
  where id = p_post_id;

  insert into public.moderation_actions (actor_id, action, target_type, target_id, reason, metadata)
  values (v_actor, v_action, 'post', p_post_id, nullif(trim(p_reason), ''),
          jsonb_build_object('from', v_post.status, 'to', v_next));
  return v_next;
end;
$$;

create or replace function public.resolve_report(
  p_report_id uuid, p_resolution text, p_note text default null, p_remove_post boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := public.require_moderator();
  v_report public.post_reports%rowtype;
begin
  select * into v_report from public.post_reports where id = p_report_id for update;
  if not found then
    raise exception 'Report not found' using errcode = 'P0002';
  end if;
  if p_resolution not in ('actioned', 'dismissed') then
    raise exception 'Unknown resolution' using errcode = '22023';
  end if;

  if p_remove_post then
    if p_resolution <> 'actioned' then
      raise exception 'Removing a post actions the report' using errcode = '22023';
    end if;
    if exists (select 1 from public.posts where id = v_report.post_id and status = 'published') then
      perform public.moderate_post(v_report.post_id, 'remove',
        coalesce(nullif(trim(p_note), ''), 'Removed after a report: ' || v_report.reason::text));
    end if;
    -- One removal resolves every open report on that post.
    update public.post_reports set
      status = 'actioned', resolved_by = v_actor, resolved_at = now(),
      resolution_note = nullif(trim(p_note), '')
    where post_id = v_report.post_id and status = 'open';
  else
    update public.post_reports set
      status = p_resolution::public.report_status, resolved_by = v_actor, resolved_at = now(),
      resolution_note = nullif(trim(p_note), '')
    where id = p_report_id;
  end if;

  insert into public.moderation_actions (actor_id, action, target_type, target_id, reason, metadata)
  values (v_actor,
          case when p_resolution = 'actioned' then 'report_actioned' else 'report_dismissed' end::public.moderation_action_type,
          'report', p_report_id, nullif(trim(p_note), ''),
          jsonb_build_object('post_id', v_report.post_id, 'removed_post', p_remove_post));
end;
$$;

create or replace function public.review_place_suggestion(
  p_suggestion_id uuid, p_decision text, p_note text default null,
  p_lat double precision default null, p_lng double precision default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := public.require_moderator();
  v_s public.place_suggestions%rowtype;
  v_slug text;
  v_place uuid;
begin
  select * into v_s from public.place_suggestions where id = p_suggestion_id for update;
  if not found then
    raise exception 'Suggestion not found' using errcode = 'P0002';
  end if;
  if v_s.status <> 'pending' then
    raise exception 'Suggestion already reviewed' using errcode = '22023';
  end if;

  if p_decision = 'approve' then
    v_slug := trim(both '-' from regexp_replace(lower(v_s.name), '[^a-z0-9]+', '-', 'g'));
    if v_slug = '' then v_slug := 'place'; end if;
    if exists (select 1 from public.places where slug = v_slug) then
      v_slug := left(v_slug, 70) || '-' || substr(md5(random()::text), 1, 6);
    end if;
    insert into public.places (slug, name, address, neighborhood_id, category_id, location)
    values (v_slug, v_s.name, v_s.address, v_s.neighborhood_id, v_s.category_id,
            case when p_lat is not null and p_lng is not null
              then extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography end)
    returning id into v_place;
    update public.place_suggestions set
      status = 'approved', reviewed_by = v_actor, reviewed_at = now(),
      review_note = nullif(trim(p_note), ''), created_place_id = v_place
    where id = p_suggestion_id;
    insert into public.moderation_actions (actor_id, action, target_type, target_id, reason, metadata)
    values (v_actor, 'suggestion_approved', 'suggestion', p_suggestion_id, nullif(trim(p_note), ''),
            jsonb_build_object('place_id', v_place));
  elsif p_decision = 'reject' then
    update public.place_suggestions set
      status = 'rejected', reviewed_by = v_actor, reviewed_at = now(), review_note = nullif(trim(p_note), '')
    where id = p_suggestion_id;
    insert into public.moderation_actions (actor_id, action, target_type, target_id, reason)
    values (v_actor, 'suggestion_rejected', 'suggestion', p_suggestion_id, nullif(trim(p_note), ''));
  else
    raise exception 'Unknown decision' using errcode = '22023';
  end if;
  return v_place;
end;
$$;

create or replace function public.set_user_suspended(p_user_id uuid, p_suspended boolean, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := public.require_moderator();
begin
  if p_user_id = v_actor then
    raise exception 'You can''t suspend yourself' using errcode = '22023';
  end if;
  if exists (select 1 from public.user_roles where user_id = p_user_id) then
    raise exception 'Moderators can''t be suspended here' using errcode = '42501';
  end if;
  if p_suspended and coalesce(trim(p_reason), '') = '' then
    raise exception 'A reason is required' using errcode = '22023';
  end if;
  update public.profiles
  set suspended_at = case when p_suspended then coalesce(suspended_at, now()) else null end
  where id = p_user_id;
  if not found then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
  insert into public.moderation_actions (actor_id, action, target_type, target_id, reason)
  values (v_actor, case when p_suspended then 'user_suspended' else 'user_unsuspended' end::public.moderation_action_type,
          'profile', p_user_id, nullif(trim(p_reason), ''));
end;
$$;

-- ---------------------------------------------------------------------------
-- Account deletion. Clients remove their storage folders first (storage objects
-- can't be deleted from SQL); posts, saves and collections cascade; reports,
-- suggestions and audit rows are kept with the user reference set to null.
-- ---------------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Sign in required' using errcode = '42501';
  end if;
  delete from auth.users where id = v_uid;
end;
$$;
