# Site Photos And Videos Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An admin can swap every photo on the public website (Home banner, Who we are, facility cards, coaching banner, page headers…) from the dashboard, put a short silent video behind the Home banner, and add YouTube videos to the gallery, with no code change and no redeploy.

**Architecture:** The bundled photos in `src/content/images.ts` stay as defaults. A new `site_media` table holds one row per photo spot the admin has replaced (photo URL, description, and for the Home banner a video URL). A pure resolver merges those rows over the defaults into one `SiteImages` object; the public pages read it through a cached `getSiteImages()` and pass each photo to its section as a prop. Photos upload through server actions as today (Supabase `public-media` bucket). The banner video is too big for a server action, so the browser uploads it straight to Supabase with a signed upload URL the server hands out. Gallery videos are YouTube links stored on `gallery_images` (`youtube_id`), shown with a play badge and played in the existing lightbox.

**Tech Stack:** Next.js 16.5 (cacheComponents, server actions), React 19, Supabase (Postgres + Storage, `@supabase/storage-js` 2.120: `createSignedUploadUrl`, `uploadToSignedUrl`, `exists`), zod, Tailwind 4, lucide-react, Vitest + Testing Library, Playwright (scratchpad script only).

**Spec:** The user's request (2026-12-25, Banglish, with five screenshots of the Home page: banner, Who we are, facility cards, coaching banner, why-cards): "update the admin panel so the admin can add photos and videos very easily." No separate spec document; the rulings below stand in for one.

## Global Constraints

- Branch `site-photos-videos` cut from `main` (06b23b5). Local only: no push, no deploy, no `supabase db push` to production. Those wait for the user's yes after the work is done.
- Apply the migration to the local database with `npx supabase migration up --local`. Never run `npm run db:reset`, `supabase db reset` or `npm run test:e2e`: they wipe the user's local data.
- Never read, print or edit `.env.local`. The dev server that is already running (port 3000, background task) uses the local Supabase.
- Photos: JPG, PNG or WebP, at most 5 MB after the browser shrinks them (`MAX_PHOTO_BYTES`, unchanged). Banner video: MP4 or WebM, at most 25 MB (`MAX_VIDEO_BYTES = 25 * 1024 * 1024`).
- Empty photo description falls back to the alt text `Inside Natural Fitness Gym`.
- Copy in the dashboard is plain English in the dashboard's tone; the strings quoted in this plan are exact.
- Stage files by explicit path. Commit messages are plain sentences ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

### Rulings (made for the user; each can be reversed)

1. **Fixed photo spots, not a media library.** 15 spots, each labelled with where it shows. Cost if wrong: a library can be added later on top of the same table.
2. **One spot can show in two places** (the coaching banner also tops the Trainers page), as the site does today; the card says so. Cost if wrong: split a spot into two keys.
3. **"Use original photo"** puts the bundled photo back and deletes the upload.
4. **Only the Home banner takes an uploaded video.** It plays muted and looping behind the headline. Phones (under 768 px wide) and visitors who turn off motion get the photo, which saves their data and the Supabase bandwidth. Cost if wrong: drop the width check in `HERO_VIDEO_QUERY`.
5. **Gallery videos are YouTube links, not uploads.** Phone videos are often over 100 MB, past Supabase's upload cap; YouTube streams them free and fits the visitor's connection.
6. **Big phone photos are shrunk in the browser** (long edge 2400 px, JPEG 85%) when they are over 5 MB, so "too large" stops happening. This also helps the gallery and member photo uploads, which share the picker.
7. **Out of scope:** the logo, the social share image (`og.jpg`), program fallback photos, trainer photos (already uploadable on the trainer page).

## Review Focus

1. After saving a photo the public page must show it straight away, not after the cache expires: every write calls `updateTag(TAGS.media)`. Pinned by the browser check in Task 7.
2. A failed save must leave the old photo in place and no stray file behind: upload new → save row → delete old; if the row save fails, delete the new file. Pinned by the reviewer reading `saveSitePhoto`, plus the DB test that a trainer cannot write the row (Task 1).
3. A tampered form (unknown spot name, a video path outside `site/hero-video-…`) must be refused. Pinned by the `isSlotKey` and `isHeroVideoPath` tests in Tasks 2 and 4.
4. Phones and reduced-motion visitors must never download the video. Pinned by the `HeroVideo` test with `matchMedia` returning false (Task 3).
5. Real-world YouTube links (`youtu.be/…?si=…`, Shorts, `m.youtube.com`) must work and look-alike hosts must not. Pinned by the `youtubeId` tests (Task 5).

---

### Task 1: Database: photo spots table, gallery video column, video in the bucket

**Files:**
- Create: `supabase/migrations/20261225000002_site_media.sql`
- Modify: `src/lib/supabase/database.types.ts` (regenerated)
- Test: `tests/db/site-media.test.ts`

**Interfaces:**
- Produces: table `public.site_media(slot text pk, image_url text null, alt text null, video_url text null, updated_by uuid null, updated_at timestamptz)`; column `public.gallery_images.youtube_id text null`; bucket `public-media` accepts `video/mp4`, `video/webm` up to 26214400 bytes.

- [ ] **Step 1: Write the failing DB tests** (helpers: `anonClient`, `signedIn`, `DEMO` from `tests/db/helpers.ts`; `admin`, `trainer`, `member` are signed-in clients from `beforeAll`, `tag = String(Date.now()).slice(-6)`; clean up every row and file you create)

```ts
describe("site_media", () => {
  it("anyone can read the photo spots", async () => {
    const { error } = await anonClient().from("site_media").select("slot");
    expect(error).toBeNull();
  });
  it("a trainer cannot change a spot; an admin can", async () => {
    const row = { slot: `test_${tag}`, image_url: "https://example.com/a.jpg" };
    expect((await trainer.from("site_media").upsert(row)).error).not.toBeNull();
    expect((await admin.from("site_media").upsert(row)).error).toBeNull();
  });
  it("rejects a badly formed spot name", async () => {
    expect((await admin.from("site_media").upsert({ slot: "Bad Name!" })).error).not.toBeNull();
  });
});
describe("public-media videos", () => {
  it("an admin can upload an MP4 under site/; a member cannot", async () => {
    const mp4 = () => new Blob([new Uint8Array(64)], { type: "video/mp4" });
    expect((await admin.storage.from("public-media").upload(`site/test-${tag}.mp4`, mp4())).error).toBeNull();
    expect((await member.storage.from("public-media").upload(`site/m-${tag}.mp4`, mp4())).error).not.toBeNull();
  });
});
describe("gallery youtube_id", () => {
  it("rejects an id that is not 11 YouTube characters", async () => {
    const { error } = await admin.from("gallery_images").insert({ image_url: "https://i.ytimg.com/vi/x/hqdefault.jpg", category: "training", youtube_id: "bad" });
    expect(error).not.toBeNull();
  });
});
```

- [ ] **Step 2: Run and watch them fail**

Run: `npm run test:db -- tests/db/site-media.test.ts`
Expected: FAIL (relation `site_media` does not exist; MP4 refused by the bucket's mime list).

- [ ] **Step 3: Write the migration** (exact SQL)

```sql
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
create trigger site_media_set_updated_at before update on public.site_media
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
```

- [ ] **Step 4: Apply locally, regenerate types, run the tests**

Run: `npx supabase migration up --local` then `npm run db:types` then `npm run test:db -- tests/db/site-media.test.ts`
Expected: migration applied; `database.types.ts` gains `site_media` and `gallery_images.youtube_id`; tests PASS. Then `npm run test:db` → all files pass (44 + the new ones).

- [ ] **Step 5: Commit** the migration, types, test (and this plan file).

---

### Task 2: Photo spot list and the resolver

**Files:**
- Create: `src/content/site-slots.ts`, `src/content/site-slots.test.ts`
- Modify: `src/content/images.ts` (`credit` becomes optional on `SiteImage`), `src/lib/data/tags.ts`, `src/lib/data/public.ts`

**Interfaces:**
- Produces (in `src/content/site-slots.ts`):
  - `type SlotKey = "hero" | "about_room" | "about_coaching" | "why_us" | "facility_strength" | "facility_weightlifting" | "facility_cardio" | "facility_free_weights" | "facility_personal_training" | "facility_lockers" | "trainers_band" | "testimonials" | "plans" | "programs_header" | "contact"`
  - `type SiteSlot = { key: SlotKey; label: string; shownOn: string; group: "home" | "pages"; shape: "wide" | "tall" | "card"; fallback: SiteImage; video?: true }`
  - `const SITE_SLOTS: readonly SiteSlot[]` (order below = order in the dashboard)
  - `function isSlotKey(value: unknown): value is SlotKey`
  - `type SiteMediaRow = { slot: string; image_url: string | null; alt: string | null; video_url: string | null }`
  - `type SiteImages = { hero: SiteImage; heroVideo: string | null; about: [SiteImage, SiteImage]; whyUs: SiteImage; facilities: Record<FacilityKey, SiteImage>; plans: SiteImage; trainersBand: SiteImage; programsHeader: SiteImage; testimonials: SiteImage; contact: SiteImage }`
  - `function resolveSiteImages(rows: SiteMediaRow[]): SiteImages`
- Produces (in `src/lib/data/public.ts`): `getSiteImages(): Promise<SiteImages>` (`"use cache"`, `cacheTag(TAGS.media)`, `cacheLife("hours")`). On a query error it logs and returns `resolveSiteImages([])`: a broken photo table must not take the Home page down. `TAGS.media = "media"`.

Spots (key: label, shownOn, group, shape, fallback). Facility keys map `facility_free_weights` ↔ `"free-weights"`, `facility_personal_training` ↔ `"personal-training"`:

| key | label | shownOn | group | shape | fallback |
|---|---|---|---|---|---|
| hero | Top banner | Home page, behind the big headline. It can also play a short video. | home | wide | `images.hero` (+ `video: true`) |
| about_room | Who we are | Home page "More than a gym" section, and the top of the About page. | home | tall | `images.about[0]` |
| facility_strength | Strength Training | Home page card 01, the Facilities page, and the top of the Facilities page. | home | card | `images.facilities.strength` |
| facility_cardio | Cardio Zone | Home page card 02 and the Facilities page. | home | card | `images.facilities.cardio` |
| facility_free_weights | Free Weights | Home page card 03 and the Facilities page. | home | card | `images.facilities["free-weights"]` |
| trainers_band | Coaching banner | Home page "Good coaching" banner, and the top of the Trainers page. | home | wide | `images.trainersBand` |
| testimonials | Reviews background | Home page, behind the member reviews. | home | wide | `images.testimonials` |
| about_coaching | Coaching photo | About page, beside the coaching text. | pages | wide | `images.about[1]` |
| why_us | Why choose us | About page "Why us" section, and the top of the Gallery page. | pages | tall | `images.whyUs` |
| facility_weightlifting | Weightlifting | Facilities page. | pages | card | `images.facilities.weightlifting` |
| facility_personal_training | Personal Training | Facilities page. | pages | card | `images.facilities["personal-training"]` |
| facility_lockers | Lockers | Facilities page. | pages | card | `images.facilities.lockers` |
| plans | Membership page top | Top of the Membership page. | pages | wide | `images.plans` |
| programs_header | Programs page top | Top of the Programs page. | pages | wide | `images.programs[0]` |
| contact | Contact page top | Top of the Contact page. | pages | wide | `images.contact` |

- [ ] **Step 1: Write the failing tests** (`src/content/site-slots.test.ts`)

```ts
it("uses the bundled photos when nothing was replaced", () => {
  const s = resolveSiteImages([]);
  expect(s.hero).toEqual(images.hero);
  expect(s.facilities["free-weights"]).toEqual(images.facilities["free-weights"]);
  expect(s.heroVideo).toBeNull();
});
it("puts a replaced photo in its spot with the admin's description", () => {
  const s = resolveSiteImages([{ slot: "facility_free_weights", image_url: "https://x/a.jpg", alt: "Our dumbbell rack", video_url: null }]);
  expect(s.facilities["free-weights"]).toMatchObject({ src: "https://x/a.jpg", alt: "Our dumbbell rack" });
  expect(s.facilities["free-weights"].position).toBeUndefined();
});
it("falls back to a plain description when the admin left it empty", () => {
  expect(resolveSiteImages([{ slot: "trainers_band", image_url: "https://x/b.jpg", alt: "  ", video_url: null }]).trainersBand.alt).toBe("Inside Natural Fitness Gym");
});
it("keeps the bundled hero photo when only a video was added", () => {
  const s = resolveSiteImages([{ slot: "hero", image_url: null, alt: null, video_url: "https://x/v.mp4" }]);
  expect(s.hero).toEqual(images.hero);
  expect(s.heroVideo).toBe("https://x/v.mp4");
});
it("ignores rows for spots that do not exist", () => {
  expect(resolveSiteImages([{ slot: "nope", image_url: "https://x/c.jpg", alt: null, video_url: null }])).toEqual(resolveSiteImages([]));
});
it("knows the 15 spots and nothing else", () => {
  expect(SITE_SLOTS).toHaveLength(15);
  expect(isSlotKey("hero")).toBe(true);
  expect(isSlotKey("Hero")).toBe(false);
  expect(isSlotKey("__proto__")).toBe(false);
});
```

- [ ] **Step 2: Run** `npx vitest run src/content/site-slots.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `site-slots.ts` from the table above (a replaced photo keeps the fallback's width and height and drops its `position` and `credit`), make `SiteImage.credit` optional (fix `images.test.ts` if TypeScript then complains), add `TAGS.media`, add `getSiteImages()` reading `slot, image_url, alt, video_url` from `site_media` with `createPublicClient()`.
- [ ] **Step 4: Run** the test file, then `npm run typecheck`. Expected: PASS, no type errors.
- [ ] **Step 5: Commit.**

---

### Task 3: Public pages read the spots; the banner video

**Files:**
- Create: `src/components/site/hero-video.tsx`, `src/components/site/hero-video.test.tsx`
- Modify: `src/components/site/sections/{hero,about-split,facility-cards,facilities-mosaic,trainers-row,testimonials-band,why-us}.tsx`, `src/components/site/sections/motion-reveal.test.tsx`, `src/app/(site)/{page,about/page,facilities/page,gallery/page,membership/page,programs/page,trainers/page,contact/page}.tsx`

**Interfaces:**
- Consumes: `getSiteImages()`, `SiteImages` (Task 2).
- Produces: section props `Hero({ subtext, photo: SiteImage, video: string | null })`, `AboutSplit({ body, philosophy, photo })`, `FacilityCards({ photos: Record<FacilityKey, SiteImage> })`, `FacilitiesMosaic({ photos })`, `TrainersRow({ trainers, band: SiteImage })`, `TestimonialsBand({ testimonials, photo })`, `WhyUs({ photo })`. `HeroVideo({ src }: { src: string })` and `HERO_VIDEO_QUERY = "(min-width: 768px) and (prefers-reduced-motion: no-preference)"` from `src/components/site/hero-video.tsx`.

Sections stop importing `images`; each page adds `getSiteImages()` to its existing `Promise.all` (or awaits it) and passes the photo where `images.X` was used: page headers on About (`about[0]`), Facilities (`facilities.strength`), Gallery (`whyUs`), Membership (`plans`), Programs (`programsHeader`), Trainers (`trainersBand`), Contact (`contact`); About's coaching photo is `about[1]`. `programs-list.tsx` keeps `images.programs` as its fallbacks.

- [ ] **Step 1: Write the failing tests** (`hero-video.test.tsx`; `stubMatchMedia(matches)` sets `window.matchMedia = vi.fn(() => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() }))` and returns that spy)

```tsx
it("plays the video on wide screens that allow motion", () => {
  stubMatchMedia(true);
  const { container } = render(<HeroVideo src="https://x/v.mp4" />);
  const video = container.querySelector("video")!;
  expect(video).toHaveAttribute("src", "https://x/v.mp4");
  expect(video.muted).toBe(true);
  expect(video).toHaveAttribute("loop");
  expect(video).toHaveAttribute("playsinline");
});
it("renders no video on phones or with reduced motion", () => {
  stubMatchMedia(false);
  const { container } = render(<HeroVideo src="https://x/v.mp4" />);
  expect(container.querySelector("video")).toBeNull();
});
it("asks the browser with the agreed query", () => {
  const spy = stubMatchMedia(false);
  render(<HeroVideo src="https://x/v.mp4" />);
  expect(spy).toHaveBeenCalledWith(HERO_VIDEO_QUERY);
});
```

Add to `motion-reveal.test.tsx` (and pass `images` defaults as props in its existing renders):

```tsx
it("shows the photo the page hands to the facility cards", () => {
  const photos = { ...images.facilities, cardio: { ...images.facilities.cardio, src: "/x.jpg", alt: "Our new cardio row" } };
  render(<FacilityCards photos={photos} />);
  expect(screen.getByAltText("Our new cardio row")).toBeInTheDocument();
});
```

- [ ] **Step 2: Run** `npx vitest run src/components/site`. Expected: FAIL (HeroVideo missing; FacilityCards ignores `photos`).
- [ ] **Step 3: Implement.** `HeroVideo` is a client component that renders `null` until an effect finds `matchMedia(HERO_VIDEO_QUERY).matches`, then renders `<video src autoPlay muted loop playsInline preload="auto" aria-hidden className="absolute inset-0 -z-10 size-full object-cover saturate-[.65]" />`, and follows the query's `change` event. `Hero` renders it between the photo and the shade when `video` is set; the photo stays underneath as the cover.
- [ ] **Step 4: Run** `npx vitest run src/components/site`, `npm run typecheck`, then load `/`, `/about`, `/facilities`, `/gallery`, `/membership`, `/programs`, `/trainers`, `/contact` on the dev server. Expected: tests PASS; every page 200 and looks as before (no rows yet).
- [ ] **Step 5: Commit.**

---

### Task 4: Dashboard "Site photos" tab

**Files:**
- Create: `src/lib/site-media.ts`, `src/lib/site-media.test.ts`, `src/app/admin/settings/media-actions.ts`, `src/components/admin/site-photos.tsx`, `src/components/admin/site-photos.test.tsx`
- Modify: `src/lib/validation/schemas.ts`, `src/lib/data/admin/settings.ts`, `src/app/admin/settings/page.tsx`

**Interfaces:**
- Consumes: `SITE_SLOTS`, `isSlotKey`, `SiteMediaRow` (Task 2); `uploadPublicImage`, `removePublicImage`, `PUBLIC_MEDIA` (existing, `src/lib/storage/public-media.ts`); browser `createClient()` (`src/lib/supabase/client.ts`).
- Produces:
  - `src/lib/site-media.ts`: `MAX_VIDEO_BYTES`, `videoUploadError(type: string, size: number): string | null`, `heroVideoPath(type: string, id: string): string` → `site/hero-video-<id>.mp4|webm`, `isHeroVideoPath(path: string): boolean` (`/^site\/hero-video-[0-9a-f-]{36}\.(mp4|webm)$/`).
  - `schemas.ts`: `sitePhotoSchema = z.object({ alt })`, alt trimmed, max 160, empty → `null`.
  - `settings.ts` (admin data): `listSiteMedia(): Promise<SiteMediaRow[]>`.
  - `media-actions.ts` (`"use server"`, admin only, each write logs activity and calls `updateTag(TAGS.media)` + `revalidatePath("/admin/settings")`):
    - `saveSitePhoto(slot: string, _prev: ActionResult, form: FormData): Promise<ActionResult>` — file `image` optional only when the spot is already replaced (then it updates the description). Upload with `uploadPublicImage("site", slot, file)`, upsert the row, then remove the old upload; if the upsert fails remove the new one.
    - `resetSitePhoto(slot: string): Promise<ActionResult>` — clears `image_url`/`alt` (deletes the row when it has no video) and removes the upload.
    - `startHeroVideoUpload(input: { type: string; size: number }): Promise<{ ok: true; path: string; token: string } | { ok: false; error: string }>` — `createSignedUploadUrl(heroVideoPath(type, crypto.randomUUID()))`.
    - `saveHeroVideo(path: string): Promise<ActionResult>` — requires `isHeroVideoPath(path)` and `storage.exists(path)`; sets `video_url` on the `hero` row; removes the previous video.
    - `removeHeroVideo(): Promise<ActionResult>`.
  - `site-photos.tsx` (client): `SitePhotoCard({ slot: SiteSlot; current: { src: string; alt: string; replaced: boolean }; save: (prev: ActionResult, form: FormData) => Promise<ActionResult>; reset: () => Promise<ActionResult> })` and `HeroVideoPanel({ videoUrl: string | null; start: typeof startHeroVideoUpload; save: (path: string) => Promise<ActionResult>; remove: () => Promise<ActionResult> })`. The video file input is labelled `Video file`.

Exact copy:
- Tab label `Site photos`, placed second (after "Website text"). Panels: `Home page` and `Other pages`, description `Change any photo on the website. Pick a photo, check the preview, then upload.`
- Card: badge `Original photo` or `Your photo`; file field `New photo`, hint `JPG, PNG or WebP. Big phone photos are made smaller automatically.`; field `Description (optional)`, hint `A few words about the photo, for blind visitors and Google.`; button `Upload photo` / `Uploading…`; success `Photo updated. It is live on the website.`; reset button `Use original photo`, confirm title `Put the original photo back?`, body `Your uploaded photo is deleted.`, success `Original photo is back.`
- Errors: unknown spot `That photo spot doesn't exist.`; no file on an original spot `Choose a photo to upload.`
- Video panel title `Banner video`; hint `MP4 or WebM, up to 25 MB. Keep it short (10 to 30 seconds); it plays on a loop without sound. Phones, and visitors who turn off motion, see the photo instead.`; button `Upload video` / `Uploading… keep this page open.`; success `Video added to the banner.`; remove `Remove video`, confirm `Remove the banner video?`, success `Video removed. The banner shows the photo.`; errors `Upload an MP4 or WebM video.`, `Videos must be 25 MB or smaller.`, `The video didn't upload. Try again.`

- [ ] **Step 1: Write the failing tests**

```ts
// src/lib/site-media.test.ts
it("accepts MP4 and WebM up to 25 MB", () => {
  expect(videoUploadError("video/mp4", 25 * 1024 * 1024)).toBeNull();
  expect(videoUploadError("video/webm", 1)).toBeNull();
  expect(videoUploadError("video/quicktime", 1)).toBe("Upload an MP4 or WebM video.");
  expect(videoUploadError("video/mp4", 25 * 1024 * 1024 + 1)).toBe("Videos must be 25 MB or smaller.");
});
it("builds and recognises only banner video paths", () => {
  const id = "0b8f9c4e-1d2a-4c3b-9e8f-7a6b5c4d3e2f";
  expect(heroVideoPath("video/webm", id)).toBe(`site/hero-video-${id}.webm`);
  expect(isHeroVideoPath(heroVideoPath("video/mp4", id))).toBe(true);
  expect(isHeroVideoPath(`gallery/${id}.mp4`)).toBe(false);
  expect(isHeroVideoPath(`site/hero-video-${id}.mp4/../x`)).toBe(false);
});
```

```tsx
// src/components/admin/site-photos.test.tsx
const slot = SITE_SLOTS.find((s) => s.key === "trainers_band")!;
const ok = async () => ({ ok: true as const, message: "" });
it("offers 'Use original photo' only for a replaced spot", () => {
  const { rerender } = render(<SitePhotoCard slot={slot} current={{ src: "/a.jpg", alt: "a", replaced: false }} save={ok} reset={ok} />);
  expect(screen.queryByRole("button", { name: "Use original photo" })).toBeNull();
  rerender(<SitePhotoCard slot={slot} current={{ src: "https://x/b.jpg", alt: "b", replaced: true }} save={ok} reset={ok} />);
  expect(screen.getByRole("button", { name: "Use original photo" })).toBeInTheDocument();
});
it("previews the picked photo before upload", async () => {
  URL.createObjectURL = vi.fn(() => "blob:preview");
  render(<SitePhotoCard slot={slot} current={{ src: "/a.jpg", alt: "a", replaced: false }} save={ok} reset={ok} />);
  fireEvent.change(screen.getByLabelText("New photo"), { target: { files: [new File(["x"], "p.jpg", { type: "image/jpeg" })] } });
  expect(await screen.findByRole("img")).toHaveAttribute("src", "blob:preview");
});
it("refuses a .mov in the video panel without calling the server", async () => {
  const start = vi.fn();
  render(<HeroVideoPanel videoUrl={null} start={start} save={ok} remove={ok} />);
  fireEvent.change(screen.getByLabelText("Video file"), { target: { files: [new File(["x"], "v.mov", { type: "video/quicktime" })] } });
  fireEvent.click(screen.getByRole("button", { name: "Upload video" }));
  expect(await screen.findByText("Upload an MP4 or WebM video.")).toBeInTheDocument();
  expect(start).not.toHaveBeenCalled();
});
```

- [ ] **Step 2: Run** `npx vitest run src/lib/site-media.test.ts src/components/admin/site-photos.test.tsx`. Expected: FAIL (modules missing).
- [ ] **Step 3: Implement** the helpers, schema, data function, actions and components; add the tab to `page.tsx` (thumbnails are plain `<img>` like the gallery tab; `shape` sets the aspect: wide `16/9`, tall `3/4`, card `4/3`). The video panel: check with `videoUploadError` → `startHeroVideoUpload` → `createClient().storage.from("public-media").uploadToSignedUrl(path, token, file, { contentType: file.type })` → `saveHeroVideo(path)` → `router.refresh()`. If `logActivity` callers keep a list of action names, add `site_photo.updated`, `site_photo.reset`, `site_video.updated`, `site_video.removed`.
- [ ] **Step 4: Run** the two test files, `npm run typecheck`, `npm run lint`. Expected: PASS, clean.
- [ ] **Step 5: Commit.**

---

### Task 5: YouTube videos in the gallery

**Files:**
- Create: `src/lib/youtube.ts`, `src/lib/youtube.test.ts`, `src/components/site/play-badge.tsx`
- Modify: `src/lib/validation/schemas.ts`, `src/app/admin/settings/actions.ts`, `src/app/admin/settings/page.tsx`, `src/components/admin/gallery-manager.tsx`, `src/lib/data/public.ts`, `src/components/site/{gallery-grid,lightbox}.tsx`, `src/components/site/sections/gallery-strip.tsx`, `src/lib/supabase/image-hosts.ts`, `src/lib/supabase/image-hosts.test.ts`, `next.config.ts`
- Test: `src/components/site/lightbox.test.tsx` (create)

**Interfaces:**
- Produces: `youtubeId(input: string): string | null` (hosts `youtube.com`, `www.youtube.com`, `m.youtube.com`, `youtu.be`, `www.youtube-nocookie.com`; paths `/watch?v=`, `/shorts/`, `/embed/`, `youtu.be/<id>`; scheme optional), `youtubeThumb(id)`, `youtubeEmbed(id)`; `galleryVideoSchema` (gallery fields + `youtube_url`); `addGalleryVideo(_prev, form): Promise<ActionResult>`; `GalleryVideoForm`; `PublicGalleryImage` gains `youtube_id`; `LightboxPhoto = { src: string; alt: string; youtubeId?: string | null }`; `imageConfig(supabaseUrl): { remotePatterns; dangerouslyAllowLocalIP }` = Supabase patterns + `{ protocol: "https", hostname: "i.ytimg.com", port: "", pathname: "/vi/**" }`, used by `next.config.ts`.

Copy: panel `Add a YouTube video`; field `YouTube link`, hint `Upload the video to YouTube (it can be Unlisted), then paste its link here.`; bad link `Paste a YouTube link, like https://youtu.be/abc123XYZ_0`; button `Add video` / `Adding…`; success `Video added to the gallery.`; admin card badge `Video`; public tile label `Play video: <caption or "Inside Natural Fitness Gym">`.

- [ ] **Step 1: Write the failing tests**

```ts
const ID = "dQw4w9WgXcQ";
it.each([
  `https://youtu.be/${ID}?si=abc`, `https://www.youtube.com/watch?v=${ID}&t=30s`, `https://m.youtube.com/watch?v=${ID}`,
  `https://youtube.com/shorts/${ID}?feature=share`, `https://www.youtube.com/embed/${ID}`, `  youtu.be/${ID} `,
])("finds the id in %s", (url) => expect(youtubeId(url)).toBe(ID));
it.each(["https://vimeo.com/123", `https://evil.com/watch?v=${ID}`, `https://youtube.com.evil.com/watch?v=${ID}`, "https://www.youtube.com/watch?v=short", "not a url", ""])(
  "refuses %s", (url) => expect(youtubeId(url)).toBeNull());
it("builds the thumbnail and the privacy-friendly player address", () => {
  expect(youtubeThumb(ID)).toBe(`https://i.ytimg.com/vi/${ID}/hqdefault.jpg`);
  expect(youtubeEmbed(ID)).toBe(`https://www.youtube-nocookie.com/embed/${ID}?autoplay=1&rel=0`);
});
```

```ts
// image-hosts.test.ts
it("lets next/image load YouTube thumbnails, even without a Supabase URL", () => {
  for (const url of ["https://abc.supabase.co", undefined]) {
    expect(imageConfig(url).remotePatterns).toContainEqual({ protocol: "https", hostname: "i.ytimg.com", port: "", pathname: "/vi/**" });
  }
});
```

```tsx
// lightbox.test.tsx (stub HTMLDialogElement.prototype.showModal/close if jsdom lacks them)
it("plays a gallery video in the viewer instead of showing its thumbnail", () => {
  render(<Lightbox photos={[{ src: "/t.jpg", alt: "Squat day", youtubeId: ID }]} index={0} onIndex={() => {}} onClose={() => {}} />);
  expect(screen.getByTitle("Squat day")).toHaveAttribute("src", youtubeEmbed(ID));
});
```

- [ ] **Step 2: Run** `npx vitest run src/lib/youtube.test.ts src/lib/supabase/image-hosts.test.ts src/components/site/lightbox.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.** `addGalleryVideo` inserts `{ image_url: youtubeThumb(id), youtube_id: id, caption, category, is_published, sort_order }`, logs `gallery.video_added`, calls `touchGallery()`. `getGallery` selects `youtube_id`. Video tiles in `GalleryGrid` and `GalleryStrip` show `PlayBadge` (lucide `Play` in a red circle, `aria-hidden`). The lightbox renders `<iframe src={youtubeEmbed(id)} title={alt} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />` for video items (it unmounts when the viewer moves on, which stops playback). Deleting a video row already works: `removePublicImage` ignores non-storage URLs.
- [ ] **Step 4: Run** the three test files and `npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.**

---

### Task 6: Shrink big phone photos in the browser

**Files:**
- Create: `src/lib/image-shrink.ts`, `src/lib/image-shrink.test.ts`
- Modify: `src/components/ui/use-photo-picker.ts`, hints in `src/components/admin/gallery-manager.tsx` and `src/components/admin/member-photo-upload.tsx`

**Interfaces:**
- Produces: `fitWithin(width: number, height: number, max: number): { width: number; height: number }`; `shrinkPhoto(file: File, max?: number, quality?: number): Promise<File>` (defaults 2400, 0.85; `createImageBitmap` → canvas → `toBlob("image/jpeg")` → `File` named `<name>.jpg`; returns the original file on any failure so the server still gives its message). `usePhotoPicker(onPicked?)` now returns `{ error, busy, onChange }`: a file over `MAX_PHOTO_BYTES` is shrunk, put back into the input with `DataTransfer`, then `onPicked` runs; if it is still too big the input is cleared with the existing 5 MB message. Forms disable their submit button while `busy`, label `Making the photo smaller…`.

- [ ] **Step 1: Write the failing test**

```ts
it("fits the long edge inside the limit and keeps the shape", () => {
  expect(fitWithin(4000, 3000, 2400)).toEqual({ width: 2400, height: 1800 });
  expect(fitWithin(3000, 4000, 2400)).toEqual({ width: 1800, height: 2400 });
});
it("never makes a photo bigger or zero-sized", () => {
  expect(fitWithin(1200, 800, 2400)).toEqual({ width: 1200, height: 800 });
  expect(fitWithin(9000, 1, 2400)).toEqual({ width: 2400, height: 1 });
});
```

- [ ] **Step 2: Run** `npx vitest run src/lib/image-shrink.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** as in Interfaces; update the hints to `JPG, PNG or WebP. Big phone photos are made smaller automatically.`
- [ ] **Step 4: Run** the test, `npx vitest run src/components/admin`, `npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit.**

---

### Task 7: Whole-branch check in the real app

- [ ] **Step 1:** `npm run typecheck && npm run lint && npm test && npm run test:db`. Expected: all clean and green (count the totals in the report).
- [ ] **Step 2:** Scratchpad Playwright script against `http://localhost:3000` (admin@naturalfitness.test). Make a JPEG over 5 MB with `sharp` (5000×4000 random noise, quality 100) and a short WebM by recording a Playwright context with `recordVideo`. Then:
  1. Settings → Site photos → Top banner: pick the big JPEG, see the preview, Upload → success message; open `/` → the hero image URL contains `/public-media/site/hero-`.
  2. Upload the WebM in Banner video → success; `/` at 1280 px wide has a `<video>`; at 390 px wide it has none.
  3. Use original photo and Remove video → `/` shows `/images/site/hero-dumbbells.webp` and no video; the storage files are gone.
  4. Gallery → Add a YouTube video with a `youtu.be/…?si=…` link → `/gallery` shows a play tile; clicking it opens the player iframe.
  5. Sign in as trainer@naturalfitness.test and open `/admin/settings?tab=photos` → refused as today for trainers.
  Expected: every step as written; screenshots saved in the scratchpad.
- [ ] **Step 3:** Clean up what the script made (rows, files, the gallery video) and report. Production still needs `npx supabase db push --linked` before deploy: ask the user.
