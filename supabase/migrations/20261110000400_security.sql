-- Gala — grants, row level security and storage policies.
-- Principle: start from nothing, grant per column, and let RLS decide per row.

-- ---------------------------------------------------------------------------
-- Reset Supabase's default broad grants
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from public, anon, authenticated;

-- Enable RLS everywhere (also on tables clients can't reach, as defence in depth).
alter table public.categories enable row level security;
alter table public.neighborhoods enable row level security;
alter table public.tags enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.places enable row level security;
alter table public.place_saves enable row level security;
alter table public.posts enable row level security;
alter table public.post_media enable row level security;
alter table public.post_places enable row level security;
alter table public.post_tags enable row level security;
alter table public.post_saves enable row level security;
alter table public.collections enable row level security;
alter table public.collection_items enable row level security;
alter table public.place_suggestions enable row level security;
alter table public.post_reports enable row level security;
alter table public.moderation_actions enable row level security;
alter table public.analytics_events enable row level security;
alter table public.rate_limit_events enable row level security;

-- ---------------------------------------------------------------------------
-- Function execution
-- ---------------------------------------------------------------------------
grant execute on function public.is_moderator() to anon, authenticated;
grant execute on function public.is_active_user() to anon, authenticated;
grant execute on function public.can_view_post(uuid) to anon, authenticated;
grant execute on function public.can_view_collection(uuid) to anon, authenticated;
grant execute on function public.owns_collection(uuid) to authenticated;
grant execute on function public.to_prefix_tsquery(text) to anon, authenticated;
grant execute on function public.search_posts(text, text, text, text[], text, integer, double precision, double precision, integer, text, uuid, uuid, integer, integer) to anon, authenticated;
grant execute on function public.search_places(text, integer) to anon, authenticated;
grant execute on function public.upsert_post(uuid, text, text, smallint, text[], smallint, text[], uuid[], jsonb, boolean) to authenticated;
grant execute on function public.moderate_post(uuid, text, text) to authenticated;
grant execute on function public.resolve_report(uuid, text, text, boolean) to authenticated;
grant execute on function public.review_place_suggestion(uuid, text, text, double precision, double precision) to authenticated;
grant execute on function public.set_user_suspended(uuid, boolean, text) to authenticated;
grant execute on function public.delete_my_account() to authenticated;
-- Internal helpers (enforce_rate_limit, require_moderator, build_post_search, refresh_post_search,
-- trigger functions) are intentionally not executable by clients.

-- ---------------------------------------------------------------------------
-- Reference data: public read
-- ---------------------------------------------------------------------------
grant select on public.categories, public.neighborhoods, public.tags to anon, authenticated;
create policy "categories are public" on public.categories for select using (true);
create policy "neighborhoods are public" on public.neighborhoods for select using (true);
create policy "tags are public" on public.tags for select using (true);

-- ---------------------------------------------------------------------------
-- Profiles: public columns only; suspended_at is visible to its owner and moderators via RPC-free select
-- ---------------------------------------------------------------------------
grant select (id, username, display_name, bio, avatar_path, is_sample, created_at)
  on public.profiles to anon, authenticated;
grant update (username, display_name, bio, avatar_path) on public.profiles to authenticated;
create policy "profiles are public" on public.profiles for select using (true);
create policy "users update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Own suspension status (so the app can explain why posting is disabled).
create or replace function public.my_account_status()
returns table (is_moderator boolean, suspended_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_moderator(), p.suspended_at from public.profiles p where p.id = (select auth.uid());
$$;
revoke execute on function public.my_account_status() from public, anon;
grant execute on function public.my_account_status() to authenticated;

-- user_roles: no client access at all (read through is_moderator()).

-- ---------------------------------------------------------------------------
-- Places: public read of active places; writes only via moderation RPCs
-- ---------------------------------------------------------------------------
grant select on public.places to anon, authenticated;
create policy "active places are public" on public.places for select
  using (status = 'active' or public.is_moderator());

grant select, delete on public.place_saves to authenticated;
grant insert (place_id) on public.place_saves to authenticated;
create policy "own place saves" on public.place_saves for select to authenticated
  using (user_id = (select auth.uid()));
create policy "save places" on public.place_saves for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_active_user());
create policy "unsave places" on public.place_saves for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Posts: published are public; authors see their own in any state; moderators see all.
-- All writes except delete go through upsert_post / moderate_post.
-- ---------------------------------------------------------------------------
grant select on public.posts to anon, authenticated;
grant delete on public.posts to authenticated;
create policy "visible posts" on public.posts for select
  using (status = 'published' or author_id = (select auth.uid()) or public.is_moderator());
create policy "authors delete own posts" on public.posts for delete to authenticated
  using (author_id = (select auth.uid()));

grant select on public.post_media, public.post_places, public.post_tags to anon, authenticated;
create policy "media of visible posts" on public.post_media for select using (public.can_view_post(post_id));
create policy "places of visible posts" on public.post_places for select using (public.can_view_post(post_id));
create policy "tags of visible posts" on public.post_tags for select using (public.can_view_post(post_id));

-- ---------------------------------------------------------------------------
-- Saves: private to the saver
-- ---------------------------------------------------------------------------
grant select, delete on public.post_saves to authenticated;
-- anon needs the privilege so search_posts can evaluate viewer_saved; RLS returns no rows to anon.
grant select on public.post_saves to anon;
grant insert (post_id) on public.post_saves to authenticated;
create policy "own saves" on public.post_saves for select to authenticated
  using (user_id = (select auth.uid()));
create policy "save published posts" on public.post_saves for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.is_active_user()
    and exists (select 1 from public.posts p where p.id = post_id and p.status = 'published')
  );
create policy "unsave" on public.post_saves for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Collections: public ones are readable by anyone with the link
-- ---------------------------------------------------------------------------
grant select on public.collections to anon, authenticated;
grant insert (title, description, is_public) on public.collections to authenticated;
grant update (title, description, is_public) on public.collections to authenticated;
grant delete on public.collections to authenticated;
create policy "visible collections" on public.collections for select
  using (is_public or owner_id = (select auth.uid()) or public.is_moderator());
create policy "create own collections" on public.collections for insert to authenticated
  with check (owner_id = (select auth.uid()) and public.is_active_user());
create policy "edit own collections" on public.collections for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "delete own collections" on public.collections for delete to authenticated
  using (owner_id = (select auth.uid()));

grant select on public.collection_items to anon, authenticated;
grant insert (collection_id, post_id) on public.collection_items to authenticated;
grant delete on public.collection_items to authenticated;
create policy "items of visible collections" on public.collection_items for select
  using (public.can_view_collection(collection_id) and public.can_view_post(post_id));
create policy "add to own collections" on public.collection_items for insert to authenticated
  with check (
    public.owns_collection(collection_id)
    and public.is_active_user()
    and exists (select 1 from public.posts p where p.id = post_id and p.status = 'published')
  );
create policy "remove from own collections" on public.collection_items for delete to authenticated
  using (public.owns_collection(collection_id));

-- ---------------------------------------------------------------------------
-- Reports & suggestions: submit as yourself, read your own; moderators read all
-- ---------------------------------------------------------------------------
grant select on public.post_reports to authenticated;
grant insert (post_id, reason, details) on public.post_reports to authenticated;
create policy "own or moderated reports" on public.post_reports for select to authenticated
  using (reporter_id = (select auth.uid()) or public.is_moderator());
create policy "report visible posts" on public.post_reports for insert to authenticated
  with check (
    reporter_id = (select auth.uid())
    and public.is_active_user()
    and public.can_view_post(post_id)
    and not exists (select 1 from public.posts p where p.id = post_id and p.author_id = (select auth.uid()))
  );

grant select on public.place_suggestions to authenticated;
grant insert (name, address, neighborhood_id, category_id, notes) on public.place_suggestions to authenticated;
create policy "own or moderated suggestions" on public.place_suggestions for select to authenticated
  using (submitted_by = (select auth.uid()) or public.is_moderator());
create policy "suggest places" on public.place_suggestions for insert to authenticated
  with check (submitted_by = (select auth.uid()) and public.is_active_user());

grant select on public.moderation_actions to authenticated;
create policy "moderators read audit log" on public.moderation_actions for select to authenticated
  using (public.is_moderator());

-- ---------------------------------------------------------------------------
-- Analytics: write-only, user_id derived server-side
-- ---------------------------------------------------------------------------
grant insert (event, platform, anon_id, props) on public.analytics_events to anon, authenticated;
create policy "record analytics" on public.analytics_events for insert to anon, authenticated
  with check (user_id is not distinct from (select auth.uid()));

-- rate_limit_events: no client access.

-- ---------------------------------------------------------------------------
-- Storage
-- Buckets are public-read (photos are meant to be shared) with unguessable object names.
-- Writes are restricted to the caller's own top-level folder.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('post-media', 'post-media', true, 8388608, array['image/jpeg', 'image/png', 'image/webp']),
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "gala: read own uploads" on storage.objects for select to authenticated
  using (bucket_id in ('post-media', 'avatars') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "gala: upload to own folder" on storage.objects for insert to authenticated
  with check (
    bucket_id in ('post-media', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.is_active_user()
  );
create policy "gala: update own uploads" on storage.objects for update to authenticated
  using (bucket_id in ('post-media', 'avatars') and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id in ('post-media', 'avatars') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "gala: delete own uploads" on storage.objects for delete to authenticated
  using (bucket_id in ('post-media', 'avatars') and (storage.foldername(name))[1] = (select auth.uid())::text);
