# Mobile Menu With Icons Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The public site's phone menu lists its eight links in the admin sidebar's style: body font, an icon beside each label, and a red bar plus a lighter row behind the current page.

**Architecture:** `MobileNav` stops using the shared `NavLinks` (the desktop header still does). It renders its own list from `NAV`, using a `MENU_ICONS` map and the same active-page rule as `NavLinks`, which is exported as `isActivePath`. The dialog, its slide-in, the logo row and the Join Now / Member login buttons stay as they are.

**Tech Stack:** Next.js 16.5.1, React 19, Tailwind 4, lucide-react, Vitest with Testing Library, Playwright.

**Spec:** No written spec. The request is the user's two screenshots from 2026-12-24: the current phone menu (big display caps) and the admin sidebar (`src/components/admin/sidebar.tsx`), with "font style like the second image, with an icon beside each label".

## Global Constraints

- No new dependencies. Icons come from `lucide-react`, which is already installed.
- Do not touch the desktop header bar, the footer, the admin sidebar, or the menu's open and close behaviour.
- Keep the dialog's accessible name `Site menu` and the link labels exactly as in `NAV` (`src/content/site.ts`).
- Icons are decorative: `aria-hidden`, so each link's accessible name stays its label.
- Work on a new branch `mobile-menu-icons` cut from the current branch `strip-speed`, so the local-only 10s strip stays. Nothing is merged, pushed or deployed: the user wants it kept local.

## Review Focus

- A sub-page such as `/trainers/some-slug` marks Trainers as the current page, and `/` marks only Home. Pinned by the `isActivePath` cases in Task 1.
- A 360px-wide phone shows every row on one line with no sideways scroll. Covered by the existing `no public page scrolls sideways at 360px @mobile` test.
- On a short phone (height around 640px) the eight rows and both buttons still fit or the menu scrolls. Rows are 48px, so 8 rows are 384px, which fits.
- The current row stays readable: chalk text on `bg-iron`, the same pair the admin sidebar uses.
- Following a link still closes the menu. Covered by the existing `mobile menu opens, navigates to Membership and closes @mobile` test.

---

### Task 1: Icon rows in the phone menu

**Files:**
- Modify: `src/components/site/nav-links.tsx` (export the active rule)
- Modify: `src/components/site/mobile-nav.tsx`
- Test: `src/components/site/mobile-nav.test.tsx` (create)

**Interfaces:**
- Produces: `export function isActivePath(pathname: string, href: string): boolean` in `nav-links.tsx`. `NavLinks` uses it in place of its inline rule.
- Produces: `const MENU_ICONS: Record<(typeof NAV)[number]["href"], LucideIcon>` in `mobile-nav.tsx`, with exactly these icons: `/` House, `/about` Info, `/facilities` Dumbbell, `/membership` IdCard, `/trainers` Users, `/programs` ClipboardList, `/gallery` Images, `/contact` Phone.

- [ ] **Step 1: Write the failing tests** in `src/components/site/mobile-nav.test.tsx`. Mock `next/navigation` with a `usePathname` that returns a variable the test sets.

```tsx
it("gives every menu link an icon and keeps its label as the name", () => {
  pathname = "/";
  const { container } = render(<MobileNav />);
  const links = container.querySelectorAll('dialog[aria-label="Site menu"] ul a');
  expect(links).toHaveLength(8);
  links.forEach((a) => {
    expect(a.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    expect(a.classList.contains("display")).toBe(false);
  });
  expect(screen.getByRole("link", { name: "Membership", hidden: true })).toHaveAttribute("href", "/membership");
});

it("marks the current page with the red bar and only that one", () => {
  pathname = "/trainers/sara";
  const { container } = render(<MobileNav />);
  const current = container.querySelectorAll('dialog ul a[aria-current="page"]');
  expect(current).toHaveLength(1);
  expect(current[0]).toHaveAttribute("href", "/trainers");
  expect(current[0].querySelector("span.bg-red")).not.toBeNull();
  expect(container.querySelectorAll("dialog ul span.bg-red")).toHaveLength(1);
});

it("isActivePath treats home exactly and other pages by prefix", () => {
  expect(isActivePath("/", "/")).toBe(true);
  expect(isActivePath("/about", "/")).toBe(false);
  expect(isActivePath("/trainers/sara", "/trainers")).toBe(true);
  expect(isActivePath("/trainersx", "/trainers")).toBe(false);
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `npx vitest run src/components/site/mobile-nav.test.tsx`
Expected: FAIL. `isActivePath` is not exported, and the links have the `display` class and no svg.

- [ ] **Step 3: Implement.** In `nav-links.tsx`, export `isActivePath` and use it in `NavLinks`. In `mobile-nav.tsx`, replace the `<NavLinks …/>` block with a `<nav aria-label="Site">` holding a `<ul className="my-7 flex flex-col gap-0.5">` built from `NAV`. Each link closes the dialog on click and carries `aria-current="page"` when active. Copy the admin row classes from `sidebar.tsx` (`NavList`), sized up for touch:
  - row: `relative flex h-12 items-center gap-3 rounded-xs px-3 text-base transition-colors`
  - active: `bg-iron text-chalk`; inactive: `text-ash hover:bg-iron/60 hover:text-chalk`
  - active bar: `<span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-red" aria-hidden />`
  - icon: `<Icon className="size-5 shrink-0" aria-hidden />`

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/components/site`
Expected: PASS, including the existing `header.test.tsx` count of 8 links in the menu.

- [ ] **Step 5: Run the phone e2e tests and the full checks**

Run: `npx playwright test tests/e2e/public.spec.ts tests/e2e/motion.spec.ts -g "@mobile" --reporter=line`
Expected: all pass (menu navigates and closes, it slides in, no sideways scroll at 360px).
Run: `npm test` then `npm run lint` then `npx tsc --noEmit`
Expected: all green.

- [ ] **Step 6: Screenshot check.** Open the menu at 390x844 on `/` and on `/membership` and compare by eye with the admin sidebar screenshot: body font, icon left of each label, red bar on the current row only.

- [ ] **Step 7: Commit**

```bash
git add -- src/components/site/nav-links.tsx src/components/site/mobile-nav.tsx src/components/site/mobile-nav.test.tsx docs/superpowers/plans/2026-12-24-mobile-menu-icons.md
git commit -m "Give the phone menu icon rows in the admin sidebar's style"
```
