// Spec §18: cited films become links to their videos. `sources` are the route's validated sources
// ({id, label, href, watch}); only those with a `watch` URL (studio entries, from the profile) are
// linked. Returns plain strings for the page to render as text, never HTML.
//   parts: the answer split into [{text}] and [{text, href}] in order (joined, they equal the answer)
//   extra: cited films whose title is not in the text, to show as "Watch <title>" after the answer
export function linkFilms(answer, sources) {
  const text = String(answer ?? '')
  const lower = text.toLowerCase()
  const found = []
  const extra = []
  for (const s of sources ?? []) {
    if (!s?.watch || !s.label) continue
    const title = s.label.toLowerCase()
    // The first occurrence that doesn't overlap a title already linked.
    let at = lower.indexOf(title)
    while (at !== -1 && found.some((f) => at < f.end && at + title.length > f.start)) at = lower.indexOf(title, at + 1)
    if (at === -1) extra.push({ label: s.label, href: s.watch })
    else found.push({ start: at, end: at + title.length, href: s.watch })
  }
  found.sort((a, b) => a.start - b.start)
  const parts = []
  let pos = 0
  for (const f of found) {
    if (f.start > pos) parts.push({ text: text.slice(pos, f.start) })
    parts.push({ text: text.slice(f.start, f.end), href: f.href })
    pos = f.end
  }
  if (pos < text.length) parts.push({ text: text.slice(pos) })
  return { parts, extra }
}
