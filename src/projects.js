// Project cards shared by the homepage masonry and the case-study pages.
// Title, type, role and year come from src/profile.json (the source of truth); this file holds only
// what the page adds: layout, cover art and the case-study layout (`study`, whose text a test keeps
// equal to the profile's). Cards in the same inner array stay stacked together in one column.
// A project with a `study` links to its case-study page; one without links to its first link.
import profile from './profile.json' with { type: 'json' }

// The card for the profile entry `project-<slug>`, plus its layout.
function fromProfile(slug, layout) {
  const entry = profile.projects.find((p) => p.id === `project-${slug}`)
  const { id, title, type, role, year, links } = entry
  return { id, slug, title, type, role, year, href: layout.study ? `#/projects/${slug}` : links[0], ...layout }
}

export const projectGroups = [
  [
    fromProfile('traypal', {
      ratio: '4 / 3',
      cover: { logo: '/projects/traypal/logo.svg', bg: '#FAF8F3', width: '62%' },
      study: {
        lede: 'TrayPal puts every station, every meal, and every dining hall on campus in your pocket: live menus, real ratings from other students, and nutrition that adds up as you build your tray. It runs as a web app at traypal.app and as an iOS app built in Expo and React Native, serving multiple universities from one platform.',
        hero: [
          { src: '/projects/traypal/menu.jpg', alt: 'TrayPal menu screen showing the Grill station at Mather Hall' },
          { src: '/projects/traypal/your-meal.jpg', alt: 'Your Meal sheet with calories and macros for three dishes' },
          { src: '/projects/traypal/dish-detail.jpg', alt: 'Dish detail with rating stars and a nutrition facts label' },
        ],
        blocks: [
          {
            heading: 'Problem',
            body: [
              'University dining menus live in vendor portals that are slow, cramped on a phone, and say nothing about what is actually good. Most students find out what is for dinner by walking to the dining hall.',
              'TrayPal turns the menu into something you check like the weather: what is on right now, what other students rated well, and how it fits your goals.',
            ],
          },
          {
            heading: 'The menu',
            body: [
              'Menus are fetched from each school’s DineOnCampus listings by a Playwright service on a dedicated server. It refreshes today often, tomorrow less often, and rotates through a three-week horizon. Results go to Redis for speed and Supabase for permanent history, so the public API answers from cache in under 100ms.',
              'Raw menus are flat lists of dish names. TrayPal sorts each station into headed sections: a model decides once what each dish is (a starch, a protein, a sauce), and that layout is reused at every school and on every day. The menu reads the same way everywhere and nobody has to curate it by hand, with full nutrition one tap away.',
            ],
          },
          {
            heading: 'Building a meal',
            body: [
              'Tap dishes onto a tray and the calories and macros update as you go. Log the meal and it lands in a daily journal with streaks, habits, and targets worked out from your own goals.',
            ],
          },
          {
            images: [
              { src: '/projects/traypal/journal.jpg', alt: 'Daily journal with macro rings and streak' },
              { src: '/projects/traypal/goals.jpg', alt: 'Onboarding goals screen with calorie and macro targets' },
            ],
            caption: 'The daily journal and the goals behind it.',
          },
          {
            heading: 'Community',
            body: [
              'Ratings and a campus feed show what people are actually eating. Profiles track your streak, your go-to dishes, and your top-rated meals. Moderation covers reporting, blocking, and a banned-word filter across every write path.',
            ],
          },
          {
            images: [
              { src: '/projects/traypal/community.jpg', alt: 'Community feed with student posts' },
              { src: '/projects/traypal/profile.jpg', alt: 'Profile with streak, ratings, and go-to dishes' },
            ],
            caption: 'The campus feed and a student profile.',
          },
          {
            heading: 'Stack',
            body: [
              'Next.js, React, TypeScript, and Tailwind on Vercel · Expo and React Native for iOS · Supabase (Postgres and auth) · Upstash Redis · Playwright on a dedicated VPS · OpenAI and Anthropic APIs.',
            ],
          },
          {
            heading: 'Role',
            body: [
              'Co-founded with Joud Bitar. I led the iOS app, built in Expo and React Native on the same menu logic, theme, and API contracts as the web app. On the web side, I built the bearer-auth bridge that lets the native client call the same Next.js routes, plus content moderation, account deletion, and the journal.',
            ],
          },
          {
            heading: 'Outcome',
            body: [
              'Live at traypal.app, starting with Trinity College, with an iOS app (Expo and React Native) on the same backend. One platform runs every school, and each new campus is a configuration change rather than a new app.',
            ],
          },
          {
            heading: 'Press',
            body: [
              'The Trinity Tripod profiled TrayPal in April 2026: how it started as “Better Menu,” the student-athletes, lifters, and students with dietary restrictions we interviewed while building it, and the plan to keep it free for students while expanding to other campuses.',
            ],
          },
          {
            images: [
              { src: '/projects/traypal/tripod.jpg', alt: 'Ethan Ambrossi and Joud Bitar at a table in Mather Hall with laptops' },
            ],
            wide: true,
            caption: 'Joud Bitar and me in Mather Hall. Photo: The Trinity Tripod.',
          },
        ],
        links: [
          { label: 'traypal.app', href: 'https://traypal.app' },
          {
            label: 'The Trinity Tripod — Coding and Community',
            href: 'https://trinitytripod.com/features/coding-and-community-the-traypal-app-aims-to-improve-dining-at-trinity/',
          },
        ],
      },
    }),
  ],
  [
    fromProfile('wright', {
      ratio: '3 / 4',
      cover: { logo: '/projects/wright/logo.svg', bg: '#1E2A44', width: '52%' },
      study: {
        lede: 'My dad was writing a book by copying and pasting between his manuscript and ChatGPT. Wright puts the AI inside the document instead: a word processor with a writing partner that knows his story, asks before it guesses, and drafts prose that sounds like him rather than like a chatbot.',
        heroWide: true,
        hero: [
          { src: '/projects/wright/editor.jpg', alt: 'Wright editor with a ribbon toolbar, a document page, and the Wright AI panel showing a drafted paragraph' },
        ],
        blocks: [
          {
            heading: 'Problem',
            body: [
              'A general-purpose chatbot forgets the book between conversations. Every request meant re-explaining the characters, pasting in chapters, then pasting the answer back and fixing the formatting. Worse, when a detail was missing it just made one up, so the story slowly drifted away from what he actually intended.',
            ],
          },
          {
            heading: 'The editor',
            body: [
              'Wright is a full document editor first: a Word-style ribbon built on Tiptap, a document library, and .docx, .txt, .md, and .pdf import with .docx export, so a manuscript can move in and out without losing its formatting. The AI panel sits beside the page with quick actions for grammar and style, rewriting, brainstorming, and continuing from the cursor, and highlighted text flows straight into the conversation. Each mode is routed to the model that fits the job: Claude Haiku for fast, structured grammar passes, and Claude Sonnet for conversation and long-form prose.',
            ],
          },
          {
            images: [{ src: '/projects/wright/library.jpg', alt: 'Wright document library with new-document, import, and recent documents' }],
            wide: true,
            caption: 'The document library.',
          },
          {
            heading: 'An agent that asks first',
            body: [
              'Before writing anything, an evaluation step reads the request against the manuscript and the stored story context. If something important is missing, like a character’s motivation or how a scene should end, it asks one focused question instead of inventing an answer. A writing-mode selector (Ask Me First, Suggest Options, Draft Freely) sets how much it asks versus assumes.',
              'Answers become canon. A small model files each one into a story-context database by category and scope, and another step checks it against existing canon and flags contradictions before it is saved. If the author skips a question, Wright offers three to five grounded options rather than quietly picking one. Retrieval scores stored context on character names, keyword overlap, category, and recency, and sends only the most relevant items to the model, with no vector store needed.',
              'Every structured step returns JSON validated with zod, with one retry on bad output, and every step fails open: if an evaluation call breaks, the author can still write.',
            ],
          },
          {
            heading: 'Writing that sounds less like AI',
            body: [
              'Generated drafts go through an internal review pass before the author sees them. A second call checks the draft for patterns that read as AI-written, like stacked metaphors, explained emotions, and tidy thesis endings, and revises only where it finds them. Revisions that change the length too much are rejected, and any failure falls back to the original draft, so the review can never corrupt a generation. A naturalness control (Balanced, More natural, Raw, or preserve the current style) sets how strict the pass is.',
            ],
          },
          {
            images: [{ src: '/projects/wright/whats-new.jpg', alt: 'What’s new modal describing naturalness controls and clarification questions' }],
            wide: true,
            caption: 'Announcing the naturalness controls inside the app.',
          },
          {
            heading: 'Stack',
            body: [
              'Next.js, React, TypeScript, and Tailwind on Vercel · Tiptap · Anthropic API (Claude Sonnet and Haiku) · Supabase · zod · mammoth and html-to-docx for Word import and export · Vitest.',
            ],
          },
          {
            heading: 'Role',
            body: [
              'Solo. I designed and built the editor, the AI workflows, and the prompts, and shaped the features around how my dad actually writes.',
            ],
          },
          {
            heading: 'Outcome',
            body: [
              'My dad writes his book in Wright now instead of bouncing between a document and a chat window. The story context it builds up means the AI gets more useful the further into the book he gets.',
            ],
          },
        ],
        links: [
          { label: 'Live app', href: 'https://wright-alpha.vercel.app' },
          { label: 'GitHub', href: 'https://github.com/weambrossi/wright' },
        ],
      },
    }),
  ],
  [fromProfile('mpi-microbenchmarking', { ratio: '4 / 3', cover: { label: 'MPI', bg: '#ECEDEA' } })],
  [
    { slug: 'project-atlas', title: 'Project Atlas', type: 'Web', year: '2025', ratio: '1 / 1' },
    { slug: 'shellycli', title: 'ShellyCLI', type: 'CLI Tool', year: '2024', ratio: '16 / 9' },
  ],
  [{ slug: 'project-ember', title: 'Project Ember', type: 'Web', year: '2023', ratio: '3 / 2' }],
]

// Reading order — drives the rail years and case-study prev/next.
export const projectsOrdered = projectGroups.flat()
