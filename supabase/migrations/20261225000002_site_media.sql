-- Website photos and the Home banner video that admins swap without a code change.
-- One row per photo spot an admin has replaced; no row means the bundled photo.
-- Spot names are checked by the app (src/content/site-slots.ts).
create table public.site_media (
  slot text primary key check (slot ~ '^[a-z][a-z0-9_]{1,39}$'),
  image_url text,
  alt text check (char_length(alt) <= 160),
  video_url text,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);
create trigger site_media_updated_at before update on public.site_media
  for each row execute function public.set_updated_at();
alter table public.site_media enable row level security;
create policy "site media: anyone reads" on public.site_media for select to anon, authenticated using (true);
create policy "site media: admin write" on public.site_media for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant all on public.site_media to anon, authenticated, service_role;

-- Gallery videos are YouTube links; their thumbnail goes in image_url.
alter table public.gallery_images add column youtube_id text check (youtube_id ~ '^[A-Za-z0-9_-]{11}$');

-- The banner video sits in the public bucket beside the photos.
-- The app still caps photos at 5 MB (MAX_PHOTO_BYTES) and videos at 25 MB.
update storage.buckets
set file_size_limit = 26214400,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']
where id = 'public-media';

notify pgrst, 'reload schema';
