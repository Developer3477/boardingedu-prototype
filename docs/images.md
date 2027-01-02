# Images

## What ships

`public/images/schools/<slug>-640.webp` and `<slug>-1200.webp` — 3:2, WebP, quality 74.

The directory card uses the 640 file; the profile header uses the 1200 file. Both are wired
through `srcSet`, so a phone with a 2× screen gets the sharper file and nothing downloads the
1200 version just to draw it at 320px. Total for all 20 files: **2.24MB**, and only the visible
cards are fetched (`loading="lazy"`).

## Where they come from

They are **AI-generated illustrations**, made to match each fictional listing's own description —
a valley campus for Kaveri Valley, a sandstone courtyard for Ratanbagh, timber buildings in the
forest for Anvaya. They are not photographs of any real school, and no real school's image,
crest or campus is used anywhere on this site.

That matters more than it sounds. Eleven of the listings are invented. A real photograph of a
real school on one of those cards would be a false statement about a named institution, and
pulling campus photography off a school's own website is both a copyright problem and an implied
endorsement that the non-affiliation notice exists to deny. An illustration, captioned, is the
honest alternative.

## The rule the code enforces

Every `School.photo` has an `alt` beginning **"Illustrative photograph"** — asserted by
`src/data/schools.photos.test.ts`, which also checks that both sizes exist on disk for every
listing that claims one, and that the stem matches the slug. A typo in a stem compiles cleanly and
deploys a broken image; that test is the only thing standing between a rename and a directory full
of empty boxes.

The profile page also carries a **visible caption**: *"Illustrative photograph — not this school's
campus."* Alt text alone would hide the disclosure from everyone who is not using a screen reader.

## Missing photographs

Sabarmati Global School has no photograph yet (the generator hit a per-turn cap). `School.photo`
is optional, and the card falls back to the `Motif` plate — an abstract geometric plate in the
site palette. That fallback is deliberate: an image-less listing should look composed, not broken.

## Regenerating or replacing

```bash
# 1. Put the source files (jpg or png, ~1900px wide) in:
assets/source-images/<slug>.jpg

# 2. Generate both sizes into public/images/schools/
npm run optimize:images
```

`assets/source-images/` is git-ignored: ~6MB of originals has no business in a repository whose
build output is 2MB. `scripts/optimize-images.mjs` is the only thing that reads them.

## When the ten verified schools are listed

A real school gets a real photograph — Wikimedia Commons, CC BY-SA or CC0 — with the photographer
and licence shown on the card or profile, and no "illustrative" caption, because at that point the
picture is of the actual place. The `alt` prefix rule tightens to requiring the real subject.
