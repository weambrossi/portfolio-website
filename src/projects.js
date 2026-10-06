// Project data shared by the homepage masonry and the case-study pages.
// Shipped projects come from profile.json (the chatbot's source of truth);
// placeholder cards live only here, so the chatbot never learns about them.
// Cards grouped in the same inner array stay stacked together in one column.
// `cover` puts the project's logo on a tinted card; otherwise `ratio` shapes a
// gray placeholder until real artwork lands. `study` holds the case-study
// page; projects without one render the empty template.
import profile from './profile.json'

const shipped = Object.fromEntries(profile.projects.map((p) => [p.slug, p]))

export const projectGroups = [
  [shipped.traypal],
  [shipped.wright],
  [
    { slug: 'project-atlas', title: 'Project Atlas', type: 'Web', year: '2025', ratio: '1 / 1' },
    { slug: 'shellycli', title: 'ShellyCLI', type: 'CLI Tool', year: '2024', ratio: '16 / 9' },
  ],
  [{ slug: 'project-ember', title: 'Project Ember', type: 'Web', year: '2023', ratio: '3 / 2' }],
]

// Reading order — drives the rail years and case-study prev/next.
export const projectsOrdered = projectGroups.flat()
