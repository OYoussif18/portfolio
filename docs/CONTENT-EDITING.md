# Content editing

Every piece of demo copy, section by section, with instructions for replacing
it. Follow this in order — some steps unlock others.

---

## ⚠ First: everything named here is fictional

**Rowan Vale** does not exist. The six projects, Northwind Analytics, the
testimonials and every statistic were written for this template to demonstrate
its range. Replace all of it before publishing.

A dashed notice in the footer says so on every page. It disappears when you set
`showDemoNotice: false` in `assets/js/site.config.js` — **do that last**.

---

## Where content lives

| Content | File |
|---|---|
| Name, email, social, navigation | `assets/js/site.config.js` |
| Hero copy | `index.html` — the `HERO` comment block |
| Client marquee | `index.html` — the `CLIENT MARQUEE` block |
| Project cards | `index.html` — the `WORK` block |
| Capabilities | `index.html` — the `CAPABILITIES` block |
| Studio band | `index.html` — the `STUDIO — ENTRY POINT` block |
| Process steps | `index.html` — the `APPROACH` block |
| Testimonials | `index.html` — the `TESTIMONIALS` block |
| Contact CTA | `index.html` — the `CONTACT CTA` block |
| Page titles, meta descriptions | the `<head>` of each page |
| Case studies | `tools/project-data.js` |
| Bio, skills, experience, philosophy | `tools/make-pages.js` → `aboutBody` |
| Contact page copy | `tools/make-pages.js` → `contactBody` |

Search any file for `EDIT THIS` to find the marked sections.

---

## 1 · Identity (do this first)

`assets/js/site.config.js`:

```js
name:      'Your Name',
shortName: 'Your Name',
initials:  'YN',
role:      'Your Actual Title',
roleShort: 'Your Title',
email:     'you@yourdomain.com',
location:  'Your City',
timezone:  'Your timezone',
```

**Then fix the same values in the HTML.** Each `<head>` carries a hard-coded
`<title>` and meta description, because they must be right before JavaScript
loads:

```bash
grep -rn "Rowan Vale" --include="*.html" .
grep -rn "hello@rowanvale.example" --include="*.html" .
```

The fallback text is there so the site still reads correctly with JavaScript
disabled. Leaving the old name there is the single most common mistake with
this kind of template.

Also update the canonical and Open Graph URLs in every `<head>`:

```html
<link rel="canonical" href="https://yourdomain.com/">
<meta property="og:url" content="https://yourdomain.com/">
```

---

## 2 · Hero

`index.html`, inside the `HERO` comment block.

```html
<h1 class="hero__wordmark" data-split data-caret>Your Name</h1>

<p class="hero__role">
  Your one-line positioning statement.
</p>

<p class="hero__sub">
  A paragraph explaining what you do and who for it.
</p>

<div class="btn-actions">
  <a class="btn btn--solid" href="#work">Primary action</a>
  <a class="btn btn--ghost" href="contact.html">Secondary action</a>
</div>
```

**Writing the role line.** This is the line a visitor reads second, so it has to
answer "what is this person, in six words". Compare:

- weak — "Designer & Developer" (true, says nothing)
- weak — "Passionate creative problem solver" (says nothing verifiable)
- strong — "Creative developer & interface designer, building digital products that have to feel considered"

The strongest version names the work and hints at the standard you hold it to.

**On the wordmark.** `<h1 data-split>` is split per character for the reveal
animation. Any text works. Use `<br>` for deliberate line breaks — it is
preserved through the split. Set `data-caret` only on the wordmark; that adds
the blinking caret.

If your name is long, reduce `--fs-wordmark` in `theme.css`:

```css
--fs-wordmark: clamp(2rem, 4.6vw + 0.75rem, 3.5rem);
```

---

## 3 · Client marquee

`index.html`, the `CLIENT MARQUEE` block.

Two identical groups — the second is `aria-hidden` so screen readers hear the
list once. **Change both, or the two lists fall out of sync.**

```html
<div class="marquee__group">
  <span class="marquee__item">Client One</span>
  <span class="marquee__item">Client Two</span>
</div>
<div class="marquee__group" aria-hidden="true">
  <span class="marquee__item">Client One</span>
  <span class="marquee__item">Client Two</span>
</div>
```

The track must be at least twice the viewport width for the loop to look
continuous. If your list is very short, duplicate the groups again or the
animation will show a gap.

**No clients to list?** Delete the whole `<section>`. It is not required.

**No claims you cannot substantiate.** If you worked with one studio, list one.
An empty section reads better than a padded one.

---

## 4 · Projects

### How many case studies?

**Three of the six projects have a case-study page; three are shown on the Work
grid without one.** That asymmetry is deliberate.

A portfolio reads as more credible when depth is uneven and honest than when
every entry is padded to the same length. Six equally-thin case studies would
have meant inventing detail that does not exist, and a buyer reviewing the demo
would rightly ask what the other three are hiding.

The three without pages are not links at all. Their cards carry
`class="card--static"`, which removes the hover zoom and the wipe bar — because
an animation that suggests "click me" is a promise the card cannot keep.

**To give a project a page**, either:

- set `caseStudy: true` in `tools/project-data.js` and run `node tools/make-pages.js`, or
- point the card at a live URL instead of a page

### The card on the home page

`index.html`, the `WORK` block. Copy one block:

```html
<!-- A project WITH a case study -->
<article class="card" data-reveal>
  <div class="card__media">
    <img class="card__img"
         src="assets/img/projects/my-project-cover.jpg"
         alt="A sentence describing what the image actually shows."
         width="1200" height="750" loading="lazy" decoding="async">
    <span class="card__index" aria-hidden="true">07</span>
    <span class="card__badge">Web application</span>
    <i class="card__wipe" aria-hidden="true"></i>
  </div>
  <div class="card__body">
    <h3 class="card__title">
      <a class="card__link" href="projects/my-project.html" data-cursor-label="View">Project Name</a>
    </h3>
    <p class="card__desc">
      One or two sentences on what it is and what it had to do.
    </p>
    <div class="card__foot">
      <p class="meta"><span>React</span><i></i><span>D3</span><i></i><span>2025</span></p>
      <span class="card__cta">Case study</span>
    </div>
  </div>
</article>

<!-- A project WITHOUT a case study: no link, no wipe, no card__cta -->
<article class="card card--static" data-reveal>
  <div class="card__media">
    <img class="card__img" src="..." alt="..." width="1200" height="750" loading="lazy">
    <span class="card__index" aria-hidden="true">08</span>
    <span class="card__badge">Brand</span>
  </div>
  <div class="card__body">
    <h3 class="card__title">Project Name</h3>
    <p class="card__desc">One or two sentences.</p>
    <div class="card__foot">
      <p class="meta"><span>Identity</span><i></i><span>Web</span><i></i><span>2024</span></p>
    </div>
  </div>
</article>
```

**`alt` text must describe the image**, not repeat the project name:

- weak — `alt="Tideline project"`
- weak — `alt="Screenshot of the project"`
- strong — `alt="Tideline interface: a dark observability dashboard with three metric tiles, a large area chart, and a glowing marker at the leading edge."`

If an image is purely decorative, use `alt=""` and the screen reader skips it.

**The lead card.** The first card has class `card--wide` and spans both columns,
which gives one project editorial weight. Keep it on your strongest project.

### Category filters

**There are no filters, on purpose.** The section previously had five filter
buttons and six projects, so every filter left one or two cards. A visitor could
see everything immediately, and the filter only ever worked by hiding work that
was worth seeing.

A filter earns its place by organising a large set. Six projects do not need
one.

**If you add enough projects that grouping helps** — roughly a dozen or more —
add the filter markup and write the filtering behaviour yourself. The template
does not ship a filter module.

### The case study

`tools/project-data.js`:

```js
{
  slug: 'my-project',              // filename, without .html
  title: 'Project Name',
  category: 'Web Application',
  filter: 'product',                // must match a filter button
  year: '2025',
  role: 'Design & front-end engineering',
  duration: '14 weeks',
  client: 'Industry or context',
  cover: 'my-project-cover.svg',
  coverAlt: 'A sentence describing the cover image.',
  summary: 'One or two sentences, reused in the meta description.',
  tech: ['React', 'TypeScript', 'D3'],

  overview:  'What it was and where it came from…',
  challenge: 'The specific problem…',
  approach:  'What you actually did about it…',

  figures: [
    { src: 'fig-detail', alt: '…', caption: '…', wide: false }
  ],

  outcomes: [
    { k: 'Metric name', v: 'Value', note: 'How it was measured.' }
  ],

  outcomeNote: 'Anything the metrics cannot capture.'
}
```

Then:

```bash
node tools/make-pages.js
```

**The `next` chain is automatic** — it follows the array order and wraps around.
To change the order, reorder the array.

**On the outcome numbers.** The demo figures are illustrative of the format, not
measurements. Only publish numbers you can defend if asked. Where you cannot
quantify, describe the change qualitatively — the `outcomeNote` field exists for
exactly that.

---

## 5 · Capabilities

`index.html`, the `CAPABILITIES` block. Copy one `<li class="cap">`:

```html
<li class="cap" data-reveal>
  <span class="cap__idx" aria-hidden="true">05</span>
  <div class="cap__main">
    <h3 class="cap__title">Accessibility audit</h3>
    <p class="cap__delivers meta">
      <span>WCAG</span><i></i><span>Screen readers</span>
    </p>
  </div>
  <div class="cap__side">
    <p class="cap__desc">
      What you do, and what the client ends up with.
    </p>
  </div>
</li>
```

Each row is a **service with a deliverable list**, not a skill bar. A meter
labelled "React 85%" is a claim nobody can verify and tells a client nothing
about what they would actually receive. If you want a skills list instead, the
About page already has the right pattern — see below.

---

## 6 · Process steps

`index.html`, the `APPROACH` block. Copy one `<li class="step">`:

```html
<li class="step" data-step>
  <span class="step__idx" aria-hidden="true">05</span>
  <div>
    <h3 class="step__title">Step name</h3>
    <p class="step__desc">What happens in this stage.</p>
  </div>
</li>
```

Steps illuminate as they scroll into view, and the spine between them fills to
match. Five or six steps works well; past about eight the section outlasts its
own idea.

---

## 7 · Testimonials

`index.html`, the `TESTIMONIALS` block.

**⚠ All quotes are fictional.** Replace every one, or delete the section.

```html
<figure class="quote" data-reveal>
  <span class="quote__mark" aria-hidden="true">&ldquo;</span>
  <blockquote>
    <p>The quote itself.</p>
  </blockquote>
  <figcaption>
    <b>Person's name</b>
    <i aria-hidden="true"></i>
    <span>Role, company</span>
  </figcaption>
</figure>
```

One strong quote beats four weak ones. A carousel would hide most of the
content behind an interaction, and the content is the point.

**Never publish an invented testimonial.** If you have no real ones, delete the
section. A portfolio with no testimonials is honest; a portfolio with fabricated
ones is a liability.

Three secondary quotes follow in `.quote-secondary`. Delete the items you do
not need.

---

## 8 · Contact CTA

`index.html`, the `CONTACT CTA` block.

```html
<h2 class="cta-band__heading" data-split>Your closing line</h2>
<p>
  <a class="cta-band__email" href="mailto:…" data-site="email-link">you@yourdomain.com</a>
</p>
<p class="cta-band__note">What to expect after they write.</p>
```

The email address comes from `site.config.js`. The `data-site="email-link"`
attribute is what makes it a real, working `mailto:`.

---

## 9 · About page

`tools/make-pages.js`, the `aboutBody` variable.

**Biography** — the `.about-bio__lead` paragraph is set larger than the rest.
Use it for the sentence you most want a reader to remember.

**Skills** — each skill pairs a name with what you actually use it for:

```html
<div class="skill">
  <span class="skill__name">React &amp; TypeScript</span>
  <span class="skill__use">Production front ends with state modelled honestly…</span>
</div>
```

Still no percentage bars — that is a deliberate design choice, not an oversight.
"An unverifiable number helps nobody make a decision", and the second column
tells a client something useful about how you work.

**Tools** — the `.tools` list wraps automatically:

```html
<ul class="tools">
  <li>TypeScript</li>
  <li>Figma</li>
</ul>
```

**Experience** — copy one `<li class="tl-item">`. `⚠` the demo entries are
fictional; replace every one.

**Philosophy** — copy one `<li>` inside `.philosophy`. Four or five principles
is enough to be memorable; more reads as a list rather than a position.

---

## 10 · Contact page

`tools/make-pages.js`, the `contactBody` variable.

**The layout, in order:**

1. The ask — what the page is for, in one line
2. **The form** — the primary action, the larger column on desktop, first on
   mobile
3. **Rather not use a form?** — the direct email route
4. **Elsewhere** — social links

The asymmetry is deliberate: a 50/50 split implies the two halves are equally
likely, and they are not.

**What was removed**, and why:

- *The availability card.* It held three facts — location, timezone, reply time
  — that mostly restated the copy already above it. It summarised the page
  rather than adding to it. The availability **badge** stayed, because it
  answers something the copy cannot: whether there is capacity right now.
- *Per-network blurbs on social links.* Four sentences of filler that pushed the
  actual links below the fold on a phone. The short blurbs remain in
  `content.js`, but they are one clause each.

**EDIT:** the field labels, the `<select>` options, and the placeholders.

Then re-run the generator.

**On wrapping.** Contact rows use a **container query**, not a media query,
because the same component is used both full-width and inside the narrow
secondary column. A media query applied one layout to a container far too small
for it, and an email address wrapped to six lines in a 40px column. A container
query asks how much room *this* list has, so the component is correct wherever
it is dropped in.

If you add a very long value, `overflow-wrap: anywhere` on `.route__handle`
breaks it at the `@` rather than mid-word — but keep it reasonably short. A
handle that needs three lines is a sign it wants its own page.

---

## 11 · Finishing up

**Set your domain** in every `<head>`:

```bash
grep -rn "example.com" --include="*.html" .
```

**Replace the artwork.** See [IMAGES.md](IMAGES.md).

**Update the social preview image** — `assets/img/og-cover.svg`.

**Turn off the demo notice**, last of all:

```js
// assets/js/site.config.js
showDemoNotice: false,
```

**Run the checks:**

```bash
node verify.js
```

**Search for anything left over:**

```bash
grep -rniE "rowan vale|oy18|lorem ipsum|example\.com|placeholder name|northwind|cassini" --include="*.html" --include="*.js" --include="*.md" .
```

---

## Before you publish

- [ ] Name, role, email, location, social — config **and** HTML fallback text
- [ ] Canonical and `og:url` on every page
- [ ] Every project replaced, or the invented ones deleted
- [ ] Every testimonial replaced, or the section deleted
- [ ] Client list accurate, or the section deleted
- [ ] Experience entries real, or the section deleted
- [ ] Case-study outcome numbers defensible, or removed
- [ ] Artwork replaced
- [ ] `showDemoNotice: false`
- [ ] `node verify.js` passes
- [ ] Read the site aloud as a first-time visitor — does anything overclaim?