# Public Site Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the public website the NFG home page's look while keeping this project's data, pages and features.

**Architecture:** The `(site)` layout gets a `.site` wrapper that overrides the existing Tailwind colour and font variables, so admin, portal and login keep the current look. Shared pieces (logo, eyebrow, red accent, call-to-action link) are small components, and the home sections are rebuilt on them. All sections stay server components fed by `src/lib/data/public.ts`.

**Tech Stack:** Next.js 16.5.1 (`cacheComponents: true`), React 19, Tailwind 4, `next/font/google`, Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-17-site-redesign-design.md`

## Global Constraints

- Work on a branch named `site-redesign`, not `main`.
- Read the relevant guide in `node_modules/next/dist/docs/` before using a Next API (`AGENTS.md`).
- Do not change `src/components/ui/**`, `src/components/admin/**`, `src/components/portal/**`, `src/components/auth/**`, `src/app/admin/**`, `src/app/portal/**` or `supabase/**`.
- No new npm dependencies and no new `"use client"` files.
- Exact colours, fonts, sizes and copy come from the spec's tables. Labels are at least 12px and paragraphs at least 14px.
- Existing motion classes (`hero-settle`, `rise-line`, `reveal-rise`, `reveal-wipe`, `fade-in-late`, `dialog-slide`) stay on the same kinds of element.
- Heading ids `hero-title`, `about-title`, `facilities-title`, `plans-title`, `trainers-title`, `programs-title`, `gallery-title`, `voices-title` and `why-title` stay on the home page.
- Stage files by explicit path. Never stage `NFG.zip` or `.env.local`.
- Commit messages are plain sentences ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Port 3000 is taken by the NFG project.** Run this repo with `npm run dev -- -p 3001`, and Playwright with `E2E_BASE_URL=http://localhost:3001`. Otherwise the tests silently check the wrong site.
- Pages and e2e tests need Docker Desktop and `npx supabase start`. `npm run test:e2e` resets the **local** database; set `E2E_SKIP_RESET=1` to keep its data.

## Review Focus

1. **Theme leaks into admin, portal or login:** they must look the same as before. Test: Task 1, `theme.test.ts`.
2. **Gym has no phone, address or social links saved:** the footer leaves those rows out and shows no empty icon. Test: Task 2.
3. **Copyright year under `cacheComponents`:** a bare `new Date()` in a server component can fail the build. The year comes from a cached function. Test: Task 2 build step.
4. **No featured plan, or an odd number of plans:** cards stay equal and nothing is labelled recommended. Test: Task 5.
5. **Narrow phone (360px):** the long headlines wrap and no page scrolls sideways. Test: Task 6.

## File map

| File | Responsibility |
| --- | --- |
| `src/app/globals.css` | `.site` token overrides, `--font-display` |
| `src/app/(site)/layout.tsx` | Fonts, `.site` wrapper, header offset |
| `src/components/site/brand-mark.tsx` (new) | Logo tile and wordmark |
| `src/components/site/accents.tsx` (new) | `Eyebrow`, `Accent`, `UnderLink` |
| `src/components/site/cta.ts` (new) | `ctaVariants` class builder |
| `src/components/site/sections/ticker.tsx` (new) | Red strip |
| `src/components/site/sections/facility-cards.tsx` (new) | Three home cards |
| `src/components/site/sections/why-cards.tsx` (new) | Light "superpower" section |
| `src/components/site/sections/contact-strip.tsx` (deleted) | Replaced by the footer |

---

### Task 1: Theme and shared pieces

**Files:**
- Create: `src/components/site/brand-mark.tsx`, `src/components/site/accents.tsx`, `src/components/site/cta.ts`
- Rename: `public/images/logo/e4df53bf-cdc6-4ed2-b4c5-0d92521bcd0b.webp` → `public/images/logo/natural-fitness-gym.webp`
- Modify: `src/app/globals.css`, `src/app/(site)/layout.tsx`, `src/components/site/sections/section.tsx`
- Test: `src/app/theme.test.ts`, `src/components/site/accents.test.tsx`

**Interfaces (produces):**
- `BrandMark({ size?: "sm" | "lg" })`: 58px or 84px logo (48px below `lg` for `sm`), `alt=""`, followed by the visible words "Natural" and "Fitness Gym". It renders no link.
- `Eyebrow({ children, tone?: "plain" | "red" | "onLight", className? })`: a `<p>`, 12px, bold, uppercase, 3px letter spacing. Colours: chalk, `text-red-bright`, `text-red-deep`.
- `Accent({ children })`: `<em className="not-italic text-red">`.
- `UnderLink({ href, children, className? })`: `next/link` with a red bottom border and a trailing `ArrowUpRight` (`aria-hidden`).
- `ctaVariants({ variant?: "red" | "outline", size?: "sm" | "md", className? }): string`
- CSS variable `--site-header` and utility colour `bg-panel`.

- [ ] **Step 1: Write the failing tests**

```ts
// src/app/theme.test.ts
import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";

const css = readFileSync(path.resolve(__dirname, "globals.css"), "utf8");
const theme = css.match(/@theme\s*\{([^}]*)\}/)![1];
const site = css.match(/\n\.site\s*\{([^}]*)\}/)?.[1] ?? "";

it("keeps the dashboard palette at the root", () => {
  expect(theme).toContain("--color-ink: #0b0b0b");
  expect(theme).toContain("--color-coal: #171717");
});
it("scopes the new palette and fonts to the public site", () => {
  expect(site).toContain("--color-ink: #090d13");
  expect(site).toContain("--color-coal: #0d131b");
  expect(site).toMatch(/--font-sans:\s*var\(--font-dm-sans\)/);
  expect(site).toMatch(/--font-display:\s*var\(--font-barlow\)/);
});
```

```tsx
// src/components/site/accents.test.tsx
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Accent, UnderLink } from "./accents";
import { SectionTitle } from "./sections/section";

it("a two-tone title reads as one heading", () => {
  render(<SectionTitle>Room to <Accent>get stronger.</Accent></SectionTitle>);
  expect(screen.getByRole("heading", { level: 2, name: "Room to get stronger." })).toBeInTheDocument();
});
it("an under link is named by its text alone", () => {
  render(<UnderLink href="/about">Read our story</UnderLink>);
  expect(screen.getByRole("link", { name: "Read our story" })).toHaveAttribute("href", "/about");
});
```

- [ ] **Step 2: Run them.** `npx vitest run src/app/theme.test.ts src/components/site/accents.test.tsx`. Expected: FAIL (no `.site` rule, no `./accents`).
- [ ] **Step 3: Add the theme to `globals.css`**
  - In `@theme`, add `--color-panel: #171717` and `--font-display: var(--font-archivo), ui-sans-serif, system-ui, sans-serif`.
  - Add `font-family: var(--font-display)` to the `display` and `heading` utilities.
  - After `@layer base`, add `.site { … }` with every colour from the spec's table, both font variables, `--site-header: 74px` (88px from 1024px, in a separate media rule), and `background`, `color` and `font-family` set from those variables. `.site` must set these three itself, because `body` has already resolved its own values.
  - In `@media print`, set `.site` to a white background and black text.
- [ ] **Step 4: Update the `(site)` layout.** Load `Barlow_Condensed` (weights 700, 800, 900; variable `--font-barlow`) and `DM_Sans` (variable `--font-dm-sans`). Replace the fragment with `<div className={cn("site", barlow.variable, dmSans.variable)}>`, and change `pt-16` on `<main>` to `pt-(--site-header)`.
- [ ] **Step 5: Implement the three shared files** to the interfaces above. `ctaVariants`: square corners, uppercase, bold, 12px for `sm` and 13px for `md`, at least 44px tall. Red adds shadow `0 8px 25px rgba(229,9,20,.18)`; outline uses a `white/35` border. `Wrap` becomes `max-w-[1228px] px-5 sm:px-6`, which leaves 1180px of content. `SectionTitle` becomes `display text-[clamp(2.5rem,5vw,3.9rem)]`.
- [ ] **Step 6: Run all unit tests.** `npm test && npm run typecheck`. Expected: PASS.
- [ ] **Step 7: Commit.** "Scope the new look and logo to the public site"

### Task 2: Header, mobile menu and footer

**Files:**
- Modify: `src/components/site/header.tsx`, `mobile-nav.tsx`, `nav-links.tsx`, `footer.tsx`, `src/content/site.ts`, `src/app/(site)/layout.tsx`
- Test: `src/components/site/footer.test.tsx`, `src/components/site/header.test.tsx` (new)

**Interfaces:**
- Consumes: `BrandMark`, `ctaVariants`.
- Produces: `HEADER_NAV` in `src/content/site.ts` (About, Facilities, Membership, Trainers, Contact, taken from `NAV`); `NavLinks` gains `items?: readonly { href: string; label: string }[]`, default `NAV`; `SiteFooter({ settings, year }: { settings: SiteSettings; year: number })`.

- [ ] **Step 1: Write the failing tests.** Pass `year={2026}` in the existing credit test and keep its assertions. Add:

```tsx
// footer.test.tsx
it("leaves out contact rows the gym has not filled in", () => {
  const empty = { ...fixtureSettings, phone: "", address: "", email: "", opening_hours: "", facebook_url: null, contact_is_sample: false };
  const { container } = render(<SiteFooter settings={empty} year={2026} />);
  expect(container.querySelectorAll("address svg")).toHaveLength(0);
  expect(container.textContent).not.toMatch(/Add your|Sample contact/);
});
it("says when contact details are samples", () => {
  render(<SiteFooter settings={fixtureSettings} year={2026} />);
  expect(screen.getByText("Sample contact details, to be replaced by the gym.")).toBeInTheDocument();
  expect(screen.getByText("© 2026 Natural Fitness Gym. All rights reserved.")).toBeInTheDocument();
});
it("links to both logins", () => {
  render(<SiteFooter settings={fixtureSettings} year={2026} />);
  expect(screen.getByRole("link", { name: "Admin login" })).toHaveAttribute("href", "/login");
  expect(screen.getByRole("link", { name: "Member login" })).toHaveAttribute("href", "/portal/login");
});
```

```tsx
// header.test.tsx: mock next/navigation's usePathname to return "/"
it("shows five links in the bar and all eight in the menu", () => {
  const { container } = render(<SiteHeader />);
  expect(container.querySelectorAll('nav[aria-label="Main"] a')).toHaveLength(5);
  expect(container.querySelectorAll('dialog[aria-label="Site menu"] ul a')).toHaveLength(8);
});
it("the logo links home with the gym's name", () => {
  render(<SiteHeader />);
  expect(screen.getAllByRole("link", { name: "Natural Fitness Gym" })[0]).toHaveAttribute("href", "/");
});
```

- [ ] **Step 2: Run them.** `npx vitest run src/components/site`. Expected: the new tests FAIL.
- [ ] **Step 3: Build the header.** Keep it `fixed`, with height `--site-header`, background `ink/65` plus blur, and a `white/12` bottom border. Contents: `BrandMark` in a link with `aria-label="Natural Fitness Gym"`; `HEADER_NAV`; "Member login"; "Join Now" (`ctaVariants` red, sm) to `/contact`. The bar and the menu button still switch at `lg`.
- [ ] **Step 4: Restyle the menu.** Use `BrandMark` at the top and `ctaVariants` for its two buttons. Keep the dialog, its labels and `dialog-slide`. Cap link size at `2.75rem` so eight links and both buttons fit an 844px-tall phone; let the dialog scroll on shorter ones.
- [ ] **Step 5: Build the footer**
  - Three columns, `1.3fr 1fr 1fr`: large `BrandMark` and tagline; "Get in touch" in `<address>`, with one red lucide icon per saved row (phone, address, email, hours, socials); "Quick links" with `NAV` plus both logins in two columns.
  - Below them, a row with the copyright and "Train hard. Stay natural."
  - The credit stays `footer.lastElementChild`.
- [ ] **Step 6: Supply the year.** In the layout, add `async function copyrightYear(): Promise<number>` with `"use cache"` and `cacheLife("days")`.
- [ ] **Step 7: Verify.** `npm test && npm run typecheck && npm run build` (Supabase running). Expected: PASS, with no prerender error about `new Date()`.
- [ ] **Step 8: Commit.** "Rebuild the public header, menu and footer around the logo"

### Task 3: Hero and red strip

**Files:**
- Create: `src/components/site/sections/ticker.tsx`
- Modify: `src/components/site/sections/hero.tsx`, `src/app/(site)/page.tsx`, `src/content/images.ts`, `scripts/image-sources.json`, `scripts/fetch-images.mjs`, `docs/image-credits.md`, `public/images/site/hero.webp`
- Test: `src/components/site/motion-load.test.tsx`

**Interfaces:**
- Consumes: `Eyebrow`, `Accent`, `ctaVariants`, `--site-header`.
- Produces: `Ticker()`; `Hero({ subtext })` is unchanged.

- [ ] **Step 1: Write the failing test** (add to `motion-load.test.tsx`)

```tsx
it("the hero has the new headline and buttons", () => {
  render(<Hero subtext="x" />);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Build your body. Transform your life.");
  expect(screen.getByRole("link", { name: "Explore Membership" })).toHaveAttribute("href", "/membership");
  expect(screen.getByRole("link", { name: "Discover Our Gym" })).toHaveAttribute("href", "/about");
});
```

- [ ] **Step 2: Run it.** `npx vitest run src/components/site/motion-load.test.tsx`. Expected: FAIL on "Discover Our Gym".
- [ ] **Step 3: Replace the hero photo with the one in the screenshots**
  - In `fetch-images.mjs`, support an optional `imageUrl` per entry (used instead of the Pexels URL), an optional `source` name for the credits table (default "Pexels"), and `--only <name>`, which downloads one image but still writes the full credits file. Change the credits intro to name both Pexels and Unsplash.
  - Point the `hero` entry at `https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=2400&q=85`, 2400×1350. Read the photographer and photo page from Unsplash; do not guess them.
  - Run `node scripts/fetch-images.mjs --only hero`. Update `images.hero` with the new credit, alt "Rows of dumbbells on racks beside a member training in a bright gym" and position `50% 43%`. Leave `og` as it is.
- [ ] **Step 4: Build the hero.** Minimum height `min(100svh, 760px)` and at least 650px, content centred vertically, `-mt-(--site-header)`.
  - Shade: left to right `rgba(3,9,16,.97)`, `.83` at 42%, `.3`, plus a bottom fade to ink. Photo at `saturate-[.65]`.
  - Headline `clamp(3rem,7.4vw,6.4rem)`, max width 800px, "Transform" in `Accent`, both lines still in `rise-line`. Put a literal space between the two lines so the accessible name has one.
  - Below the buttons: boxed `Dumbbell` icon with "Train hard. Stay natural." and "Strength • Consistency • Community". Leave out NFG's vertical side label: it says "Est." with no date.
- [ ] **Step 5: Build `Ticker`.** A `<ul>` on red with the four phrases from the spec and `aria-hidden` ✳ separators. Below 640px show only the first two. Render it after `Hero`.
- [ ] **Step 6: Verify.** `npm test && npm run typecheck`. Expected: PASS.
- [ ] **Step 7: Commit.** "Rebuild the hero and add the red strip"

### Task 4: About, facilities and why-us

**Files:**
- Create: `src/components/site/sections/facility-cards.tsx`, `src/components/site/sections/why-cards.tsx`
- Modify: `src/components/site/sections/about-split.tsx`, `facilities-mosaic.tsx`, `motion-reveal.test.tsx`, `src/app/(site)/page.tsx`, `src/app/(site)/facilities/page.tsx`

**Interfaces:**
- Consumes: `Eyebrow`, `Accent`, `UnderLink`, `SectionTitle`, `Wrap`.
- Produces: `FacilityCards()`, `WhyCards()`. `FacilitiesMosaic()` loses `withLink` and always has the screen-reader-only title; only `/facilities` uses it. `WhyUs` stays for `/about`.

- [ ] **Step 1: Write the failing tests** (add to `motion-reveal.test.tsx`)

```tsx
it("home shows three numbered facility cards and a way to the rest", () => {
  const { container } = render(<FacilityCards />);
  expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Strength Training", "Cardio Zone", "Free Weights"]);
  expect(container.querySelectorAll(".reveal-wipe")).toHaveLength(3);
  expect(screen.getByRole("link", { name: "See every area" })).toHaveAttribute("href", "/facilities");
});
it("why-us fills its grid with every reason", () => {
  render(<WhyCards />);
  expect(screen.getByRole("heading", { level: 2, name: "Consistency is your superpower." })).toHaveAttribute("id", "why-title");
  for (const r of WHY_US) expect(screen.getByText(r.title)).toBeInTheDocument();
});
```

- [ ] **Step 2: Run them.** `npx vitest run src/components/site/sections/motion-reveal.test.tsx`. Expected: FAIL (missing modules).
- [ ] **Step 3: Rebuild `AboutSplit`.** Two equal columns with an 80px gap. Photo 530px tall (380px on phones), with a 105px red stamp "NF / Train natural" at the bottom left. Eyebrow "Who we are", title "More than a gym. / A place to grow.", then `body`, `philosophy` and the link "Read our story". Values row: Supportive, "People-first training" (`ShieldCheck`); Purposeful, "Progress at your pace" (`Award`); Balanced, "Healthy habits for life" (`HeartPulse`).
- [ ] **Step 4: Build `FacilityCards`.** On coal. Eyebrow "The training floor". Uses the `strength`, `cardio` and `free-weights` entries of `FACILITIES`. Each card: 280px photo, number 01–03 at the top left over a dark gradient from the **top** (in NFG the white numbers vanish on bright photos), then title and body on `bg-panel`. The cards are not links, so leave out NFG's arrow.
- [ ] **Step 5: Build `WhyCards`.** Light colours from the spec, eyebrow "The natural way" (`onLight`), an `UnderLink` "Already a member? Visit your portal" to `/portal/login`, and a 2×2 grid of white cards from `WHY_US` with `ShieldCheck`, `Users`, `Clock3` and `Zap`. One column below 480px.
- [ ] **Step 6: Place them in `page.tsx`.** `FacilityCards` replaces `FacilitiesMosaic`. `WhyCards` replaces `WhyUs` and goes last.
- [ ] **Step 7: Verify.** `npm test && npm run typecheck`. Expected: PASS.
- [ ] **Step 8: Commit.** "Rebuild the about, facilities and why-us sections"

### Task 5: Membership, trainers and the remaining sections

**Files:**
- Modify: `src/components/site/sections/plans-table.tsx`, `trainers-row.tsx`, `programs-list.tsx`, `gallery-strip.tsx`, `src/app/(site)/page.tsx`
- Delete: `src/components/site/sections/contact-strip.tsx`
- Test: `src/components/site/sections/plans-table.test.tsx`

**Interfaces:**
- Consumes: everything from Task 1.
- Produces: no signature changes.

- [ ] **Step 1: Write the failing tests** (add to `plans-table.test.tsx`; the existing five stay as they are)

```tsx
it("marks the featured plan with a red border, not a red card", () => {
  render(<PlansTable plans={[plan({ is_featured: true })]} />);
  const card = screen.getByRole("listitem", { name: "1 Month plan" });
  expect(card).toHaveClass("border-red");
  expect(card).not.toHaveClass("bg-red");
});
it("recommends nothing when no plan is featured", () => {
  render(<PlansTable plans={[plan({ id: "a" }), plan({ id: "b" }), plan({ id: "c" })]} />);
  expect(screen.queryByText("Recommended")).toBeNull();
  expect(screen.getAllByRole("link", { name: /join now/i })).toHaveLength(3);
});
```

- [ ] **Step 2: Run them.** `npx vitest run src/components/site/sections/plans-table.test.tsx`. Expected: the first FAILS.
- [ ] **Step 3: Restyle the plan cards.** Separate `bg-panel` cards with 14px gaps and an `iron` border. The featured card has a red border, a `linear-gradient(160deg, rgba(229,9,20,.12), #121a23 45%)` background, and "Recommended" as a red tag on its top edge. Keep the price, monthly rate, sample label, description and benefits. Use a red `+` (`aria-hidden`) before each benefit, and `ctaVariants` red for featured, outline for the rest.
- [ ] **Step 4: Restyle the home membership heading.** Centred: eyebrow "Find your fit", title "Membership options.", sentence "Pick the length that suits you. Longer plans cost less per month.", and an `UnderLink` "Compare plans" under the cards. Keep the joining fee line.
- [ ] **Step 5: Rebuild `TrainersRow`.** A 520px band (490px on phones) using `images.trainersBand` under a left-to-right dark gradient: eyebrow "Guidance that moves you", title "Good coaching. / Better habits.", sentence "Every coach here trains natural and teaches technique before load.", button "Meet the team" to `/trainers`. The existing trainer cards and empty state follow on coal.
- [ ] **Step 6: Align programs and gallery.** Add eyebrows "Train with a plan" and "Take a look", set the titles as "Workout programs." and "Inside the gym." with the last word in `Accent`, and use `UnderLink`. Testimonials need no change beyond the theme.
- [ ] **Step 7: Finish `page.tsx`.** Final order: `Hero`, `Ticker`, `AboutSplit`, `FacilityCards`, plans, `TrainersRow`, `ProgramsList`, `GalleryStrip`, `TestimonialsBand`, `WhyCards`. Delete `contact-strip.tsx`.
- [ ] **Step 8: Verify.** `npm test && npm run typecheck && npm run lint`. Expected: PASS.
- [ ] **Step 9: Commit.** "Rebuild membership and trainers and finish the home page"

### Task 6: Inner pages and full check

**Files:**
- Modify: `src/components/site/page-header.tsx`, `src/app/(site)/error.tsx`, `tests/e2e/motion.spec.ts`, `docs/testing.md`

**Interfaces:**
- Consumes: `Wrap`, `Eyebrow`, `--site-header`. `PageHeader`'s props do not change.

- [ ] **Step 1: Add the narrow-phone test** to `motion.spec.ts`

```ts
test("no public page scrolls sideways at 360px @mobile", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of PAGES) {
    await page.goto(path);
    const [scroll, client] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(scroll, path).toBeLessThanOrEqual(client);
  }
});
```

- [ ] **Step 2: Update `PageHeader` and the error page.** `PageHeader`: offset `-mt-(--site-header)`, content in `Wrap`, eyebrow "Natural Fitness Gym", title `clamp(3rem,7.4vw,6.4rem)`, and the hero's left-to-right shade. Error page: content in `Wrap`.
- [ ] **Step 3: Document the port.** In `docs/testing.md`, say how to run the dev server and e2e tests on 3001 when another project holds 3000.
- [ ] **Step 4: Run the public e2e tests** against `npm run dev -- -p 3001`: `E2E_BASE_URL=http://localhost:3001 npx playwright test public motion contact`. Expected: all PASS.
- [ ] **Step 5: Compare by eye.** Run `node scripts/screenshot.mjs <path> <name> --base http://localhost:3001` for all eight pages. Check the home page section by section against the spec and the running NFG page. Also shoot `/login`, `/portal/login` and `/admin --as admin`, and confirm they match the same shots from `main`.
- [ ] **Step 6: Run the full check.** `npm run lint && npm run typecheck && npm test && npm run build`. Expected: PASS.
- [ ] **Step 7: Commit.** "Carry the new look to the inner pages"
