# MOTION.md

The motion layer: what moves, for how long, with which easing, and which
accessibility rule it satisfies. Everything here is decoration. Remove the layer
and the site still works, which is the only reason it is allowed to exist.

## Turning it off

One boolean, per the brief's §8:

```bash
VITE_MOTION=off npm run build
```

- `src/lib/motion/index.ts` → `motionAllowed()` reads the flag; `off`, `false` and
  `0` all mean off, anything else means on.
- `initMotion()` (called once from `src/main.tsx`, after the first render) writes
  the answer onto `<html data-motion="on|off">`, so CSS gates on exactly the same
  condition as the JavaScript.
- `useMotionEnabled()` = flag on **and** no `prefers-reduced-motion`. Every
  component in the layer asks that one question; none of them reads the env var.
- CSS half: `html[data-motion='off']` kills transitions and animations, next to
  the existing `@media (prefers-reduced-motion: reduce)` block, with the same
  rules.

With the flag off, `src/lib/motion/flag.test.tsx` asserts that `Reveal` renders a
plain `<div>` with no style attribute — the DOM the site had before this layer.

## Tokens

Defined once in `src/index.css` (`:root`) and read back through
`getComputedStyle` by `src/lib/motion/tokens.ts`, so a WAAPI or FLIP call can
never drift from the CSS.

| Token | Value | Used for |
| --- | --- | --- |
| `--dur-instant` | 120ms | press states |
| `--dur-fast` | 220ms | hover, focus, small reveals |
| `--dur-base` | 380ms | cards, FLIP, dropdowns |
| `--dur-slow` | 650ms | hero and section entrances |
| `--dur-scroll` | 900ms | scroll-linked sequences |
| `--ease-out-expo` | `cubic-bezier(0.16, 1, 0.3, 1)` | entrances |
| `--ease-out-quart` | `cubic-bezier(0.25, 1, 0.5, 1)` | counts, score bars |
| `--ease-in-out-soft` | `cubic-bezier(0.65, 0, 0.35, 1)` | exits |
| `--ease-spring` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | one overshoot, sparingly |
| `--stagger` / `--stagger-tight` | 60ms / 35ms | lists |
| `--lift-sm/md/lg` | 8 / 16 / 32px | travel |

## Patterns in the layer today

| Pattern | Where | Token | Accessibility rule it keeps |
| --- | --- | --- | --- |
| Section entrance (fade + lift) | `components/Reveal.tsx` | `--dur-slow`, `--ease-out-expo` | Skipped entirely under reduced motion or with the flag off |
| Word-mask headline | `components/motion/SplitHeading.tsx` | 45ms stagger | Carries `aria-label` so the accessible name survives the split; plain element under reduced motion |
| Number roll-up | `components/motion/CountUp.tsx` | `--dur-scroll` | Final value is what the server renders; the count is bounded to `[0, value]` and a test enforces it |
| Ambient gradient drift | `components/motion/Aurora.tsx` | 24–40s | Gradient, not `filter: blur()`, so it stays on the compositor; stopped under reduced motion |
| Parallax decor | `components/motion/Parallax.tsx` | scroll-linked | Decorative elements only, never text; disabled under reduced motion |
| Self-drawing SVG | `components/motion/SelfDraw.tsx` | `--dur-slow` | Draws complete when `IntersectionObserver` is missing |
| Magnetic CTA | `components/motion/Magnetic.tsx` | `--dur-fast` | Pointer-only; the button works identically without it |
| Tilt card | `components/motion/TiltCard.tsx` | `--dur-fast` | `transform` only; no layout change |
| Pinned journey rail | `components/motion/HorizontalRail.tsx` | scroll-linked | Falls back to a plain stacked list under reduced motion |
| Page transition | `components/motion/PageTransition.tsx` | `--dur-base` | Opacity only; never blocks the route change |
| Scroll progress | `components/motion/PageTransition.tsx` | `--dur-instant` | `scaleX` on a decorative bar |
| Skeleton shimmer | `components/states.tsx` + `.skeleton` | 1.2s loop | `transform` on a gradient overlay, never `background-position` |
| **FLIP on filtered results** | `lib/motion/useFlip.ts` + `SchoolsPage` | `--dur-base`, `--ease-out-expo` | `transform` only, so final layout is identical to no animation; skipped under reduced motion or flag off |

## Rules this layer follows

1. **Transform and opacity only.** No animated height, width, top, margin or
   padding anywhere. FLIP is used precisely so that a re-layout does not have to
   be animated.
2. **Content is visible without the layer.** Every animated element starts from
   its final state in the server-rendered HTML; motion is applied after
   hydration. `CountUp`'s real value is in the DOM before the animation runs.
3. **No motion carries meaning.** Result counts, errors, selection and progress
   are all in text and in `aria-live` regions; motion is a second, optional
   channel.
4. **Reduced motion is a gate, not a preference.** At 0ms or with the flag off,
   every component renders its final state.
5. **The sample-data disclaimer never animates** beyond a plain fade.
