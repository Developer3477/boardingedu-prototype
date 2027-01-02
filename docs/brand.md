# Brand

**Global Boardings** — *Discover. Compare. Belong.*

The identity is deliberately small: one mark, one wordmark, one tagline, and a fixed set of colours
that already existed in the design tokens. Nothing here was added to the palette; the brand is the
existing system, named.

---

## 1. What the name is, and what it is not

`src/lib/brand.ts` is the only place the name lives. `SITE_NAME` in `src/lib/constants.ts` re-exports
it, so titles, tags, headers, footers, the opening panel, the error pages and the 404 all read from
one string.

**Renamed with the brand:** every user-visible string — page titles, meta descriptions, Open Graph and
Twitter tags, the wordmark, the footer, dashboards, auth screens, empty/error/loading states, the
share card, the icons, the web manifest.

**Deliberately not renamed**, because these are addresses and referents rather than branding:

| Thing | Stays | Why |
|---|---|---|
| Repository | `Developer3477/boardingedu-prototype` | Renaming breaks every incoming link, the Actions badges and the local remote. |
| Vercel project + hostname | `boardingedu-prototype-five.vercel.app` | It is the canonical origin baked into canonicals, the Supabase Site URL and the auth redirect allow-list. |
| Supabase project ref | `kejgfsfqkpxdpavfwuvv` | Externally referenced by the deployed build. |
| Env variables | `VITE_SUPABASE_*`, `VITE_BASE_PATH`, `VITE_SITE_ORIGIN`, `VITE_NOINDEX` | Renaming needs a coordinated change in Vercel, GitHub Actions and Supabase for zero user-visible gain. |
| Deploy base path | `/boardingedu-prototype/` on the GitHub Pages mirror | Every canonical URL and asset path is built from it. |
| npm package | `boardingedu-one` | Private; changing it buys nothing. |
| Session storage key | `boardingedu-one:opening-shown:v1` | Renaming re-shows the opening panel to every returning visitor once. |
| SQL identifiers | `public.schools`, `private.is_admin()`, etc. | Database objects, not copy. |

`src/lib/brand.test.ts` fails the build if the old name reappears anywhere in `src/` or
`index.html`. The old name is assembled from two strings inside that test, so the guard file does not
itself contain the thing it forbids.

---

## 2. The mark

A globe that is also an open book: a circular ring (the world) with two pages meeting at a spine
inside it (education). One shape, two readings, no second element.

Two locked variants, because a 16px icon and a 1000px share card are different problems:

- **Ringed mark** — `src/components/brand/BrandMark.tsx`, drawn in `currentColor`, for 32px and above
  on any background. This is what the header and footer render.
- **Solid disc** — `public/favicon.svg` and the raster icons, for 48px and below. No hairlines at all.

### Why two variants: the measurement

Candidates were rasterised at true size with `sharp` and inspected at pixel level, not judged by eye
on a large canvas.

| Variant | At 16px | At 32px | Verdict |
|---|---|---|---|
| Ring + thin book (1.5-unit strokes) | Ring and glyph merge into a grey blob; the spine disappears | Survives, but the single arc reads as an anchor | Rejected for small sizes |
| Solid disc + thick chevron | Legible | Legible | Rejected — a chevron is a **tick**, and a tick means *verified*. This product must never imply verification it has not done. |
| Solid disc + angular pages, 55% width | Pages merge into one bar | Reads as a bow-tie | Rejected |
| Solid disc + pages, 62% width | Bar with a nick | Readable | Second best |
| **Solid disc + pages, 72% width, 1.8-unit valley** | Two blocks with a visible notch | Unmistakably an open book | **Shipped for 16–48px** |

The ringed mark stays for large sizes only. `src/lib/brandAssets.test.ts` enforces both decisions: the
favicon must contain the filled disc (`r="11"`) and must contain no `stroke=`, and every icon must be
the size it claims (read straight from the PNG header).

### Sizes shipped

| File | Size | Used by |
|---|---|---|
| `public/favicon.svg` | vector | `<link rel="icon" type="image/svg+xml">` |
| `public/brand/icon-16.png` | 16 | `sizes="16x16"` |
| `public/brand/icon-32.png` | 32 | `sizes="32x32"` |
| `public/brand/icon-48.png` | 48 | manifest |
| `public/brand/icon-128.png` | 128 | manifest |
| `public/brand/icon-512.png` | 512 | manifest, install prompt |
| `public/apple-touch-icon.png` | 180 | iOS home screen (opaque, because iOS composites on white) |
| `public/brand/og.png` | 1200×630 | Open Graph / Twitter share card |

Regenerate everything with `npm run build:brand` (`scripts/build-brand-icons.mjs`).

### The share card

Navy field, ivory ring and book, one gold rule. **Deliberately type-free:** the sandbox has no Manrope
binary to rasterise, and a share card set in the wrong typeface is worse branding than no type. When a
font is available, adding the wordmark is a one-line change in the script.

---

## 3. The wordmark

Mark, then `GLOBAL` in navy and `BOARDINGS` in forest green, uppercase, Manrope 800, `tracking-[0.14em]`,
at 13px on mobile and 14px from `sm`. The tagline sits underneath at 8px with `tracking-[0.24em]` and
is **hidden below `lg`**.

That last rule is a layout decision, measured rather than guessed. The header holds the wordmark, four
nav links and two buttons. The old wordmark was ~110px wide; the new one is ~150px. At 768px that
overflowed the row, and a header that scrolls sideways is a worse bug than a missing tagline. Two
things fix it: the tagline only appears where there is room, and the nav moves from `md` to `lg`. Below
1024px the menu button carries the navigation, which is what every phone and tablet user already saw.

---

## 4. Colour

Unchanged from the existing tokens (`src/index.css`): navy `#12263F`, navy-deep, forest green, warm
ivory `#FBF8F1`, white, a single restrained gold `#C49B58` for hairlines and accents, and neutral
greys. Gold is never used as text on ivory — it is 2.4:1 there and would fail contrast at small sizes;
it appears on navy and as a rule, which is how the old identity used it too.

---

## 5. Metadata

Per-route: `<title>`, description, canonical, `og:*`, `twitter:*`, `og:locale` (`en_IN`), and one
`WebSite` JSON-LD record. Canonicals are absolute and build-time configured (`VITE_SITE_ORIGIN`); the
share image is absolute for the same reason — relative `og:image` URLs are ignored by most crawlers.

Still deliberately absent: per-school structured data. The listings are fictional, and publishing an
`EducationalOrganization` record for an invented school puts a fake institution into search indexes.
That changes when real, sourced records land (see [real-data.md](./real-data.md)).

Known nit: `DEFAULT_ORIGIN` in `src/lib/seo.ts` (`boardingedu-prototype.vercel.app`) is not the live
alias (`-five`). Every real build sets `VITE_SITE_ORIGIN`, so the fallback is unreachable in
production and was left alone rather than churned during a rebrand.
