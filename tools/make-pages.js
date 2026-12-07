/* ══════════════════════════════════════════════════════════════════════════
   NOCTURNE — tools/make-pages.js
   ─────────────────────────────────────────────────────────────────────────
   Generates:
     · about.html
     · contact.html
     · 404.html
     · projects/*.html   (one case study per entry in project-data.js)

   WHY GENERATE THESE
   Every page shares the same chrome: the cursor, the desktop rail, the mobile
   bar and index sheet, the footer, the script tags. That chrome is identical
   across ten files and must stay identical — if the rail changes on one page
   and not the others, the site stops feeling like one product.

   Keeping the chrome here means it is defined once. Editing the rail means
   editing one template, not hunting through ten files.

   The CONTENT of each page lives in this file (for inner pages) or in
   project-data.js (for case studies), clearly marked with EDIT comments.

   Run:  node tools/make-pages.js
   ══════════════════════════════════════════════════════════════════════════ */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const { projects } = require('./project-data.js');

/* ═══ SHARED CHROME ═══════════════════════════════════════════════════════ */

const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

/* Depth is how far from the site root the page sits. The rail and the CSS use
   relative paths, so a page in projects/ needs one more level. */
function cursorBlock() {
  return `
<!-- Custom cursor: a hairline reticle. Only activates on a fine pointer — see
     main.js, which adds .has-cursor to <html> after confirming one exists. -->
<div class="cursor" data-cursor aria-hidden="true">
  <div class="cursor__ring"></div>
  <div class="cursor__dot"></div>
  <svg class="cursor__label" viewBox="0 0 88 16" aria-hidden="true" focusable="false"><text x="44" y="11" text-anchor="middle"></text></svg>
</div>`;
}

function railBlock(depth) {
  const up = '../'.repeat(depth);
  return `
<!-- Desktop navigation: a vertical instrument scale. Appears at 1040px and up.
     Links are rendered by content.js from the nav array in site.config.js, so
     adding a page means editing that array and nothing else. -->
<aside class="rail" data-rail>
  <a class="rail__brand" href="${up}index.html" aria-label="Rowan Vale — home" data-to-top-target>
    <span>R</span><span>V</span>
  </a>
  <div class="rail__track" aria-hidden="true">
    <span class="rail__fill" data-rail-fill></span>
  </div>
  <nav class="rail__nav" aria-label="Sections">
    <ul data-site="nav-rail">
      <li><a href="${up}index.html#work" data-rail-link="work"><i class="rail__tick" aria-hidden="true"></i><span class="rail__label">Work</span></a></li>
      <li><a href="${up}index.html#approach" data-rail-link="approach"><i class="rail__tick" aria-hidden="true"></i><span class="rail__label">Approach</span></a></li>
      <li><a href="${up}about.html" data-rail-link="about"><i class="rail__tick" aria-hidden="true"></i><span class="rail__label">Studio</span></a></li>
      <li><a href="${up}contact.html" data-rail-link="contact"><i class="rail__tick" aria-hidden="true"></i><span class="rail__label">Contact</span></a></li>
    </ul>
  </nav>
  <p class="rail__depth" aria-hidden="true"><span data-rail-depth>00</span><i>%</i></p>
</aside>`;
}

function mobileNavBlock(depth) {
  const up = '../'.repeat(depth);
  return `
<!-- Mobile navigation. Replaces the rail below 1040px.
     The wordmark sits in --ink with a text shadow so it stays readable against
     bright content scrolling underneath it. -->
<nav class="nav-mobile" aria-label="Primary">
  <a class="nav-mobile__brand" href="${up}index.html">
    <span data-site="name">Rowan Vale</span>
    <i>Studio</i>
  </a>
  <button class="nav-mobile__trigger" data-index-open aria-expanded="false" aria-controls="index-sheet">
    <span class="nav-mobile__bars" aria-hidden="true"><i></i><i></i></span>
    <span>Index</span>
  </button>
</nav>

<div class="index-sheet" id="index-sheet" data-index-sheet hidden>
  <div class="index-sheet__scrim" data-index-scrim></div>
  <nav class="index-sheet__panel" aria-label="Sections">
    <p class="index-sheet__kicker">Index</p>
    <ul data-site="nav-sheet">
      <li><a href="${up}index.html#work"><span class="index-sheet__num">01</span><span class="index-sheet__name">Work</span></a></li>
      <li><a href="${up}index.html#approach"><span class="index-sheet__num">02</span><span class="index-sheet__name">Approach</span></a></li>
      <li><a href="${up}about.html"><span class="index-sheet__num">03</span><span class="index-sheet__name">Studio</span></a></li>
      <li><a href="${up}contact.html"><span class="index-sheet__num">04</span><span class="index-sheet__name">Contact</span></a></li>
    </ul>
    <div class="index-sheet__foot">
      <p><b data-site="name">Rowan Vale</b></p>
      <p>Creative developer &amp; interface designer</p>
      <p><a href="mailto:hello@rowanvale.example">hello@rowanvale.example</a></p>
    </div>
  </nav>
</div>`;
}

function footerBlock(depth) {
  const up = '../'.repeat(depth);
  return `
<footer class="footer">
  <div class="wrap">
    <div class="footer__grid">
      <div>
        <p class="footer__brand" data-site="name">Rowan Vale</p>
        <p class="footer__note" data-site="footer-note">
          Independent designer and developer, working with small teams on
          interfaces that have to feel considered.
        </p>
      </div>

      <nav aria-labelledby="footer-pages-${depth}">
        <p class="footer__heading" id="footer-pages-${depth}">Pages</p>
        <ul class="footer__list" data-site="nav-footer">
          <li><a href="${up}index.html#work">Work</a></li>
          <li><a href="${up}about.html">Studio</a></li>
          <li><a href="${up}contact.html">Contact</a></li>
        </ul>
      </nav>

      <div>
        <p class="footer__heading">Elsewhere</p>
        <ul class="footer__list" data-site="social-list" data-social-variant="inline">
          <li><a href="https://github.com/your-handle" rel="me noopener" target="_blank">GitHub</a></li>
        </ul>
      </div>
    </div>

    <!-- Demo-content notice. Hidden automatically when showDemoNotice is set to
         false in site.config.js. Keep it visible until every project, client and
         testimonial is genuinely yours. -->
    <div class="demo-notice" data-demo-notice style="margin-top:32px">
      <span aria-hidden="true">◆</span>
      <p>
        <b>Demo content.</b> The person, projects, clients and testimonials in
        this template are fictional, written to show what it can do. Replace
        them with your own before publishing.
      </p>
    </div>

    <div class="footer__bottom">
      <p data-site="copyright">© 2026 Rowan Vale. All rights reserved.</p>
      <p class="footer__legal">
        <span data-site="location">Lisbon, Portugal</span>
        <a href="mailto:hello@rowanvale.example" data-site="email-link">hello@rowanvale.example</a>
      </p>
    </div>
  </div>
</footer>

<button class="to-top" data-to-top aria-label="Back to top of page">↑</button>`;
}

function scriptsBlock(depth) {
  const up = '../'.repeat(depth);
  return `
<!-- site.config.js first: it defines the shared identity values.
     content.js reads that config and writes it into the page.
     main.js is behaviour — cursor, field, navigation, filters. -->
<script src="${up}assets/js/site.config.js" defer></script>
<script src="${up}assets/js/content.js" defer></script>
<script src="${up}assets/js/main.js" defer></script>`;
}

/* ── The document shell every page shares ────────────────────────────────── */
function page({ title, description, depth, body, canonical }) {
  const up = '../'.repeat(depth);
  return `<!DOCTYPE html>
<html lang="en" data-accent="amber">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#08080a">

<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">

<!-- Replace example.com with your own domain before publishing.
     See docs/DEPLOYMENT.md. -->
<link rel="canonical" href="${esc(canonical)}">

<meta property="og:type" content="website">
<meta property="og:site_name" content="Rowan Vale">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${up}assets/img/og-cover.svg">
<meta name="twitter:card" content="summary_large_image">

<link rel="icon" href="${up}assets/img/favicon.svg" type="image/svg+xml">
<link rel="manifest" href="${up}site.webmanifest">

<link rel="preload" href="${up}assets/fonts/geist-latin.woff2" as="font" type="font/woff2" crossorigin>

<!-- Stylesheet order matters: tokens, then base, then components, then pages. -->
<link rel="stylesheet" href="${up}assets/css/theme.css">
<link rel="stylesheet" href="${up}assets/css/main.css">
<link rel="stylesheet" href="${up}assets/css/components.css">
<link rel="stylesheet" href="${up}assets/css/pages.css">

<script>document.documentElement.className += ' js';</script>
</head>

<body>
<a class="skip-link" href="#main">Skip to content</a>
${cursorBlock()}
${railBlock(depth)}
${mobileNavBlock(depth)}

<main id="main">
${body}
</main>
${footerBlock(depth)}
${scriptsBlock(depth)}
</body>
</html>
`;
}

/* ═══ CASE STUDY ══════════════════════════════════════════════════════════ */

function caseStudy(p, index) {
  const depth = 1;
  const up = '../';

  /* The next-project chain only walks projects that HAVE a case study.
     Pointing a reader at a project with no page would be a dead end, so the
     navigation follows the pages that actually exist. */
  const withPages = projects.filter(function (x) { return x.caseStudy !== false; });
  const here = withPages.findIndex(function (x) { return x.slug === p.slug; });
  const next = withPages[(here + 1) % withPages.length];

  const meta = [
    ['Role', p.role],
    ['Year', p.year],
    ['Duration', p.duration],
    ['Context', p.client]
  ];

  const figures = p.figures.map((f, i) => `
  <figure class="${f.wide ? 'figure-full' : 'figure-inline'}">
    <img src="${up}assets/img/projects/${f.src}.svg"
         alt="${esc(f.alt)}"
         width="1600" height="560" loading="${i === 0 ? 'eager' : 'lazy'}" decoding="async">
    <figcaption>${esc(f.caption)}</figcaption>
  </figure>`).join('\n');

  /* Alternate full-width and inline figures so the page has rhythm rather than
     a column of equally-sized images. */
  const body = `
  <!-- ═══════════════════════════════════════════════════════════════════════
       CASE STUDY — ${esc(p.title.toUpperCase())}

       ⚠ DEMO CONTENT. This project is fictional, written to demonstrate what
       the template can show. Replace it with real work.

       To edit: change the entry in tools/project-data.js and re-run
       "node tools/make-pages.js". Editing this file directly works too, but
       will be overwritten next time the generator runs.
       ═════════════════════════════════════════════════════════════════════ -->
  <article class="case">

    <header class="case-hero">
      <div class="wrap">
        <!-- A back-link, styled as a breadcrumb. It carries an explicit
             min-height so it clears the 44px touch-target guideline — a
             13px-tall inline link is unusable on a phone. -->
        <p class="eyebrow" data-reveal>
          <a class="eyebrow__back" href="${up}index.html#work">
            <span aria-hidden="true">←</span> All work
          </a>
          <span class="eyebrow__rule" aria-hidden="true"></span>
          <span>${esc(p.category)}</span>
        </p>

        <h1 class="case-hero__title" data-split>${esc(p.title)}</h1>

        <p class="case-hero__summary" data-reveal data-reveal-delay="1">${esc(p.summary)}</p>

        <dl class="case-meta" data-reveal data-reveal-delay="2">
${meta.map(([k, v]) => `          <div class="kv">
            <dt class="kv__k">${esc(k)}</dt>
            <dd class="kv__v">${esc(v)}</dd>
          </div>`).join('\n')}
        </dl>
      </div>
    </header>

    <!-- Cover image: eager, because it is above the fold and it is the first
         thing a visitor looks for. -->
    <figure class="figure-full" style="padding-top:0">
      <img src="${up}assets/img/projects/${p.cover}"
           alt="${esc(p.coverAlt)}"
           width="1200" height="750" loading="eager" decoding="async">
    </figure>

    <section class="case-section">
      <div class="wrap prose">
        <h2 class="case-section__title" data-split>Overview</h2>
        <p>${esc(p.overview)}</p>
      </div>
    </section>

    <section class="case-section">
      <div class="wrap prose">
        <h2 class="case-section__title" data-split>The challenge</h2>
        <p>${esc(p.challenge)}</p>
      </div>
    </section>

${figures}

    <section class="case-section">
      <div class="wrap prose">
        <h2 class="case-section__title" data-split>Approach</h2>
        <p>${esc(p.approach)}</p>
      </div>
    </section>

    <section class="case-section">
      <div class="wrap">
        <h2 class="case-section__title" data-split>Built with</h2>
        <ul class="tech-list">
${p.tech.map(t => `          <li class="tag">${esc(t)}</li>`).join('\n')}
        </ul>
      </div>
    </section>

    <section class="case-section">
      <div class="wrap">
        <h2 class="case-section__title" data-split>What changed</h2>
        <div class="outcomes">
${p.outcomes.map(o => `          <div class="outcome">
            <p class="outcome__k">${esc(o.k)}</p>
            <p class="outcome__v">${esc(o.v)}</p>
            <p class="outcome__note">${esc(o.note)}</p>
          </div>`).join('\n')}
        </div>
        <p class="note prose" style="margin-top:2rem">${esc(p.outcomeNote)}</p>
      </div>
    </section>

    <!-- Next project. Wraps around to the first project after the last. -->
    <a class="case-next" href="${esc(next.slug)}.html" data-cursor-label="Next">
      <span class="case-next__kicker"><i aria-hidden="true"></i> Next project</span>
      <span class="case-next__title">${esc(next.title)}</span>
      <span class="case-next__cat">${esc(next.category)} · ${esc(next.year)}</span>
    </a>

  </article>
`;

  return page({
    title: `${p.title} — Rowan Vale`,
    description: p.summary,
    depth,
    body,
    canonical: `https://example.com/projects/${p.slug}.html`
  });
}

/* ═══ ABOUT ══════════════════════════════════════════════════════════════ */

const aboutBody = `
  <!-- ═══════════════════════════════════════════════════════════════════════
       ABOUT / STUDIO

       EDIT THIS SECTION — the biography, skills, experience and philosophy.
       Everything here is inline copy with no build step.

       ⚠ The name, role, email, location and social links are NOT here. They
       live in assets/js/site.config.js so they stay consistent across pages.
       ═════════════════════════════════════════════════════════════════════ -->

  <section class="page-head">
    <div class="wrap">
      <p class="eyebrow" data-reveal>
        <span class="eyebrow__idx">01</span>
        <span class="eyebrow__rule" aria-hidden="true"></span>
        <span>Studio</span>
      </p>
      <h1 class="page-head__title" data-split>Designing and<br>building, in the<br>same room</h1>
      <p class="page-head__lede" data-reveal data-reveal-delay="1">
        I am an independent designer and developer working with small teams on
        interfaces where the craft is visible and the constraints are real.
      </p>
      <p class="page-head__idx" aria-hidden="true">01 / 03</p>
    </div>
  </section>

  <!-- ── Biography ──────────────────────────────────────────────────────────
       EDIT: the lead paragraph and the body copy below. -->
  <section class="section" id="bio">
    <div class="wrap">
      <div class="split-2">
        <div>
          <p class="eyebrow" data-reveal>
            <span class="eyebrow__idx">01</span>
            <span class="eyebrow__rule" aria-hidden="true"></span>
            <span>Background</span>
          </p>
        </div>
        <div class="about-bio">
          <p class="about-bio__lead" data-reveal>
            I moved from engineering into design because I kept being the person who
            had to make the thing work after someone drew it — and the drawing was
            usually where it went wrong.
          </p>
          <div class="prose" data-reveal data-reveal-delay="1">
            <p>
              These days I do both, on one project at a time. That usually means
              designing an interface, building it properly, and then staying close
              enough to notice when the two halves stop agreeing.
            </p>
            <p>
              The work I want is the kind where the interaction detail is the
              point rather than a garnish — a scroll sequence that has to feel
              right, a design system that a team actually adopts, an application
              that stays quick on a five-year-old laptop.
            </p>
            <p>
              I work with small teams. That is a preference rather than a rule,
              but it is why I can usually tell you what is going to break before it
              does, and why I would rather do four projects properly than twelve
              quickly.
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ── Skills ─────────────────────────────────────────────────────────────
       EDIT: copy a <div class="skill"> block to add one.

       Each skill says what it is actually used for here. Deliberately no
       percentage bars — an unverifiable number helps nobody make a decision. -->
  <section class="section" id="skills">
    <div class="wrap">
      <header class="section-head">
        <p class="eyebrow" data-reveal>
          <span class="eyebrow__idx">02</span>
          <span class="eyebrow__rule" aria-hidden="true"></span>
          <span>Skills</span>
        </p>
        <h2 class="heading" data-split>What I work<br>with, and<br>what for</h2>
      </header>

      <div class="split-2">
        <div>
          <div class="skill-group">
            <p class="skill-group__title">Design</p>
            <div class="skill"><span class="skill__name">Interface design</span><span class="skill__use">Product screens designed for real content lengths, real error states and real small screens — not idealised empty states.</span></div>
            <div class="skill"><span class="skill__name">Design systems</span><span class="skill__use">Token architecture and component libraries built for incremental adoption rather than one high-risk migration.</span></div>
            <div class="skill"><span class="skill__name">Prototyping</span><span class="skill__use">Interactive prototypes, because a transition that feels wrong cannot be fixed in a static layout.</span></div>
            <div class="skill"><span class="skill__name">Art direction</span><span class="skill__use">Identity work, typography and the restraint to know when a page needs fewer elements rather than more.</span></div>
          </div>

          <div class="skill-group">
            <p class="skill-group__title">Engineering</p>
            <div class="skill"><span class="skill__name">React &amp; TypeScript</span><span class="skill__use">Production front ends with state modelled honestly, and types where they remove real ambiguity rather than restate JavaScript.</span></div>
            <div class="skill"><span class="skill__name">CSS architecture</span><span class="skill__use">Token systems, container queries, and layout that survives content nobody anticipated.</span></div>
            <div class="skill"><span class="skill__name">Canvas &amp; SVG</span><span class="skill__use">Generative fields, data visualisation and interactive illustration without a framework in the bundle.</span></div>
            <div class="skill"><span class="skill__name">Accessibility</span><span class="skill__use">Keyboard paths, focus management and reduced-motion support treated as requirements, not a later phase.</span></div>
          </div>
        </div>

        <div>
          <!-- EDIT: the tool list. Add or remove items freely; they wrap. -->
          <p class="skill-group__title">Tools &amp; technologies</p>
          <ul class="tools">
            <li>TypeScript</li>
            <li>React</li>
            <li>Vue</li>
            <li>Vite</li>
            <li>Node</li>
            <li>Figma</li>
            <li>Storybook</li>
            <li>CSS custom properties</li>
            <li>Canvas 2D</li>
            <li>SVG</li>
            <li>Playwright</li>
            <li>Linux &amp; Git</li>
          </ul>

          <div style="margin-top:3rem">
            <p class="skill-group__title">Currently</p>
            <ul class="prose">
              <li>Taking on two or three projects a quarter.</li>
              <li>Open to design-system work, particularly where adoption is the hard part.</li>
              <li>Writing up notes on incremental migration, which is the problem nobody budgets for.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ── Experience ─────────────────────────────────────────────────────────
       EDIT: copy a <li class="tl-item"> block to add a role.

       ⚠ DEMO CONTENT. These entries are fictional and written to show the
       format. Replace every one with your own history. -->
  <section class="section" id="experience">
    <div class="wrap">
      <header class="section-head">
        <p class="eyebrow" data-reveal>
          <span class="eyebrow__idx">03</span>
          <span class="eyebrow__rule" aria-hidden="true"></span>
          <span>Experience</span>
        </p>
        <h2 class="heading" data-split>Where the<br>practice came<br>from</h2>
      </header>

      <ul class="timeline">
        <li class="tl-item" data-reveal>
          <p class="tl-item__period">2022 — now</p>
          <div>
            <h3 class="tl-item__role">Independent designer &amp; developer</h3>
            <p class="tl-item__org">Self-employed</p>
            <p class="tl-item__desc">
              Design systems, product interfaces and creative front-end work for
              small teams. Mostly one project at a time, usually where design and
              engineering have drifted apart and somebody has to close the gap.
            </p>
          </div>
        </li>

        <li class="tl-item" data-reveal>
          <p class="tl-item__period">2019 — 2022</p>
          <div>
            <h3 class="tl-item__role">Senior front-end engineer</h3>
            <p class="tl-item__org">Product studio</p>
            <p class="tl-item__desc">
              Built and maintained the front end for a series of client products.
              Spent most of that time on the parts nobody demos: performance,
              accessibility, and the long tail of states a design file leaves out.
            </p>
          </div>
        </li>

        <li class="tl-item" data-reveal>
          <p class="tl-item__period">2017 — 2019</p>
          <div>
            <h3 class="tl-item__role">Interface designer</h3>
            <p class="tl-item__org">Design agency</p>
            <p class="tl-item__desc">
              Brand and digital work across a spread of sectors. Learned to ship
              under constraints, which is most of what design actually is.
            </p>
          </div>
        </li>
      </ul>
    </div>
  </section>

  <!-- ── Philosophy ─────────────────────────────────────────────────────────
       EDIT: copy a <li> block to add a principle. -->
  <section class="section" id="philosophy">
    <div class="wrap">
      <header class="section-head">
        <p class="eyebrow" data-reveal>
          <span class="eyebrow__idx">04</span>
          <span class="eyebrow__rule" aria-hidden="true"></span>
          <span>Philosophy</span>
        </p>
        <h2 class="heading" data-split>A few things<br>I hold to</h2>
      </header>

      <ol class="philosophy">
        <li data-reveal>
          <span class="philosophy__idx" aria-hidden="true">01</span>
          <div>
            <h3>Constraints are the brief.</h3>
            <p>
              A fixed width, a no-build environment and a real device in the hand
              produce better decisions than an open canvas. Ask what the limit is
              before asking what is possible.
            </p>
          </div>
        </li>
        <li data-reveal>
          <span class="philosophy__idx" aria-hidden="true">02</span>
          <div>
            <h3>Make the fast path the obvious path.</h3>
            <p>
              Whatever is fastest to do correctly is what people will actually do.
              Making the right thing easy beats reminding people about the wrong
              thing.
            </p>
          </div>
        </li>
        <li data-reveal>
          <span class="philosophy__idx" aria-hidden="true">03</span>
          <div>
            <h3>Accessibility is a dimension, not a gate.</h3>
            <p>
              It gets designed in or it does not exist. A separate accessibility
              phase produces a list of problems instead of an interface anyone can
              actually use.
            </p>
          </div>
        </li>
        <li data-reveal>
          <span class="philosophy__idx" aria-hidden="true">04</span>
          <div>
            <h3>The last ten percent is subtraction.</h3>
            <p>
              Good work almost always ends with removing something. If a page is
              still gaining elements at the end, it is not finished.
            </p>
          </div>
        </li>
      </ol>
    </div>
  </section>

  <section class="section cta-band">
    <div class="wrap">
      <p class="eyebrow eyebrow--center" data-reveal>
        <span class="eyebrow__idx">05</span>
        <span class="eyebrow__rule" aria-hidden="true"></span>
        <span>Next</span>
      </p>
      <h2 class="cta-band__heading" data-split>Want to work<br>together?</h2>
      <p data-reveal data-reveal-delay="1">
        <a class="cta-band__email" href="mailto:hello@rowanvale.example" data-site="email-link">hello@rowanvale.example</a>
      </p>
      <p class="cta-band__note" data-reveal data-reveal-delay="2">
        The fastest way to start is a short note about what you are building and
        where it is stuck.
      </p>
      <div class="btn-actions" style="justify-content:center" data-reveal data-reveal-delay="3">
        <a class="btn btn--solid" href="contact.html" data-cursor-label="Open">Get in touch</a>
        <a class="btn btn--ghost" href="index.html#work" data-cursor-label="See">See the work</a>
      </div>
    </div>
  </section>
`;

/* ═══ CONTACT ════════════════════════════════════════════════════════════
   STRUCTURE, AND WHY IT IS THIS WAY

   The previous version had a summary card on the left, a heading, a list of
   direct routes under it, and the form on the right. Four competing ideas,
   none of them obviously primary — the visitor had to work out that "Send a
   brief" was the thing they were meant to do.

   The hierarchy now runs one direction, top to bottom:

     1. The ask. What this page is for, in one line.
     2. The form. The obvious action, immediately below it, full width on
        mobile and the larger column on desktop.
     3. Direct email. The alternative for people who would rather not use a
        form — one row, not a card of facts.
     4. Elsewhere. Social, as plain links.

   What was removed and why:
     · the availability card — three facts (location, timezone, reply time) that
       mostly restate what the copy already implies. It was a summary of the
       page rather than information on it.
     · per-network blurbs under each social link — they added four sentences of
       filler and pushed the actual links below the fold on a phone.

   What was kept: the availability badge. It is one line, it answers the
   question a visitor actually has ("will anyone pick this up?"), and it
   already lives in site.config.js.
   ═════════════════════════════════════════════════════════════════════════ */

const contactBody = `
  <section class="page-head">
    <div class="wrap">
      <p class="eyebrow" data-reveal>
        <span class="eyebrow__idx">02</span>
        <span class="eyebrow__rule" aria-hidden="true"></span>
        <span>Contact</span>
      </p>
      <h1 class="page-head__title" data-split>Tell me what<br>you are<br>building</h1>
      <p class="page-head__lede" data-reveal data-reveal-delay="1">
        A short note about the project and where it is stuck is enough to start.
        I read everything and reply within a couple of days.
      </p>
      <p class="page-head__idx" aria-hidden="true">02 / 03</p>
    </div>
  </section>

  <section class="section" id="get-in-touch">
    <div class="wrap">

      <div class="contact-grid">

        <!-- ── THE FORM. First thing after the heading, and the larger column.
             EDIT: field labels, the select options and the placeholders.

             This form has NO BACKEND. On submit it validates, then hands a
             pre-filled message to the visitor's mail client via mailto:.

             That is deliberate — the template works on any static host with no
             server and no third-party service, and nothing a visitor types ever
             reaches a service they did not choose to trust.

             To use a real form handler, see docs/INSTALLATION.md. -->
        <div class="contact-primary">
          <div class="availability" data-reveal>
            <span class="status" data-site="availability">
              <i class="status__dot" aria-hidden="true"></i>
              <span data-availability-label>Available for select projects</span>
            </span>
          </div>

          <h2 class="contact-form__title" data-reveal>Send a brief</h2>

          <form class="form" data-form novalidate>
            <div class="form__row" data-reveal>
              <div class="field-group">
                <label for="f-name">Your name <span class="req" aria-hidden="true">*</span></label>
                <input type="text" id="f-name" name="name" required autocomplete="name"
                       data-error-required="Please tell me your name." placeholder="Alex Moreau">
                <p class="field-error" hidden></p>
              </div>
              <div class="field-group">
                <label for="f-email">Email <span class="req" aria-hidden="true">*</span></label>
                <input type="email" id="f-email" name="email" required autocomplete="email"
                       data-error-required="Please add an email address so I can reply."
                       placeholder="alex@company.com">
                <p class="field-error" hidden></p>
              </div>
            </div>

            <div class="field-group" data-reveal>
              <label for="f-kind">What is this about?</label>
              <select id="f-kind" name="kind">
                <option>New project enquiry</option>
                <option>Design system work</option>
                <option>Creative development</option>
                <option>Audit or review</option>
                <option>Something else</option>
              </select>
            </div>

            <div class="field-group" data-reveal data-reveal-delay="1">
              <label for="f-message">Project detail <span class="req" aria-hidden="true">*</span></label>
              <textarea id="f-message" name="message" rows="6" required
                        data-error-required="A sentence or two is plenty."
                        placeholder="What are you building, who is it for, and where is it stuck?"></textarea>
              <p class="field-hint">Rough is fine. An honest description of the problem is more useful than a polished brief.</p>
              <p class="field-error" hidden></p>
            </div>

            <div data-reveal data-reveal-delay="2">
              <button class="btn btn--solid" type="submit" data-cursor-label="Send">Open in mail app</button>
              <p class="field-hint" style="margin-top:12px">
                Opens your email client with the message pre-filled. Nothing is
                sent from this page and nothing is stored.
              </p>
            </div>
          </form>

          <!-- Shown after a valid submit. Focus moves here so the change of
               state is announced, and the mailto: link lives here as a fallback
               for when the browser blocks the redirect. -->
          <div class="form-success" data-form-success tabindex="-1" role="status" hidden>
            <p><b>Your email client should be opening.</b></p>
            <p style="margin-top:8px">
              If nothing happened, the browser may have blocked the redirect.
              You can also
              <a href="mailto:hello@rowanvale.example" style="text-decoration:underline">write directly</a>.
            </p>
          </div>
        </div>

        <!-- ── SECONDARY. The alternatives, once the main action is answered. -->
        <div class="contact-secondary">

          <h2 class="contact-block__title" data-reveal>Rather not use a form?</h2>

          <!-- EDIT: the email comes from site.config.js — do not edit it here. -->
          <ul class="routes routes--single" data-reveal data-reveal-delay="1">
            <li class="route">
              <a href="mailto:hello@rowanvale.example" data-site="email-link" data-cursor-label="Write">
                <span class="route__num" aria-hidden="true">01</span>
                <span class="route__name">Email</span>
                <span class="route__handle">hello@rowanvale.example</span>
                <span class="route__desc">For anything you would rather write out properly — a specification, a half-formed idea, a long brief.</span>
                <span class="route__arrow" aria-hidden="true">→</span>
              </a>
            </li>
          </ul>

          <h2 class="contact-block__title" data-reveal data-reveal-delay="2">Elsewhere</h2>

          <!-- Rendered from the social array in site.config.js. Setting an
               entry's url to null removes it from here and the footer. -->
          <ul class="routes routes--single" data-reveal data-reveal-delay="3" data-site="social-list">
            <!-- Rendered by content.js -->
          </ul>
        </div>
      </div>
    </div>
  </section>
`;

/* ═══ 404 ════════════════════════════════════════════════════════════════ */

const notFoundBody = `
  <section class="wrap">
    <div class="notfound">
      <p class="notfound__code" aria-hidden="true">404</p>
      <h1 class="notfound__title" data-split>That page is<br>not here</h1>
      <p class="notfound__note">
        The link may be out of date, or the page may have moved. The work is
        still where you left it.
      </p>
      <div class="notfound__actions">
        <a class="btn btn--solid" href="index.html" data-cursor-label="Home">Back to home</a>
        <a class="btn btn--ghost" href="index.html#work" data-cursor-label="See">See the work</a>
      </div>
    </div>
  </section>
`;

/* ═══ WRITE ═════════════════════════════════════════════════════════════ */

function write(relPath, content) {
  const full = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
  const kb = (Buffer.byteLength(content) / 1024).toFixed(1);
  console.log(`  ${relPath.padEnd(30)} ${kb.padStart(7)} KB`);
}

console.log('\nGenerating pages…\n');

const skipped = [];

write('about.html', page({
  title: 'Studio — Rowan Vale',
  description: 'Rowan Vale is an independent designer and developer working with small teams on interfaces where the craft is visible and the constraints are real.',
  depth: 0,
  body: aboutBody,
  canonical: 'https://example.com/about.html'
}));

write('contact.html', page({
  title: 'Contact — Rowan Vale',
  description: 'Start a project with Rowan Vale. Tell me what you are building and where it is stuck.',
  depth: 0,
  body: contactBody,
  canonical: 'https://example.com/contact.html'
}));

write('404.html', page({
  title: 'Page not found — Rowan Vale',
  description: 'That page could not be found.',
  depth: 0,
  body: notFoundBody,
  canonical: 'https://example.com/404.html'
}));

projects.forEach((p, i) => {
  /* Only projects with a case study get a page. The rest are shown on the
     Work grid without a destination — see the note in project-data.js. */
  if (p.caseStudy === false) {
    skipped.push(p.slug);
    return;
  }
  write(`projects/${p.slug}.html`, caseStudy(p, i));
});

console.log(`\n${projects.length + 3 - skipped.length} pages written.`);
if (skipped.length) {
  console.log(`${skipped.length} project(s) shown on the Work grid without a page: ${skipped.join(', ')}`);
}
console.log('');