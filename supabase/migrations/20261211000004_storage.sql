-- Natural Fitness Gym: storage buckets.
-- public-media: website photos, readable by anyone, written by admins.
-- member-photos: private; object path is <member_id>/<uuid>.<ext>.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('public-media', 'public-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('member-photos', 'member-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "public media: anyone reads" on storage.objects for select to anon, authenticated
  using (bucket_id = 'public-media');
create policy "public media: admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'public-media' and public.is_admin());
create policy "public media: admin update" on storage.objects for update to authenticated
  using (bucket_id = 'public-media' and public.is_admin())
  with check (bucket_id = 'public-media' and public.is_admin());
create policy "public media: admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'public-media' and public.is_admin());

create policy "member photos: read" on storage.objects for select to authenticated
  using (
    bucket_id = 'member-photos'
    and (public.is_staff() or (storage.foldername(name))[1] = public.current_member_id()::text)
  );
create policy "member photos: insert" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'member-photos'
    and (public.is_admin() or (storage.foldername(name))[1] = public.current_member_id()::text)
  );
create policy "member photos: update" on storage.objects for update to authenticated
  using (
    bucket_id = 'member-photos'
    and (public.is_admin() or (storage.foldername(name))[1] = public.current_member_id()::text)
  )
  with check (
    bucket_id = 'member-photos'
    and (public.is_admin() or (storage.foldername(name))[1] = public.current_member_id()::text)
  );
create policy "member photos: delete" on storage.objects for delete to authenticated
  using (
    bucket_id = 'member-photos'
    and (public.is_admin() or (storage.foldername(name))[1] = public.current_member_id()::text)
  );
