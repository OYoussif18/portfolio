# Changelog

All notable changes to this template.

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
This project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.1.0] — 2026-10-05

A refinement pass over the whole template. No new dependencies, no build step,
and the visual identity is unchanged — the dark language, typography, cursor and
motion are all as they were.

### Fixed

**Home navigation tracked scroll percentage, not sections**

The rail and the footer shared one scroll handler, so the active entry was
decided by how far through the document you were rather than which section was
in front of you. A short section could be skipped entirely, and a tall one held
the highlight while the next section was already on screen.

Section tracking is now separate from the depth readout. The active section is
the one overlapping a band across the middle of the viewport, scored by how close
its midpoint is to that band — so a tall section that fills the screen beats a
short one clipping its edge. Exactly one entry is ever active, because every
candidate is cleared before one is set.

**Reaching the footer marked Work and Approach as current**

The tracker fell back to the first section when its probe line had passed
everything. At the foot of the page that lit two footer links with nothing
hovered. The fallback is gone: when no section is in view, none is active.
Footer sections carry `data-in-section` and render in a subdued ink with a small
accent tick, visually distinct from `aria-current="page"`, which keeps the full
accent. Hover and focus are separate states again.

**Capabilities rows re-wrapped their text on hover**

Hovering a row shifted it with `padding-left`. Because the row is a grid, that
padding came out of the content box: both text columns lost 14px, the
description re-wrapped, and cards whose copy sat near a line boundary changed
height mid-animation. Cards 01 and 03 did it; 02 and 04 happened to fit, which
made it look random.

The shift is now a `transform` on the grid cells. A transform applies at paint
time and cannot affect layout, so the text cannot re-wrap. The accent rule is
positioned against the row instead of the content, so it no longer moves. The
same fix is applied to the Studio timeline items and the contact routes.

The rule's animation was also corrected: it transitioned `width`, which briefly
made a vertical rule narrower than the row it annotates. It now animates
`scaleY` on a full-height rule, so its final geometry is exactly the row height.

**Approach timeline dots were misaligned**

The spine sat at `left: 8px` while the dots sat at `left: -22px`, leaving every
dot 1px left of the line at every width — subtle, persistent, and enough to make
the timeline look misassembled. The dots are now centred by arithmetic from
shared custom properties (`--spine-x`, `--spine-w`, `--dot-size`, `--gutter-x`)
that the spine, the fill and the dots all read, so they cannot drift apart when
any of them is edited. The scroll animation is unchanged.

**Contact details wrapped into unreadable fragments**

`grid-template-areas` was declared on `.route` while the cells lived inside the
`<a>` wrapping them, so the areas applied to one anonymous child and every cell
auto-placed into a 40px first column. An email address rendered as
`hello / rowa / nvale / .exam / ple` across six lines.

The grid now sits on the `<a>`, where the cells actually are. The row layout also
switched from a media query to a **container query**, because the same component
is used full-width and inside the contact page's narrow secondary column — a
media query applied one arrangement to a container far too small for it.

**Form inputs hid the caret**

The custom cursor applied `cursor: none` to every form control, including text
inputs, which made them look like plain text rather than something editable.

The native caret is preserved on text fields. Selects, checkboxes and radios keep
the cursor too, since hiding it there removes the only signal that they are
interactive. The custom cursor gained a `text` state and is suppressed entirely
while a text field has focus — a large disc on the caret obscures exactly what
the user is aiming at. Field states are checked before the clickable test, so a
`<label for>` wrapping an input no longer reports itself as a link.

**`content.js` broke navigation on nested pages**

Nav links were emitted as root-relative paths, so `projects/*.html` resolved
`index.html#work` to a non-existent sibling. Hrefs are now derived from the
current page's depth.

**Next-project links collided with their title** — three inline spans inherited
`inline` and painted on top of one another. They now stack.

**A nested `<ul>` on the Studio page** produced invalid list items.

### Changed

**Home navigation now lists every real section**

Work, Capabilities, Approach and Kind words — the four sections that actually
exist. Capabilities was missing entirely. Studio and Contact remain standalone
pages and are not treated as sections.

**Studio got a real entrance instead of a navigation slot**

Studio is the About page. Listing it in the rail made a standalone page look
like a scroll position and spent one of six slots on a destination already one
click away in the header. It now has its own band between Capabilities and
Approach, with a teaser and a link.

**The Work section is called Work** — it was called "Selected work", which added
nothing; the section *is* the selected work.

**Category filters removed**

Five filter buttons and six projects meant every filter left one or two cards.
The filter only worked by hiding work worth seeing, and a Work section that
greys out five of six entries on one click reads as a limitation. A filter earns
its place by organising a large set; six projects do not need one.

The styles and the script module are retained and self-guarding, so grouping can
be reintroduced with a dozen projects by adding buttons and `data-category`
attributes — no rebuild.

**Three case studies instead of six**

Six shallow case studies with invented metrics read as filler. The first three
projects keep full pages; the other three appear on the Work grid without one,
and their cards are not links — a card that looks clickable but goes nowhere is
worse than no affordance. Uneven depth is more credible than uniformly padded
depth.

**Contact page restructured**

The form is now the primary action: first in the DOM, the larger column on
desktop, full width on mobile. The availability card was removed — its three
facts restated the copy above it — while the availability badge stayed, because
it answers something the copy cannot. Social blurbs were cut to one clause each
so the links no longer sit below the fold on a phone.

### Added

- `verify-nav.js` — 22 checks on the navigation state machine: every real
  section represented, exactly one entry ever active at 14 scroll positions
  across 5 viewport widths, no page ever marked as a section, the footer marks
  nothing at the foot of the page, and hover does not alter current state.
- `verify-capabilities.js` — 27 checks across 9 widths, comparing each row's
  geometry resting and hovered, and asserting the shift is a transform rather
  than padding.
- Overlapping-text and value-fragmentation detection in `verify.js`. Overlap is
  invisible to link and accessibility checks and easy to reintroduce with a
  `grid-template-areas` mistake, since the browser silently falls back to
  auto-placement for an undeclared area.

### Known limitations

- No light theme. The contrast ramp is calibrated for a near-black ground; a
  light mode needs its own ramp rather than an inversion.
- `--ink-4` is 3.2:1 against the background, below WCAG AA. Used only for
  decorative marks, all `aria-hidden`. Raising it would flatten the hierarchy
  that makes the rail and eyebrows read as instrumentation.
- No RTL support.
- Container queries need Chrome/Edge 111+, Safari 16+, Firefox 110+. The contact
  rows fall back to a stacked layout — correct, but less compact.

---

## [1.0.0] — 2026-10-05

First public release.

### Added

**Pages**

- `index.html` — hero, client marquee, work grid, capabilities, process,
  testimonials, contact CTA, footer
- `about.html` — the Studio page: biography, skills with usage notes,
  experience timeline, design philosophy, tools
- `contact.html` — availability panel, direct contact routes, validated form
- `projects/` — six case studies (Tideline, Halcyon, Northbound, Sable, Vessel,
  Fieldnotes), each with hero, metadata colophon, overview, challenge,
  approach, figures, technologies, outcomes and next-project navigation.
  Three were reduced to index-only cards in 1.1.0; see that entry.
- `404.html` — for dead links

**Design system**

- Four-file CSS architecture: `theme.css` (tokens), `main.css` (foundation),
  `components.css` (sections), `pages.css` (page layouts + responsive pass)
- Every colour, typeface, spacing value and duration expressed as a custom
  property; no hard-coded values outside `theme.css`
- Warm near-black ground with a documented four-step ink ramp calibrated for
  WCAG AA
- One accent colour, with four alternative themes (`cobalt`, `violet`, `moss`,
  `rose`) selectable by a `data-accent` attribute or an `?accent=` parameter
- Fluid type scale using `clamp()` throughout
- Self-hosted Geist and Geist Mono, subset to latin and latin-ext

**Interaction**

- Interactive connected-node canvas field — pointer-reactive, batched into
  ~6 draw calls, capped at 40fps, paused off-screen and when the tab is hidden,
  with an adaptive quality governor
- Static field renderer for `prefers-reduced-motion`, using the same batching
  so the frozen frame matches the animated one's visual weight
- Custom cursor — lagging ring, precise dot, contextual label; gated on
  `(hover: hover) and (pointer: fine)`
- Character-level heading reveal that preserves the accessible name and does
  not break words mid-line
- Depth rail with scroll-progress fill and live percentage readout
- Mobile index sheet with focus trap, `Escape` handling and scroll lock
- Project filters with staggered transitions and an explicit empty state
- Magnetic buttons, bounded to 8px and skipped on touch and reduced motion
- Explicit scroll tween for in-page navigation
- Back-to-top control
- Validated contact form with a `mailto:` handoff — no backend required

**Accessibility**

- Semantic landmarks, one `h1` per page, no skipped heading levels
- Visible focus states throughout, including inside the rail
- Full keyboard operation of every interactive component
- `prefers-reduced-motion` honoured as a full alternative path, not a stub
- Touch targets ≥ 44px
- Live-region announcements for filter result counts and form errors

**Tooling**

- `tools/make-art.py` — generates ten SVG project images
- `tools/make-pages.js` — generates inner pages and case studies from
  `tools/project-data.js`
- `verify.js` — QA harness covering console errors, dead links, alt text,
  heading hierarchy, form labels, touch-target size, horizontal overflow at
  nine viewport widths, and the reduced-motion path

**Documentation**

- `README.md` plus twelve guides covering installation, customization,
  content editing, colours and themes, typography, images, deployment,
  credits, licensing, browser support and this changelog

### Notes for buyers

- All demo content is fictional and must be replaced before publishing. A
  footer notice says so until `showDemoNotice` is set to `false`.
- The contact form has no backend by design. See `docs/INSTALLATION.md` for
  wiring up a real handler.

---

## Planned

No roadmap is committed. Future versions may add:

- Light theme
- Optional page templates (journal, services)
- More accent presets
- Additional layouts for case studies

---

## Upgrade policy

This template follows semantic versioning.

- **Patch** — bug fixes only
- **Minor** — additive changes; no breaking changes to markup, tokens or config
  fields
- **Major** — only if a change cannot be made non-breaking

Documentation states which version each feature was added in, so you can tell
at a glance whether a guide applies to your copy.

Check your `README.md` or the `site.webmanifest` for the version you are using.