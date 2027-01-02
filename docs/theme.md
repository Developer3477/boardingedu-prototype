# Theme: light, dark, and the switch between them

## Behaviour

| Situation | What happens |
| --- | --- |
| First visit | Follows `prefers-color-scheme`, and keeps following it live if the OS changes |
| Visitor taps the switch | The resolved theme is frozen as an explicit choice and stored |
| Reload | The stored choice wins, applied by an inline script in `index.html` **before first paint** |
| Storage blocked, full, or private mode | The theme still applies for the visit; it just is not remembered |
| `prefers-reduced-motion: reduce` | The 240ms cross-fade is removed; the colours still change |

`data-theme="light|dark"` is set on `<html>`, plus `color-scheme` so scrollbars,
native controls and the browser chrome follow.

The storage key `boardingedu-theme:v1` exists in two places — `src/lib/theme.ts`
and the inline script — because the script cannot import a module before paint.
`src/lib/theme.test.ts` asserts that the two copies agree and that the script
runs before the module script.

## Why the palette is rebuilt rather than inverted

A filter or an inverted palette produces muddy accents: `#1e6653` forest
disappears on `#0b131b` and `#c49b58` gold goes brown. So the dark theme picks
its own accent values:

| Role | Light | Dark | Why |
| --- | --- | --- | --- |
| Page | `#f8f7f2` ivory | `#0b131b` | three steps of surface, so cards still read as raised |
| Card | `#ffffff` | `#111d28` | |
| Alt / band | `#f1efe6` | `#0f1a24` | |
| Body text | `#202c39` ink | `#e8eef5` | |
| Secondary text | `#55616e` muted | `#a8b7c5` | |
| Accent text | `#1e6653` forest | `#6fd1b3` | the dark green vanishes on a dark page |
| Gold | `#8a6a33` gold-deep | `#d8ac6a` | |

`navy` is the one token that means two things in the light theme — the strong
text colour *and* the background of the dark hero — so it is overridden per
utility (`.text-navy`, `.bg-navy`) instead of per token, which would have turned
the hero into a light box.

## Contrast is computed, not eyeballed

`src/lib/themeContrast.test.ts` parses `src/index.css`, resolves the tokens, and
computes WCAG 2.1 ratios from the values that actually ship — 17 assertions:

- both themes: ink, muted, forest, gold-deep and navy on the surfaces they are
  used on, at 4.5:1 (7:1 for body text on the dark surfaces)
- light text still readable on the solid accent buttons in the dark theme
- the dark sections (`#070d14`, `#05090e`) are darker than the page

If a colour is changed in the stylesheet and a pair falls below the floor, the
test fails.

## What is not covered

No human has looked at the dark theme on a screen from this sandbox, and the
screenshots in this repository predate it. The checks above are the palette and
the behaviour; they are not a visual review. Third-party surfaces (Radix
portals, the compare tray's frosted layer, the WebGL canvas) inherit the theme
through tokens but have not been individually inspected.
