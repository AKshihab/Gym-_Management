# Public site motion: design

**Date:** 2026-12-11
**Asked for:** "add some animation", with the scope and style left to the designer.

## Direction: the mask

The site already has one motion word. The hero headline rises out of a mask, line by line, on first paint (`.rise-line`, keyframes `rise`, `--ease-out-strong`). Every new motion is a variation of that move: something hidden behind a hard edge comes out of it once. The brand is condensed, heavy uppercase type on black with one red. The motion should feel like that type: short, strong, and decisive. It does not float, bounce or glow.

Spend the boldness in one place. The hero is the moment. Everything after it is quieter, and nothing loops.

## What moves

| Where | Motion | Trigger |
| --- | --- | --- |
| Home hero photo | Settles from `scale(1.06)` to `scale(1)` over 2400 ms while the headline rises | Page load |
| Inner page headers (`PageHeader`) | The `h1` rises out of its mask like the hero headline, and the intro fades in late | Page load |
| Section titles (`SectionTitle`, every public page) | The title rises out of its own mask as it scrolls into view | Scroll position |
| Editorial photos: About split, Why us, Facilities tiles | The photo opens with a bottom-up wipe (`clip-path: inset(100% 0 0 0)` to `inset(0)`) | Scroll position |
| Mobile menu | Slides in from the right edge and slides back out on close | Tap |
| Gallery lightbox | Fades in and out | Tap |

## What does not move

The following are deliberately left out because each one is a generic default that would dilute the one move:
- list rows and table rows
- card hover lifts
- number counters
- marquee tickers
- parallax
- route transitions
- staggered fades on every block

The admin dashboard and the member portal also stay still. They are work tools, and speed matters more there than flourish.

## How

- **Scroll reveals are pure CSS scroll-driven animations** (`animation-timeline: view()`).
  - They need no JavaScript and no client components, and they cost nothing at hydration.
  - Content is never hidden while waiting for a script, which matters on slow mobile networks.
  - The reveal follows the scroll position. Scrolling back up plays it in reverse. A page opened halfway down shows everything above in its final state.
- **Progressive enhancement.**
  - Every reveal rule sits inside `@media (prefers-reduced-motion: no-preference)` and `@supports (animation-timeline: view())`.
  - Browsers without support, people who ask for reduced motion, and print all get the finished, static page.
- **Dialogs use CSS transitions** with `@starting-style` and `allow-discrete` on `display` and `overlay`, under the same reduced-motion gate.
- **Only `transform`/`translate`/`scale`, `opacity` and `clip-path` animate.** There is no layout shift. The hero photo is the LCP image and is never transparent.
- **Masks must not clip descenders** (g, p, y) in mixed-case section titles. The mask gets `padding-bottom: 0.12em` with a matching negative margin.
- **No new dependencies.**
