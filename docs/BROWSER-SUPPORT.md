# Browser support

---

## Support table

| Browser | Minimum | Status |
|---|---|---|
| Chrome | 111 | Full |
| Edge | 111 | Full |
| Firefox | 113 | Full |
| Safari (macOS) | 16.4 | Full |
| Safari (iOS) | 16.4 | Full |
| Samsung Internet | 21 | Full |
| Opera | 97 | Full |

**Chrome, Edge, Firefox and Safari account for roughly 97% of global usage.**

Older versions degrade rather than break — see
[Degradation](#degradation-what-happens-on-older-browsers).

---

## What the template uses

### CSS

| Feature | Since | Fallback |
|---|---|---|
| Custom properties (`--token`) | Chrome 49, FF 31, Safari 9.1 | Hard requirement — no fallback |
| `clamp()` | Chrome 79, FF 75, Safari 13.1 | Fixed value before the clamp |
| `aspect-ratio` | Chrome 88, FF 89, Safari 15 | Height from the intrinsic image |
| `:focus-visible` | Chrome 86, FF 85, Safari 15.4 | Falls back to `:focus` |
| `backdrop-filter` | Chrome 76, FF 103, Safari 9 (prefixed) | Opaque background |
| `text-wrap: balance` / `pretty` | Chrome 114 / 117, Safari 17.5 | Normal wrapping |
| `svh` units | Chrome 108, FF 101, Safari 16 | Falls back to `vh` |
| `overflow-wrap: anywhere` | Chrome 80, FF 65, Safari 15.4 | `break-word` |
| `inset` | Chrome 87, FF 66, Safari 14.1 | `top/right/bottom/left` |
| `min()` / `max()` | Chrome 79, FF 75, Safari 13.1 | — |
| `color-scheme` | Chrome 81, FF 96, Safari 13 | — |
| Grid, subgrid-free | Chrome 57, FF 52, Safari 10.1 | — |
| `@container` | Chrome 111, FF 110, Safari 16 | Stacked route rows — correct, less compact |
| `-webkit-background-clip: text` | Chrome 1 (prefixed), Safari 3 | Unprefixed in all modern browsers |

### JavaScript

| Feature | Since | Used for |
|---|---|---|
| `IntersectionObserver` | Chrome 51, FF 55, Safari 12.1 | Reveals, field visibility, spine fill |
| `URLSearchParams` | Chrome 49, FF 44, Safari 10.1 | `?accent=` preview |
| `scrollTo({behavior})` | Chrome 61, FF 63, Safari 15.4 | Instant scroll in the tween |
| `focus({preventScroll})` | Chrome 64, FF 68, Safari 15 | Focus management |
| `ResizeObserver` | — | *not used* — the field uses `resize` + debounce |
| `matchMedia().addEventListener` | Chrome 84, FF 79, Safari 14 | Live motion-preference changes |
| `Canvas 2D` | Universal | The hero field |
| ES5 syntax throughout | — | Runs in any browser that supports the above |

**No ES modules.** All three scripts are plain `<script defer>`, so nothing
depends on module resolution or CORS behaviour for local files.

**No polyfills required** for the supported range.

---

## Testing

Verified in:

- Chromium 141+ (headless, automated via `verify.js`)
- Firefox (manual)
- Safari 16.4+ / macOS and iOS (manual)
- iOS Safari on a real device
- Android Chrome and Samsung Internet

Three harnesses automate the checks that matter for a release:

```bash
node verify.js                  # console, links, a11y, overflow, reduced motion
node verify-nav.js              # 22 navigation-state invariants
node verify-capabilities.js     # 27 capability geometry checks
```

`verify.js` covers console errors, dead links, accessibility basics, overflow at
nine widths, overlapping text boxes, the reduced-motion path, and values broken
across too many lines.

`verify-nav.js` covers the navigation state machine — that every real Home
section is represented, that exactly one entry is ever active, that a standalone
page is never treated as a section, that the footer marks nothing at the foot of
the page, and that hover does not alter current state.

`verify-capabilities.js` compares each capability row's geometry resting and
hovered, asserting the shift is a transform rather than padding, so text cannot
re-wrap mid-animation.

Manual checks still worth doing after a significant edit: Safari rendering of
`backdrop-filter`, the custom cursor on a trackpad, and touch behaviour on a
real device.

---

## Degradation: what happens on older browsers

Everything below degrades gracefully. Nothing breaks; something is simply
simpler.

### No JavaScript

**The site still works.** This is a hard requirement, not an aspiration.

- Navigation, footer, contact details and all content render — the shared
  values have fallback text inside the HTML, and `content.js` is an enhancement
  layer over it
- Reveal animations resolve to their final state via `.no-js [data-reveal]`
- The hero field is empty; the grain and vignette are pure CSS
- No custom cursor; the native one is untouched

To verify: disable JavaScript in your browser settings and load the site.

### No `IntersectionObserver` (Safari < 12.1)

- All reveals fire immediately at load rather than on scroll
- The hero field renders one static frame
- The process spine fills to 100% instead of tracking scroll

### No `backdrop-filter` (older Firefox)

The mobile bar, index sheet scrim and back-to-top button fall back to slightly
more opaque backgrounds. Everything stays legible.

### No `clamp()`

Fluid values resolve to their clamp minimum. Text is smaller on large screens
but remains readable and correctly proportioned.

### No `aspect-ratio`

The `height` attribute on each image provides a fallback, and `object-fit` keeps
the image filling the frame.

### No `prefers-reduced-motion`

Rare, but it degrades in the direction of *more* animation rather than less —
the caret blinks, the field animates. The site remains fully usable either way.

---

## Performance targets

Measured on a mid-range 2019 laptop, throttled 4×:

| Metric | Target |
|---|---|
| First Contentful Paint | < 1.0s |
| Largest Contentful Paint | < 1.8s |
| Total Blocking Time | < 100ms |
| Cumulative Layout Shift | < 0.05 |
| Total transfer | ~265 KB uncompressed, ~90 KB over brotli |

**Total transfer is roughly 265 KB uncompressed** for a first visit, broken
down as 40 KB of HTML, 103 KB of CSS, 71 KB of JavaScript and 51 KB of
preloaded fonts. About 35 KB of that is text, which brotli or gzip reduces to
roughly a third. Project covers lazy-load below the fold, so they are not part
of the initial load.

Design choices behind those numbers:

- **No framework.** One would weigh more than everything it replaced.
- **Self-hosted fonts.** No DNS lookup to a third party, no render-blocking
  request to a host you do not control.
- **Font subsetting.** `unicode-range` means non-Latin visitors download
  nothing extra.
- **Explicit image dimensions.** No layout shift as images load.
- **Lazy loading below the fold.**
- **Batched canvas drawing.** ~6 draw calls per frame instead of ~2,000.
- **One shared rAF loop**, which stops entirely when nothing is subscribed.
- **Adaptive quality governor.** The field thins itself on slow hardware
  rather than dropping frames.
- **No third-party requests at all** — no analytics, no trackers, no CDN.

---

## Known constraints

**The wordmark gradient must stay on `.ch`.** An element with
`background-clip: text` whose descendants are transformed renders its text
invisible. This is documented in detail in [TYPOGRAPHY.md](TYPOGRAPHY.md#the-wordmark-gradient)
and in the CSS itself.

**The custom cursor is desktop-only.** Gated on `(hover: hover) and (pointer:
fine)`. A hybrid device that reports both will show the native cursor on touch
interaction, which is correct — a custom cursor is meaningless under a finger.

**`svh` behaves differently on older iOS.** The hero uses `100svh`; iOS Safari
before 16 uses `vh`, which can put the CTAs just off-screen when the address bar
collapses. Raise `min-height` in the `@media (max-width: 640px)` block if you
target those versions specifically.

**Light mode is not included.** The design is dark-first and the ink ramp,
hairline opacities, canvas colours and wordmark gradient are all calibrated for
a near-black ground. See [COLORS-AND-THEMES.md](COLORS-AND-THEMES.md#dark-mode-to-light-mode)
for what a conversion would involve.

**RTL is not included.** The template is LTR. Supporting it would need logical
properties throughout (`margin-inline-start` rather than `margin-left`) and a
mirrored nav rail — a meaningful piece of work, not a toggle.

---

## If something breaks

1. Open the console — most rendering problems are a single warning there
2. Run `node verify.js` — it catches missing assets, dead links and
   accessibility regressions
3. Check `docs/INSTALLATION.md#troubleshooting`

If it is a genuine bug in the template rather than your configuration, it is
worth reporting — future versions should not need the workaround.