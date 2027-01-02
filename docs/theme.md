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

| Role | Light | Dark | Ratio on its surface | Why |
| --- | --- | --- | --- | --- |
| Page | `#f8f7f2` ivory | `#0b131b` | — | three steps of surface, so cards still read as raised |
| Card | `#ffffff` | `#111d28` | — | |
| Alt / band | `#f1efe6` | `#0f1a24` | — | |
| Headings | `#142b45` | `#f5f9fd` | 13.4 / 16.1 | near-white on every dark surface |
| Body text | `#202c39` ink | `#e2eaf3` | 13.4 / 14.1 | off-white, not a dim blue |
| Secondary text | `#55616e` muted | `#b8c6d4` | 5.9 / 9.8 | still comfortably above AA |
| Helper text | `#b9c3ce` mist | `#a3b3c2` | 8.1 / 7.9 | a on-dark token only; never used on ivory |
| Accent text | `#1e6653` forest | `#7ddcbd` | 6.4 / 8.7 | the dark green vanishes on a dark page |
| Gold label | `#7f6029` gold-deep | `#d8ac6a` | 5.4 / 8.2 | darkened one step so the demo badge passes AA on its own tint |
| Border | `#cfc8b6` | `#3d5468` | 1.6 / 2.4 | a hairline, decorative |
| Border, interactive | `#8d9aa8` | `#6b839c` | 2.7 / 4.8 | outline buttons and inputs |
| Filled button | `#142b45` on ivory text | `#2a4a6b` on ivory text | 13.4 / 8.6 | on a dark page a navy button is a hole, not a button |
| Light button on dark sections | ivory on navy text | `#f5f9fc` on `#0b131b` | 13.4 / 17.7 | |

`navy` is the one token that means two things in the light theme — the strong
text colour *and* the background of the dark hero — so it stays dark in both
themes and the *text* utilities that used it are remapped by name (`.text-navy`,
`.text-navy-deep`, `.text-navy-soft`).

That decision caused a real bug, and it is worth writing down. The base rule was

```css
h1, h2, h3, h4 { color: var(--color-navy); }
```

so every heading that carried no colour class of its own — "Five steps…", "Four
kinds of user…", "Parents / School partners / Education agents / Administrators",
every `SchoolCard` title, every `display-*` heading — painted `#142b45` on
`#0b131b` in the dark theme: 1.3:1, effectively invisible. The 17 ratio
assertions never caught it because they compared *tokens*, and the failure was
in a *rule*.

Two things changed. There is now a `--color-heading` token (light `#142b45`,
dark `#f5f9fd`) and the base rule reads it; and inside `.on-dark` the headings
take the section's own colour, so the hero and footer keep inheriting `ivory`
while a `.text-gold` eyebrow can still win. Semantic tokens (`--color-line`,
`--color-line-strong`, `--color-primary`, `--color-primary-deep`,
`--color-cta-bg`, `--color-cta-fg`) replaced the `border-navy/25` /
`bg-navy/5` / `bg-ivory text-navy` combinations that had no meaning once the
surfaces went dark.

## Contrast is computed, not eyeballed

`src/lib/themeContrast.test.ts` parses `src/index.css`, resolves the tokens, and
computes WCAG 2.1 ratios from the values that actually ship — 28 assertions:

- both themes: ink, muted, forest, gold-deep and heading on the surfaces they
  are used on, at 4.5:1 (7:1 for body text, 12:1 for headings on the dark
  surfaces)
- the rule that paints headings reads `--color-heading`, and no rule in the
  stylesheet sets text to `var(--color-navy)` — the regression guard for the bug
  above
- `.on-dark` headings inherit, so the hero cannot be handed the page's title
  colour
- borders, the filled button, the light-on-dark button, placeholders and the
  demo badge's 10%-gold tint

`e2e/contrast.spec.ts` goes further and checks what a reader actually gets: in a
real browser, in both themes, at 390px and 1280px, on the home page, the school
list, a school profile and About, it walks every element that paints its own
text, resolves its colour and its composite background through a canvas (so
`color-mix()` and `oklab()` resolve too), and fails if any pair is below AA for
its size. That is the check the token table could not make.

## What is not covered

No human has looked at the dark theme on a screen from this sandbox, and the
screenshots in this repository predate it. `e2e/contrast.spec.ts` is a machine
review of colour pairs, not a design review: it says every word is *legible*, not
that the page is *well composed*.

It also skips, by design, text painted over a photograph or a gradient — the
mixed-media captions and the hero's mesh — because computed colour alone cannot
judge those. Third-party surfaces (Radix portals, the compare tray's frosted
layer, the WebGL canvas) inherit the theme through tokens and are covered only
where they contain plain text.
