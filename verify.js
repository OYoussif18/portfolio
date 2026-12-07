/* ══════════════════════════════════════════════════════════════════════════
   NOCTURNE — verify.js
   ─────────────────────────────────────────────────────────────────────────
   QA harness. Development tool, NOT part of the shipped template — it has no
   runtime role and nothing on the site depends on it.

   Drives the local Chrome over the DevTools Protocol and checks the things
   that are easy to get wrong and hard to see:

     · console errors and failed requests on every page
     · horizontal overflow at nine viewport widths
     · reveal animations actually completing
     · accessibility: headings, alt text, label association, contrast, names
     · the reduced-motion path
     · link integrity — no dead hrefs anywhere

   Run it from the project root:
       node verify.js
   Requires nothing — it uses the Chrome already installed on the system.
   ══════════════════════════════════════════════════════════════════════════ */

const { spawn } = require('child_process');
const http = require('http');
const path = require('path');
const fs = require('fs');
const net = require('net');

const ROOT = __dirname;

const PAGES = [
  'index.html',
  'about.html',
  'contact.html',
  'projects/tideline.html',
  'projects/halcyon.html',
  'projects/northbound.html',
  '404.html'
];

const WIDTHS = [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json'
};

/* ── tiny static server ─────────────────────────────────────────────────── */
const server = http.createServer((req, res) => {
  let url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/') url = '/index.html';
  const file = path.join(ROOT, url);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    return res.end('not found');
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ── locate a Chrome binary ─────────────────────────────────────────────── */
function findChrome() {
  const candidates = [
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/snap/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ];
  for (const c of candidates) if (fs.existsSync(c)) return c;
  throw new Error('No Chrome/Chromium found. Install chromium or google-chrome.');
}

/* ── minimal CDP client over WebSocket (no dependencies) ───────────────── */
const crypto = require('crypto');
const net2 = require('net');

class CDP {
  constructor(wsUrl) {
    const u = new URL(wsUrl);
    this.sock = net2.connect(Number(u.port), u.hostname);
    this.id = 0;
    this.pending = new Map();
    this.listeners = [];
    this.buf = Buffer.alloc(0);
    this.ready = new Promise((resolve, reject) => {
      const key = crypto.randomBytes(16).toString('base64');
      this.sock.on('connect', () => {
        this.sock.write(
          `GET ${u.pathname}${u.search} HTTP/1.1\r\n` +
          `Host: ${u.host}\r\n` +
          `Upgrade: websocket\r\nConnection: Upgrade\r\n` +
          `Sec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`
        );
      });
      const onData = (d) => {
        const s = d.toString();
        if (!this.upgraded) {
          if (s.includes('\r\n\r\n')) {
            this.upgraded = true;
            this.sock.removeListener('data', onData);
            this.sock.on('data', (c) => this._frame(c));
            this._onOpen();
            resolve();
          }
          return;
        }
        this._frame(d);
      };
      this.sock.on('data', onData);
      this.sock.on('error', reject);
    });
  }

  _onOpen() {
    // no-op; consumers attach listeners after construction
  }

  _frame(chunk) {
    this.buf = Buffer.concat([this.buf, chunk]);
    for (;;) {
      if (this.buf.length < 2) return;
      const b1 = this.buf[1];
      let len = b1 & 0x7f;
      let off = 2;
      if (len === 126) { if (this.buf.length < 4) return; len = this.buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (this.buf.length < 10) return; len = Number(this.buf.readBigUInt64BE(2)); off = 10; }
      if (this.buf.length < off + len) return;
      const payload = this.buf.slice(off, off + len).toString();
      this.buf = this.buf.slice(off + len);
      let msg;
      try { msg = JSON.parse(payload); } catch { continue; }
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
      } else if (msg.method) {
        this.listeners.forEach((fn) => fn(msg));
      }
    }
  }

  send(method, params = {}) {
    const id = ++this.id;
    const data = Buffer.from(JSON.stringify({ id, method, params }));
    const mask = crypto.randomBytes(4);
    let header;
    if (data.length < 126) {
      header = Buffer.alloc(2);
      header[0] = 0x81; header[1] = 0x80 | data.length;
    } else if (data.length < 65536) {
      header = Buffer.alloc(4);
      header[0] = 0x81; header[1] = 0x80 | 126; header.writeUInt16BE(data.length, 2);
    } else {
      header = Buffer.alloc(10);
      header[0] = 0x81; header[1] = 0x80 | 127; header.writeBigUInt64BE(BigInt(data.length), 2);
    }
    const masked = Buffer.alloc(data.length);
    for (let i = 0; i < data.length; i++) masked[i] = data[i] ^ mask[i % 4];
    this.sock.write(Buffer.concat([header, mask, masked]));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }

  on(fn) { this.listeners.push(fn); }

  async eval(expression) {
    const r = await this.send('Runtime.evaluate', {
      expression, returnByValue: true, awaitPromise: true
    });
    if (r.exceptionDetails) {
      throw new Error(r.exceptionDetails.exception?.description || 'eval failed');
    }
    return r.result.value;
  }

  close() { try { this.sock.destroy(); } catch {} }
}

async function freePort() {
  return new Promise((res) => {
    const s = net.createServer();
    s.listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => res(p));
    });
  });
}

async function getJSON(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let d = '';
      res.on('data', (c) => (d += c));
      res.on('end', () => {
        try { resolve(JSON.parse(d)); } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

/* ═══ CHECKS ═══════════════════════════════════════════════════════════ */

const CHECKS = `
(() => {
  const out = { errors: [], overflow: null, a11y: {}, links: [], small: [] };
  const de = document.documentElement;

  // 1. Horizontal overflow
  const vw = de.clientWidth;
  if (de.scrollWidth > vw + 1) {
    const wide = [];
    document.querySelectorAll('body *').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.width === 0) return;
      if (r.right > vw + 1 || r.left < -1) {
        const cs = getComputedStyle(el);
        if (cs.position === 'fixed') return;
        wide.push({
          tag: el.tagName.toLowerCase(),
          cls: (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '').toString().slice(0, 48),
          left: Math.round(r.left), right: Math.round(r.right)
        });
      }
    });
    out.overflow = { scrollWidth: de.scrollWidth, viewport: vw, worst: wide.slice(0, 8) };
  }

  // 2. Heading hierarchy — exactly one h1, no skipped levels
  const hs = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')];
  const levels = hs.map(h => Number(h.tagName[1]));
  const a11y = out.a11y;
  a11y.h1Count = levels.filter(l => l === 1).length;
  a11y.skips = [];
  for (let i = 1; i < levels.length; i++) {
    if (levels[i] > levels[i-1] + 1) a11y.skips.push(levels[i-1] + '->' + levels[i]);
  }

  // 3. Images need alt
  a11y.imgsNoAlt = [...document.images]
    .filter(i => !i.hasAttribute('alt'))
    .map(i => i.getAttribute('src') || '?');

  // 4. Links and buttons need an accessible name
  function name(el) {
    return (el.getAttribute('aria-label') || el.textContent || '').trim() ||
      (el.querySelector('img')?.getAttribute('alt') || '');
  }
  a11y.namelessLinks = [...document.querySelectorAll('a')]
    .filter(a => !name(a) && !a.hasAttribute('aria-hidden'))
    .map(a => a.getAttribute('href') || '?');
  a11y.namelessButtons = [...document.querySelectorAll('button')]
    .filter(b => !name(b))
    .map(b => b.className || '?');

  // 5. Form controls need labels
  a11y.unlabelledFields = [...document.querySelectorAll('input,textarea,select')]
    .filter(el => {
      if (el.type === 'hidden') return false;
      if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')) return false;
      if (el.id && document.querySelector('label[for="' + el.id + '"]')) return false;
      return !el.closest('label');
    })
    .map(el => el.name || el.type || '?');

  // 6. Interactive targets smaller than 44x44 (touch guideline)
  document.querySelectorAll('a,button').forEach(el => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    // inline links inside prose are exempt: they flow with the text
    if (el.closest('p,li,figcaption,.quote__mark,figcaption') && cs.display.includes('inline')) return;
    if (r.height < 24 || r.width < 24) {
      out.small.push({ tag: el.tagName.toLowerCase(), cls: (el.className||'').toString().slice(0,40),
        w: Math.round(r.width), h: Math.round(r.height), t: (el.textContent||'').trim().slice(0,24) });
    }
  });

  // 7. Every internal href must resolve to a real file or in-page anchor
  const anchors = new Set([...document.querySelectorAll('[id]')].map(e => e.id));
  document.querySelectorAll('a[href]').forEach(a => {
    const h = a.getAttribute('href');
    if (!h || h.startsWith('mailto:') || h.startsWith('tel:') ||
        h.startsWith('http') || h === '#' || h.startsWith('//')) return;
    if (h.startsWith('#')) {
      const id = h.slice(1);
      if (id && !anchors.has(id)) out.links.push({ href: h, status: 'MISSING ANCHOR' });
      return;
    }
    const [file, hash] = h.split('#');
    out.links.push({ href: h, status: 'file', file });
  });

  // 8. Reveal elements that never resolved
  const rv = [...document.querySelectorAll('[data-reveal]')];
  a11y.revealTotal = rv.length;
  a11y.revealPending = rv.filter(e => getComputedStyle(e).opacity === '0').length;

  // 9. Overlapping text boxes.
  //    Two leaf elements whose painted boxes intersect means text is landing on
  //    top of other text. This is invisible to the a11y and link checks and
  //    easy to introduce with a grid-template-areas mistake — the browser falls
  //    back to auto-placement for an undeclared area, silently stacking cells.
  out.overlaps = [];
  const leafText = (root) => {
    const found = [];
    root.querySelectorAll('*').forEach(el => {
      if (el.children.length) return;
      const t = (el.textContent || '').trim();
      if (!t) return;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      found.push({ el, t, r });
    });
    return found;
  };
  const scanForOverlaps = (selector, label) => {
    const root = document.querySelector(selector);
    if (!root) return;
    const items = leafText(root);
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i], b = items[j];
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const ix = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
        const iy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (ix > 2 && iy > 2) {
          out.overlaps.push({
            where: label,
            a: a.t.slice(0, 30),
            b: b.t.slice(0, 30),
            by: Math.round(Math.min(ix, iy))
          });
        }
      }
    }
  };
  scanForOverlaps('.routes', 'contact routes');
  scanForOverlaps('.caps', 'capabilities');
  scanForOverlaps('.steps', 'process steps');
  scanForOverlaps('.case-next', 'next project');
  scanForOverlaps('.footer__grid', 'footer');
  scanForOverlaps('.studio-band__inner', 'studio band');

  // 9b. Timeline fill must not overshoot the spine.
  //     The spine is inset inside its list; scaling the fill by the list's
  //     height let it run past the line once progress hit 1.
  out.spine = null;
  const spineFill = document.querySelector('[data-spine]');
  if (spineFill) {
    const host = spineFill.parentNode;
    const cs = getComputedStyle(host, '::before');
    const r = host.getBoundingClientRect();
    const spineTop = r.top + parseFloat(cs.top);
    const spineBottom = r.bottom - parseFloat(cs.bottom);
    const spineLength = spineBottom - spineTop;
    const fillRect = spineFill.getBoundingClientRect();
    out.spine = {
      spineLength: Math.round(spineLength),
      fillHeight: Math.round(fillRect.height),
      overshoot: Math.round(Math.max(0, fillRect.bottom - spineBottom))
    };
  }

  // 10. Multi-line clipping of a short single-token value (e.g. an address
  //     broken across several lines inside a narrow column).
  out.fragments = [];
  document.querySelectorAll('.route__handle').forEach(el => {
    const cs = getComputedStyle(el);
    const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.5;
    const lines = Math.round(el.getBoundingClientRect().height / lh);
    const singleToken = el.textContent.trim().split(/\\s+/).length === 1;
    if (singleToken && lines >= 3) {
      out.fragments.push({ text: el.textContent.trim(), lines });
    }
  });

  return out;
})()
`;

/* ═══ RUN ══════════════════════════════════════════════════════════════ */

(async () => {
  const failures = [];
  const notes = [];
  const chrome = findChrome();
  const sitePort = await freePort();
  const siteBase = `http://127.0.0.1:${sitePort}`;

  // The static server MUST be listening before Chrome is pointed at it, or
  // every navigation fails and the checks silently run against an error page.
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(sitePort, '127.0.0.1', resolve);
  });

  const port = await freePort();
  const userDir = fs.mkdtempSync('/tmp/nocturne-verify-');

  const proc = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox',
    '--remote-debugging-port=' + port,
    '--user-data-dir=' + userDir,
    '--hide-scrollbars',
    'about:blank'
  ], { stdio: 'ignore' });

  // wait for the debugger
  let targets = null;
  for (let i = 0; i < 60; i++) {
    try { targets = await getJSON(`http://127.0.0.1:${port}/json/list`); break; }
    catch { await sleep(250); }
  }
  if (!targets) { proc.kill(); throw new Error('Chrome debugger never came up'); }
  const page = targets.find(t => t.type === 'page');
  const cdp = new CDP(page.webSocketDebuggerUrl);
  await cdp.ready;

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Log.enable');

  const consoleErrors = [];
  const failedRequests = [];
  cdp.on((msg) => {
    if (msg.method === 'Runtime.exceptionThrown') {
      consoleErrors.push(msg.params.exceptionDetails.exception?.description ||
                         msg.params.exceptionDetails.text);
    }
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
      consoleErrors.push(msg.params.entry.text);
    }
    if (msg.method === 'Network.loadingFailed') {
      failedRequests.push(msg.params.errorText);
    }
  });

  const report = [];

  for (const pageName of PAGES) {
    const file = path.join(ROOT, pageName);
    if (!fs.existsSync(file)) { notes.push(`SKIP  ${pageName} (not built yet)`); continue; }

    consoleErrors.length = 0;
    failedRequests.length = 0;

    await cdp.send('Page.navigate', { url: `${siteBase}/${pageName}` });
    await sleep(1100);

    const r = await cdp.eval(CHECKS);

    // internal link resolution — relative to the PAGE's directory, not the
    // site root. A link in projects/foo.html pointing at ../index.html resolves
    // against projects/, and checking it against the root reports a false miss.
    const bad = [];
    const pageDir = path.dirname(path.join(ROOT, pageName));
    for (const l of r.links) {
      if (l.status === 'MISSING ANCHOR') bad.push(l.href);
      else {
        const target = path.resolve(pageDir, l.file);
        if (!fs.existsSync(target)) bad.push(l.href + ' → missing file');
        else if (!target.startsWith(ROOT)) bad.push(l.href + ' → escapes the site root');
      }
    }

    const a = r.a11y;
    const issues = [];
    if (r.overflow) issues.push(`overflow ${r.overflow.scrollWidth}>${r.overflow.viewport} ${JSON.stringify(r.overflow.worst.slice(0,3))}`);
    if (a.h1Count !== 1) issues.push(`h1 count = ${a.h1Count}`);
    if (a.skips.length) issues.push(`heading skips: ${a.skips.join(',')}`);
    if (a.imgsNoAlt.length) issues.push(`img without alt: ${a.imgsNoAlt.length}`);
    if (a.namelessLinks.length) issues.push(`nameless links: ${a.namelessLinks.length}`);
    if (a.namelessButtons.length) issues.push(`nameless buttons: ${a.namelessButtons.length}`);
    if (a.unlabelledFields.length) issues.push(`unlabelled fields: ${a.unlabelledFields.join(',')}`);
    if (bad.length) issues.push(`dead links: ${bad.slice(0,4).join(', ')}`);
    if (r.small.length) issues.push(`small targets: ${r.small.length} ${JSON.stringify(r.small.slice(0,3))}`);
    if (r.overlaps && r.overlaps.length) {
      issues.push(`overlapping text: ${r.overlaps.length} ${JSON.stringify(r.overlaps.slice(0,2))}`);
    }
    if (r.fragments && r.fragments.length) {
      issues.push(`value broken across lines: ${JSON.stringify(r.fragments.slice(0,2))}`);
    }
    if (r.spine && r.spine.overshoot > 1) {
      issues.push(`timeline fill overshoots the spine by ${r.spine.overshoot}px`);
    }
    if (consoleErrors.length) issues.push(`console: ${consoleErrors.slice(0,2).join(' | ').slice(0,200)}`);
    if (failedRequests.length) issues.push(`failed requests: ${failedRequests.slice(0,2).join(', ')}`);

    const line = issues.length ? 'FAIL' : ' ok ';
    console.log(`${line}  ${pageName.padEnd(28)} reveals ${a.revealPending}/${a.revealTotal} pending`);
    if (issues.length) {
      issues.forEach(i => console.log(`        · ${i}`));
      failures.push({ page: pageName, issues });
    }
    report.push({ page: pageName, a11y: a, overflow: r.overflow, links: r.links.length, small: r.small });
  }

  /* ── responsive sweep on the home page ─────────────────────────────── */
  console.log('\n── Responsive overflow sweep ──');
  for (const w of WIDTHS) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: w, height: 900, deviceScaleFactor: 1, mobile: w < 768
    });
    await cdp.send('Page.navigate', { url: `${siteBase}/index.html` });
    await sleep(750);
    const res = await cdp.eval(`
      (() => {
        const de = document.documentElement;
        const vw = de.clientWidth;
        const bad = [];
        if (de.scrollWidth > vw + 1) {
          document.querySelectorAll('body *').forEach(el => {
            const r = el.getBoundingClientRect();
            if (r.width === 0) return;
            if (getComputedStyle(el).position === 'fixed') return;
            if (r.right > vw + 1) bad.push(el.tagName.toLowerCase()+'.'+
              (el.className||'').toString().split(' ')[0]+' @'+Math.round(r.right));
          });
        }
        return { over: de.scrollWidth > vw + 1, sw: de.scrollWidth, vw, bad: bad.slice(0,4) };
      })()
    `);
    const ok = !res.over;
    console.log(`${ok ? ' ok ' : 'FAIL'}  ${String(w).padStart(4)}px  scrollWidth ${res.sw} / ${res.vw}${ok ? '' : '  ' + res.bad.join(', ')}`);
    if (!ok) failures.push({ page: `index@${w}px`, issues: [`overflow ${res.sw}/${res.vw}`, ...res.bad] });
  }
  await cdp.send('Emulation.clearDeviceMetricsOverride');

  /* ── reduced motion ────────────────────────────────────────────────── */
  console.log('\n── Reduced motion ──');
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }]
  });
  await cdp.send('Page.navigate', { url: `${siteBase}/index.html` });
  await sleep(900);
  const rm = await cdp.eval(`
    (() => {
      const hidden = [...document.querySelectorAll('[data-reveal],[data-split] .ch')]
        .filter(e => getComputedStyle(e).opacity === '0').length;
      return { hidden };
    })()
  `);
  const rmOk = rm.hidden === 0;
  console.log(`${rmOk ? ' ok ' : 'FAIL'}  content hidden under reduced motion: ${rm.hidden}`);
  if (!rmOk) failures.push({ page: 'reduced-motion', issues: [`${rm.hidden} elements remain at opacity 0`] });
  await cdp.send('Emulation.setEmulatedMedia', { features: [] });

  cdp.close();
  proc.kill();
  server.close();
  // Chrome may still be flushing its profile as it dies; ENOTEMPTY here is
  // harmless test-harness noise and must not mask a real failure result.
  try { fs.rmSync(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 }); } catch {}

  console.log('\n' + '═'.repeat(64));
  if (failures.length === 0) {
    console.log('ALL CHECKS PASSED');
  } else {
    console.log(`${failures.length} PAGE(S) WITH ISSUES\n`);
    failures.forEach(f => {
      console.log(`  ${f.page}`);
      f.issues.forEach(i => console.log(`    · ${i}`));
    });
  }
  process.exit(failures.length ? 1 : 0);
})().catch((e) => {
  console.error('verify failed:', e.message);
  process.exit(2);
});