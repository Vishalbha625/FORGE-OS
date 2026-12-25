-- Puts a test database back to the rules version 1.1 shipped with, so run.sh
-- can check that forge-os-supabase-security-migration.sql really fixes an
-- existing project. NOT for production.
alter table public.profiles drop constraint if exists profiles_avatar_path_check, drop constraint if exists profiles_check;

drop policy follows_update on public.follows;
create policy follows_update on public.follows for update to authenticated
  using (followee_id = auth.uid()) with check (followee_id = auth.uid());

drop policy kudos_select on public.kudos;
create policy kudos_select on public.kudos for select to authenticated
  using (public.can_view_post_id(post_id));

drop policy post_photos_update on storage.objects;
create policy post_photos_update on storage.objects for update to authenticated
  using (bucket_id = 'post-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy post_photos_select on storage.objects;
create policy post_photos_select on storage.objects for select to authenticated
  using (
    bucket_id = 'post-photos' and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1 from public.posts p
        where p.photo_path = storage.objects.name and public.can_view_post(p.author_id, p.visibility)
      )
    )
  );

alter table public.posts drop constraint posts_photo_path_own_folder;
alter table public.posts add constraint posts_photo_path_own_folder
  check (photo_path is null or photo_path like author_id::text || '/%');

alter table public.push_subscriptions drop constraint push_subscriptions_endpoint_check, drop constraint push_subscriptions_muted_check;
alter table public.push_subscriptions add constraint push_subscriptions_endpoint_check check (char_length(endpoint) between 1 and 1000);
