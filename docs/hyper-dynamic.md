# The hyper-dynamic layer — where each of the 31 effects lives

Three rules hold across the whole layer, and every entry below obeys them:

1. **Content never depends on an effect.** With `VITE_MOTION=off`, or a visitor
   who asked for less motion, the same words are in the same places.
2. **Transform, opacity, stroke-dash and gradient stops.** The four things a
   compositor animates without repainting layout.
3. **The expensive ones are gated.** A goo filter needs a pointer and 1024px of
   width; a WebGL canvas stops when it leaves the viewport, the tab hides, data
   saver is on, or three.js fails to load.

| # | Effect | Where | How it is proven |
|---|---|---|---|
| 1 | Real-time rendering | `CountUp`, dashboard polling via `useAsyncData` | existing coverage |
| 2 | Scrollytelling | `JourneyStory` + `ScrollyProgress` (sticky "Step n of 5") | `e2e/mobile.spec.ts` — the marker follows the thumb |
| 3 | AR/VR motion graphics | `CampusOrbit` (three.js, drag + device orientation) | `hyper.test.tsx` fallback; e2e: no canvas and no three request under reduced motion |
| 4 | Expressive typography | `KineticHeadline` | `hyper.test.tsx` — words, spaces, accessible name; no wrappers with motion off |
| 5 | Real-time collaborative | `useComparePresence` + `ComparePresence` on `/compare` (Supabase Realtime) | inert without Supabase; copy rewritten to say what is sent |
| 6 | Ambient background | `Aurora`, `MeshGradient`, `DotField` | reduced-motion sweep in `mobile.spec.ts` |
| 7 | Line animation | `LineRule` (`scaleX` on intersect) | `useInView` falls back to drawn |
| 8 | Self-drawing | `SelfDraw`, `Doodle` (`pathLength=1`) | — |
| 9 | Morphing | `MorphBlob`, plus the header Menu↔X | — |
| 10 | Animated logo | `Wordmark` + `.logo-live` (ring draws, pages settle) | — |
| 11 | Animated icons | `.icon-draw` (stroke-dash redraw on hover/focus) | — |
| 12 | Microinteractions | press scales, hover lifts, compare toggle | — |
| 13 | Character animation | `Mascot` (blink, breathe, orbit, wave) on the 404 | `hyper.test.tsx` — aria-hidden |
| 14 | Faux 3D | `TiltCard` (pointer spotlight + depth) | — |
| 15 | Vertical & horizontal scroll | `HorizontalRail`, `SchoolTicker`, `JourneyStory` | e2e: no horizontal page overflow at eight sizes |
| 16 | Mixed media | `MixedMediaStrip` (photo, line, type, tape) | — |
| 17 | Liquid | hero aurora through the `#be-goo` filter, ≥1024px + pointer only | — |
| 18 | Animated gradient | `.mesh-layer-*` | — |
| 19 | Isometric | `IsoScene` | `hyper.test.tsx` — every tile drawn without an observer |
| 20 | Background motion | `DotField` (masked lattice) | — |
| 21 | Doodle | `Doodle` (underline, arrow, circle, brackets) | — |
| 22 | Page transitions | `PageTransition` + shared-element `plate-<slug>` morph card → profile | `viewTransition.test.ts` |
| 23 | Hero animation | homepage hero: 4 ambient layers, kinetic headline, drawn underline | `motion.spec.ts` guards headings |
| 24 | Loading skeletons | `components/states.tsx`, `enquiry/Skeleton.tsx` | existing coverage |
| 25 | Loading animations | `OpeningSequence`, route progress | `OpeningSequence.test.tsx` |
| 26 | Hover effects | card lift, image zoom, magnetic CTA | — |
| 27 | Neumorphic | `.neu-surface` (dashboard counts) | — |
| 28 | Glassmorphic | `.glass-surface` (compare tray, drawer, story marker); solid on touch | — |
| 29 | Claymorphic | `.clay-surface` (quiz chips) | — |
| 30 | Animated flipbook | `Flipbook` (six SVG frames, `steps()`) | `hyper.test.tsx` — frame zero without motion |
| 31 | Stop-motion | `.stopmo-step` (dataset figures land in stepped frames) | — |

## Cost

| | Value |
|---|---|
| Main chunk | **165.3 KB gzip** — unchanged by this layer |
| `three` chunk | **169.6 KB gzip**, deferred; imported only inside effects |
| Largest page chunk | 7.9 KB gzip (`HomePage`) |

## What is not proven

No human has watched this on a phone and no Lighthouse score exists for it. The
claims above are source-level plus the two checks that run in CI (unit tests and
the Playwright sweep). A frame-rate figure would be a guess, so there is none
here.
