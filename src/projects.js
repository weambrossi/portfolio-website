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
  [fromProfile('curiodex', {
    ratio: '4 / 3',
    cover: {
      image: '/projects/curiodex/marketplace.jpg',
      alt: 'Curiodex marketplace'
    },
    study: {
      lede: 'Curiodex is a web app where collectors catalog the small objects they care about, like a keychain from a trip or a grandparent’s compass, keep the story behind each one, and trade them with other collectors. Every curio carries its full ownership history, and the collection can be searched by meaning instead of by keyword.',
      heroWide: true,
      hero: [
        {
          src: '/projects/curiodex/marketplace.jpg',
          alt: 'Curiodex marketplace: a grid of curios with 3D scans, stories, and how each was acquired'
        }
      ],
      blocks: [
        {
          heading: 'Problem',
          body: [
            'Small objects carry personal meaning, but they get lost or stuck in a drawer, and the stories behind them are forgotten. When an object changes hands, its history goes with nobody. Curiodex gives each object a record: what it is, how it was first acquired, everyone who has owned it, and why it matters.'
          ]
        },
        {
          images: [
            {
              src: '/projects/curiodex/curio-detail.jpg',
              alt: 'A curio page with a 3D scan, how it was acquired, ownership history, wishlists and trade offers'
            }
          ],
          wide: true,
          caption: 'A curio’s page: its 3D scan, how it was acquired, who has owned it, and open trade offers.'
        },
        {
          heading: 'Search by meaning',
          body: [
            'Typing “something my grandfather gave me” finds the brass compass and the yo-yo Grandpa Luis made, even though no story uses those words. A keyword search for the same phrase finds nothing, and the page shows that count beside the results.',
            'Each curio’s name, story and tags are embedded on the server with all-MiniLM-L6-v2 into a Chroma vector store, while SQLite stays the system of record. Every write updates both stores inside one SQLite transaction, so a curio exists in one store only if it exists in both.'
          ]
        },
        {
          images: [
            {
              src: '/projects/curiodex/search.jpg',
              alt: 'Search by meaning results ranked by similarity for “something my grandfather gave me”'
            }
          ],
          wide: true,
          caption: 'Search by meaning, with the keyword count for comparison.'
        },
        {
          heading: 'Trades',
          body: [
            'Collectors propose, edit, accept, decline and withdraw trade offers. Accepting one moves every curio in it at once: inside a single transaction it re-checks who owns each curio, closes and reopens ownership records, clears showcases and wishlists, withdraws other offers on the same curios, and updates the vector store. If any step fails, nothing is written.'
          ]
        },
        {
          images: [
            {
              src: '/projects/curiodex/trades.jpg',
              alt: 'My trades: pending and declined offers'
            },
            {
              src: '/projects/curiodex/reports.jpg',
              alt: 'Reports page running a saved SQL query'
            }
          ],
          caption: 'Trade offers, and reports that each run a saved SQL query, with the SQL one click away.'
        },
        {
          heading: 'Stack',
          body: [
            'Python, FastAPI and SQLite · Chroma with all-MiniLM-L6-v2 embeddings, run locally · React 19 and Mantine, built with Vite · pytest.'
          ]
        },
        {
          heading: 'Role',
          body: [
            'Solo, for CPSC 372 Database Fundamentals at Trinity College, Fall 2026. I designed the schema, the ten queries and the index, and built the app end to end.'
          ]
        },
        {
          heading: 'Outcome',
          body: [
            'Complete: every requirement of the course project is built and documented, from the ER diagram to a setup guide for a fresh machine. It runs locally and is not deployed.'
          ]
        }
      ]
    }
  })],
  [fromProfile('house-of-livvy', {
    ratio: '3 / 4',
    cover: {
      image: '/projects/house-of-livvy/hero.jpg',
      alt: 'House of Livvy home page',
      position: '40% center'
    },
    study: {
      lede: 'House of Livvy (the Liv Jewelers project) is the storefront for a small fine-jewelry brand: moissanite studs, chains, rings and bracelets, made to order. I designed and built it from research to launch, with a particle hologram on the home page and a studio that turns a photo of a piece into on-body shots.',
      heroWide: true,
      hero: [
        {
          src: '/projects/house-of-livvy/hero.jpg',
          alt: 'House of Livvy home page: a hand made of gold particles wearing rings and a bracelet'
        }
      ],
      blocks: [
        {
          heading: 'Direction',
          body: [
            'I started by studying eight jewelry sites, from Sophie Buhai and AGMES to Mejuri, and wrote down what to borrow and what to avoid at a small brand’s scale. The direction that came out of it is a gallery: few words, photographs that carry the page, and every piece numbered.'
          ]
        },
        {
          heading: 'The hologram',
          body: [
            'The home page opens on a hand drawn in dots with three.js. A script turns a photo into a map of brightness, depth and outline; dots gather where the photo is brighter and along its edges, so the flat photo gains relief as it tilts. The rings and bracelet are generated as small 3D shapes in gold and stone.'
          ]
        },
        {
          images: [
            {
              src: '/projects/house-of-livvy/categories.jpg',
              alt: 'Category row: rings, earrings, necklaces and bracelets on colored shapes'
            },
            {
              src: '/projects/house-of-livvy/pieces.jpg',
              alt: 'Numbered pieces with names, materials and prices'
            }
          ],
          caption: 'Shop by category, and the numbered pieces.'
        },
        {
          heading: 'The catalog',
          body: [
            'The catalog comes from the brand’s Instagram: scripts clean up the product photos and cut them out, and every piece gets a numbered page with its finishes and a request form. Orders are by request rather than a checkout, because every piece is made to order.'
          ]
        },
        {
          images: [
            {
              src: '/projects/house-of-livvy/on-body.jpg',
              alt: 'Product page for Round Solitaire Studs with an on-body shot'
            }
          ],
          wide: true,
          caption: 'A piece’s page, with an on-body shot marked “Digitally styled”.'
        },
        {
          heading: 'The studio',
          body: [
            'A private studio, which runs only on the developer’s machine, takes a photo of a piece and generates on-body shots (hand, ear, neck, wrist, or a studio still) through OpenRouter. Several image models can run side by side for comparison, approved shots are published as a new piece or as extra photos for an existing one, and the studio tracks what each generation cost.'
          ]
        },
        {
          images: [
            {
              src: '/projects/house-of-livvy/studio.jpg',
              alt: 'Admin studio: reference photo, placement, model choices and scene settings'
            }
          ],
          wide: true,
          caption: 'The studio: pick a placement and models, generate, approve, publish.'
        },
        {
          heading: 'Stack',
          body: [
            'Next.js 16 and React 19 on Vercel · three.js · OpenRouter image models (Nano Banana, Flux, GPT Image) · Python scripts for photo cleanup.'
          ]
        },
        {
          heading: 'Role',
          body: [
            'Solo: research, visual identity, design and code.'
          ]
        },
        {
          heading: 'Outcome',
          body: [
            'Live at liv-jewelers.vercel.app with 19 pieces, each with a still and an on-body shot.'
          ]
        }
      ],
      links: [
        {
          label: 'liv-jewelers.vercel.app',
          href: 'https://liv-jewelers.vercel.app'
        },
        {
          label: 'GitHub',
          href: 'https://github.com/weambrossi/liv-jewelers'
        }
      ]
    }
  })],
  [fromProfile('tucker', {
    ratio: '4 / 3',
    cover: {
      image: '/projects/tucker/session.jpg',
      alt: 'TUCKER MCP session'
    },
    study: {
      lede: 'TUCKER is an MCP server that lets an AI agent read what Bloomberg, CNBC, The New York Times and The Guardian are reporting, through their official feeds and APIs, and an agent that turns that coverage into a sourced briefing comparing how each outlet framed a story. Built for CPSC 415 (AI Integration) with Joud Bitar and Lane Faison.',
      heroWide: true,
      hero: [
        {
          src: '/projects/tucker/session.jpg',
          alt: 'An MCP client session with TUCKER: the tool list, list_sources and a search_news call'
        }
      ],
      blocks: [
        {
          heading: 'The task',
          body: [
            'Given a topic and a time window, the agent gathers coverage from at least three outlets, writes a briefing that compares how each one framed the story, cites every claim to an article the server actually returned, flags what it could not source, and waits for a person to confirm before the brief is saved.'
          ]
        },
        {
          heading: 'The server',
          body: [
            'I built the read tools: list_sources, get_headlines, search_news and get_article. Each source module turns a feed or API reply into one article shape, and the server makes no model calls; it is plain code. Only official feeds and APIs are used and article pages are never fetched, since Bloomberg and CNBC block AI agents. A session cache remembers every article id the server returned, so later tools can refuse ids the agent made up.',
            'We dropped the Wall Street Journal after finding that its public feeds had stopped updating in January 2025: a frozen feed would have had the agent cite year-old news as current.'
          ]
        },
        {
          heading: 'Citations and the save gate',
          body: [
            'Every claim in a brief carries a marker tied to a recorded citation, labeled when the source was only a headline or a summary. Saving takes two steps: the agent can prepare a brief, but only a person can confirm it.'
          ]
        },
        {
          images: [
            {
              src: '/projects/tucker/brief.jpg',
              alt: 'A TUCKER brief on the Fed’s December rate decision with numbered citations'
            }
          ],
          wide: true,
          caption: 'A brief on the Fed’s December rate decision: every claim cited, each source labeled by how much of it the agent read.'
        },
        {
          heading: 'Stack',
          body: [
            'Python 3.13 · the official MCP Python SDK, over stdio and HTTP · httpx and feedparser · pydantic · Claude Haiku and Sonnet through OpenRouter for the agent · pytest and ruff in CI · Railway.'
          ]
        },
        {
          heading: 'Role',
          body: [
            'A team of three: Joud Bitar, Lane Faison and me. I owned the news tools and the deployed server on Railway, which sits behind a bearer token so strangers can’t burn through the API quotas. Joud and Lane built the citation checks, the save gate, our own agent loop, and the eval.'
          ]
        },
        {
          heading: 'Outcome',
          body: [
            'It runs in two hosts: Claude Code, where /brief <topic> drives the whole workflow, and our own agent loop with a step cap and a cost cap. The five-task eval passed five of five on both Haiku and Sonnet, and Sonnet cost about 13 times as much. A harder ten-topic eval passed only three of ten on each, because the other briefs cited fewer than three outlets.'
          ]
        }
      ]
    }
  })],
  [fromProfile('harkness', {
    ratio: '4 / 5',
    cover: {
      image: '/projects/harkness/kissel.jpg',
      alt: 'The Harkness examiner: a South Park-style drawing of a professor in glasses and a pinstripe suit',
      position: 'center top'
    },
    study: {
      lede: "Harkness is a practice partner for the oral final in FYSM 168, The Great Conversations, at Trinity College. Students pick the eight items they will bring to the exam, then talk them through out loud with an AI examiner that has read the course: it asks the exam's questions, follows up when an answer goes vague, and sends them back to the text instead of handing out answers.",
      heroWide: true,
      hero: [
        {
          src: '/projects/harkness/exam.jpg',
          alt: 'The exam room: the cartoon examiner, his question about Plato’s cave, a student answer, and coaching in a side panel'
        }
      ],
      blocks: [
        {
          heading: 'Problem',
          body: [
            "The final is a 45-minute conversation about eight items from the semester, and the only way to practise talking about a text is to talk about it. Reading notes doesn't show where an answer goes thin. The exam brief itself warns against memorizing what an AI says, so Harkness never lectures: it asks, listens, and points back to the page."
          ]
        },
        {
          heading: 'The examiner',
          body: [
            "The examiner asks the brief's questions (why the item matters, what question it answers, the opposing view, how it changed you) and anchors each one in a specific moment of the text. In coaching mode, each answer gets two sentences of feedback and a retry; the fixes collect into a roadmap that ticks off when a later answer shows them. A mock exam runs straight through, with per-item feedback at the end. The examiner's avatar is a South Park-style drawing of the course's professor, whose jaw moves with the loudness of his voice."
          ]
        },
        {
          images: [
            { src: '/projects/harkness/items.jpg', alt: 'My 8 items: three numbered items, each with its readings and an optional note on the angle' },
            { src: '/projects/harkness/practice.jpg', alt: 'Practice exams: coaching or mock exam, the items to cover, and a length of 15, 30 or 45 minutes' }
          ],
          caption: 'Picking the eight items, then choosing how to practise.'
        },
        {
          heading: 'Talking, not typing',
          body: [
            "Talk mode is the default. The examiner speaks through ElevenLabs, the student's answer streams to realtime transcription, and the turn is sent when they finish speaking. Students can talk over him, hold to think, or type instead. Each session remembers what earlier sessions found, so practice picks up where it left off."
          ]
        },
        {
          heading: 'The course library',
          body: [
            "The examiner grounds its questions in the course texts: the Sourcebook, the Wootton selections, the founding documents and public-domain works. A builder cuts each reading's pages out of the course PDFs, reads scanned pages with macOS Vision OCR, and writes a corpus of about 2.8 million characters. Each examiner turn gets the 16,000 characters most relevant to the current item and conversation. The texts are copyrighted, so they are never committed and never shown to students."
          ]
        },
        {
          heading: 'Stack',
          body: [
            'Next.js 16, React, TypeScript and Tailwind · SQLite with Drizzle · OpenRouter (DeepSeek V4.1 Flash by default) · ElevenLabs voice and realtime transcription · Python, PyMuPDF and macOS Vision for the corpus · Vitest.'
          ]
        },
        {
          heading: 'Role',
          body: [
            'Solo. I built it for my own FYSM 168 section to prepare for the oral final.'
          ]
        }
      ],
      links: [
        {
          label: 'GitHub',
          href: 'https://github.com/weambrossi/harkness'
        }
      ]
    }
  })],
  [fromProfile('mpi-microbenchmarking', { ratio: '4 / 3', cover: { label: 'MPI', bg: '#ECEDEA' } })],
]

// Reading order — drives the rail years and case-study prev/next.
export const projectsOrdered = projectGroups.flat()
