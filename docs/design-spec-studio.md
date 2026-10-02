# Design Spec — Studio Page

The **release valve**. Unstructured, vibe-driven work — experiments, visual play, generative pieces, films, one-offs that don't warrant a case study. Unlike Projects and Experience, Studio **drops the left rail entirely** and runs the thumbnails **full-bleed across the whole page** — larger, edge to edge, the most immersive page on the site. No click-through to detail pages, minimal captions, the images carry it. Clicking a thumbnail goes **straight to YouTube**.

Palette and type are the shared site system.

---

## Layout

- **No left rail.** Studio breaks from the two-column skeleton used everywhere else — there's no sidebar and no year jump-nav. Dates live only in the captions.
- **Global top nav stays.** Keep the site's usual top-right nav (`JA | EN   WORKS   CV   CONTACT`) so visitors can still get around — that's the only chrome on the page.
- **Full-bleed grid**: the thumbnails fill the **entire content width, edge to edge**, with only a small margin from the viewport edges (~24–40px). No narrow content column holding it in.
- **Larger thumbnails, fewer columns**: because there's no rail eating horizontal space and the images are meant to dominate, go **2 columns** (staggered) rather than 3. Each thumbnail is big enough to actually watch-tempt. On very wide screens 3 columns is fine; on tablet drop to 2, on mobile 1.
- **Staggered / masonry**: native aspect ratios preserved, columns out of sync — same organic stagger as the reference screenshot, just scaled up.
- **Gutters**: generous (~40–64px) so the larger images breathe.
- **Each cell** = thumbnail on top, a **single caption line** below it.

## What Makes Studio Feel Looser (vs. Projects)

Four deliberate differences signal "this is the unstructured zone":

1. **No rail, full-bleed.** Projects and Experience are held in a two-column layout with a sidebar. Studio removes it — thumbnails run edge to edge and fill the page, larger and more immersive.
2. **One caption line, not two.** Projects uses a two-tier title (near-black) + meta (gray). Studio collapses to a **single line**: `Title, Season Year`.
3. **No click-through to a case study.** Each cell links **out to YouTube** — the piece *is* the destination, no write-up.
4. **Caption is the only text.** No type tags, no description, no problem/stack/role. The image does the talking.

## The Caption

- **Format**: `Title, Season Year` — e.g. `Squirrel Documentary, Spring 2026`.
  - *(In the request the title was shown as `(filmtitle)` — the parentheses were placeholder notation for "insert the film's title here," not literal punctuation. The rendered caption reads `Squirrel Documentary, Spring 2026`.)*
- **Style**: single line, workhorse serif, ~14–15px.
- **Color**: title portion near-black `#1A1A1A`; the `, Season Year` portion gray `#767676` — a subtle two-tone within one line keeps it quiet but readable. (Or set the whole line gray if you want it even more understated.)
- **Season**: `Spring / Summer / Fall / Winter` + year — the only place a date appears now that the year rail is gone. Seasons fit the looser, less-corporate feel better than exact dates.

## The Thumbnail / Link Behavior

- **Whole cell is the click target** — image + caption wrapped in one `<a>`.
- **Links to YouTube**, opens in a **new tab** (external destination): `target="_blank" rel="noopener noreferrer"`.
- **Since every item is a video**, add a subtle **play affordance on hover** — a small centered play triangle fading in over the thumbnail, or a gentle dim/scale. Signals "this plays" without cluttering the resting state.
- Thumbnails: pull the YouTube cover frame, or use your own still. Native aspect ratio preserved so the masonry stagger stays organic.

## Color Palette

| Role | Hex | Notes |
|---|---|---|
| Background | `#F7F8F7` | Shared off-white |
| Caption title | `#1A1A1A` | Near-black |
| Caption date | `#767676` | Gray "quiet" tier |
| Top nav | `#767676` / `#1A1A1A` active | Same as every other page |

Fully monochrome; let the thumbnails be the only color.

---

## Build Notes (plain HTML/CSS)

- No rail — the page is a single full-bleed container: `width: 100%;` with small side margins (`padding: 0 2rem;`). Keep only the global top nav above it.
- Masonry: CSS `columns: 2;` with `break-inside: avoid;` on each cell is the simplest native approach. `column-gap` ~48px. Bump to `columns: 3` at a wide breakpoint, drop to `columns: 1` on mobile.
- Larger thumbnails: since cells fill half the page width (2-col), images render big by default — just let them be `width: 100%` of their column.
- Each cell: `<a href="https://youtube.com/..." target="_blank" rel="noopener noreferrer">` wrapping the `<img>` + caption.
- Play-on-hover: a `::after` play triangle positioned center, `opacity: 0` → `opacity: 1` on `:hover`, with a short `transition`. Optionally `filter: brightness(0.9)` on the image on hover.
- Lazy-load thumbnails (`loading="lazy"`).
- Two font families only: workhorse serif for the caption/nav, display serif stays reserved for your name elsewhere.

---

## Where Studio Sits in the Site

- **Projects** = disciplined. Masonry index → case-study detail. Real shipped work, structured, credible to a recruiter.
- **Studio** = loose. Masonry grid → YouTube. Films and experiments, caption-optional, no write-up.

Studio is what lets Projects stay clean — the messy, playful, no-explanation-needed work has a home of its own instead of diluting the serious work.
