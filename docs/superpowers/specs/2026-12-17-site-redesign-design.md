# Public site redesign: design

**Date:** 2026-12-17
**Asked for:** make the public website look like the NFG home page (six screenshots from `http://localhost:3000`, served from `E:\ML-Projects\NFG`).
**Visual reference:** `E:\ML-Projects\NFG\src\app\page.tsx` and the first block of `E:\ML-Projects\NFG\src\app\globals.css`. Read it for look only. Its database, auth and page structure are not used.

This replaces the visual parts of `docs/spec/brief.md` (colours, home hero buttons) for the public site. Everything else in the brief still applies.

## Scope

- Changes: the eight public pages under `src/app/(site)` and their header and footer.
- Does not change: admin, member portal, login pages, receipts, the database, and what the admin can edit.

## Look

| Token | Value |
| --- | --- |
| Background (`ink`) | `#090d13` |
| Alternate section (`coal`) | `#0d131b` |
| Card (`panel`) | `#121a23` |
| Borders (`iron`) | `#222a33` |
| Strong borders (`steel`) | `#5b636c` |
| Text: chalk / ash / smoke | `#f5f6f7` / `#c3cbd3` / `#9ba6b2` |
| Red / small red text on dark / small red text on light | `#e50914` / `#ff303a` / `#b0060f` |
| Light section: background / text / muted | `#f0f1f2` / `#10151b` / `#56606a` |
| Headline font | Barlow Condensed 700, 800, 900 |
| Body font | DM Sans |
| Content width | 1180px, with 20px side padding on phones and 24px from 640px |
| Header height | 74px, 88px from 1024px |

- Headlines are two-tone: white, with one phrase in red.
- Corners are square, except the logo tile (8px radius).
- NFG sets a lot of text at 9–11px. That is too small to read on a phone, so here labels and captions are at least 12px and paragraphs at least 14px. This is the one intended visual difference.

## Home page, in order

| # | Section | Content |
| --- | --- | --- |
| 1 | Hero | Eyebrow "Natural Fitness Gym"; "Build your body. / **Transform** your life."; admin hero text; buttons "Explore Membership" and "Discover Our Gym"; "Train hard. Stay natural." proof line |
| 2 | Red strip | Move with purpose ✳ Train with confidence ✳ Stay natural ✳ Grow together. It moves left in a continuous loop, pauses under the pointer, and stands still with reduced motion |
| 3 | About | Photo with red "NF Train natural" stamp; "More than a gym. / **A place to grow.**"; admin text; three values |
| 4 | Facilities | "Room to **get stronger.**"; three numbered cards; link to all six |
| 5 | Membership | "Membership **options.**"; plans and prices from the admin |
| 6 | Trainers | Photo band "Good coaching. / **Better habits.**", then the real trainer cards |
| 7–9 | Programs, Gallery, Testimonials | Kept from the current site in the new look. The brief requires them, and NFG has no equivalent |
| 10 | Why us | Light section "Consistency is / **your superpower.**"; four white cards, so the 2×2 grid has no empty corner |
| 11 | Footer | Logo, Get in touch, Quick links, copyright row, developer credit |

## Rules that stay

- Text and prices come from the database. NFG's placeholders ("Set your rate", "Add your gym phone number") are never shown.
- Unconfirmed prices keep their "Sample price" label. The "Sample contact details" notice moves from the red contact strip, which goes away, to the footer.
- "Developed by SafeTechiT" stays the last thing in the footer, once.
- The motion system from 2026-12-11 stays: hero settle, title rise, photo wipe, menu slide.
- The mobile menu keeps working. NFG's does not.
