/* ══════════════════════════════════════════════════════════════════════════
   NOCTURNE — content.js
   ─────────────────────────────────────────────────────────────────────────
   Binds the values in site.config.js to the markup.

   HOW THE TEMPLATE HANDLES CONTENT
   ────────────────────────────────
   Two systems, deliberately:

   1. SHARED IDENTITY  (this file)
      The name, role, email, social links and navigation appear on multiple
      pages. They live once in site.config.js and are written into every
      matching element here. Change the email once and every page follows.

   2. PAGE-SPECIFIC CONTENT  (the HTML itself)
      Headings, paragraphs, project entries and bios live in the markup next
      to the content they control, each block preceded by a comment banner
      naming what to edit. You edit a heading while reading the page.

   WHY THIS SPLIT
   Every element this file writes into carries a `data-site="key"` attribute,
   so you can see exactly which values are centralised and which are inline.
   Searching the HTML for `data-site` lists every shared value on that page.

   Nothing here is required. Delete this file and the fallback text already in
   the HTML takes over — the site keeps working.
   ══════════════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  var C = window.SITE_CONFIG;
  if (!C) return;   /* no config → the HTML fallbacks stand */

  var $  = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };

  var doc = document;

  /* ── Plain text fields ────────────────────────────────────────────────────
     Each key maps to a string. Set a value to null to blank that field
     everywhere it appears — handy for removing the location line without
     editing three pages. */
  var TEXT = {
    'name':      C.name,
    'name-short': C.shortName,
    'initials':  C.initials,
    'role':      C.role,
    'role-short': C.roleShort,
    'email':     C.email,
    'location':  C.location,
    'timezone':  C.timezone,
    'footer-note': C.footerNote,
    'copyright': C.copyright
  };

  Object.keys(TEXT).forEach(function (key) {
    $$('[data-site="' + key + '"]').forEach(function (el) {
      var value = TEXT[key];
      if (value == null || value === '') { el.hidden = true; return; }
      el.textContent = value;
    });
  });

  /* The Studio band teaser. Rendered from config so the sentence describing
     the About page can be changed without touching the Home markup. The
     fallback copy stays in the HTML for the no-JS case. */
  if (C.studioTeaser) {
    $$('[data-site="studio-teaser"]').forEach(function (el) {
      el.textContent = C.studioTeaser;
    });
  }

  /* ── The email link ─────────────────────────────────────────────────────
     Built as a real mailto: so it is a working link, keyboard reachable and
     announced properly. Never a bare address wrapped in a fake anchor. */
  if (C.email) {
    $$('[data-site="email-link"]').forEach(function (el) {
      el.href = 'mailto:' + C.email;
      if (!el.textContent.trim()) el.textContent = C.email;
    });
  }

  /* ── Availability ─────────────────────────────────────────────────────
     Remove the whole block from your HTML, or set availability to null in
     site.config.js, to hide it. Both work. */
  if (C.availability === null) {
    $$('[data-site="availability"]').forEach(function (el) { el.hidden = true; });
  } else if (C.availability) {
    $$('[data-site="availability"]').forEach(function (el) {
      el.hidden = false;
      var dot = $('.status__dot', el);
      var label = $('[data-availability-label]', el);
      if (label) label.textContent = C.availability.label;
      if (dot) {
        /* Closed work gets a muted, non-pulsing dot so the badge never
           over-promises. */
        if (C.availability.open === false) {
          dot.style.background = 'var(--ink-4)';
          dot.style.boxShadow = 'none';
        }
      }
    });
  }

  /* ── Social links ─────────────────────────────────────────────────────────
       Rendered from config into any container carrying
       data-site="social-list". Set an entry's url to null in site.config.js and
       it is skipped everywhere.

       `variant` picks between the full row layout used on the contact page and a
       compact inline list used in the footer. The two are genuinely different
       markup, not the same markup with different CSS — the footer has four links
       in a narrow column and needs four lines, not four four-line rows. */
    var socials = (C.social || []).filter(function (s) { return s && s.url && s.handle; });

    var BLURB = {
      github:   'Source for anything worth reading closely.',
      linkedin: 'Professional history and references.',
      dribbble: 'Visual studies and type experiments.',
      bluesky:  'Short-form notes on design and the web.'
    };

    $$('[data-site="social-list"]').forEach(function (list) {
      var variant = list.getAttribute('data-social-variant') || 'rows';

      /* Stacked/rows variant: the full row layout, matching the hand-written
         email route so the two read as one list. */
      if (variant === 'rows' || variant === 'stacked') {
        list.textContent = '';
        socials.forEach(function (s, i) {
          var li = doc.createElement('li');
          li.className = 'route';

          var link = document.createElement('a');
          link.href = s.url;
          link.rel = 'me noopener noreferrer';
          link.target = '_blank';
          /* Opening a new tab without saying so is disorienting; the label states
             where it goes and that it opens separately. */
          link.setAttribute('aria-label', s.label + ' — ' + s.handle + ' (opens in a new tab)');
          if (s.cursor) link.setAttribute('data-cursor-label', s.cursor);

          var num = document.createElement('span');
          num.className = 'route__num';
          num.setAttribute('aria-hidden', 'true');
          num.textContent = String(i + 2).padStart(2, '0');   /* 01 is email */

          var name = document.createElement('span');
          name.className = 'route__name';
          name.textContent = s.label;

          var handle = document.createElement('span');
          handle.className = 'route__handle';
          handle.textContent = s.handle;

          var desc = document.createElement('span');
          desc.className = 'route__desc';
          desc.textContent = BLURB[s.key] || '';

          var arrow = document.createElement('span');
          arrow.className = 'route__arrow';
          arrow.setAttribute('aria-hidden', 'true');
          arrow.textContent = '→';

          [num, name, handle, desc, arrow].forEach(function (el) { link.appendChild(el); });

          li.appendChild(link);
          list.appendChild(li);
        });
        return;
      }

      /* Inline variant, for the footer. */
      list.textContent = '';
      socials.forEach(function (s) {
        var li = doc.createElement('li');
        var link = document.createElement('a');
        link.href = s.url;
        link.rel = 'me noopener noreferrer';
        link.target = '_blank';
        link.textContent = s.label;
        link.setAttribute('aria-label', s.label + ' — ' + s.handle + ' (opens in a new tab)');
        li.appendChild(link);
        list.appendChild(li);
      });
    });

  /* ── Navigation ────────────────────────────────────────────────────────────
     Rendered into the desktop rail, the mobile index sheet and the footer.
     Built from config so adding a page means editing one array, not three
     separate nav blocks on four separate pages.

     FOUR STATES, DELIBERATELY KEPT APART
     ─────────────────────────────────────
     1. aria-current="page"     — you are ON that standalone page.
        Only ever set for an entry whose href has no anchor, and only on the
        page it points at.

     2. aria-current="true"     — that Home SECTION is the one in view.
        Only ever set for an entry whose href carries an anchor, and only
        while on index.html. Exactly one at a time; main.js owns it.

     3. Hover / :focus-visible — pointer or keyboard intent. Purely visual,
        never written to the DOM by any script.

     4. Nothing                 — the rest of the time.

     Conflating 1 and 2 was the original bug: because both used the same
     attribute value and the footer shared markup with the rail, scrolling to
     the bottom of the page marked the first Home section "current" in the
     footer too. Keeping them on separate values, and only ever writing
     `aria-current="page"` from here, is what prevents a repeat.

     hrefs must also stay RELATIVE to the page they are rendered on. A case
     study in projects/ needs ../index.html#work, not index.html#work — the
     depth is derived from location.pathname, exactly as the static markup
     does. */

  var nav = C.nav || [];

  /* How many levels deep is the current page? */
  var depth = (function () {
    var script = document.currentScript || document.querySelector('script[src$="assets/js/content.js"]');
    try {
      if (script && script.src) {
        var rootPath = new URL(script.src, location.href).pathname.replace(/assets\/js\/content\.js$/, '');
        var pageDir = location.pathname.replace(/[^/]*$/, '');
        if (pageDir.indexOf(rootPath) === 0) {
          return pageDir.slice(rootPath.length).split('/').filter(Boolean).length;
        }
      }
    } catch (err) {
      /* Fall through to the root-relative estimate below. */
    }
    var path = location.pathname.split('/').pop() || 'index.html';
    return path.indexOf('index.html') === 0 ? 0 : (location.pathname.split('/').length - 2);
  })();
  var up = '';
  if (!document.querySelector('base[href]')) {
    for (var d = 0; d < depth; d++) up += '../';
  }

  var ON_HOME = (function () {
    var path = location.pathname.split('/').pop() || 'index.html';
    return path === 'index.html' || path === '' || location.pathname === '/';
  })();

  var ON_PROJECT = /\/projects\/[^/]+\.html$/.test(location.pathname) &&
                   !!document.querySelector('.case-hero');

  /* Split an href into its page part and its anchor part. */
  function splitHref(href) {
    var hashAt = href.indexOf('#');
    return {
      page: hashAt === -1 ? href : href.slice(0, hashAt),
      anchor: hashAt === -1 ? '' : href.slice(hashAt + 1)
    };
  }

  function currentFile() {
    return location.pathname.split('/').pop() || 'index.html';
  }

  /* Are we on the page this entry points at? Handles the root directory
     serving index.html as well as the file itself. */
  function isOnThisPage(entry) {
    var parts = splitHref(entry.href);
    if (!parts.page) return false;
    var target = parts.page.split('/').pop();
    if (target === 'index.html') return ON_HOME;
    return target === currentFile();
  }

  /* A Home section: an href with an anchor into index.html.
     These are the ONLY entries main.js ever marks as the in-view section. */
  function isHomeSection(entry) {
    var parts = splitHref(entry.href);
    if (!parts.anchor) return false;
    var page = parts.page.split('/').pop();
    return page === 'index.html';
  }

  function makeLink(entry, opts) {
    var a = document.createElement('a');
    a.href = up + entry.href;

    /* State 1 only — and only for a real page, never for a Home section.
       This single line is what stops the footer inheriting scroll state. */
    if (!isHomeSection(entry) && isOnThisPage(entry)) {
      a.setAttribute('aria-current', 'page');
    }
    if (ON_PROJECT && isHomeSection(entry) && splitHref(entry.href).anchor === 'work') {
      a.setAttribute('aria-current', 'true');
    }
    if (opts && opts.cursorLabel) a.setAttribute('data-cursor-label', opts.cursorLabel);
    if (opts && opts.indexLink) a.setAttribute('data-index-link', '');
    return a;
  }

  /* ── Desktop rail ──────────────────────────────────────────────────────
     Section entries get data-rail-link so main.js can track them by
     visibility. Page entries do not: a page cannot be "the section in view". */
  $$('[data-site="nav-rail"]').forEach(function (ul) {
    ul.textContent = '';
    nav.forEach(function (entry) {
      var li = doc.createElement('li');
      var a = makeLink(entry, {});

      if (isHomeSection(entry)) {
        a.setAttribute('data-rail-link', splitHref(entry.href).anchor);
      }

      var tick = doc.createElement('i');
      tick.className = 'rail__tick';
      tick.setAttribute('aria-hidden', 'true');

      var label = doc.createElement('span');
      label.className = 'rail__label';
      /* The tick is decorative; the label carries the accessible name. */
      label.textContent = entry.short || entry.label;

      a.appendChild(tick);
      a.appendChild(label);
      li.appendChild(a);
      ul.appendChild(li);
    });
  });

  /* ── Mobile index sheet ──────────────────────────────────────────────── */
  $$('[data-site="nav-sheet"]').forEach(function (ul) {
    ul.textContent = '';
    nav.forEach(function (entry, i) {
      var li = doc.createElement('li');
      var a = makeLink(entry, {
        indexLink: true,
        cursorLabel: String(i + 1).padStart(2, '0')
      });

      var num = doc.createElement('span');
      num.className = 'index-sheet__num';
      num.setAttribute('aria-hidden', 'true');
      num.textContent = String(i + 1).padStart(2, '0');

      var name = doc.createElement('span');
      name.className = 'index-sheet__name';
      name.textContent = entry.label;

      a.appendChild(num);
      a.appendChild(name);
      li.appendChild(a);
      ul.appendChild(li);
    });
  });

  /* ── Footer ────────────────────────────────────────────────────────────
     The footer is a plain list of links. No aria-current is written here at
     all: the footer's job is to offer a way out of the page, and marking a
     link current while the reader is already at the bottom of the page is
     both redundant and, as the original bug showed, actively misleading.

     main.js may add aria-current="true" to the ONE Home section currently in
     view — but only in the rail and the sheet, never in the footer. */
  $$('[data-site="nav-footer"]').forEach(function (ul) {
    ul.textContent = '';
    nav.forEach(function (entry) {
      var li = doc.createElement('li');
      var a = doc.createElement('a');
      a.href = up + entry.href;

      /* Only a standalone page can be "the page you are on". */
      if (!isHomeSection(entry) && isOnThisPage(entry)) {
        a.setAttribute('aria-current', 'page');
      }
      a.textContent = entry.label;
      li.appendChild(a);
      ul.appendChild(li);
    });
  });

  /* ── Demo-content notice ─────────────────────────────────────────────────
     Shown in the footer until the buyer replaces the fictional content.
     Setting showDemoNotice to false in site.config.js removes it. */
  if (C.showDemoNotice === false) {
    $$('[data-demo-notice]').forEach(function (el) { el.hidden = true; });
  }

  /* ── Accent theme from ?accent=cobalt ────────────────────────────────────
     Lets you preview all five bundled palettes from the documentation without
     editing any file. The attribute drives the whole theme, CSS and canvas
     alike. */
  try {
    var params = new URLSearchParams(location.search);
    var requested = params.get('accent');
    if (requested && /^[a-z]+$/.test(requested) && requested !== 'amber') {
      doc.documentElement.setAttribute('data-accent', requested);
    }
  } catch (err) {
    /* URLSearchParams unsupported — the default theme simply stands. */
  }

})();