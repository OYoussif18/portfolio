# Customization

A complete map of every editable value in the template.

---

## The two systems

The template separates content into two places, on purpose.

| | Lives in | Why |
|---|---|---|
| **Shared identity** | `assets/js/site.config.js` | Your name and email appear on ten pages. One file means one edit. |
| **Page content** | the HTML itself | You edit a heading while reading the page it sits on. |

To see which values are centralised on a page, look for `data-site`:

```bash
grep -o 'data-site="[a-z-]*"' about.html | sort -u
```

```
data-site="email-link"
data-site="email"
data-site="footer-note"
data-site="name"
data-site="nav-rail"
data-site="nav-footer"
data-site="nav-sheet"
data-site="social-list"
data-site="timezone"
```

---

## `assets/js/site.config.js`

The file you will edit most. Every value below appears in one place only.

### Identity

```js
name:      'Rowan Vale',   // full name — hero, footer, page titles
shortName: 'Vale',         // short form, if you need one
initials:  'RV',           // used by the desktop rail wordmark
role:      'Creative Developer & Interface Designer',
roleShort: 'Creative Developer',
```

The `<title>` and meta description in each `<head>` are **not** set from here.
They must be correct before JavaScript loads, so they are written directly into
the HTML. Search for the old name when you change it.

### Contact

```js
email:    'hello@rowanvale.example',   // lowercase, no protocol
location: 'Lisbon, Portugal',
timezone: 'WET / UTC+0',
```

`email` drives every `mailto:` on every page — the hero CTA, the contact page,
the footer, the form. Change it once.

The fallback text inside the HTML still contains the demo address, for the
same reason as the title: it has to work without JavaScript. Search and replace
it too.

### Availability

```js
availability: {
  open: true,
  label: 'Available for select projects'
}
```

Set `open: false` and the dot greys out and stops pulsing — so the badge never
over-promises. Set `availability: null` and the whole badge hides on every page.

### Social links

```js
social: [
  { key: 'github',   label: 'GitHub',   handle: 'rowanvale',  url: 'https://github.com/your-handle',    cursor: 'Open' },
  { key: 'linkedin', label: 'LinkedIn', handle: 'rowanvale',  url: 'https://linkedin.com/in/your-handle', cursor: 'Open' },
  { key: 'dribbble', label: 'Dribbble', handle: 'rowanvale',  url: 'https://dribbble.com/your-handle',  cursor: 'Open' },
  { key: 'bluesky',  label: 'Bluesky',  handle: '@rowanvale', url: 'https://bsky.app/profile/your-handle', cursor: 'Open' }
]
```

- `url: null` — hides that link everywhere it appears
- `cursor` — the label under the custom cursor when hovering the link
- `key` — picks the description shown on the contact page. Unknown keys fall
  back to a generic line, so adding a network needs no code change.

Links open in a new tab and say so in their accessible name
("GitHub — rowanvale (opens in a new tab)"). Opening a tab without announcing
it is disorienting, so that label is deliberate.

### Navigation

```js
nav: [
  /* Home sections — an href WITH an anchor. */
  { label: 'Work',         href: 'index.html#work',         short: 'Work' },
  { label: 'Capabilities', href: 'index.html#capabilities', short: 'Caps' },
  { label: 'Approach',     href: 'index.html#approach',     short: 'Appro.' },
  { label: 'Kind words',   href: 'index.html#testimonials', short: 'Words' },

  /* Standalone pages — an href with NO anchor. */
  { label: 'Studio',   href: 'about.html',   short: 'Studio' },
  { label: 'Contact',  href: 'contact.html', short: 'Contact' }
]
```

**The two kinds of entry are the whole design, and they behave differently.**

| | Home section (`#anchor`) | Standalone page (no anchor) |
|---|---|---|
| Rendered in | rail, index sheet, footer | rail, index sheet, footer |
| Active when | that section is **in view**, on `index.html` only | you are **on that page** |
| Attribute | `aria-current="true"` | `aria-current="page"` |
| At the bottom of the page | **no** section is in view, so none is active | unchanged |
| Footer styling | subdued, with a small accent tick | full accent |

`short` is the 2–7 character version used for the desktop rail, where the
column is only 78px wide. `label` is what everything else reads.

Paths are **relative to the site root** — `content.js` adjusts them per page, so
`projects/tideline.html` resolves `../index.html#work` correctly on its own.

Adding an entry here updates the rail, the mobile index sheet and the footer on
every page at once.

**The active section is decided by visibility, not by scroll percentage.** The
tracker asks which section overlaps a band across the middle of the viewport,
and picks the one whose midpoint is nearest the band's centre — so a tall
section that fills the screen beats a short one clipping its edge. Exactly one
is ever active; the code clears all candidates before setting one, so two
labels cannot be active simultaneously.

**Reaching the footer marks nothing.** That is deliberate and correct: at the
bottom of the page no section is in view, so no section is "current". The
previous implementation fell back to the first section when the probe line had
passed nothing, which is why Work and Approach lit up at the foot of the page.

### Studio, and why it is not in the rail

Studio is the About page — a standalone page, not a section of the home page.
The rail answers "where am I **on this page**", and Studio is somewhere else.

Listing it in the rail made a page look like a scroll position, and spent one of
six slots on a destination already one click away in the header. Instead it has
its own **band** on the home page, between Capabilities and Approach, with a
short teaser and a real link.

The teaser sentence lives in config:

```js
studioTeaser: 'Ten years of practice, the method behind it, and the tools it comes down to.',
```

**Do not add a separate About page.** Studio *is* the about page.

### Demo notice

```js
showDemoNotice: true   // the dashed footer notice
```

Set to `false` once every project, client and testimonial is genuinely yours.
See [CONTENT-EDITING.md](CONTENT-EDITING.md) for what still needs replacing.

---

## `assets/css/theme.css`

Every colour, typeface, spacing value and duration, as a token. No other
stylesheet hard-codes a value — they only read tokens. This is the file to edit
to restyle the whole site.

### Ground and ink

```css
--bg:        #08080a;   /* the page */
--bg-raised: #0c0c0f;
--bg-panel:  #101014;
--bg-inset:  #141419;

--ink:   #f4f3f1;   /* primary text   — 18:1 on --bg */
--ink-2: #a8a8b2;   /* secondary      — 10:1 */
--ink-3: #7c7c88;   /* supporting     — 4.8:1, passes AA */
--ink-4: #5f5f6b;   /* ornament only — see the warning below */
```

**About `--ink-4`:** it is below the WCAG AA contrast threshold for body text.
It is used exclusively for decorative marks — rule ends, tick indicators,
carousel arrows — and every element using it is `aria-hidden`. It is never used
for text a visitor needs to read. If you add your own `--ink-4` elements,
either raise the value to at least `#7c7c88` or mark them `aria-hidden`.

If you shift `--bg`, re-check the ink ramp: the ratios are calibrated for a
near-black ground. A much lighter `--bg` needs a much darker ink ramp.

### Rules

```css
--line:   rgba(255,255,255,.07);   /* section dividers */
--line-2: rgba(255,255,255,.13);   /* input borders, chips */
--line-3: rgba(255,255,255,.22);   /* hover borders, focus */
```

### Accent

```css
--accent:        #ffae2e;   /* the signal colour */
--accent-bright: #ffc76b;
--accent-deep:   #c97c14;
--accent-wash:   rgba(255,174,46,.14);
--accent-edge:   rgba(255,174,46,.30);
--accent-glow:   rgba(255,174,46,.55);
--on-accent:     #17120a;   /* text ON a solid accent fill */
```

Change `--accent` and everything follows — **including the canvas field**, which
reads the token from the stylesheet at runtime instead of having its own copy.

`--on-accent` is the text colour placed on top of a solid accent fill. If you
pick a much lighter accent, darken `--on-accent` to keep contrast.

More detail: [COLORS-AND-THEMES.md](COLORS-AND-THEMES.md).

### Typography

```css
--font-sans: "Geist", -apple-system, ...;
--font-mono: "Geist Mono", ui-monospace, ...;

--fs-body:   clamp(0.9375rem, 0.28vw + 0.89rem, 1.0625rem);
--fs-h2:     clamp(2.25rem, 4.6vw + 1.24rem, 4.375rem);
--fs-display: clamp(3rem, 9.2vw + 0.5rem, 7.5rem);

--track-tight: -0.045em;
--measure:     64ch;   /* long-form line cap */
```

More detail: [TYPOGRAPHY.md](TYPOGRAPHY.md).

### Spacing and layout

```css
--gutter:    clamp(20px, 5vw, 60px);   /* page margin */
--content-w: 1280px;                   /* max content width */
--prose-w:   760px;                    /* reading column */
--rail-w:    78px;                     /* desktop nav width */
--nav-h:     62px;                     /* mobile bar height */
```

`--content-w` is where the layout stops widening. Raising it past about 1400px
starts producing long line lengths that read as unfinished; raise
`--measure` before you raise `--content-w`.

### Motion

```css
--ease-out:   cubic-bezier(.22, 1, .36, 1);
--ease-inout: cubic-bezier(.65, .05, .36, 1);

--dur-fast: 160ms;
--dur-base: 260ms;
--dur-slow: 420ms;
--dur-reveal: 800ms;
```

Two curves, used consistently. Adding a third is how a system stops being a
system — use `--ease-out` for anything a visitor triggers, `--ease-inout` for
looping ambient motion.

Raising `--dur-reveal` slows the scroll entrances; lowering `--dur-stagger`
tightens the stagger between items revealed together.

### Component tokens

```css
--btn-height: 44px;        /* touch target floor — do not go below */
--card-radius: 14px;
--ratio-card:  16 / 10;    /* work-grid thumbnails */
--field-link:  170px;      /* canvas edge length */
--field-pull:  210px;      /* pointer influence radius */
--field-fps:   40;         /* canvas frame cap */
```

`--field-link`, `--field-pull` and `--field-fps` control the hero background
field. Raising `--field-fps` above 40 makes it compete with scrolling; the cap
is deliberate.

---

## Structure

```
developer-portfolio-template/
├── index.html                     home — hand-written, the one you edit most
├── about.html                     generated by tools/make-pages.js
├── contact.html                   generated by tools/make-pages.js
├── 404.html                       generated by tools/make-pages.js
├── site.webmanifest
│
├── projects/
│   ├── tideline.html              generated — has a case study
│   ├── halcyon.html               generated — has a case study
│   └── northbound.html            generated — has a case study
│
├── assets/
│   ├── css/
│   │   ├── theme.css              ← design tokens, edit this to restyle
│   │   ├── main.css               fonts, reset, nav, type, buttons
│   │   ├── components.css         hero, work grid, capabilities, footer
│   │   └── pages.css              per-page layouts + responsive pass
│   ├── js/
│   │   ├── site.config.js         ← your identity, edit this
│   │   ├── content.js             writes config into the page
│   │   └── main.js                behaviour
│   ├── fonts/                     Geist + Geist Mono, self-hosted
│   └── img/
│       ├── favicon.svg
│       ├── og-cover.svg           social preview
│       └── projects/              6 covers + 4 case-study figures
│
├── docs/                          all documentation
├── tools/
│   ├── make-art.py                regenerates the demo artwork
│   ├── make-pages.js              regenerates the inner pages
│   └── project-data.js            case-study content
│
└── verify.js                      QA harness (development only)
```

---

## Common tasks

**Change the accent colour**

`assets/css/theme.css` → `--accent`. Nothing else.

**Change the accent to a preset**

```html
<html lang="en" data-accent="cobalt">
```

Presets: `amber` (default), `cobalt`, `violet`, `moss`, `rose`.

**Change the background to light mode**

Not a toggle — the design is dark-first and the ink ramp is calibrated for a
near-black ground. To go light you need to invert the ramp, replace every
`rgba(255,255,255,…)` rule line with its dark equivalent, and re-check contrast
section by section. Expect an afternoon. A dark portfolio site is also the
stronger choice for this design language.

**Remove a section**

Delete its `<section>` from the HTML. Nothing else references it.

**Reorder sections**

Move the blocks. They are independent and the layout is a single column, so
order is the only thing that changes.

**Add a project**

See [CONTENT-EDITING.md](CONTENT-EDITING.md).

**Delete the canvas field**

Remove `<canvas class="field" data-field></canvas>` from `index.html`. The
grain and vignette layers are CSS and stay.

**Turn off all animation**

```html
<html lang="en" data-motion="off">
```

Or respect the OS setting, which the template already does. Either way, nothing
breaks and no content is hidden.

**Add a page**

1. Copy an existing page as a starting point — `contact.html` is the shortest.
2. Fix the relative paths. A page at the root uses `assets/…`; a page in a
   subdirectory uses `../assets/…`.
3. Add it to the `nav` array in `site.config.js`.

`content.js` derives the depth from `location.pathname`, so navigation adjusts
itself automatically on nested pages.