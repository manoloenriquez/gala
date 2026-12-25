-- Gala — helper functions and triggers.
-- All security definer functions pin search_path = '' and fully qualify names.

-- ---------------------------------------------------------------------------
-- Authorization helpers (used by RLS; security definer avoids policy recursion)
-- ---------------------------------------------------------------------------
create or replace function public.is_moderator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles r where r.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.suspended_at is null
  );
$$;

create or replace function public.can_view_post(p_post_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.posts p
    where p.id = p_post_id
      and (p.status = 'published' or p.author_id = (select auth.uid()) or public.is_moderator())
  );
$$;

create or replace function public.can_view_collection(p_collection_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.collections c
    where c.id = p_collection_id
      and (c.is_public or c.owner_id = (select auth.uid()) or public.is_moderator())
  );
$$;

create or replace function public.owns_collection(p_collection_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.collections c
    where c.id = p_collection_id and c.owner_id = (select auth.uid())
  );
$$;

-- ---------------------------------------------------------------------------
-- Rate limiting: atomic per (user, action) via a transaction-scoped advisory lock.
-- ---------------------------------------------------------------------------
create or replace function public.enforce_rate_limit(p_action text, p_max integer, p_window interval)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_count integer;
begin
  if v_uid is null then
    raise exception 'Sign in required' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text || ':' || p_action, 0));
  select count(*) into v_count
  from public.rate_limit_events e
  where e.user_id = v_uid and e.action = p_action and e.created_at > now() - p_window;
  if v_count >= p_max then
    raise exception 'You''re doing that too often. Try again later.'
      using errcode = 'P0429', hint = 'rate_limited';
  end if;
  insert into public.rate_limit_events (user_id, action) values (v_uid, p_action);
  -- Opportunistic cleanup keeps the table small without a cron job.
  delete from public.rate_limit_events e
  where e.user_id = v_uid and e.action = p_action and e.created_at < now() - interval '1 day';
end;
$$;

create or replace function public.rate_limit_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Seeds and service tasks run without a JWT; only end users are limited.
  if auth.uid() is null then
    return new;
  end if;
  perform public.enforce_rate_limit(tg_argv[0], tg_argv[1]::integer, tg_argv[2]::interval);
  return new;
end;
$$;

create trigger post_reports_rate_limit before insert on public.post_reports
  for each row execute function public.rate_limit_trigger('report', '20', '1 hour');
create trigger place_suggestions_rate_limit before insert on public.place_suggestions
  for each row execute function public.rate_limit_trigger('suggestion', '10', '1 hour');
create trigger collections_rate_limit before insert on public.collections
  for each row execute function public.rate_limit_trigger('collection', '30', '1 hour');
create trigger post_saves_rate_limit before insert on public.post_saves
  for each row execute function public.rate_limit_trigger('save', '300', '1 hour');

-- ---------------------------------------------------------------------------
-- Timestamps
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger places_touch before update on public.places
  for each row execute function public.touch_updated_at();
-- Counter and search maintenance must not bump updated_at; only author-visible content does.
create trigger posts_touch before update of title, caption, category_id, occasions, budget, status on public.posts
  for each row execute function public.touch_updated_at();
create trigger collections_touch before update on public.collections
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Profiles are created with the auth user.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_base text;
  v_username text;
  v_display text;
  v_try integer := 0;
begin
  v_base := lower(regexp_replace(
    coalesce(nullif(v_meta ->> 'username', ''), split_part(coalesce(new.email, 'guest'), '@', 1)),
    '[^a-z0-9_]', '', 'gi'
  ));
  if char_length(v_base) < 3 then
    v_base := v_base || 'gala';
  end if;
  v_base := left(v_base, 18);
  v_username := v_base;
  while exists (select 1 from public.profiles where username = v_username::extensions.citext) loop
    v_try := v_try + 1;
    v_username := v_base || '_' || floor(random() * 9000 + 1000)::int;
    if v_try > 20 then
      v_username := 'user_' || replace(left(new.id::text, 12), '-', '');
      exit;
    end if;
  end loop;

  v_display := left(coalesce(
    nullif(trim(v_meta ->> 'display_name'), ''),
    nullif(trim(v_meta ->> 'full_name'), ''),
    v_username
  ), 40);

  insert into public.profiles (id, username, display_name)
  values (new.id, v_username, v_display);
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Clients may not change moderation/sample flags on their own profile.
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null and not public.is_moderator() then
    new.is_sample := old.is_sample;
    new.suspended_at := old.suspended_at;
    new.created_at := old.created_at;
  end if;
  if new.avatar_path is distinct from old.avatar_path and new.avatar_path is not null
     and auth.uid() is not null and new.avatar_path not like (auth.uid()::text || '/%') then
    raise exception 'Avatar must be uploaded to your own folder' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_update();

-- ---------------------------------------------------------------------------
-- Save counters
-- ---------------------------------------------------------------------------
create or replace function public.sync_save_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set save_count = save_count + 1 where id = new.post_id;
  elsif tg_op = 'DELETE' then
    update public.posts set save_count = greatest(save_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end;
$$;

create trigger post_saves_count after insert or delete on public.post_saves
  for each row execute function public.sync_save_count();

-- ---------------------------------------------------------------------------
-- Post search document: title (A), tags + places + neighborhoods (B), caption + category (C).
-- Rebuilt whenever any contributing row changes.
-- ---------------------------------------------------------------------------
create or replace function public.build_post_search(p_post_id uuid, p_title text, p_caption text, p_category_id smallint)
returns tsvector
language sql
stable
security definer
set search_path = ''
as $$
  select
    setweight(to_tsvector('simple', coalesce(p_title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce((
      select string_agg(replace(t.slug, '-', ' '), ' ')
      from public.post_tags pt join public.tags t on t.id = pt.tag_id
      where pt.post_id = p_post_id
    ), '')), 'B') ||
    setweight(to_tsvector('simple', coalesce((
      select string_agg(pl.name || ' ' || coalesce(n.name, ''), ' ')
      from public.post_places pp
      join public.places pl on pl.id = pp.place_id
      left join public.neighborhoods n on n.id = pl.neighborhood_id
      where pp.post_id = p_post_id
    ), '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(p_caption, '') || ' ' || coalesce((
      select c.name from public.categories c where c.id = p_category_id
    ), '')), 'C');
$$;

create or replace function public.posts_search_trigger()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.search := public.build_post_search(new.id, new.title, new.caption, new.category_id);
  return new;
end;
$$;

create trigger posts_search before insert or update of title, caption, category_id on public.posts
  for each row execute function public.posts_search_trigger();

create or replace function public.refresh_post_search(p_post_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.posts p
  set search = public.build_post_search(p.id, p.title, p.caption, p.category_id)
  where p.id = p_post_id;
$$;

create or replace function public.post_children_search_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.refresh_post_search(coalesce(new.post_id, old.post_id));
  return null;
end;
$$;

create trigger post_tags_search after insert or delete on public.post_tags
  for each row execute function public.post_children_search_trigger();
create trigger post_places_search after insert or delete on public.post_places
  for each row execute function public.post_children_search_trigger();

create or replace function public.places_rename_search_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.posts p
  set search = public.build_post_search(p.id, p.title, p.caption, p.category_id)
  where p.id in (select pp.post_id from public.post_places pp where pp.place_id = new.id);
  return null;
end;
$$;

create trigger places_rename_search after update of name, neighborhood_id on public.places
  for each row execute function public.places_rename_search_trigger();

-- Prefix-matching tsquery for search-as-you-type ("matc caf" → matc:* & caf:*).
create or replace function public.to_prefix_tsquery(p_q text)
returns tsquery
language sql
immutable
set search_path = ''
as $$
  select case
    when coalesce(trim(p_q), '') = '' then null
    else (
      select to_tsquery('simple', string_agg(w || ':*', ' & '))
      from (
        select regexp_replace(lower(w), '[^[:alnum:]]', '', 'g') as w
        from regexp_split_to_table(p_q, '\s+') as w
      ) words
      where w <> ''
    )
  end;
$$;
