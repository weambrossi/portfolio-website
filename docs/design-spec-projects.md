# Design Spec — Projects Page

Adapts the works-index gallery (image + small caption, staggered grid) for a **projects** page, structured as a **masonry index that links through to per-project case-study pages**. Reuses the same left-rail nav structure defined in the experience spec. Palette and type are the shared site system.

---

## Layout

- **Two-column split**: narrow fixed **left rail** + wide **right content column** — identical skeleton to the experience page.
- **Left rail** (~15–18% width, sticky):
  - Header — `projects` — same treatment as `experience` (workhorse serif, ~1.15–1.3× the list below, near-black `#1A1A1A`, lowercase).
  - Year list beneath it (`2026 → 2019`), gray `#767676`, acting as a filter/jump-nav.
- **Right content column**: a **3-column staggered / masonry grid**.
  - Images keep native aspect ratio, so columns fall out of sync — the editorial, un-templated feel.
  - Generous gutters (~40–60px).
- **Each grid cell** = image on top, two-line caption below:
  - Line 1: **project title** — near-black `#1A1A1A`, serif, ~18–20px.
  - Line 2: **meta** — gray `#767676`, serif, ~14–15px — `Type   Year`, wide-space separated (e.g. `Full-Stack   2025`).

## Color Palette

| Role | Hex | Notes |
|---|---|---|
| Background | `#F7F8F7` | Shared off-white |
| Title text | `#1A1A1A` | Near-black |
| Meta / nav / year text | `#767676` | Gray "quiet" tier |
| Active nav/year | `#1A1A1A` | Darkens on select |

Fully monochrome; hierarchy from near-black vs. gray + scale. Let the project screenshots be the only color on the page.

---

## Structure — Masonry Index → Case-Study Detail

The projects page is an **index, not the whole story**. The masonry grid stays clean and on-brand; the substance lives one click deep.

- **Index (this page)**: each cell is a sparse entry — image + title + type/year — and **the whole card links to that project's case-study page**. No paragraphs under thumbnails; the grid stays elegant and scannable.
- **Detail (case-study page)**: where the real content lives — problem, stack, your role, outcome, links. This is what makes the work credible to a recruiter without cluttering the index.

This keeps the aesthetic *and* the depth: beautiful up front, substance a click away.

### Case-Study Page Layout

A single project detail page. Keeps the site's restraint — one column of content, lots of air, images doing the heavy lifting.

- **Header**: project title in the **display serif** (the one face reserved for big moments), near-black `#1A1A1A`. One meta line below it in gray `#767676`: `Type · Role · Year`.
- **Lead image**: a large hero shot of the project directly under the header — full content-width, native aspect ratio.
- **Body**, top to bottom, each a short block (2–4 sentences or 3–4 bullets — not walls of text):
  - **Problem** — what it solves / why it exists.
  - **Stack** — the tech, stated plainly (a one-line list is fine).
  - **Role** — what *you* specifically built or owned.
  - **Outcome** — what shipped, who uses it, any metric or result.
  - **Links** — live site, repo, demo. Plain text links, underlined on hover, no buttons.
- **Interleaved images**: additional screenshots between body blocks, full-width, captioned in gray if needed.
- **Footer nav**: a quiet "← back to projects" and/or prev/next project link, gray, at the bottom.
- **Type**: display serif for the project title only; workhorse serif for everything else. Body copy near-black, meta/captions gray. Same palette as every other page.

### Case-Study Page Navigation

The detail page carries its own lightweight nav — distinct from the homepage's fixed section nav, since a case study is a standalone view, not a scroller section.

- **Top-left back link**: a persistent `← Projects` link fixed at the top-left, workhorse serif, gray `#767676`, darkening to near-black `#1A1A1A` on hover. No button chrome. Returns to the projects index. This mirrors the site's quiet nav styling and is the primary way out of the page.
- **Header meta line**: sits directly under the display-serif title — `Type · Role · Year` in gray, middot-separated (same tier as every other meta line on the site).
- **Footer nav**: a three-part row at the very bottom, all gray → near-black on hover:
  - Left: `← Previous project` (the next-newer project; hidden/omitted on the newest).
  - Center: `Back to projects`.
  - Right: `Next project →` (the next-older project; hidden/omitted on the oldest).
  - Order mirrors the index's reverse-chronological sequence.
- **Routing**: each case study is its own route at `#/projects/<slug>` (hash-based, no dependency). The `← Projects` and `Back to projects` links return to `#/` (home / projects index); prev/next point to the sibling `#/projects/<slug>` routes.
- **Type discipline**: display serif for the project title only; workhorse serif for all nav, meta, body, and captions.

### Projects vs. Studio

- **Projects** = this masonry index → case-study pattern. Real, shipped work (TrayPal, PageMind). Each has a detail page. Structured enough to be credible, sparse enough to stay elegant.
- **Studio** = the genuinely *unstructured* stuff. Experiments, visual play, generative pieces, the squirrel documentary, one-offs that don't warrant a case study. Caption-optional, vibe-driven, no click-through. This is where "less structured" belongs — Studio is the release valve so Projects can stay disciplined.

Don't make one page do both jobs.

---

## Alternatives Considered (not adopted)

Kept for reference in case the project set changes shape.

- **Uniform grid** — fixed aspect-ratio cells (all 4:3 or 16:9) instead of masonry. Looks more intentional if screenshots vary wildly in shape; loses the organic stagger. Revisit if the masonry grid looks lopsided once real screenshots are in.
- **Featured + list hybrid** — 1–2 hero projects shown large, the rest as a compact text list. Good if two projects clearly outrank the others.
- **Alternating full-width rows** — each project a large image + text block, alternating left/right. More editorial, more context per project without a click-through; best for a curated set of 3–5. Different rhythm from the gallery aesthetic.

---

## Build Notes (plain HTML/CSS)

- Left rail: `position: sticky; top: 0;` in a two-column flex/grid wrapper — identical to experience/works.
- Masonry: CSS `columns: 3;` with `break-inside: avoid;` on each cell is the simplest native approach; or CSS grid with `grid-auto-rows` + row-span if you want more control.
- Each cell wraps in an `<a>` to its case-study page — the whole card is the click target, not just the title.
- Routing: hash-based (`#/projects/<slug>`) so no router dependency is needed. A top-level view swap renders the case-study page when the hash matches, and the homepage scroller otherwise; the back link resets the hash to `#/`.
- Two font families only: text serif for captions/nav, display serif reserved for your name. No display face in captions.
- Lazy-load images (`loading="lazy"`) since a gallery page is image-heavy.
