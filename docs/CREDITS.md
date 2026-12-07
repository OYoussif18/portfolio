# Credits & licensing

---

## Third-party assets

### Geist & Geist Mono

- **Designer:** Vercel
- **License:** SIL Open Font License, Version 1.1
- **Source:** <https://vercel.com/font>
- **Licence text:** <https://openfontlicense.org>

Both families are bundled with the template as self-hosted, subset woff2 files
in `assets/fonts/`.

The OFL permits commercial use, embedding in a template sold to others, and
modification. It requires two things:

1. **The font files must not be sold on their own.** Bundling them with a
   template is permitted. Offering the `.woff2` files as a standalone download
   is not.
2. **Any modified version must not use the reserved font names.** Substituting a
   different typeface and keeping the name "Geist" is not permitted. The
   unmodified files here are fine.

If you replace the typefaces, check the new licence separately. Several popular
commercial typefaces **forbid** redistribution inside a template — check before
bundling, or ship without the font and have buyers supply their own.

### Everything else

**No frameworks.** No React, Vue, Bootstrap, Tailwind or jQuery. The template is
plain HTML, CSS and JavaScript.

**No icon library.** Every mark in the template is hand-drawn SVG.

**No external services.** No Google Fonts, no analytics, no trackers, no cookies,
no CDN, no font host, no third-party requests of any kind. The site makes
requests to nothing but its own origin.

**No build tooling.** No npm, no bundler, no transpiler, no lockfile.

**No stock photography.** All demo artwork is generated SVG
(`tools/make-art.py`).

---

## The design

The design language — dark near-black ground, hairlines, mono micro-labels,
one accent, a connected-node field, a depth rail — originated in the personal
site **OY18**, a personal technology identity.

**What was carried across**

- The near-black warm ground and the one-accent discipline
- Mono micro-labels paired with a number and a hairline
- The connected-node field with the pointer acting as a force inside it
- The depth rail as navigation-as-measurement
- The blinking caret as part of the wordmark
- Restrained, scroll-triggered character reveals
- Editorial scale contrast between large headings and small metadata

**What is new here**

This is an independent implementation, not a reskin. The original is a
single-page personal site; this is a multi-page commercial product.

- A four-file token architecture (`theme.css` / `main.css` / `components.css` /
  `pages.css`) rather than one stylesheet
- A centralised identity config so one edit updates ten pages
- Six full case studies, an about page, a contact page and a 404
- Batch-matched canvas rendering and an adaptive quality governor
- A static-generator workflow for the inner pages
- Bundled light/dark ink ramp with documented contrast ratios
- A QA harness covering links, accessibility, overflow and reduced motion
- Full documentation for a non-developer buyer

No code, asset, name or copy was taken from OY18. The OY18 project was read
only; it was not modified, and it contains nothing from this template.

---

## Licences

| Component | Licence | Can I use it commercially? |
|---|---|---|
| Geist / Geist Mono | SIL OFL 1.1 | Yes |
| Template HTML, CSS, JS | See [LICENSING.md](LICENSING.md) | Yes, per your purchase |
| Generated SVG artwork | Included in the template | Yes — replace it |
| This documentation | Included in the template | Yes |

---

## Your obligations

**Attribution:** none required. You do not need to credit the author in
publicity, in the footer, or anywhere else.

**Per-project fee:** none. Use the template for as many client sites as you
like.

**Modification:** unlimited. Change the colours, the typefaces, the layout, the
structure, the pages. Delete sections. Add your own.

**What you may not do:** redistribute the template itself, in whole or in
substantial part, modified or unmodified. Full text in
[LICENSING.md](LICENSING.md).

---

## If you want to support the work

Not required, and not something the template asks for anywhere in the UI. But
if it saved you time, a review or a mention helps more than a tip.

The footer demo notice exists to keep fictional demo content honest. It is not a
watermark and it does not appear on a customised site once
`showDemoNotice` is set to `false`.
