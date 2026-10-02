# Design Spec — Experience / Works Index Page

Reverse-engineered from a screenshot of the live index page, then adapted for a **work-experience portfolio**: the left category filter (`Art Work / Exhibition / Book`) is replaced by a single **"experience"** nav header in a slightly larger size.

Colors are pixel-sampled and exact. The font is the same two-face system identified on the front page (quiet workhorse serif for meta/nav, display serif reserved for the name only).

---

## Layout

- **Two-column split**: a narrow fixed **left rail** (nav/filters) + a wide **right content column** (the grid).
- **Left rail** (~15–18% width): sits at the top-left, vertically stacked, sticky as you scroll.
  - Originally two groups: categories, then years.
  - **New structure**: one header — `experience` — then the year list beneath it.
- **Right content column**: a **staggered / masonry grid**, 3 columns.
  - Cells are *not* uniform height — images keep their native aspect ratio, so columns fall out of sync vertically. This is what gives the page its editorial, un-templated feel.
  - Generous gutters between columns and rows (roughly 40–60px).
- **Each grid cell** = image on top, then a two-line caption below it:
  - Line 1: **title** (near-black, serif)
  - Line 2: **meta** (gray, serif) — category + year, space-separated.

## Color Palette

| Role | Hex | Notes |
|---|---|---|
| Background | `#F7F8F7` | Same off-white as the front page |
| Title text | `#1A1A1A` | Near-black |
| Meta / nav / year text | `#767676` | Medium gray — the "quiet" tier |
| Active nav/year (implied) | `#1A1A1A` | Selected state darkens to near-black |

Still fully monochrome. Hierarchy = **near-black vs. gray**, plus scale.

## Typography

### Left rail header — `experience` (your change)
- **Face**: the workhorse serif (same as nav/meta), NOT the display face.
- **Size**: ~1.15–1.3× the year list below it — enough to read as a header, not so big it competes with the grid.
- **Color**: `#1A1A1A` (darker than the gray years, to sit as a label).
- **Case**: lowercase `experience` as written, or small-caps if you want it to echo the site's nav styling. Lowercase reads more modern/quiet.
- **Spacing**: sits above the year list with a clear gap (~24–32px) separating header from filters.

### Year filters (2026 → 2019)
- Same serif, `#767676` gray, light weight, generous line-height (~2.0). Active year darkens to `#1A1A1A`.

### Grid cell — title
- Workhorse serif, `#1A1A1A`, regular weight, ~18–20px.

### Grid cell — meta line
- Same serif, `#767676`, ~14–15px, with the category and year separated by a wide space (or a thin gap, not a bullet/pipe).

---

## Job Experience Structure — Left-Rail Timeline + Text Cards

This layout is **image-driven** (a photo gallery), but job experience is **text-driven** with 3–4 bullets each. The adopted structure keeps the page skeleton exactly as-is and swaps images for text blocks.

### The structure

- **Left rail**: `experience` header, then the year list becomes a **jump-nav** — clicking `2025` scrolls to jobs from that year (same behavior as the current year filter, just anchored to text instead of filtering images).
- **Right column**: instead of a 3-up image grid, a **single-column (or, on wide screens, two-column) stack of job cards**. Each card mirrors the caption structure the gallery already uses:

```
COMPANY / ORG                    ← title tier (#1A1A1A, serif)
Role · 2024–2025                 ← meta tier (#767676, serif)

— bullet one
— bullet two
— bullet three
— bullet four
```

- **Why this structure**: the title→meta→body rhythm is *identical* to image→title→meta on the gallery. You reuse the same type hierarchy, just replacing the photo with bullets, so experience and works read as one coherent site. The left rail keeps doing its one job — jump by year.

### Card details

- **Card order**: reverse-chronological, newest job at the top. The year jump-nav mirrors this order top-to-bottom.
- **Company (title tier)**: near-black `#1A1A1A`, serif, ~18–20px — the anchor of each card, matching a work title.
- **Role · dates (meta tier)**: gray `#767676`, serif, ~14–15px, role and dates separated by a middot `·`.
- **Bullets**: use an em-dash `—` or a hairline indent instead of a round `•` — round bullets clash with this refined serif aesthetic. Body text in the workhorse serif, near-black or a hair lighter, ~15–16px. Keep each bullet to one line where possible.
- **Vertical rhythm between cards**: ~48–64px gap, echoing the generous row gutters in the gallery grid.
- **Column choice**: single column keeps experience fast to skim top-to-bottom (how recruiters read dates); a two-column split is fine on wide viewports if you have many entries, as long as reading order stays newest-first down each column.

---

## Recommended Bullet Structure (3–4 per job)

Each bullet = **action verb + what you built/did + impact or scale**. Keep them tight — one line ideally.

**Template**: `[Verb] [what] [tech/context], [result or metric].`

Concrete example using your JPMorgan role:

```
JPMORGAN CHASE
QA Liquidity Engineer, Payments · Summer 2025

— Built automated test coverage for liquidity-platform services,
  cutting manual regression time per release.
— Authored Playwright end-to-end suites validating payment flows
  across digital and platform solutions.
— Partnered with the Payments team to triage and reproduce
  production issues ahead of releases.
```

And a project entry in the same shape (so work + projects read consistently):

```
TRAYPAL
Founder / Full-Stack · 2024–2025

— Designed and deployed a campus dining platform now live at Trinity College.
— Built the full stack end-to-end, from data model to production UI.
— Shipped to real students, iterating on feedback from active usage.
```

**Rules of thumb**
- Lead every bullet with a verb (Built, Shipped, Designed, Automated, Led).
- 3 bullets minimum, 4 max — past 4 it stops scanning cleanly.
- Put your strongest/most-quantified bullet first.
- Keep the **title (company) near-black, everything else gray** — mirrors the gallery's title-vs-meta contrast, so experience and works feel like one coherent site.

---

## Build Notes (plain HTML/CSS)

- Left rail: `position: sticky; top: 0;` in a flex/grid two-column wrapper.
- Job cards: a simple flex column, or `grid-template-columns: 1fr 1fr` if you go two-column on wide screens. Give each card an `id` (e.g. `id="y2025"`) so the year jump-nav can anchor-scroll to it.
- Year jump-nav: plain anchor links (`<a href="#y2025">`) with `scroll-behavior: smooth;` on the container — no JS needed. Highlight the active year to `#1A1A1A` on scroll if you want the extra polish.
- Two font families only: load one text serif (nav/meta/bullets) + reserve the display serif for your name in the header/front page. Don't let the display face into body copy.
- Bullets: style `<ul>` with `list-style: none;` and prepend an em-dash via `::before` for full control over spacing.
