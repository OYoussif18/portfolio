# Typography

Two self-hosted typefaces, one fluid scale, and the optical details that keep
large text from looking like an accident.

---

## The faces

| | Family | Role |
|---|---|---|
| Sans | **Geist** | Everything. Variable weight 300–700. |
| Mono | **Geist Mono** | Eyebrows, metadata, tags, the caret, small labels. 300–600. |

Both by Vercel, under the SIL Open Font License 1.1. Self-hosted and subset to
latin + latin-ext, so there is no third-party request, no CDN dependency and no
layout shift waiting on someone else's server.

**Why two faces.** The mono is not decoration. A small uppercase mono label
sitting beside a large sans heading is what gives this design its
technical-but-not-terminal character. It signals precision without going
hacker, which a monospaced-everything treatment would not.

**Why self-hosted.** A Google Fonts link means a DNS lookup to a third party on
every page load, a privacy question you did not ask for, and a render-blocking
request to a host you do not control.

---

## Font files

```
assets/fonts/
├── geist-latin.woff2            29 KB   ← preloaded
├── geist-latin-ext.woff2        17 KB
├── geistmono-latin.woff2        23 KB   ← preloaded
└── geistmono-latin-ext.woff2    15 KB
```

**84 KB total.** Non-Latin visitors download nothing extra, because each `@font-face`
carries a `unicode-range` — the browser only fetches a file it needs.

The `latin` files are preloaded on the home page (`<link rel="preload">`) because
they render first. The `latin-ext` files are not, since most visitors never need
them.

---

## The scale

Fluid: every step is `clamp(min, preferred, max)`, so nothing snaps between
breakpoints.

```css
--fs-micro:    0.625rem;                    /* 10px — eyebrows */
--fs-meta:     0.6875rem;                   /* 11px — metadata */
--fs-small:    0.8125rem;                   /* 13px — small copy */
--fs-body:     clamp(0.9375rem, 0.28vw + 0.89rem, 1.0625rem);
--fs-lead:     clamp(1.0625rem, 0.62vw + 0.98rem, 1.3125rem);
--fs-h6:       clamp(1.0625rem, 0.5vw + 0.98rem, 1.25rem);
--fs-h5:       clamp(1.25rem, 1vw + 1.09rem, 1.625rem);
--fs-h4:       clamp(1.5rem, 1.6vw + 1.24rem, 2.125rem);
--fs-h3:       clamp(1.875rem, 2.7vw + 1.38rem, 3.125rem);
--fs-h2:       clamp(2.25rem, 4.6vw + 1.24rem, 4.375rem);
--fs-display:  clamp(3rem, 9.2vw + 0.5rem, 7.5rem);
--fs-wordmark: clamp(2.5rem, 5.6vw + 1rem, 4.5rem);
```

### Which is which

| Class | Token | Used for |
|---|---|---|
| `.hero__wordmark` | `--fs-wordmark` | The hero name |
| `.heading` | `--fs-h2` | Section headings |
| `.case-hero__title` | own clamp | Case-study titles |
| `.cta-band__heading` | `--fs-h2` | Closing statements |
| `.cap__title`, `.route__name`, `.card__title` | their own clamps | Item titles |
| `.lede` | `--fs-lead` | Supporting paragraphs |
| `.prose p` | `--fs-body` | Body copy |
| `.card__desc`, `.step__desc`, `.cap__desc` | `--fs-small` | Descriptions |
| `.eyebrow`, `.meta`, `.status` | `--fs-micro` mono | Labels |
| `.tag` | `--fs-micro` mono | Pills |

---

## Optical adjustments

This is where a good type system becomes a designed one. Large text needs
tighter tracking, tighter leading, and slightly different line heights from
body copy.

```css
--track-tight:     -0.045em;   /* display sizes */
--track-snug:      -0.028em;   /* headings */
--track-ui:        -0.012em;   /* body */
--track-label:      0.16em;    /* mono labels */
--track-label-wide: 0.22em;    /* eyebrows */

--lh-display: 0.86;
--lh-heading: 1.06;
--lh-sub:     1.18;
--lh-body:    1.62;
```

**Why negative tracking at large sizes.** Positive letter-spacing is designed for
low-resolution text at small sizes. Scaled up to 70px, the same tracking leaves
visible gaps between letters. Large type needs to be pulled *together*.

**Why 0.86 line-height on display.** Large type has proportionally more internal
leading than the design intends. Tightening it is what makes a multi-line
heading read as a block rather than a stack of lines.

**Why 0.22em on the eyebrows.** Wide tracking on small uppercase mono is what
turns a label into a *label*. It is the clearest signal in the design that this
is an instrument, not a poster.

---

## Line length

```css
--measure:        64ch;   /* long-form body */
--measure-narrow: 46ch;   /* supporting copy */
--prose-w:        760px;  /* the reading column */
```

Long lines are the fastest way to make a premium layout look unfinished. The
visitor's eye loses its place returning to the start of the next line, and the
effort shows.

Note that `--measure` is capped in **characters, not pixels**. At a narrow
viewport the line is short anyway; at a wide one it stops growing past 64
characters.

At 1600px and above, `.hero__inner` widens but the paragraph inside it does not —
the extra width goes to the heading and the field, not to the line length.

---

## The wordmark gradient

```css
.hero__wordmark .ch {
  background: linear-gradient(176deg,
    #f2ede5  4%,
    #dbd5cc 34%,
    #b5aea4 62%,
    #8d867d 86%,
    #706a64 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
```

A warm metallic ramp — red ≥ green ≥ blue, so it sits on the same warm
near-black as the page and picks up a trace of the accent in its highlights.
The top stop is a soft off-white, never pure white, so it reads as premium
rather than blown out.

### The gradient is on `.ch`, not the wordmark — this matters

**Do not move this gradient onto `.hero__wordmark` itself.** It looks equivalent
and is not.

An element with `background-clip: text` and `color: transparent` paints its
gradient through its own paint context. The reveal animation transforms each
`.ch`. When a transformed descendant's paint escapes its ancestor's clip
context, the text renders **completely invisible** — no gradient, no colour,
nothing.

Verified behaviour:

| Gradient on | Child `.ch` has | Result |
|---|---|---|
| the wordmark | `transform` | **invisible** |
| the wordmark | `will-change: transform` | **invisible** |
| the wordmark | `opacity` | visible |
| each `.ch` | `transform` | **visible, correct** |

The same applies to `will-change` — promoting a character to its own compositing
layer is enough to break the clip. Do not add it.

---

## The character split

Headings marked `data-split` are wrapped per character by `main.js` for the
stagger animation. Characters are grouped into `.wd` word wrappers:

```html
<h2 data-split>Six projects,<br>each solving<br>something specific</h2>
```

becomes roughly:

```html
<h2 data-split aria-label="Six projects, each solving something specific">
  <span class="wd"><span class="ch" aria-hidden="true">S</span>…</span>
  <br aria-hidden="true">
  <span class="wd" style="margin-left:.26em"><span class="ch">…</span></span>
</h2>
```

**Three things the splitter handles, all of which are easy to get wrong:**

1. **Accessible name.** The real text is captured *before* the shredding and
   written back as `aria-label`. Without that, the heading is announced as a
   stream of unlabelled single characters — unusable with a screen reader.

2. **Word boundaries.** Without `.wd` wrappers the browser breaks the line
   between any two adjacent character spans, splitting mid-word
   ("specifi / c"). `.wd` is `inline-block` with `white-space: nowrap`, which
   makes each word unbreakable while still allowing breaks between words.

3. **Spaces.** The gap between words is an em-based `margin-left` on `.wd`,
   **not** a text node. CSS ignores a whitespace-only text node sitting between
   two inline-block boxes — it collapses to zero width, and the words run
   together ("RowanVale").

`<br>` is preserved, and resets the word counter so the first word on a new
line is not indented.

---

## Changing the typeface

### Option A — keep Geist, change the weights

Simplest. Edit the `@font-face` blocks in `assets/css/main.css`:

```css
@font-face {
  font-family: "Geist";
  font-weight: 400 800;      /* was 300 700 */
  src: url("../fonts/geist-latin.woff2") format("woff2");
  unicode-range: …;
}
```

Then update `--font-sans` in `theme.css` if you also want a different fallback
stack.

### Option B — a different typeface entirely

**1. Add the files** to `assets/fonts/`.

**2. Rewrite the `@font-face` blocks** in `assets/css/main.css`. Keep the
`unicode-range` values from the existing blocks — they are correct, and copying
them means non-Latin visitors still download nothing extra.

```css
@font-face {
  font-family: "Your Sans";
  font-style: normal;
  font-weight: 400 700;
  font-display: swap;
  src: url("../fonts/your-sans-latin.woff2") format("woff2");
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, …;
}
```

`font-display: swap` matters — it shows fallback text immediately rather than
blocking the first paint on the font.

**3. Update the tokens** in `theme.css`:

```css
--font-sans: "Your Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
--font-mono: "Your Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
```

**4. Update the preload tags** in every page's `<head>`:

```html
<link rel="preload" href="assets/fonts/your-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
```

`crossorigin` is required even for a same-origin font, because fonts are always
fetched in CORS mode. Omitting it causes a double download.

**5. Re-check the tracking.** Every typeface has different optical spacing. A
wider face usually needs more negative tracking at display sizes:

```css
--track-tight: -0.055em;   /* was -0.045em */
```

**6. Re-check the wordmark gradient**, which assumes a medium-weight grotesque.
A high-contrast serif will look wrong against a linear ramp.

### Option C — a different mono only

Change only the `--font-mono` token and its `@font-face` blocks. The mono
carries very little text — eyebrows, metadata, tags — so the risk is low.

---

## Converting fonts to woff2

```bash
# subset to latin + latin-ext, and compress
pyftsubset YourFont.ttf \
  --unicodes="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD,U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+2C60-2C7F,U+A720-A7FF" \
  --flavor=woff2 \
  --output-file=your-sans-latin.woff2
```

`pip install fonttools brotli` if you do not have it. Running
`npx wawoff2 file.ttf` also works and is simpler for a single face.

---

## Adjusting the scale

**Bigger headings.** Raise the max on `--fs-h2` and `--fs-wordmark`, then
re-check line lengths — bigger headings take more lines, which can push a
section's height past one screen.

**More compact mobile.** Lower the min on the fluid steps:

```css
--fs-h2:      clamp(1.875rem, 4.2vw + 1.1rem, 4.375rem);
--fs-wordmark: clamp(2rem, 5vw + 0.75rem, 4.5rem);
```

**A long name.** Reduce `--fs-wordmark`:

```css
--fs-wordmark: clamp(1.75rem, 4.2vw + 0.75rem, 3.25rem);
```

The hero already wraps the wordmark and carries it inside a `max-width`, so a
long name wraps rather than overflowing — it just needs a smaller size to stay
in one or two lines.

---

## Accessibility

- Body copy is 15–17px depending on viewport, `--ink-2` at 10.2:1 contrast
- Small labels are 10–11px mono, uppercase, widely tracked — legible because the
  tracking and the mono face compensate for the size
- Headings use `text-wrap: balance` so lines are even rather than one long word
  followed by a stub
- Body copy uses `text-wrap: pretty`, which avoids orphans in the last line
- **Never reduce body text below 14px**, and check contrast if you change the
  ink ramp

---

## License reminder

Geist and Geist Mono are licensed under the **SIL Open Font License 1.1**, which
permits use in commercial and non-commercial projects, including embedding in a
template sold to others.

The OFL requires that the font files are not sold on their own. Bundling them
with a template is fine. Do not offer the woff2 files as a separate download.

If you substitute a typeface, check its licence separately — some commercial
typefaces forbid redistribution inside a template. See
[CREDITS.md](CREDITS.md).