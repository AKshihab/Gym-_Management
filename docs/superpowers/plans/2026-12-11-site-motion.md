# Public Site Motion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the public site one coherent motion language. The changes:
- the hero photo settles on load
- inner page titles rise
- section titles and editorial photos reveal on scroll
- the mobile menu and the lightbox animate open and closed

**Architecture:** The work is all CSS in `src/app/globals.css`, plus class names on existing server components. Scroll reveals use CSS scroll-driven animations (`animation-timeline: view()`) inside a reduced-motion gate and a feature gate, so unsupported browsers and print get the static page. Dialogs use CSS transitions with `@starting-style`. No JavaScript and no new client components are added.

**Tech Stack:** Next.js 16.5.1, React 19, Tailwind 4 (`@import "tailwindcss"`, custom CSS in `globals.css`), Vitest + Testing Library (jsdom, `css: false`), Playwright (desktop Chrome and Pixel 7 projects).

**Spec:** `docs/superpowers/specs/2026-12-11-site-motion-design.md`

## Global Constraints

- **Scope.** Change only:
  - `src/app/globals.css`
  - `src/components/site/**`
  - new tests under `src/**` and `tests/e2e/`
  
  Admin, portal and `src/components/ui/**` do not change.
- **No new dependencies.** Add no `"use client"` files and no scroll JavaScript.
- **Animated properties.** Animate only `transform`/`translate`/`scale`, `opacity` and `clip-path`.
- **Gating.**
  - Every scroll-reveal rule lives inside `@media (prefers-reduced-motion: no-preference) { @supports (animation-timeline: view()) { … } }`.
  - Outside that block, no reveal class may hide, move or clip anything.
  - Dialog transitions live inside `@media (prefers-reduced-motion: no-preference)`.
- **Print.** Inside `@media print`, `.reveal-rise > span`, `.reveal-wipe` and `.hero-settle` get `animation: none !important`.
- **Reuse.** Use the existing keyframes `rise` (`translateY(105%)` → `translateY(0)`) and the easing `--ease-out-strong`.
- **Values.**
  - hero settle: `scale(1.06)` → `scale(1)`, 2400 ms
  - mobile menu slide: `translate: 100% 0` → `0 0`, 320 ms
  - lightbox fade: opacity 0 → 1, 200 ms
  - wipe: `clip-path: inset(100% 0 0 0)` → `inset(0 0 0 0)`
- **Scroll ranges.**
  - `.reveal-rise > span`: `animation-range: entry 10% entry 70%`
  - `.reveal-wipe`: `animation-range: entry 0% cover 35%`
- **Hero photo.** The LCP image never animates opacity.
- **Masks.** The `.reveal-rise` mask sets `overflow: hidden; padding-bottom: 0.12em; margin-bottom: -0.12em` so descenders are not clipped.
- **Commits.** Commit messages are plain sentences, as in `git log`, and end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Browser without scroll-driven animations** (Firefox today): every title and photo shows fully and stays still. Task 2's CSS structure test pins this, because Playwright's Chromium cannot exercise it.
2. **Reduced motion:** no reveal, no hero zoom and no menu slide. The page simply appears. Tests: Task 1 and Task 2 e2e.
3. **Page opened or restored scrolled to the bottom** (back navigation, long scroll): everything above is in its final state, with no half-risen titles. Test: Task 2 e2e.
4. **Phone width with mixed-case, multi-line titles:** descenders are not clipped by the mask and no page scrolls sideways. Tests: Task 2 e2e clipping check and the overflow check on every public page.
5. **Printing a page:** nothing is hidden behind a mask or a wipe. Test: Task 2 e2e with print media emulated.

---

### Task 1: Load moments (hero settle, inner page header rise)

**Files:**
- Modify: `src/app/globals.css` (add keyframes `settle`, class `.hero-settle`, print rule)
- Modify: `src/components/site/sections/hero.tsx` (hero `SmartImage` className gains `hero-settle`)
- Modify: `src/components/site/page-header.tsx`:
  - the `h1` text is wrapped as `<span className="rise-line"><span>{title}</span></span>`
  - the intro `p` gains `fade-in-late`
- Create: `src/components/site/motion-load.test.tsx`
- Create: `tests/e2e/motion.spec.ts`

**Interfaces:**
- Consumes: the existing `.rise-line`, `.fade-in-late` and keyframes `rise` in `globals.css`.
- Produces:
  - CSS class `hero-settle`
  - `tests/e2e/motion.spec.ts`, which Task 2 and Task 3 append to
  - the helper `async function anim(page: Page, selector: string): Promise<{ name: string; duration: string; timeline: string; transform: string; transition: string }>` in that file, which returns `getComputedStyle` values for the first match of `selector`

- [ ] **Step 1: Write the failing unit tests**

```tsx
// src/components/site/motion-load.test.tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { images } from "@/content/images";
import { PageHeader } from "./page-header";
import { Hero } from "./sections/hero";

describe("load motion wiring", () => {
  it("the hero photo carries the settle animation", () => {
    render(<Hero subtext="x" />);
    expect(screen.getByAltText(images.hero.alt)).toHaveClass("hero-settle");
  });
  it("an inner page title rises out of its mask and keeps its text", () => {
    render(<PageHeader title="About us" intro="Intro text" image={images.hero} />);
    const h1 = screen.getByRole("heading", { level: 1, name: "About us" });
    const inner = h1.querySelector(".rise-line > span");
    expect(inner).toHaveTextContent("About us");
    expect(screen.getByText("Intro text")).toHaveClass("fade-in-late");
  });
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npx vitest run src/components/site/motion-load.test.tsx`
Expected: 2 failures: the image is missing class `hero-settle`, and `inner` is `null`.

- [ ] **Step 3: Add the CSS and the class names**

Write the following in `globals.css`:
- `@keyframes settle` going from `scale(1.06)` to `scale(1)`.
- `.hero-settle { animation: settle 2400ms var(--ease-out-strong) both; }`. This is ungated: the existing global reduced-motion rule already shortens it to 0.01 ms, and it starts fully visible.
- Inside `@media print`, add `animation: none !important` for `.hero-settle`.

Then add the class names in `hero.tsx` and `page-header.tsx` as listed under Files.

- [ ] **Step 4: Run the unit tests and watch them pass**

Run: `npx vitest run src/components/site/motion-load.test.tsx`
Expected: 2 passed.

- [ ] **Step 5: Write the e2e tests in `tests/e2e/motion.spec.ts`**

Define the `anim` helper from the Interfaces block. Then add these tests:

```ts
const HERO_IMG = 'section[aria-labelledby="hero-title"] img';

test("the hero photo settles from a slight zoom", async ({ page }) => {
  await page.goto("/");
  expect((await anim(page, HERO_IMG)).name).toBe("settle");
});

test("inner page titles rise on load", async ({ page }) => {
  await page.goto("/about");
  expect((await anim(page, "h1 .rise-line > span")).name).toBe("rise");
});

test("reduced motion makes the hero zoom instant", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  expect(parseFloat((await anim(page, HERO_IMG)).duration)).toBeLessThan(0.001);
});
```

- [ ] **Step 6: Run the e2e tests**

Run: `npx playwright test tests/e2e/motion.spec.ts --project=desktop`
Expected: 3 passed. This needs the local Supabase stack (`npx supabase start`); the dev server is reused or started.

- [ ] **Step 7: Run the existing public suite and the unit suite**

Run: `npx vitest run` and then `npx playwright test tests/e2e/public.spec.ts`
Expected: all pass. In particular, "renders cleanly" still finds exactly one `h1` per page with no console errors.

- [ ] **Step 8: Commit**

```bash
git add src/app/globals.css src/components/site/sections/hero.tsx src/components/site/page-header.tsx src/components/site/motion-load.test.tsx tests/e2e/motion.spec.ts
git commit -m "Settle the hero photo and raise inner page titles on load"
```

---

### Task 2: Scroll reveals (section titles rise, editorial photos wipe open)

**Files:**
- Modify: `src/app/globals.css`:
  - keyframes `wipe`
  - the ungated mask rules `.reveal-rise` and `.reveal-rise > span { display: block }`
  - the gated block
  - print rules
- Modify: `src/components/site/sections/section.tsx`. `SectionTitle` renders `<h2 id className={cn("reveal-rise heading text-4xl sm:text-5xl", className)}><span>{children}</span></h2>`.
- Modify: add `reveal-wipe` to the photo containers:
  - `src/components/site/sections/about-split.tsx`: the `aspect-[4/3]` photo div
  - `src/components/site/sections/why-us.tsx`: the `min-h-[420px]` photo div
  - `src/components/site/sections/facilities-mosaic.tsx`: each tile `li`
- Create: `src/app/motion-css.test.ts`
- Create: `src/components/site/sections/motion-reveal.test.tsx`
- Modify: `tests/e2e/motion.spec.ts` (append)

**Interfaces:**
- Consumes:
  - `anim(page, selector)` and `HERO_IMG` from Task 1
  - keyframes `rise`
- Produces: CSS classes `reveal-rise` (a mask on the heading, whose first child `span` moves) and `reveal-wipe` (on the clipped element itself).

- [ ] **Step 1: Write the failing unit tests**

`src/app/motion-css.test.ts` reads `src/app/globals.css` with `node:fs` and asserts the progressive-enhancement structure:

```ts
it("every scroll-driven rule sits inside the reduced-motion and support gates", () => {
  const css = readFileSync(path.resolve(__dirname, "globals.css"), "utf8");
  const gate = css.indexOf("@media (prefers-reduced-motion: no-preference)");
  const supports = css.indexOf("@supports (animation-timeline: view())");
  expect(gate).toBeGreaterThan(-1);
  expect(supports).toBeGreaterThan(gate);
  const uses = [...css.matchAll(/animation-timeline:\s*view\(\)/g)].map((m) => m.index!);
  expect(uses.length).toBeGreaterThanOrEqual(2);
  for (const i of uses) expect(i).toBeGreaterThan(supports);
});

it("outside the gate, reveal classes never hide, move or clip", () => {
  const css = readFileSync(path.resolve(__dirname, "globals.css"), "utf8");
  const before = css.slice(0, css.indexOf("@media (prefers-reduced-motion: no-preference)"));
  const rules = [...before.matchAll(/\.reveal-[a-z]+[^{]*\{([^}]*)\}/g)].map((m) => m[1]);
  for (const body of rules) expect(body).not.toMatch(/transform|translate|clip-path|opacity|animation/);
});
```

`src/components/site/sections/motion-reveal.test.tsx`:
- `SectionTitle` renders an `h2` with class `reveal-rise`. Its first child is a `span` with the text, and it keeps the given `id` and `className`, for example `className="sr-only"`.
- `AboutSplit` (body `"b"`, philosophy `"p"`) renders exactly 1 `.reveal-wipe` element, and that element contains the `img`.
- `WhyUs` renders exactly 1 `.reveal-wipe`.
- `FacilitiesMosaic` renders one `.reveal-wipe` per entry of `FACILITIES` from `@/content/site`.

- [ ] **Step 2: Run them and watch them fail**

Run: `npx vitest run src/app/motion-css.test.ts src/components/site/sections/motion-reveal.test.tsx`
Expected:
- the gate test fails because `gate` is -1
- the class-wiring tests fail
- the "outside the gate" test passes trivially, because no `.reveal-` rules exist yet

- [ ] **Step 3: Write the CSS and the class names**

The ungated part:
- `.reveal-rise` gets the mask values from Global Constraints.
- `.reveal-rise > span` gets `display: block`.

The gated block, `@media (prefers-reduced-motion: no-preference) { @supports (animation-timeline: view()) { … } }`:
- `.reveal-rise > span` gets `animation: rise linear both; animation-timing-function: var(--ease-out-strong); animation-timeline: view(); animation-range: entry 10% entry 70%;`
- `.reveal-wipe` gets the same with keyframes `wipe` and `animation-range: entry 0% cover 35%`.
- Keyframes `wipe`: `clip-path: inset(100% 0 0 0)` → `inset(0 0 0 0)`.

In `@media print`, add `.reveal-rise > span, .reveal-wipe { animation: none !important; }`.

Then add the class names in the four components.

- [ ] **Step 4: Run the unit tests and watch them pass**

Run: `npx vitest run src/app/motion-css.test.ts src/components/site/sections/motion-reveal.test.tsx`
Expected: all pass.

- [ ] **Step 5: Append the e2e tests to `tests/e2e/motion.spec.ts`**

```ts
const SETTLED = ["none", "matrix(1, 0, 0, 1, 0, 0)"];

test("section titles and photos follow the scroll", async ({ page }) => {
  await page.goto("/");
  const title = await anim(page, "#about-title > span");
  expect(title.name).toBe("rise");
  expect(title.timeline).toContain("view");
  expect((await anim(page, ".reveal-wipe")).name).toBe("wipe");
});

test("a title in view has fully risen and its mask clips nothing", async ({ page }) => {
  await page.goto("/");
  await page.locator("#why-title").evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect.poll(async () => (await anim(page, "#why-title > span")).transform).toBeOneOf(SETTLED);
  const [h2, span] = await Promise.all([page.locator("#why-title").boundingBox(), page.locator("#why-title > span").boundingBox()]);
  expect(span!.y).toBeGreaterThanOrEqual(h2!.y - 1);
  expect(span!.y + span!.height).toBeLessThanOrEqual(h2!.y + h2!.height + 1);
});

test("opening a page scrolled to the bottom leaves everything above settled", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect.poll(async () => (await anim(page, "#about-title > span")).transform).toBeOneOf(SETTLED);
});

test("reduced motion switches the reveals off", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  expect((await anim(page, "#about-title > span")).name).toBe("none");
  expect((await anim(page, ".reveal-wipe")).name).toBe("none");
});

test("print shows every title and photo in full", async ({ page }) => {
  await page.goto("/");
  await page.emulateMedia({ media: "print" });
  expect((await anim(page, "#about-title > span")).name).toBe("none");
  expect((await anim(page, ".reveal-wipe")).name).toBe("none");
});
```

Also add one `@mobile` test that visits each path in `["/", "/about", "/facilities", "/membership", "/trainers", "/programs", "/gallery", "/contact"]` and asserts `document.documentElement.scrollWidth <= document.documentElement.clientWidth`.

If `toBeOneOf` is missing from the installed Playwright, use `expect(SETTLED).toContain(...)` inside `expect.poll(...).toBe(true)`.

- [ ] **Step 6: Run the e2e tests**

Run: `npx playwright test tests/e2e/motion.spec.ts`
Expected: all pass in both the desktop and mobile projects.

- [ ] **Step 7: Run the full unit suite, lint and typecheck**

Run: `npm run lint; npm run typecheck; npx vitest run`
Expected: clean, with all unit tests passing.

- [ ] **Step 8: Commit**

```bash
git add src/app/globals.css src/app/motion-css.test.ts src/components/site/sections tests/e2e/motion.spec.ts
git commit -m "Reveal section titles and editorial photos as they scroll into view"
```

---

### Task 3: Dialog motion (mobile menu slide, lightbox fade)

**Files:**
- Modify: `src/app/globals.css`. Add `.dialog-slide` and `.dialog-fade` with their `::backdrop` rules inside `@media (prefers-reduced-motion: no-preference)`.
- Modify: `src/components/site/mobile-nav.tsx` (the `dialog` className gains `dialog-slide`)
- Modify: `src/components/site/lightbox.tsx` (the `dialog` className gains `dialog-fade`)
- Modify: `src/app/motion-css.test.ts` (one more test)
- Modify: `tests/e2e/motion.spec.ts` (append)

**Interfaces:**
- Consumes: `anim(page, selector)` from Task 1, which returns the `transition` (`transitionProperty`) value.
- Produces: CSS classes `dialog-slide` and `dialog-fade`.

- [ ] **Step 1: Write the failing tests**

Add to `motion-css.test.ts`: "dialog transitions sit inside the reduced-motion gate". Every index of `.dialog-slide` and `.dialog-fade` in `globals.css` must be greater than the gate index.

Append to `motion.spec.ts`:

```ts
test("the mobile menu slides in from the right and back out @mobile", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.getByRole("dialog", { name: "Site menu" });
  await expect(menu).toBeVisible();
  expect((await anim(page, 'dialog[aria-label="Site menu"]')).transition).toContain("translate");
  await expect.poll(async () => Math.round((await menu.boundingBox())!.x)).toBe(0);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
});

test("with reduced motion the mobile menu opens without sliding @mobile", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Open menu" }).click();
  expect((await anim(page, 'dialog[aria-label="Site menu"]')).transition).not.toContain("translate");
});

test("the gallery lightbox fades in", async ({ page }) => {
  await page.goto("/gallery");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /^Open photo/ }).first().click();
  await expect(page.getByRole("dialog", { name: "Photo viewer" })).toBeVisible();
  expect((await anim(page, 'dialog[aria-label="Photo viewer"]')).transition).toContain("opacity");
});
```

- [ ] **Step 2: Run them and watch them fail**

Run: `npx vitest run src/app/motion-css.test.ts` and `npx playwright test tests/e2e/motion.spec.ts -g "menu|lightbox"`
Expected:
- the CSS test fails, because no `.dialog-` rules exist and the index is -1
- the slide test fails on `toContain("translate")`
- the fade test fails on `toContain("opacity")`
- the reduced-motion menu test passes already, which is expected because it guards the gate

- [ ] **Step 3: Write the CSS and the class names**

Inside `@media (prefers-reduced-motion: no-preference)`:
- `.dialog-slide`:
  - `translate: 100% 0; transition: translate 320ms var(--ease-out-strong), overlay 320ms allow-discrete, display 320ms allow-discrete;`
  - `.dialog-slide[open] { translate: 0 0; }`
  - `@starting-style { .dialog-slide[open] { translate: 100% 0; } }`
- `.dialog-fade`: the same pattern with `opacity` 0/1 at 200 ms `ease-out`.
- Each class's `::backdrop` fades with opacity on the same timing, using the same `@starting-style` pattern.

Then add the class names to the two dialogs.

- [ ] **Step 4: Run the tests and watch them pass**

Run: `npx vitest run src/app/motion-css.test.ts` and `npx playwright test tests/e2e/motion.spec.ts`
Expected: all pass.

- [ ] **Step 5: Run the whole project chain**

Run: `npm run lint; npm run typecheck; npm test; npm run test:e2e; npm run build`
Expected:
- lint and typecheck are clean
- every unit test passes
- every e2e test passes, including the existing "gallery lightbox opens…" and "mobile menu opens, navigates…" tests
- the build succeeds

- [ ] **Step 6: Commit**

```bash
git add src/app/globals.css src/app/motion-css.test.ts src/components/site/mobile-nav.tsx src/components/site/lightbox.tsx tests/e2e/motion.spec.ts
git commit -m "Slide the mobile menu and fade the gallery lightbox"
```
