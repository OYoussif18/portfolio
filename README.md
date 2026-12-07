# NOCTURNE

**A premium developer & designer portfolio template.**
Version 1.1.0 · HTML, CSS and vanilla JavaScript · No build step · No dependencies

**Live demo:** <https://oyoussif18.github.io/portfolio/>

---

## What this is

A complete, production-ready portfolio site for a designer who also writes code.
Dark, editorial, quietly interactive. Six fictional case studies, an about page
and a contact page — all of it yours to replace.

It is deliberately **not** a one-pager. A portfolio that lives on a single
scrolling page can only ever show one idea about you well; separate pages let a
case study be a case study. What you get here is the structure most people
actually want once they start applying for work.

```
index.html            the home page — hero, work, capabilities, studio band,
                      approach, testimonials, contact
about.html            the Studio page: biography, skills, experience, philosophy
contact.html          availability, the form, direct routes
projects/
  tideline.html       three case studies — the projects with real depth behind
  halcyon.html        them. The other three Work cards are shown without a page.
  northbound.html
404.html              for a dead link
```

**Navigation has two kinds of entry, and they never mix.** Entries whose `href`
ends in `#anchor` are sections of the home page, tracked by which one is
actually in view — exactly one, ever. Entries with no anchor are standalone
pages, marked current only while you are on them. See
[CUSTOMIZATION.md](docs/CUSTOMIZATION.md#navigation).

---

## Getting started

There is nothing to install and nothing to compile.

```bash
# open it directly
xdg-open index.html          # macOS: open index.html   Windows: start index.html

# or serve it, which is closer to production
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

Serving the folder is better than opening the file directly: some browsers
restrict features on `file://` URLs. Everything works either way.

**To publish:** upload the whole folder to any static host. See
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for step-by-step instructions for
Netlify, Vercel, GitHub Pages and plain shared hosting.

---

## Before you publish — a short checklist

The template ships with a fictional person, six invented projects, invented
clients and invented testimonials. They exist to show what the template can do,
not because they are true.

Do this first:

- [ ] **Your name** — `assets/js/site.config.js` → `name`, `shortName`, `initials`
- [ ] **Your email** — same file → `email`. Every `mailto:` on every page follows.
- [ ] **Your role** — same file → `role`, `roleShort`
- [ ] **Your social links** — same file → `social`. Set any `url` to `null` to hide it.
- [ ] **Your projects** — the six `<article class="card">` blocks in `index.html`,
      and `tools/project-data.js` for the three case studies
- [ ] **Your bio** — `about.html`
- [ ] **Your testimonials** — `index.html`, the "Kind words" section
- [ ] **Your client list** — `index.html`, the marquee. Delete the section if you have none.
- [ ] **Your domain** — the `<link rel="canonical">` and `og:url` in every `<head>`
- [ ] **Your titles and meta** — each `<head>` has a page-specific `<title>`,
      meta description and OG tags; `site.webmanifest` carries its own name and
      description. These are static and are not read from `site.config.js`.
- [ ] **Your images** — `assets/img/projects/`
- [ ] **Turn off the demo notice** — `assets/js/site.config.js` → `showDemoNotice: false`

Step-by-step guidance for each of these: [docs/CONTENT-EDITING.md](docs/CONTENT-EDITING.md).

---

## How the customisation works

Two systems, deliberately separated.

**Shared identity** lives in one file. `assets/js/site.config.js` holds the
name, role, email, location, social links and navigation. Change your email
once and it updates the hero, the footer, the contact page and every mailto
link across all ten pages.

**Page-specific content** lives in the HTML itself, next to the content it
controls, under a comment banner telling you what to edit. Headings,
paragraphs, project entries and bios are all edited in place.

Every element the config writes into carries a `data-site="key"` attribute, so
you can always see which values are centralised:

```bash
grep -o 'data-site="[a-z-]*"' index.html | sort -u
```

Full reference: [docs/CUSTOMIZATION.md](docs/CUSTOMIZATION.md).

---

## Restyling

**One file.** `assets/css/theme.css` holds every colour, typeface, spacing
value and animation duration in the template as a design token. No other
stylesheet contains a hard-coded value — they only read tokens.

```css
/* theme.css */
--accent: #ffae2e;          /* the signal colour */
--bg:     #08080a;          /* the ground */
--ink-2:  #a8a8b2;          /* secondary text */
```

Change `--accent` and the whole site follows, **including the canvas
background field** — it reads the token at runtime rather than having its own
copy of the colour.

Five accent themes ship with the template. Try them without editing anything:

```
index.html?accent=cobalt
index.html?accent=violet
index.html?accent=moss
index.html?accent=rose
```

To make one permanent, change the attribute on `<html>`:

```html
<html lang="en" data-accent="cobalt">
```

Guides: [docs/COLORS-AND-THEMES.md](docs/COLORS-AND-THEMES.md) and
[docs/TYPOGRAPHY.md](docs/TYPOGRAPHY.md).

---

## The stylesheets

Load order matters. Each file assumes the one before it.

| File | Contents |
|---|---|
| `assets/css/theme.css` | **Design tokens.** The only file most buyers need. |
| `assets/css/main.css` | Fonts, reset, accessibility, cursor, navigation, typography, buttons, reveal |
| `assets/css/components.css` | Reusable sections: hero, work grid, capabilities, testimonials, footer, form |
| `assets/css/pages.css` | Per-page layouts (about, contact, case study, 404) + the responsive pass |

---

## JavaScript

Three files, plain ES5-compatible script, no modules and no build step. All
three are `defer`, so they download in parallel and run in order.

| File | Role |
|---|---|
| `assets/js/site.config.js` | Your identity values. **This is the one you edit.** |
| `assets/js/content.js` | Writes those values into the page |
| `assets/js/main.js` | Behaviour: cursor, field, navigation, filters, reveal, form |

Every module in `main.js` guards itself — if its markup is absent it returns
immediately. Delete a module and nothing breaks. **Delete all three and the
site still reads and works**: every effect is an enhancement, never a
requirement.

### What it does

- **Interactive field** — a connected-node canvas behind the hero. The pointer
  is a field inside it: nearby nodes drift toward it and the edges tightening
  around it brighten. Capped at 40fps, paused off-screen and when the tab is
  hidden, and it thins itself if drawing gets slow.
- **Custom cursor** — a ring that lags the pointer and a dot that tracks it.
  Only on fine pointers, so a touchscreen never loses its native cursor.
- **Reveal on scroll** — headings stagger in per character; everything else
  fades up. Stagger collapses automatically under reduced motion.
- **Depth rail** — the left-edge scale that fills as you scroll.
- **Mobile index** — a focus-trapped sheet below 1040px.
- **Smooth in-page navigation** — an explicit tween, because native
  `scroll-behavior: smooth` lurches on long jumps.
- **Magnetic buttons** — primary CTAs drift a few pixels toward a nearby pointer.
- **Contact form** — validates, then hands a pre-filled message to the visitor's
  mail client. No backend, no third-party service.

---

## Accessibility

This was a requirement, not a pass at the end.

- Semantic landmarks, one `<h1>` per page, no skipped heading levels
- Visible focus rings on everything, including inside the rail
- Full keyboard operation — the index sheet traps focus, the mobile menu closes
  on `Escape`, the rail exposes its labels on focus
- The custom cursor is gated on `(hover: hover) and (pointer: fine)`
- `prefers-reduced-motion` is a real path, not a stub: the canvas field never
  builds, animations resolve to their final state, the marquee stops, the
  smooth scroll is skipped. **No content is reachable only by animating.**
- Touch targets are at least 44px
- Contrast passes WCAG AA for body text; decorative marks are
  `aria-hidden` and marked `--ink-4`, which is below the threshold *on purpose*

---

## Performance

About **265 KB for a first visit**, uncompressed:

| | |
|---|---|
| `index.html` | 40 KB |
| CSS, 4 files | 103 KB |
| JavaScript, 3 files | 71 KB |
| Fonts, 2 preloaded woff2 | 51 KB |

Roughly **35 KB of that is text**, and it compresses to roughly a third over
gzip or brotli — which every serious host enables automatically. Images lazy-load
below the fold, so the six project covers are not part of the initial load.

- No framework. A framework would weigh more than everything it replaced.
- Fonts are self-hosted and subset to latin — no third-party request, no CDN
  dependency, no layout shift waiting on someone else's server
- Images are explicit `width`/`height` and `loading="lazy"` below the fold
- The canvas draws in ~6 batched calls rather than one per node edge
- One shared `requestAnimationFrame` loop; it stops when nothing is subscribed

---

## Browser support

| Browser | Support |
|---|---|
| Chrome / Edge | 111+ — full |
| Firefox | 113+ — full |
| Safari | 16.4+ — full |
| iOS Safari | 16.4+ — full |
| Samsung Internet | 21+ — full |
| Opera | 97+ — full |

Uses `aspect-ratio`, CSS custom properties, `clamp()`, `:focus-visible`,
`IntersectionObserver`, `backdrop-filter`, `text-wrap: balance`, `svh` units.

Older browsers degrade rather than break: without
`IntersectionObserver` content is shown immediately instead of animating in;
without `backdrop-filter` the bars stay opaque; without JavaScript the site is
a clean, readable document.

Full notes: [docs/BROWSER-SUPPORT.md](docs/BROWSER-SUPPORT.md).

---

## Documentation

| Guide | Read it when |
|---|---|
| [docs/INSTALLATION.md](docs/INSTALLATION.md) | Setting up, or wiring the contact form to a real handler |
| [docs/CUSTOMIZATION.md](docs/CUSTOMIZATION.md) | The full map of every token and config field |
| [docs/CONTENT-EDITING.md](docs/CONTENT-EDITING.md) | Replacing all the demo copy, section by section |
| [docs/COLORS-AND-THEMES.md](docs/COLORS-AND-THEMES.md) | Changing colours or switching accent theme |
| [docs/TYPOGRAPHY.md](docs/TYPOGRAPHY.md) | Changing the typeface or the type scale |
| [docs/IMAGES.md](docs/IMAGES.md) | Replacing project artwork, avatars, the OG image |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Publishing to Netlify, Vercel, GitHub Pages or shared hosting |
| [docs/CREDITS.md](docs/CREDITS.md) | Font and licence attribution |
| [docs/LICENSING.md](docs/LICENSING.md) | What you may and may not do with this |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | What changed between versions |
| [docs/BROWSER-SUPPORT.md](docs/BROWSER-SUPPORT.md) | Per-browser notes and polyfill guidance |

---

## Demo content

Everything named in this template is invented: **Rowan Vale**, the six
projects, Northwind Analytics, the testimonials, the statistics.

The numbers in the case-study outcome panels are illustrative of the format,
not measurements. Replace every one of them, or delete the sections.

A dashed notice in the footer says so on every page. It disappears when you set
`showDemoNotice: false` in `assets/js/site.config.js` — do that last, after the
demo content is genuinely gone.

---

## Credits

- **Geist & Geist Mono** by Vercel — SIL Open Font License 1.1
- Demo project artwork generated as SVG by `tools/make-art.py`
- No frameworks, no icon libraries, no trackers, no cookies, no web fonts from
  third parties

See [docs/CREDITS.md](docs/CREDITS.md).

---

## Licence

Your purchase grants you a perpetual, worldwide, non-exclusive licence to use,
modify and redistribute this template for your own or your clients' projects,
with no attribution required and no per-project fee.

You may **not** resell, sublicence or redistribute the template itself, in whole
or in substantial part, modified or unmodified.

Full text: [docs/LICENSING.md](docs/LICENSING.md).