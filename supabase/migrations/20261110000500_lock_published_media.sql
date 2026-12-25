-- Published (or moderator-removed) post photos are immutable through the Storage API.
-- Without this, an author could overwrite or delete an image of a moderated post directly,
-- bypassing review. Authors delete a post first (cascading post_media), then its files.

create or replace function public.is_locked_media(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.post_media pm
    join public.posts p on p.id = pm.post_id
    where pm.storage_path = p_path and p.status in ('published', 'removed')
  );
$$;
revoke execute on function public.is_locked_media(text) from public, anon;
grant execute on function public.is_locked_media(text) to authenticated;

drop policy "gala: update own uploads" on storage.objects;
drop policy "gala: delete own uploads" on storage.objects;

create policy "gala: update own uploads" on storage.objects for update to authenticated
  using (
    bucket_id in ('post-media', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and not public.is_locked_media(name)
  )
  with check (bucket_id in ('post-media', 'avatars') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "gala: delete own uploads" on storage.objects for delete to authenticated
  using (
    bucket_id in ('post-media', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and not public.is_locked_media(name)
  );
