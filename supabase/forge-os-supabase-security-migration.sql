-- Forge OS: Idempotent Supabase security hardening migration
-- Paste and run in the Supabase SQL Editor on an existing database.
-- Safe to re-run; matches the hardened constraints and RLS policies in
-- supabase/schema.sql, supabase/storage.sql, supabase/photos.sql, and supabase/push.sql.

begin;

-- 1. profiles.avatar_path: enforce length, own-folder prefix, and no path traversal
alter table public.profiles drop constraint if exists profiles_avatar_path_safe;
alter table public.profiles add constraint profiles_avatar_path_safe
  check (
    avatar_path is null
    or (
      char_length(avatar_path) <= 200
      and position('..' in avatar_path) = 0
      and avatar_path like id::text || '/%'
    )
  );

-- 2. follows_update: allow followee to accept pending requests only (prevent downgrade to pending)
drop policy if exists follows_update on public.follows;
create policy follows_update on public.follows for update to authenticated
  using (followee_id = auth.uid() and status = 'pending')
  with check (followee_id = auth.uid() and status = 'accepted');

-- 3. kudos_select: hide kudos from blocked users (matching comments_select)
drop policy if exists kudos_select on public.kudos;
create policy kudos_select on public.kudos for select to authenticated
  using (
    public.can_view_post_id(post_id)
    and not public.is_blocked_between(auth.uid(), user_id)
  );

-- 4. storage post-photos policies: add explicit WITH CHECK on update and author-folder check on select
drop policy if exists post_photos_update on storage.objects;
create policy post_photos_update on storage.objects for update to authenticated
  using (bucket_id = 'post-photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'post-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists post_photos_select on storage.objects;
create policy post_photos_select on storage.objects for select to authenticated
  using (
    bucket_id = 'post-photos' and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1 from public.posts p
        where p.photo_path = storage.objects.name
          and (storage.foldername(storage.objects.name))[1] = p.author_id::text
          and public.can_view_post(p.author_id, p.visibility)
      )
    )
  );

-- 5. posts.photo_path: block '..' traversal and restrict to strict author/uuid(/file) pattern
alter table public.posts drop constraint if exists posts_photo_path_own_folder;
alter table public.posts add constraint posts_photo_path_own_folder
  check (
    photo_path is null
    or (
      char_length(photo_path) <= 200
      and position('..' in photo_path) = 0
      and photo_path ~ ('^' || author_id::text || '/[0-9a-fA-F-]+(/[A-Za-z0-9._-]+)?$')
    )
  );

-- 6. push_subscriptions: require https:// endpoints without embedded credentials and bound muted array
alter table public.push_subscriptions drop constraint if exists push_subscriptions_endpoint_check;
alter table public.push_subscriptions add constraint push_subscriptions_endpoint_check
  check (char_length(endpoint) between 9 and 1000 and endpoint ~ '^https://[^[:space:]@]+/');

alter table public.push_subscriptions drop constraint if exists push_subscriptions_muted_check;
alter table public.push_subscriptions add constraint push_subscriptions_muted_check
  check (cardinality(muted) <= 20);

commit;
