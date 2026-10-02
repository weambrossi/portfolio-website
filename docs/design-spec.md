# Design Spec — tamakiyoshida.com (Front Page)

Reverse-engineered from a screenshot of the live homepage. Colors are pixel-sampled and exact; the display font is visually identified (not extracted from source), so treat it as a close match rather than a confirmed name.

## Layout

- **Grid:** single-column, full-bleed. No visible container max-width constraint — content spans edge to edge.
- **Vertical rhythm:** the page opens with a large empty field (~60% of viewport height on this crop) before any content appears. This is intentional — it's a held silence before the payoff.
- **Content stack, top to bottom:**
  1. Nav bar (fixed height, top)
  2. Large empty space
  3. Two-line tagline (small, left-aligned)
  4. Giant wordmark/headline (spans nearly full width)
- **Headline width:** the name is scaled so it nearly touches both edges of the viewport — this is the dominant visual anchor of the page, not a supporting element.
- **Alignment:** everything left-aligned except the nav, which is right-aligned (with a language toggle breaking off to sit further left of the main nav group).

## Color Palette

| Role | Hex | Notes |
| --- | --- | --- |
| Background | `#F7F8F7` | Off-white, very slightly cool-gray — not pure white |
| Primary text (headline, nav, tagline) | `#1A1A1A` | Near-black, not pure `#000000` — slightly softer |
| Nav inactive state (implied) | `#8A8A8A`–`#999999` range | JA/language toggle and inactive states read visually lighter than active nav items |

> No accent color on this page — it's monochrome. Contrast is carried entirely by scale and weight, not hue.

## Typography

### Headline / Wordmark ("TAMAKI YOSHIDA")

- **Style:** high-contrast Didone-style display serif — thick verticals, hairline-thin diagonals and horizontals.
- **Distinguishing features:** flared, curling bracketed serifs (visible on the T's crossbar ends and the A's apex); ball-ish terminals; tight letter-fit with almost touching kerning at this scale.
- **Weight:** bold/black.
- **Case:** all caps.
- **Closest known-font families (visual match, not confirmed):** Canela, Reckless, GT Super Display, or Ogg — all share this flared-serif, high-contrast display character. To pin the exact font, right-click → Inspect on the live site and check the computed `font-family`.

### Navigation ("JA | EN WORKS CV CONTACT")

- **Style:** low-contrast serif, much lighter weight than the headline — reads like a classic text serif (e.g. EB Garamond, Times, or similar) rather than the display face.
- **Case:** all caps, small-caps proportions.
- **Tracking:** wide letter-spacing, generous gaps between nav items.
- **Weight:** light/regular, with the active language (EN) slightly bolder to indicate selected state.

### Tagline ("Reexamining human existence through nature and wildlife...")

- Same serif family as the nav (not the display face) — light weight, regular case, tight line-height across the two lines.
- Small point size relative to the headline — functions as a quiet caption, not competing for attention.

## Design Principles at Play

- **Extreme scale contrast** — a tiny caption sentence sits directly above a wordmark scaled 10x+ larger. That ratio, not color or decoration, creates the hierarchy.
- **Two-font system, not one** — a quiet workhorse serif (nav + tagline) paired with one dramatic display serif reserved only for the name. Everything else stays out of its way.
- **Negative space as pacing** — the empty upper two-thirds of the page isn't wasted space; it's a deliberate pause before the reveal.
- **Monochrome discipline** — no color, no imagery on this view. All hierarchy comes from type scale, weight, and spacing alone.

## Translating This to a Dev Portfolio

- Pick one quiet serif or grotesk for nav/meta text, and reserve one distinctive display face for your name or headline only — don't let the display font leak into body copy.
- Don't be afraid of a large empty block above the fold; it makes the headline hit harder when it arrives.
- Keep the palette to background + one near-black ink color. Add accent color only if a specific project image needs it.
- Scale your name/headline aggressively — full-bleed edge-to-edge is a legitimate choice, not just a stylistic quirk of this artist's site.
