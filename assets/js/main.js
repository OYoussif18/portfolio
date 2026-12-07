/* ══════════════════════════════════════════════════════════════════════════
   NOCTURNE — main.js
   ─────────────────────────────────────────────────────────────────────────
   Behaviour. Vanilla, no dependencies, no build step.

   Every module is independent and self-guarding: if its markup is missing it
   returns immediately. Delete a module and nothing breaks. Delete the whole
   file and the site still reads and works — every visual effect here is an
   enhancement, never a requirement.

   Modules
     0  · Utilities & shared rAF ticker
     1  · Custom cursor
     2  · Text splitting
     3  · Reveal on scroll
     4  · Interactive field (canvas lattice)
     5  · Rail: scroll depth + current section
     6  · Mobile index sheet
     7  · Approach steps + spine fill
     8  · Magnetic buttons
     9  · Contact form (mailto handoff)
     10 · Smooth in-page navigation, year, back-to-top

   Reduced motion is honoured throughout: the field is never built, magnetic
   buttons do not attach, and scroll-linked effects are skipped.
   ══════════════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  /* ═══ 0 · UTILITIES ═════════════════════════════════════════════════════ */

  var $  = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };

  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp  = function (a, b, t) { return a + (b - a) * t; };

  /* Read once. Listeners registered through these are cheap to add and easy
     to reason about when reduced motion or a touch pointer changes the answer
     mid-session (a user can flip the OS setting without reloading). */
  var mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  var mqFine   = matchMedia('(hover: hover) and (pointer: fine)');

  var reduced = function () { return mqReduce.matches; };
  var fine    = function () { return mqFine.matches; };
  var supportsScrollBehavior = 'scrollBehavior' in document.documentElement.style;

  /* Tokens read from the stylesheet, so the canvas can never drift out of sync
     with the CSS. A buyer who changes --accent in theme.css sees the field
     follow automatically. */
  var CSS = getComputedStyle(document.documentElement);
  var ACCENT = (CSS.getPropertyValue('--accent') || '#ffae2e').trim();

  /* Hex → rgb triple, for building rgba() strings the canvas understands.
     Falls back to the default accent if a buyer types something unusual. */
  var accentRgb = (function () {
    var h = ACCENT.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (!/^[0-9a-f]{6}$/i.test(h)) return [255, 174, 46];
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  })();

  /* ── Shared rAF ticker ───────────────────────────────────────────────────
     One requestAnimationFrame loop drives every animated module. Subscribers
     stop the loop automatically when the last one unsubscribes, so a page
     with no canvas work costs nothing. */
  var Ticker = (function () {
    var subs = [];
    var running = false;
    var paused = false;
    var raf = 0;
    var last = 0;

    function frame(t) {
      /* Resuming after a pause must not hand subscribers a huge dt, which
         would teleport the cursor and make the field jump. Re-baseline the
         clock on the first frame after a resume instead. */
      if (last === 0) last = t;
      var dt = Math.min((t - last) / 1000, 0.05) || 0.016;
      last = t;

      for (var i = 0; i < subs.length; i++) subs[i](dt, t);

      if (subs.length && !paused) {
        raf = requestAnimationFrame(frame);
      } else {
        running = false;
      }
    }

    function start() {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(frame);
    }

    return {
      add: function (fn) {
        if (subs.indexOf(fn) === -1) subs.push(fn);
        start();
      },
      remove: function (fn) {
        var i = subs.indexOf(fn);
        if (i > -1) subs.splice(i, 1);
      },
      /* Suspend the loop without discarding subscribers, so returning to the
         tab does not require every module to re-register. */
      pause: function () {
        if (paused) return;
        paused = true;
        cancelAnimationFrame(raf);
        running = false;
      },
      resume: function () {
        if (!paused) return;
        paused = false;
        start();
      }
    };
  })();

  /* Pause the shared loop when the tab is hidden. A background rAF loop keeps
     requesting frames the browser throttles to a crawl — battery for nothing.
     Subscribers are preserved, so returning to the tab resumes cleanly. */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) Ticker.pause();
    else Ticker.resume();
  });

  /* Reveal-on-scroll observer, created once and shared. `unobserve` after
     firing means each element is only ever animated once. */
  var revealIO = ('IntersectionObserver' in window)
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          if (el._chars) {
            el._chars.forEach(function (c) { c.classList.add('is-in'); });
          } else {
            el.classList.add('is-in');
          }
          revealIO.unobserve(el);
        });
      }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 })
    : null;


  /* ═══ 1 · CUSTOM CURSOR ═════════════════════════════════════════════════
     A ring that lags the pointer and a dot that tracks it precisely. The
     two-speed difference is what makes it feel like an instrument.

     Returns a no-op object when there is no fine pointer or no cursor markup,
     so calling code never needs to branch.
     ═══════════════════════════════════════════════════════════════════════ */

  var Pointer = (function () {
    var el = $('[data-cursor]');
    var noop = {
      x: 0, y: 0, active: false,
      setLabel: function () {}, set: function () {}
    };
    if (!el || !fine()) return noop;

    var ring  = $('.cursor__ring', el);
    var dot   = $('.cursor__dot', el);
    var label = $('text', el);

    var target = { x: innerWidth / 2, y: innerHeight / 2 };
    var pos    = { x: target.x, y: target.y };
    var state = { cur: 'idle', label: '' };

    /* How fast the ring chases the dot. Exponent form: the value is the
       remaining gap per second, so 0.0004 leaves 0.04% of the distance each
       second — a visible but unhurried lag. */
    var FOLLOW = 0.0004;

    addEventListener('pointermove', function (e) {
      target.x = e.clientX;
      target.y = e.clientY;
      if (!el.dataset.on) { el.dataset.on = '1'; setState('link' === state.cur ? 'link' : 'idle'); }
    }, { passive: true });

    addEventListener('pointerdown', function () { el.dataset.down = '1'; }, { passive: true });
    addEventListener('pointerup',   function () { delete el.dataset.down; }, { passive: true });

    document.addEventListener('pointerleave', function () { setState('hide'); });
    document.addEventListener('pointerenter', function () {
      if (el.dataset.on && state.cur === 'hide') setState('idle');
    });

    function setState(next) {
      if (next === state.cur) return;
      state.cur = next;
      if (next === 'idle') delete el.dataset.state;
      else el.dataset.state = next;
      if (label) {
        label.textContent =
          (next === 'view' || next === 'link') && state.label ? state.label : '';
      }
    }

    Ticker.add(function (dt) {
      pos.x = lerp(pos.x, target.x, 1 - Math.pow(FOLLOW, dt));
      pos.y = lerp(pos.y, target.y, 1 - Math.pow(FOLLOW, dt));
      el.style.transform = 'translate3d(' + pos.x + 'px,' + pos.y + 'px,0)';

      /* The ring sits at the interpolated point; the dot is drawn on the true
         pointer position so it stays precise when the ring is still catching up. */
      ring.style.transform = 'translate(-50%,-50%)';
      ring.style.marginLeft = (target.x - pos.x) + 'px';
      ring.style.marginTop  = (target.y - pos.y) + 'px';
      if (dot) dot.style.transform = 'translate(-50%,-50%)';
    });

    return {
      get x() { return target.x; },
      get y() { return target.y; },
      get active() { return !!el.dataset.on; },
      setLabel: function (t) { state.label = t || ''; },
      set: setState
    };
  })();

  /* Cursor states via one delegated listener — no per-element binding, so
     dynamically filtered cards keep working without re-binding.

     Field types get their own states. A text input must NOT be treated like a
     link: the native caret stays visible there (see the `cursor` rule in
     main.css) and the reticle tightens to a small marker rather than
     expanding, because a large disc over a caret obscures exactly what the
     user is aiming at. */

  (function () {
    if (!fine()) return;
    document.documentElement.classList.add('has-cursor');

    var CLICKABLE = 'a, button, [role="button"], summary, label';
    var VIEWED = '[data-cursor-label]';
    var TEXTFIELD = 'input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]), textarea';
    var CHOICE = 'select, input[type="checkbox"], input[type="radio"]';

    document.addEventListener('pointerover', function (e) {
      if (!e.target || !e.target.closest) return;

      /* Field states are checked BEFORE the generic clickable test, because a
         <label for> around a text input matches CLICKABLE and would otherwise
         win. */
      if (e.target.closest(TEXTFIELD)) { Pointer.set('text'); return; }
      if (e.target.closest(CHOICE)) { Pointer.set('select'); return; }

      var viewed = e.target.closest(VIEWED);
      if (viewed) {
        Pointer.setLabel(viewed.getAttribute('data-cursor-label'));
        Pointer.set('view');
        return;
      }
      Pointer.set(e.target.closest(CLICKABLE) ? 'link' : 'idle');
    }, { passive: true });

    /* While typing, the caret is the only thing that matters — the reticle
       would sit on top of it. Suppress it entirely for the duration. */
    document.addEventListener('focusin', function (e) {
      if (e.target && e.target.closest && e.target.closest(TEXTFIELD)) Pointer.set('hide');
    }, { passive: true });

    document.addEventListener('focusout', function () {
      if (Pointer.active) Pointer.set('idle');
    }, { passive: true });
  })();


  /* ═══ 2 · TEXT SPLITTING ════════════════════════════════════════════════
     Wraps each character of a heading in a span so they can be staggered in.

     Characters are grouped into WORD wrappers. Without them the browser is
     free to break the line between any two adjacent character spans, so a
     long heading breaks mid-word ("specifi / c"). An inline-block word
     wrapper with white-space:nowrap makes each word unbreakable while still
     allowing breaks between words — which is where a line should break.

     The accessible name is captured BEFORE the text is shredded and written
     back as aria-label — otherwise the heading would be announced as a stream
     of unlabelled single characters, which is unusable with a screen reader.

     <br> is preserved rather than collapsed, so a deliberate line break in the
     markup survives the split.
     ═══════════════════════════════════════════════════════════════════════ */

  function splitText(el) {
    /* Capture the real text first, reading <br> as a space. */
    var probe = el.cloneNode(true);
    $$('br', probe).forEach(function (br) { br.replaceWith(' '); });
    var accessible = probe.textContent.replace(/\s+/g, ' ').trim();
    el.setAttribute('aria-label', accessible);

    var frag = document.createDocumentFragment();
    var i = 0;
    var word = null;      /* the current word wrapper, or null between words */
    var wordIndex = 0;    /* 0 for the first word, then increments */

    /* Word boundaries are carried by a MARGIN on the word wrapper rather than
       by a text node between them.

       A plain space character does not work here: the wrappers are
       inline-block, and CSS ignores a whitespace-only text node sitting between
       two inline-block boxes — it collapses to zero width. The result is
       "RowanVale" and "eachsolving", with no error to indicate why.

       An em-based margin is also more robust than a space anyway: it survives
       CSS white-space collapsing, justifies correctly, and never produces a
       break opportunity at an illegal point. */
    function openWord() {
      if (frag.childNodes.length > 0) wordIndex++;
      word = document.createElement('span');
      word.className = 'wd';
      /* A trailing space on the last word would offset the block from the
         margin, so the gap goes on the LEFT of every word after the first. */
      word.style.marginLeft = wordIndex > 0 ? '0.26em' : '';
      frag.appendChild(word);
    }
    function closeWord() { word = null; }

    function addChar(ch) {
      if (!word) openWord();
      var s = document.createElement('span');
      s.className = 'ch';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = ch;
      s.style.setProperty('--i', i++);
      word.appendChild(s);
    }

    /* A <br> is a word separator and already supplies the visual break, so it
       closes the current word WITHOUT adding a margin — the next word starts
       a fresh line, and a left margin there would indent it. */
    function addBreak() {
      closeWord();
      var br = document.createElement('br');
      br.setAttribute('aria-hidden', 'true');
      frag.appendChild(br);
      /* The counter is reset so the first word on the next line is not
         indented by the margin rule. */
      wordIndex = -1;
      i++;   /* keep the stagger continuous across the break */
    }

    (function walk(node) {
      Array.prototype.forEach.call(node.childNodes, function (n) {
        if (n.nodeType === Node.TEXT_NODE) {
          /* Collapse a run of whitespace — including the newline-plus-indent
             between two source lines — to a single word boundary. */
          var parts = n.textContent.split(/\s+/).filter(function (t) { return t !== ''; });
          parts.forEach(function (part) {
            closeWord();          /* a new word starts here */
            for (var k = 0; k < part.length; k++) addChar(part[k]);
          });
        } else if (n.nodeName === 'BR') {
          addBreak();
        } else if (n.nodeType === Node.ELEMENT_NODE) {
          walk(n);
        }
      });
    })(el);

    el.textContent = '';
    el.appendChild(frag);

    /* The wordmark gets a caret. It needs an explicit background because the
       wordmark clips its text colour for the gradient. */
    if (el.hasAttribute('data-caret')) {
      var caret = document.createElement('span');
      caret.className = 'caret';
      caret.setAttribute('aria-hidden', 'true');
      el.appendChild(caret);
    }

    return $$('.ch', el);
  }

  $$('[data-split]').forEach(function (el) {
    el._chars = splitText(el);
  });


  /* ═══ 3 · REVEAL ON SCROLL ═══════════════════════════════════════════════ */

  (function () {
    var targets = $$('[data-reveal], [data-split]');
    if (!targets.length) return;

    /* Without IntersectionObserver, show everything immediately. */
    if (!revealIO) {
      targets.forEach(function (el) {
        if (el._chars) el._chars.forEach(function (c) { c.classList.add('is-in'); });
        else el.classList.add('is-in');
      });
      return;
    }

    targets.forEach(function (el) {
      /* Anything already within the opening viewport is shown at once, so a
         deep link or a reload mid-page never shows a blank region. */
      var rect = el.getBoundingClientRect();
      if (rect.top < innerHeight * 0.92 && rect.bottom > 0) {
        if (el._chars) el._chars.forEach(function (c) { c.classList.add('is-in'); });
        else el.classList.add('is-in');
      } else {
        revealIO.observe(el);
      }
    });
  })();


  /* ═══ 4 · INTERACTIVE FIELD ══════════════════════════════════════════════
     A disc of connected nodes. Edges are occasionally rewired so the graph is
     never quite static, and the pointer acts as a field inside it: nearby
     nodes are pulled toward it and the edges tightening around it brighten.

     Four deliberate constraints keep this cheap:
       · capped at --field-fps, so it never competes with scrolling
       · paused when scrolled out of view or when the tab is hidden
       · links batched by alpha into a handful of strokes, not one per line
       · an adaptive quality governor thins the field if drawing gets slow

     The naive version of this — one stroke() per link — issues roughly 2,000
     canvas state changes per frame and costs about 50ms. Batching brings it
     down to a handful of draw calls.
     ═══════════════════════════════════════════════════════════════════════ */

  (function () {
    var cv = $('[data-field]');
    if (!cv) return;

    /* Reduced motion: draw one static frame, then stop. The hero still has its
       texture and the grain, so nothing looks broken. */
    if (reduced()) {
      drawStaticField(cv);
      return;
    }

    var ctx = cv.getContext('2d', { alpha: true });
    if (!ctx) return;

    var W = 0, H = 0, nodes = [], rewires = [];
    var visible = false, quality = 1, lastDraw = 0;
    var costEMA = 0, settled = 0;

    /* Tuning, in CSS pixels. */
    var LINK   = parseFloat(CSS.getPropertyValue('--field-link')) || 170;
    var PULL   = parseFloat(CSS.getPropertyValue('--field-pull')) || 210;
    var PULLK  = parseFloat(CSS.getPropertyValue('--field-strength')) || 0.30;
    var FPS    = parseFloat(CSS.getPropertyValue('--field-fps')) || 40;
    var FRAME_MS = 1000 / FPS;

    /* Alpha quantisation levels for link batching. More levels look smoother
       but each one costs another stroke call; six is indistinguishable here. */
    var LEVELS = 5;

    var pointer = { x: -9999, y: -9999, on: false };

    addEventListener('pointermove', function (e) {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.on = true;
    }, { passive: true });
    addEventListener('pointerleave', function () { pointer.on = false; }, { passive: true });

    function resize() {
      var rect = cv.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;

      var dpr = Math.min(devicePixelRatio || 1, 2);
      W = rect.width;
      H = rect.height;
      cv.width  = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }

    function build() {
      /* Node count scales with area but is capped — the effect must never
         become the most expensive thing on the page. */
      var base = clamp(Math.round((W * H) / 18000), 40, 104);
      var count = Math.max(24, Math.round(base * quality));

      /* Biased away from the headline. On wide screens the type occupies the
         left third, so the graph sits right of centre as a counterweight. On
         phones the type spans the full width, so the field drops below it and
         concentrates in the empty lower half. */
      var narrow = W < 760;
      var cx = W * (narrow ? 0.54 : 0.66);
      var cy = H * (narrow ? 0.74 : 0.46);
      var R  = Math.min(W, H) * (narrow ? 0.44 : 0.46) * (0.72 + quality * 0.28);
      var spreadX = narrow ? 1.15 : 1.16;
      var spreadY = H < 620 ? 0.94 : (narrow ? 0.60 : 1.14);

      nodes = [];
      for (var i = 0; i < count; i++) {
        /* Golden-angle spiral gives even coverage; the jitter keeps it from
           reading as visibly radial. */
        var k = (i + 0.5) / count;
        var angle = i * 2.399963 + (Math.random() - 0.5) * 0.28;
        var radius = R * Math.sqrt(k) * (0.9 + Math.random() * 0.16);
        var n = {
          ox: cx + Math.cos(angle) * radius * spreadX,
          oy: cy + Math.sin(angle) * radius * spreadY,
          x: 0, y: 0,
          r: 1.0 + Math.random(),
          phase: Math.random() * Math.PI * 2,
          hot: 0
        };
        n.x = n.ox;
        n.y = n.oy;
        nodes.push(n);
      }
      seedRewires();
    }

    /* Rewiring swaps two nodes' anchor positions. That single change is what
       makes the graph feel alive without any node ever moving erratically.
       Re-seeded after every build() so an index can never point past a
       shortened node list. */
    function seedRewires() {
      rewires = [];
      var n = nodes.length;
      if (n < 4) return;
      for (var k = 0; k < 7; k++) {
        var from = k % n;
        var to = (k * 5 + 3) % n;
        if (from !== to) rewires.push({ at: k * 0.95 + 0.4, from: from, to: to, done: false });
      }
    }

    function draw(t) {
      /* ── Node motion ─────────────────────────────────────────────────────
         A slow orbital drift plus a breathing radius, so the composition
         stays alive even when the pointer is nowhere near it. */
      var cool = [], hot = [];
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        var wob  = Math.sin(t * 0.32 + n.phase) * 5.5;
        var wob2 = Math.cos(t * 0.26 + n.phase * 1.3) * 4.2;
        var tx = n.ox + wob;
        var ty = n.oy + wob2;
        var h = 0;

        if (pointer.on && !reduced()) {
          var dx = tx - pointer.x;
          var dy = ty - pointer.y;
          var d2 = dx * dx + dy * dy;
          if (d2 < PULL * PULL) {
            var d = Math.sqrt(d2) || 1;
            var f = (1 - d / PULL) * PULLK;
            tx += (dx / d) * f * PULL * 0.6;
            ty += (dy / d) * f * PULL * 0.6;
            h = 1 - d / PULL;
          }
        }

        n.hot = lerp(n.hot, h, 0.12);
        n.x = lerp(n.x, tx, 0.075);
        n.y = lerp(n.y, ty, 0.075);

        (n.hot > 0.01 ? hot : cool).push(n);
      }

      ctx.clearRect(0, 0, W, H);

      /* ── Links ───────────────────────────────────────────────────────────
         Proximity needs an all-pairs search; that is unavoidable. The DRAW is
         what we optimise — alpha is quantised into buckets and each bucket is
         stroked as a single path, so ~2,000 links cost about six draw calls. */
      var coldBuckets = [], hotBuckets = [], lvl;
      for (lvl = 0; lvl <= LEVELS; lvl++) { coldBuckets.push([]); hotBuckets.push([]); }

      for (var a = 0; a < nodes.length; a++) {
        for (var b = a + 1; b < nodes.length; b++) {
          var na = nodes[a], nb = nodes[b];
          var ddx = na.x - nb.x, ddy = na.y - nb.y;
          var dd2 = ddx * ddx + ddy * ddy;
          if (dd2 > LINK * LINK) continue;

          var dist = Math.sqrt(dd2) || 1;
          var falloff = 1 - dist / LINK;
          var heat = (na.hot + nb.hot) * 0.5;
          var alpha = heat > 0.02
            ? Math.pow(falloff, 1.25) * (0.30 + heat * 0.60)
            : Math.pow(falloff, 1.25) * 0.30;

          var bucket = clamp(Math.round(alpha * LEVELS), 0, LEVELS);
          var seg = (heat > 0.02 ? hotBuckets : coldBuckets)[bucket];
          seg.push(na.x, na.y, nb.x, nb.y);
        }
      }

      /* Cool links first, warm links on top, so the pointer field reads as
         heat rather than as a separate layer of lines. */
      strokeBuckets(coldBuckets, 0.30, 158, 160, 170);
      strokeBuckets(hotBuckets, 0.92, accentRgb[0], accentRgb[1], accentRgb[2]);

      /* ── Nodes ───────────────────────────────────────────────────────────
         Cool nodes batch into three brightness buckets, one fill each. Hot
         nodes keep individual calls because each carries a radial glow. */
      var sizes = [[], [], []];
      for (var c = 0; c < cool.length; c++) {
        var cn = cool[c];
        var breathe = 0.72 + 0.28 * Math.sin(t * 1.1 + cn.phase);
        var rr = cn.r * (0.85 + breathe * 0.3);
        if (!(rr > 0)) continue;   /* guard: arc() throws on a negative radius */
        var alpha2 = 0.36 + breathe * 0.26;
        sizes[alpha2 > 0.52 ? 0 : alpha2 > 0.44 ? 1 : 2].push(cn.x, cn.y, rr);
      }
      var reps = [0.58, 0.50, 0.40];
      for (var s = 0; s < 3; s++) {
        var seg2 = sizes[s];
        if (!seg2.length) continue;
        ctx.fillStyle = 'rgba(204,206,214,' + reps[s] + ')';
        ctx.beginPath();
        for (var k = 0; k < seg2.length; k += 3) {
          var r2 = seg2[k + 2];
          ctx.moveTo(seg2[k] + r2, seg2[k + 1]);
          ctx.arc(seg2[k], seg2[k + 1], r2, 0, 6.2832);
        }
        ctx.fill();
      }

      for (var h2 = 0; h2 < hot.length; h2++) {
        var hn = hot[h2];
        var breathe2 = 0.72 + 0.28 * Math.sin(t * 1.1 + hn.phase);
        var hr = hn.r * (0.9 + hn.hot * 1.5) * (0.85 + breathe2 * 0.3);
        var glow = hr * 5.5;
        var grad = ctx.createRadialGradient(hn.x, hn.y, 0, hn.x, hn.y, glow);
        grad.addColorStop(0, 'rgba(' + accentRgb[0] + ',' + accentRgb[1] + ',' + accentRgb[2] + ',' + (0.18 * hn.hot).toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(' + accentRgb[0] + ',' + accentRgb[1] + ',' + accentRgb[2] + ',0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(hn.x, hn.y, glow, 0, 6.2832);
        ctx.fill();

        ctx.fillStyle = 'rgba(' + accentRgb[0] + ',' + accentRgb[1] + ',' + accentRgb[2] + ',' + (0.60 + hn.hot * 0.40).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(hn.x, hn.y, hr, 0, 6.2832);
        ctx.fill();
      }
    }

    function strokeBuckets(buckets, scale, r, g, b) {
      ctx.lineCap = 'round';
      ctx.lineWidth = 0.6;
      for (var l = 1; l <= LEVELS; l++) {
        var seg = buckets[l];
        if (!seg.length) continue;
        ctx.strokeStyle = 'rgba(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ',' + ((l / LEVELS) * scale).toFixed(3) + ')';
        ctx.beginPath();
        for (var k = 0; k < seg.length; k += 4) {
          ctx.moveTo(seg[k], seg[k + 1]);
          ctx.lineTo(seg[k + 2], seg[k + 3]);
        }
        ctx.stroke();
      }
    }

    function frame(dt, time) {
      if (!visible || document.hidden) return;
      if (time - lastDraw < FRAME_MS) return;

      var seconds = time / 1000;

      /* Fire each rewire once per 6.65s cycle. */
      rewires.forEach(function (r) {
        if (!r.done && (seconds % 6.65) > r.at) {
          r.done = true;
          var a = nodes[r.from], b = nodes[r.to];
          if (a && b) {
            var tmp = a.ox; a.ox = b.ox; b.ox = tmp;
            a.x = a.ox;
            b.x = b.ox;
          }
        }
      });

      /* Measure the draw itself, not the gap between draws — the gap is
         dominated by the fps cap and would make the governor oscillate. */
      var t0 = performance.now();
      draw(seconds);
      var cost = performance.now() - t0;
      costEMA = costEMA ? costEMA * 0.82 + cost * 0.18 : cost;

      /* Adaptive quality. The settle counter stops it rebuilding every few
         frames; the EMA damps a single slow frame. */
      if (++settled > 45) {
        if (costEMA > 11 && quality > 0.45) {
          quality = Math.max(0.45, quality - 0.18);
          build(); settled = 0; costEMA = 0;
        } else if (costEMA < 4.5 && quality < 1) {
          quality = Math.min(1, quality + 0.10);
          build(); settled = 0; costEMA = 0;
        }
      }
      lastDraw = time;
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries.some(function (e) { return e.isIntersecting; });
      }, { threshold: 0 }).observe(cv);
    } else {
      visible = true;
    }

    var rz;
    addEventListener('resize', function () {
      clearTimeout(rz);
      rz = setTimeout(resize, 160);
    }, { passive: true });

    resize();
    Ticker.add(frame);

    /* Re-frame when the OS motion preference changes mid-session. */
    if (mqReduce.addEventListener) {
      mqReduce.addEventListener('change', function () { if (reduced()) Ticker.remove(frame); });
    }
  })();


  /* Draws one static frame of the field. Used under prefers-reduced-motion so
     the hero keeps its texture without any animation at all. */
  function drawStaticField(cv) {
    var ctx = cv.getContext('2d', { alpha: true });
    if (!ctx) return;
    var rect = cv.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;

    var dpr = Math.min(devicePixelRatio || 1, 2);
    var W = rect.width, H = rect.height;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var count = clamp(Math.round((W * H) / 20000), 30, 74);
    var cx = W * (W < 760 ? 0.54 : 0.66);
    var cy = H * (W < 760 ? 0.74 : 0.46);
    var R = Math.min(W, H) * (W < 760 ? 0.44 : 0.46);
    var spreadX = W < 760 ? 1.15 : 1.16;
    var spreadY = H < 620 ? 0.94 : (W < 760 ? 0.60 : 1.14);
    var LINK = parseFloat(CSS.getPropertyValue('--field-link')) || 170;

    var pts = [];
    for (var i = 0; i < count; i++) {
      var k = (i + 0.5) / count;
      var angle = i * 2.399963;
      var radius = R * Math.sqrt(k) * (0.9 + ((i * 37) % 100) / 100 * 0.16);
      pts.push([
        cx + Math.cos(angle) * radius * spreadX,
        cy + Math.sin(angle) * radius * spreadY
      ]);
    }

    /* Bucketed by alpha, exactly as the animated version, so the static frame
       is visually identical in weight rather than noticeably heavier. */
    var buckets = [];
    for (var L = 0; L <= 5; L++) buckets.push([]);
    for (var a = 0; a < pts.length; a++) {
      for (var b = a + 1; b < pts.length; b++) {
        var dx = pts[a][0] - pts[b][0];
        var dy = pts[a][1] - pts[b][1];
        var d2 = dx * dx + dy * dy;
        if (d2 > LINK * LINK) continue;
        var falloff = 1 - Math.sqrt(d2) / LINK;
        var alpha = Math.pow(falloff, 1.25) * 0.30;
        var lvl = clamp(Math.round(alpha * 5), 0, 5);
        buckets[lvl].push(pts[a][0], pts[a][1], pts[b][0], pts[b][1]);
      }
    }

    ctx.lineCap = 'round';
    ctx.lineWidth = 0.6;
    for (var l = 1; l <= 5; l++) {
      var seg = buckets[l];
      if (!seg.length) continue;
      ctx.strokeStyle = 'rgba(158,160,170,' + ((l / 5) * 0.30).toFixed(3) + ')';
      ctx.beginPath();
      for (var m = 0; m < seg.length; m += 4) {
        ctx.moveTo(seg[m], seg[m + 1]);
        ctx.lineTo(seg[m + 2], seg[m + 3]);
      }
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(204,206,214,0.48)';
    ctx.beginPath();
    for (var p = 0; p < pts.length; p++) {
      var r = 1.4;
      ctx.moveTo(pts[p][0] + r, pts[p][1]);
      ctx.arc(pts[p][0], pts[p][1], r, 0, 6.2832);
    }
    ctx.fill();
  }


  /* ═══ 5 · RAIL & SECTION TRACKING ══════════════════════════════════════
       Two jobs that must never be confused with each other:

       · the depth readout — how far through the document you are
       · the current SECTION — which section is actually in view

       The original bug lived here. It picked "the last section whose top has
       passed the probe line", so on a page whose final section was short — or
       at the very bottom, where nothing had passed the line yet — it fell back
       to index 0 and marked the FIRST section active. Reached the footer, Work
       lit up.

       The replacement asks the browser directly, with IntersectionObserver,
       which section is intersecting a band across the middle of the viewport,
       and resolves ties by how centred the section is. Exactly one is active,
       and it is always a section you are genuinely looking at.

       aria-current="page" is never written from here. That value belongs to
       standalone pages and is set once by content.js.
       ═══════════════════════════════════════════════════════════════════════ */

  var Rail = (function () {
    var fill  = $('[data-rail-fill]');
    var depth = $('[data-rail-depth]');

    /* ── The depth gauge ───────────────────────────────────────────────────
       A genuine scroll measurement and nothing more. It has no bearing on
       which section is active; keeping the two independent is the whole point. */
    function updateDepth() {
      var max = document.documentElement.scrollHeight - innerHeight;
      var progress = max > 0 ? clamp(scrollY / max, 0, 1) : 0;
      if (fill)  fill.style.height = (progress * 100).toFixed(2) + '%';
      if (depth) depth.textContent = String(Math.round(progress * 100)).padStart(2, '0');
    }

    /* ── The section tracker ───────────────────────────────────────────────
       Built from whatever links carry data-rail-link, so the rail and the
       rendered nav can never disagree about which sections exist.

       Also called for the mobile sheet and the footer, so a section becoming
       active is visible in every navigation at once. The FOOTER gets its state
       written to a different attribute and only for Home sections — see below. */
    var sectionLinks = $$('[data-rail-link]');
    var sections = sectionLinks
      .map(function (a) {
        var el = document.getElementById(a.getAttribute('data-rail-link'));
        return el ? { anchors: $$('[data-rail-link="' + a.getAttribute('data-rail-link') + '"]'), el: el } : null;
      })
      .filter(Boolean);

    /* The sheet mirrors the rail's section state so the two never disagree. */
    var sheetLinks = {};
    $$('[data-index-link]').forEach(function (a) {
      var href = a.getAttribute('href') || '';
      var at = href.indexOf('#');
      if (at > -1) sheetLinks[href.slice(at + 1)] = a;
    });

    var footerLinks = {};
    $$('[data-site="nav-footer"] a').forEach(function (a) {
      var href = a.getAttribute('href') || '';
      var at = href.indexOf('#');
      if (at > -1) footerLinks[href.slice(at + 1)] = a;
    });

    var currentId = null;

    function mark(id) {
      if (id === currentId) return;
      currentId = id;

      /* Clear everything first, then set one. Assigning in a loop like this
         rather than tracking old/new by hand is what structurally guarantees
         that two labels can never be active simultaneously. */
      sections.forEach(function (s) {
        s.anchors.forEach(function (a) {
          if (s.el.id === id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });

      Object.keys(sheetLinks).forEach(function (key) {
        if (key === id) sheetLinks[key].setAttribute('aria-current', 'true');
        else sheetLinks[key].removeAttribute('aria-current');
      });

      /* The footer marks the in-view Home section with data-in-section, never
         aria-current. It is a different kind of information — "this is the part
         of the page you are reading" — and a reader who reaches the footer is
         at the end of the page, where no section is really "current" any more.

         Reached at the very bottom, `id` is null and the footer therefore
         shows NO active state at all, which is the correct answer. */
      Object.keys(footerLinks).forEach(function (key) {
        if (key === id) footerLinks[key].setAttribute('data-in-section', '');
        else footerLinks[key].removeAttribute('data-in-section');
      });
    }

    /* Which section should win?

       Only sections intersecting the band are candidates. Among those, the one
       whose midpoint is nearest the band's centre wins — so a tall section
       that spans the whole viewport beats a short one that merely clips its
       edge, and a section that is only just peeking in never steals the state
       from the one you are actually reading. */
    function pick() {
      if (!sections.length) return null;

      var bandTop = innerHeight * 0.30;
      var bandBottom = innerHeight * 0.70;
      var bandCentre = (bandTop + bandBottom) / 2;

      var best = null;
      var bestDist = Infinity;

      sections.forEach(function (s) {
        var rect = s.el.getBoundingClientRect();
        if (rect.height === 0) return;

        /* Must overlap the band at all. */
        if (rect.bottom <= bandTop || rect.top >= bandBottom) return;

        var centre = rect.top + rect.height / 2;
        var dist = Math.abs(centre - bandCentre);

        if (dist < bestDist) {
          bestDist = dist;
          best = s.el.id;
        }
      });

      /* Nothing in the band. This happens above the first section and below the
         last — including inside the footer. Returning null is the honest
         answer, and is precisely what stops Work lighting up at the bottom. */
      return best;
    }

    var queued = false;
    function schedule() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        updateDepth();
        mark(pick());
      });
    }

    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule, { passive: true });

    /* Resize can change which sections are in the band without scrolling. */
    if ('ResizeObserver' in window && sections.length) {
      var ro = new ResizeObserver(schedule);
      sections.forEach(function (s) { ro.observe(s.el); });
    }

    updateDepth();
    schedule();

    /* Fonts and images change document height; re-measure once they land. */
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { updateDepth(); schedule(); }).catch(function () {});
    }
    addEventListener('load', function () { updateDepth(); schedule(); }, { once: true });

    return {
      update: function () { updateDepth(); schedule(); }
    };
  })();


  /* ═══ 6 · MOBILE INDEX SHEET ═════════════════════════════════════════════ */

  (function () {
    var sheet = $('[data-index-sheet]');
    var open  = $('[data-index-open]');
    if (!sheet || !open) return;

    var lastFocus = null;

    function focusables() {
      return $$('a[href], button:not([disabled])', sheet)
        .filter(function (el) { return el.offsetParent !== null; });
    }

    function show(on) {
      if (on) lastFocus = document.activeElement;

      if (on) sheet.hidden = false;
      /* Force a style flush so the browser records the closed position before
         the transform is released, otherwise there is no transition to run. */
      void sheet.offsetHeight;
      sheet.classList.toggle('is-open', on);

      open.setAttribute('aria-expanded', String(on));
      document.body.classList.toggle('is-locked', on);

      if (on) {
        var first = focusables()[0];
        if (first) first.focus({ preventScroll: true });
      } else {
        /* Wait for the slide-out before hiding, or the panel vanishes mid-animation. */
        setTimeout(function () {
          if (!sheet.classList.contains('is-open')) sheet.hidden = true;
        }, 460);
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
      }
    }

    var isOpen = function () { return sheet.classList.contains('is-open'); };

    open.addEventListener('click', function () { show(!isOpen()); });

    $$('[data-index-link]', sheet).forEach(function (a) {
      a.addEventListener('click', function () { show(false); });
    });

    var scrim = $('[data-index-scrim]', sheet);
    if (scrim) scrim.addEventListener('click', function () { show(false); });

    addEventListener('keydown', function (e) {
      if (!isOpen()) return;

      if (e.key === 'Escape') { show(false); return; }

      /* Trap focus inside the sheet while it is open. */
      if (e.key === 'Tab') {
        var items = focusables();
        if (!items.length) return;
        var first = items[0];
        var last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault(); last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault(); first.focus();
        }
      }
    });

    /* If the viewport grows past the breakpoint while the sheet is open, the
       rail takes over and the sheet would be stranded open over it. */
    addEventListener('resize', function () {
      if (isOpen() && innerWidth >= 1040) show(false);
    });
  })();


  /* ═══ 7 · APPROACH STEPS ═════════════════════════════════════════════════
     Each step illuminates as it reaches the middle of the viewport, and the
     spine between them fills to match.
     ═══════════════════════════════════════════════════════════════════════ */

  (function () {
    var steps = $$('[data-step]');
    var spine = $('[data-spine]');
    if (!steps.length) return;

    if (!('IntersectionObserver' in window)) {
      steps.forEach(function (s) { s.classList.add('is-in'); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { threshold: 0.55 });
    steps.forEach(function (s) { io.observe(s); });

    if (!spine) return;

    var queued = false;
    function updateSpine() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        var host = spine.parentNode;
        var rect = host.getBoundingClientRect();
        /* Fill from the top of the list to wherever the viewport's reading
           line currently sits. */
        var line = innerHeight * 0.5;

        /* The spine is INSET from the list box — 14px below the top, 22px above
           the bottom — so the full travel is shorter than the list's height.
           Scaling the fill by the list height made it overshoot the spine by
           that bottom inset once progress reached 1, leaving a visible accent
           stub hanging below the line. Scale by the spine's actual length
           instead, so 100% means "the spine is completely filled". */
        var cs = getComputedStyle(host, '::before');
        var spineTop = parseFloat(cs.top) || 0;
        var spineBottom = parseFloat(cs.bottom) || 0;
        var travel = Math.max(1, rect.height - spineTop - spineBottom);

        var travelled = clamp(((line - rect.top) - spineTop) / travel, 0, 1);
        spine.style.height = (travelled * travel).toFixed(1) + 'px';
      });
    }

    addEventListener('scroll', updateSpine, { passive: true });
    addEventListener('resize', updateSpine, { passive: true });
    updateSpine();
  })();


  /* ═══ 8 · MAGNETIC BUTTONS ═══════════════════════════════════════════════
     Primary CTAs drift a few pixels toward the pointer when it is nearby, and
     settle back on leave.

     Bounded to 8px and skipped entirely on touch and under reduced motion —
     anything larger stops feeling responsive and starts feeling broken.
     ═══════════════════════════════════════════════════════════════════════ */

  (function () {
    if (reduced() || !fine()) return;

    var MAGNET_RADIUS = 90;
    var PULL = 0.28;

    $$('[data-magnetic]').forEach(function (el) {
      var raf = 0;
      var cur = { x: 0, y: 0 };
      var to  = { x: 0, y: 0 };
      var running = false;

      function tick() {
        cur.x = lerp(cur.x, to.x, 0.18);
        cur.y = lerp(cur.y, to.y, 0.18);
        el.style.transform = 'translate3d(' + cur.x.toFixed(2) + 'px,' + cur.y.toFixed(2) + 'px,0)';
        if (Math.abs(to.x - cur.x) > 0.05 || Math.abs(to.y - cur.y) > 0.05) {
          raf = requestAnimationFrame(tick);
        } else {
          running = false;
          raf = 0;
        }
      }

      function start() { if (!running) { running = true; raf = requestAnimationFrame(tick); } }

      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var cx = r.left + r.width / 2;
        var cy = r.top + r.height / 2;
        var dx = e.clientX - cx;
        var dy = e.clientY - cy;
        var dist = Math.sqrt(dx * dx + dy * dy);
        /* Falloff starts at the element's own edge, so the effect is
           strongest when the pointer is on the button. */
        var reach = Math.max(r.width, r.height) / 2 + MAGNET_RADIUS;
        var f = clamp(1 - dist / reach, 0, 1);
        to.x = dx * f * PULL;
        to.y = dy * f * PULL;
        start();
      }, { passive: true });

      el.addEventListener('pointerleave', function () {
        to.x = 0;
        to.y = 0;
        start();
      });

      /* Clear the inline transform on leave so :active scale is not fighting
         a leftover translate. */
      el.addEventListener('blur', function () {
        to.x = 0; to.y = 0; start();
      });
    });
  })();


  /* ═══ 9 · CONTACT FORM ══════════════════════════════════════════════════
     A real, accessible, validated form with no backend. On submit it validates,
     then hands a pre-filled message to the visitor's mail client via mailto:.

     This is deliberate: the template works on any static host with no server
     and no third-party service, and nothing a visitor types ever touches a
     server they did not choose to trust. docs/INSTALLATION.md explains how to
     swap in a real handler.
     ═══════════════════════════════════════════════════════════════════════ */

  (function () {
    var form = $('[data-form]');
    if (!form) return;

    var config = window.SITE_CONFIG || {};
    var recipient = config.email || 'hello@example.com';

    var success = $('[data-form-success]');

    function fieldGroup(input) {
      return input.closest('.field-group');
    }

    function showError(input, message) {
      var group = fieldGroup(input);
      if (!group) return;
      group.classList.add('has-error');
      var err = $('.field-error', group);
      if (err) { err.textContent = message; err.hidden = false; }
      input.setAttribute('aria-invalid', 'true');
    }

    function clearError(input) {
      var group = fieldGroup(input);
      if (!group) return;
      group.classList.remove('has-error');
      var err = $('.field-error', group);
      if (err) err.hidden = true;
      input.removeAttribute('aria-invalid');
    }

    /* Validate on blur once touched, then live while typing — validating on
       every keystroke from the first character is hostile. */
    var touched = {};

    $$('input, textarea, select', form).forEach(function (input) {
      if (!input.hasAttribute('required')) return;

      input.addEventListener('blur', function () {
        touched[input.name] = true;
        if (!input.value.trim()) showError(input, input.dataset.errorRequired || 'This field is required.');
        else if (!input.checkValidity()) showError(input, input.validationMessage || 'Check this field.');
        else clearError(input);
      });

      input.addEventListener('input', function () {
        if (touched[input.name] || input.closest('.field-group.has-error')) {
          if (!input.value.trim()) showError(input, input.dataset.errorRequired || 'This field is required.');
          else if (!input.checkValidity()) showError(input, input.validationMessage || 'Check this field.');
          else clearError(input);
        }
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var firstInvalid = null;
      $$('input, textarea, select', form).forEach(function (input) {
        if (!input.hasAttribute('required')) return;
        touched[input.name] = true;
        if (!input.value.trim()) {
          showError(input, input.dataset.errorRequired || 'This field is required.');
          if (!firstInvalid) firstInvalid = input;
        } else if (!input.checkValidity()) {
          showError(input, input.validationMessage || 'Check this field.');
          if (!firstInvalid) firstInvalid = input;
        } else {
          clearError(input);
        }
      });

      /* Move focus to the problem rather than only colouring it red. */
      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      var data = new FormData(form);
      var name  = (data.get('name') || '').toString().trim();
      var email = (data.get('email') || '').toString().trim();
      var brief = (data.get('message') || '').toString().trim();
      var kind  = (data.get('kind') || 'General enquiry').toString();

      var subject = '[' + kind + '] ' + (name || 'Website enquiry');
      var body =
        name + ' (' + email + ') wrote via the website.\n\n' +
        '──────────────────────────────────\n\n' + brief + '\n\n' +
        '──────────────────────────────────\n';

      var href = 'mailto:' + recipient +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(body);

      /* Show the confirmation first: window.location to a mailto: can be
         blocked by the browser, and silently doing nothing is worse than
         saying what happened. */
      if (success) {
        success.hidden = false;
        success.focus();
        success.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
        var link = $('a', success);
        if (link) link.href = href;
      }

      form.reset();
      window.location.href = href;
    });
  })();


  /* ═══ 10 · FINISHING DETAILS ═════════════════════════════════════════════ */

  (function () {
    /* Year in the footer. Written from the visitor's clock, so it never goes
       stale, with the markup carrying a sensible fallback. */
    $$('[data-year]').forEach(function (el) {
      el.textContent = new Date().getFullYear();
    });

    /* The ambient hero hint, only when a pointer is actually in play. */
    var hint = $('.scroll-hint');
    if (hint && fine()) {
      setTimeout(function () { hint.classList.add('is-in'); }, 900);
    }

    /* ── Back to top ───────────────────────────────────────────────────────
       Appears past one viewport of scroll. */
    var toTop = $('[data-to-top]');
    if (toTop) {
      var queued = false;
      function update() {
        if (queued) return;
        queued = true;
        requestAnimationFrame(function () {
          queued = false;
          toTop.classList.toggle('is-visible', scrollY > innerHeight * 0.9);
        });
      }
      addEventListener('scroll', update, { passive: true });
      toTop.addEventListener('click', function () {
        goTo(0);
        /* Keep focus in a sensible place rather than leaving it on a button
           that is about to leave the viewport. */
        var brand = $('[data-to-top-target]');
        if (brand) {
          brand.setAttribute('tabindex', '-1');
          brand.focus({ preventScroll: true });
        }
      });
      update();
    }

    /* ── Smooth in-page navigation ─────────────────────────────────────────
       The native scroll-behavior:smooth lurched: the browser would commit
       several hundred pixels in one frame before easing in, which reads as a
       jump followed by a slide. An explicit tween gives control of the curve,
       so movement starts near zero velocity and settles gently.

       Native behaviour is kept for reduced motion (where the destination is
       simply jumped to) and for browsers without scrollTo options. */
    var easeInOutCubic = function (t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    };
    var scrollRaf = 0;

    function goTo(top) {
      var maxTop = Math.max(0, document.documentElement.scrollHeight - innerHeight);
      var dest = clamp(top, 0, maxTop);
      var from = scrollY;
      var delta = dest - from;

      /* behavior:'instant' is required, not cosmetic. The stylesheet keeps
         scroll-behavior:smooth as a no-JS fallback, and a bare scrollTo()
         would inherit it — so each tween frame would start its own smooth
         animation and the two curves would fight. */
      if (Math.abs(delta) < 2) return;
      if (reduced() || !supportsScrollBehavior) {
        window.scrollTo(0, dest);
        return;
      }

      cancelAnimationFrame(scrollRaf);
      /* Duration scales with distance but stays inside a deliberate band: a
         short hop stays snappy, a full-page jump is still readable. */
      var duration = clamp(340 + Math.abs(delta) * 0.16, 380, 900);
      var start = performance.now();

      (function step(now) {
        var t = clamp((now - start) / duration, 0, 1);
        scrollTo({ top: from + delta * easeInOutCubic(t), behavior: 'instant' });
        if (t < 1) scrollRaf = requestAnimationFrame(step);
      })(performance.now());
    }

    /* Cross-page links that land on an anchor need the same treatment. */
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;

      var a = e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;

      var href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#' || href.indexOf('mailto:') === 0 ||
          href.indexOf('tel:') === 0 || a.target === '_blank') return;

      /* Same page + hash. */
      var hashAt = href.indexOf('#');
      if (hashAt === -1) return;

      var hash = href.slice(hashAt);
      var targetURL;
      try {
        targetURL = new URL(href, location.href);
      } catch (err) {
        return;
      }
      var herePath = location.pathname.replace(/\/index\.html$/, '/');
      var targetPath = targetURL.pathname.replace(/\/index\.html$/, '/');
      var samePage = targetPath === herePath && targetURL.search === location.search;

      if (!samePage) return;   /* a real navigation; let the browser do it */

      var el = document.getElementById(hash.slice(1));
      if (!el) return;

      e.preventDefault();

      var railW = parseFloat(CSS.getPropertyValue('--rail-w')) || 0;
      var offset = innerWidth >= 1040 ? railW : 0;
      goTo(el.getBoundingClientRect().top + scrollY - offset);

      history.replaceState(null, '', hash);
      /* Move focus for keyboard users without a second scroll jump. */
      el.setAttribute('tabindex', '-1');
      el.focus({ preventScroll: true });
    });

    /* Any manual scroll input cancels an in-flight tween immediately, so the
       page never fights the visitor. Tab and modifier keys are not scroll
       input, so they leave the tween alone. */
    function cancelTween(e) {
      if (e.type === 'keydown' &&
          (e.key === 'Tab' || e.key === 'Shift' || e.key === 'Control' ||
           e.key === 'Alt' || e.key === 'Meta')) return;
      cancelAnimationFrame(scrollRaf);
    }
    ['wheel', 'touchstart', 'keydown'].forEach(function (ev) {
      addEventListener(ev, cancelTween, { passive: true });
    });

    /* Re-measure the rail after images decode — a late-loading hero image
       changes document height and would otherwise leave the depth readout
       short of 100%. */
    $$('img').forEach(function (img) {
      if (img.complete) return;
      img.addEventListener('load', Rail.update, { once: true });
      img.addEventListener('error', Rail.update, { once: true });
    });

    Rail.update();
  })();

})();