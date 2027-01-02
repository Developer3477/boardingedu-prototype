# Design

Architecture, data model and the decisions behind them. Diagrams are Mermaid, which GitHub renders
inline.

## 1. Shape of the system

```mermaid
flowchart LR
  subgraph Browser
    UI[React 19 + React Router]
    Local[(localStorage<br/>compare list only)]
  end

  subgraph Build
    Vite[Vite build]
    SSR[react-dom/server<br/>prerender]
    Static[Static HTML per public route<br/>+ 404.html + sitemap.xml]
  end

  subgraph Hosts
    V[Vercel — canonical, indexed]
    P[GitHub Pages — mirror, noindex]
  end

  subgraph Supabase
    Auth[Auth — PKCE]
    API[PostgREST]
    DB[(Postgres<br/>RLS + grants)]
  end

  UI <--> Local
  UI -->|public pages: static data, no await| UI
  UI -->|signed-in flows| Auth
  UI -->|reads/writes through RLS| API
  API --> DB
  Vite --> SSR --> Static
  Static --> V
  Static --> P
```

Two properties fall out of that picture and are worth stating plainly:

1. **The public site never waits for Supabase.** `src/data/schools.ts` is the dataset; the Supabase
   client may be `null` and the directory, profiles, compare and quiz still work.
2. **The browser is never trusted.** Everything the dashboards show is filtered by Postgres policies,
   not by React conditionals.

## 2. Front-end structure

```
src/
  pages/            one file per route (public pages, dashboards, enquiry screens)
  components/       layout, enquiry UI, motion, shadcn-style primitives
  lib/              pure logic: filters, compare, matching, seo, auth, enquiries, dates
  data/schools.ts   the fictional dataset — the only source of school facts
  types/            shared types (School, enquiry status, rows)
  prerender/        eager route table used only by scripts/prerender.mjs
supabase/migrations six SQL files, in order
scripts/            prerender, mirror noindex, migration verifier, school seed
e2e/                Playwright specs (CI-only: the sandbox cannot download browsers)
```

Rules the code follows:

- **Logic that can be tested without a DOM lives in `lib/`** as pure functions (`filters.ts`,
  `compare.ts`, `match.ts`, `seo.ts`). Components call them; they do not re-implement them.
- **One description of each route** (`lib/seo.ts`), used both at runtime and by the prerenderer.
- **No page-level Supabase calls on public routes.**

## 3. Routing and rendering

| Route | Rendered as | Indexed |
| --- | --- | --- |
| `/`, `/schools`, `/schools/:slug`, `/quiz`, `/compare`, `/about` | Prerendered HTML, then live app | Yes |
| `/enquiry/:schoolSlug` | App shell (`app.html`) | Yes |
| `/signin`, `/signup`, `/forgot-password`, `/reset-password`, `/register-institute`, `/app/*` | App shell | `/register-institute` is indexed; the account routes are `noindex` |
| anything else | `404.html` shell → app renders "not found" | No |

A route only works on the deployed origin if the build wrote a file for it or `vercel.json`
rewrites it; `src/lib/deployRoutes.test.ts` walks `App.tsx` and fails on any route that has neither.
The dev server answers every path, so this is the only place the gap shows up before production.

`BrowserRouter` runs with `basename` taken from `BASE_PATH`, so the same build works at a domain root
(Vercel) and under `/boardingedu-prototype/` (Pages).

The prerenderer (`scripts/prerender.mjs`) builds a Node bundle of the same page components with
`vite build --ssr`, renders each public route with `renderToString`, and writes the markup into that
route's own HTML file together with its `<title>`, description, canonical, social tags and JSON-LD.
The app then mounts with `createRoot().render()`, replacing the snapshot.

## 4. Data model

```mermaid
erDiagram
  auth_users ||--|| profiles : "one per account"
  profiles ||--o| agent_profiles : "agents only"
  schools ||--o{ enquiries : "receives"
  profiles ||--o{ enquiries : "parent sends"
  profiles ||--o{ enquiries : "agent referred"
  enquiries ||--o{ enquiry_events : "status trail"
  enquiries ||--o{ enquiry_notes : "staff notes"

  profiles {
    uuid id PK
    app_role role
    text full_name
    text phone
    text city
  }
  agent_profiles {
    uuid profile_id PK
    boolean active
    text agency
  }
  schools {
    uuid id PK
    text slug
    text name
    text city
    text state
  }
  enquiries {
    uuid id PK
    uuid school_id FK
    uuid parent_id FK
    uuid agent_id FK
    text student_name
    int entry_class
    enquiry_status status
    text message
  }
  enquiry_events {
    uuid id PK
    uuid enquiry_id FK
    enquiry_status from_status
    enquiry_status to_status
    uuid actor_id FK
  }
  enquiry_notes {
    uuid id PK
    uuid enquiry_id FK
    uuid author_id FK
    text body
  }
```

Status workflow: `new → contacted → visit_scheduled → offer → enrolled`, or `closed` from any state.
Forward only, or straight to closed — enforced by a trigger, mirrored in the UI so a stale tab gets a
readable refusal rather than a silent no-op.

### Read models

Dashboards do not join tables in the browser. Two `security definer` functions (with
`search_path = ''`) return exactly what the caller may see, filtered through `private.can_view_enquiry`:

- `list_enquiries(p_status, p_school_id, p_search)` — the boards, with the parent's name, the school's
  name and the assigned agent.
- `enquiry_status_counts()` — the counts above each board.

Both are revoked from `public` and `anon`.

## 5. Security model

```mermaid
flowchart TD
  A[Request from browser] --> B{Signed in?}
  B -- no --> C[anon role<br/>public dataset only<br/>no enquiry reads]
  B -- yes --> D{profiles.role}
  D -- parent --> E[Own enquiries + own events<br/>staff notes denied]
  D -- school --> F[Enquiries for own school<br/>notes allowed]
  D -- agent --> G[Assigned leads only<br/>inactive agent = nothing]
  D -- admin --> H[All enquiries, read-only]
```

- Row-level security is on for every table; policies are the only access path.
- A `profiles.role` column is writable by nobody through the API (trigger rejects role changes), so a
  user cannot promote themselves.
- Public sign-up inserts a parent profile only.
- Deleting an agent with leads does not fail: the assignment is cleared and the history is kept.
  Deactivating an agent (`agent_profiles.active = false`) removes their lead access immediately.
- Staff notes are readable by school staff, agents assigned to the lead, and administrators — never
  by the parent whose enquiry it is.
- The verifier (`npm run verify:migrations`) asserts all of this in `pglite`, in 11 sections, and
  fails the build if a rule regresses.

## 6. Design system

- **Palette:** navy `#142B45` (primary structure), forest `#1E6653` (positive/verified-by-design),
  ivory `#F8F7F2` (page), gold `#C49B58` (accent, used for small labels and one rule per page),
  ink `#202C39` (body), sand/sand-deep for hairlines.
- **Type:** Manrope for headings and numbers, Inter for body. Tight tracking on display sizes.
- **Layout:** a single `wrap` measure, generous vertical rhythm, hairlines instead of cards-in-cards,
  and a sticky "at a glance" rail on profiles.
- **Illustration:** `Motif.tsx` draws opaque geometric plates with the palette only, and it is still
  the fallback for any listing without a photograph. Listings may carry a generated *illustrative*
  photograph, captioned as such on the profile and prefixed in its `alt` — never a photograph of a
  real school, so no image can claim a campus that the listing does not have. See `docs/images.md`.
- **Motion:** the opening sequence (< 2 s, once per session, skippable), `Reveal` for sections, view
  transitions from card plate to profile plate, and the motion kit in §6.1. Every one of them is
  decoration: reduced motion turns them off, `VITE_MOTION=off` removes the layer entirely, and no
  content depends on them. `MOTION.md` is the authority on timings.

### 6.1 The motion kit

Ten small components in `components/motion/`, each one doing a single effect, none of them a
dependency. The rules they all follow are the interesting part:

| Component | Effect | The rule it keeps |
| --- | --- | --- |
| `Aurora` | three soft colour fields drifting behind a dark section | gradients moved with `transform`, not `filter: blur()` — a 42rem blur repaints every frame on a phone, a gradient is painted once |
| `Parallax`, `ParallaxDecor` | content and decoration drifting against the scroll | range capped at ±80px; past that it stops reading as depth and starts reading as broken |
| `SplitHeading` | each word rising from behind its own mask | the sentence stays real text **and** keeps its accessible name — the spans lose the inter-word spaces in name computation, so the plain sentence rides along as `aria-label` |
| `SelfDraw` | SVG line drawing itself when it scrolls into view | `pathLength`, so the same component draws a 12px hairline and a 700px path |
| `HorizontalRail` | the pinned, scroll-driven horizontal journey on ≥1024px | still an `<ol>`, no links inside, so nothing drags a keyboard user sideways; phones, reduced motion and the prerender all get the vertical list |
| `Magnetic` | primary buttons leaning ~6px toward the cursor | fine pointer + hover only; a touch has no hover, and a 20px pull fights the click it is asking for |
| `TiltCard` | cards tilting ≤6° with a light following the pointer | transforms plus one custom property; the link inside stays exactly where it was |
| `CountUp` | hero statistics counting up once | the final value is what the HTML contains, so the count is decoration, never the fact |
| `PageTransition` | route arrival fading up 10px | no exit animation — holding a page so it can animate away delays the thing that was asked for |
| `ScrollProgress` | 2px gold reading-progress line | `aria-hidden`; a screen reader already has the document length |

Two of these were measured rather than assumed: the split heading's accessible name came back as
`Chooseaboardingschoolwithfewerguesses.` before the `aria-label` was added (there is a test for it),
and `SelfDraw` crashed a test DOM until it got the same `IntersectionObserver` guard the other
in-view components already had.

Deliberately **not** built, from the reference list that prompted this: WebGL/3D scenes, AR/VR, video
mixed media, animated flipbooks and stop-motion. Each needs either a large asset or a GPU budget that a
phone on a train does not have, and none of them would make the fee table easier to read.

## 7. Decisions and their reasons

| Decision | Why | Cost accepted |
| --- | --- | --- |
| Vercel canonical, Pages mirror (noindex) | Vercel gives real rewrites and a clean origin; the assignment asked for Pages, so it stays live as a backup | Two hosts to document and keep in step |
| Path routing + prerendering | Hash URLs are not indexable and look like a demo | A build step, plus a `404.html` shell for Pages deep links |
| Static dataset on public pages | The site has to survive Supabase being down or unconfigured | School facts are duplicated in code and SQL seed |
| Rule-based matching, not scoring by "quality" | No honest source for quality exists; arithmetic can be explained | Scores are less exciting than a ranking |
| `security definer` read models | One place to enforce visibility, no client-side joins | SQL has to be re-verified whenever a policy changes |
| Compare list in `localStorage` | No account needed to compare | Not shared across devices (but shareable by link) |
| No map embed | A third-party key this project does not have | Location is text plus nearest-airport distance |

### 6.2 The layer's foundation

Three pieces arrived after §6.1, and everything added later depends on them:

| Piece | What it fixes |
| --- | --- |
| `:root` tokens in `index.css` (`--dur-*`, `--ease-*`, `--stagger`, `--lift-*`) | durations were literals scattered across components, so nothing could be retuned in one place |
| `src/lib/motion/` — `motionAllowed()`, `initMotion()`, `useMotionEnabled()` | there was no off switch. `VITE_MOTION=off` now removes the layer, and `initMotion()` mirrors the answer onto `<html data-motion>` so CSS gates on the same boolean as the JavaScript |
| `lib/motion/useFlip.ts` | a filter change used to teleport the result grid. Cards that survive a filter now animate from where they were to where they are |

§8 of the brief asked for proof that the flagged-off build renders what the site rendered before.
Measured, not assumed: `VITE_MOTION=off npm run build` produced 18 prerendered HTML files that are
identical to the flagged-on build once asset hashes are normalised (0 differing files). `tokens.ts`
also reads the durations back out of the CSS through `getComputedStyle`, so the JS cannot drift from
the stylesheet.
