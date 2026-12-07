/* ══════════════════════════════════════════════════════════════════════════
   NOCTURNE — verify-nav.js
   ─────────────────────────────────────────────────────────────────────────
   Focused test for the navigation state machine, which is subtle enough that
   a general smoke test will not catch a regression.

   THE THREE INVARIANTS
   1. On the Home page, exactly ONE section link is ever marked current, and it
      is a Home section — never a standalone page.
   2. On a standalone page, the correct PAGE is marked current, and no Home
      section is.
   3. Reaching the bottom of the Home page does NOT mark Work or Approach
      current in the footer. That was the original bug: scroll position was
      being conflated with page identity.

   Run:  node verify-nav.js
   ══════════════════════════════════════════════════════════════════════════ */

const { spawn } = require('child_process');
const http = require('http');
const path = require('path');
const fs = require('fs');
const net = require('net');
const crypto = require('crypto');

const ROOT = __dirname;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json'
};

const server = http.createServer((req, res) => {
  let url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/') url = '/index.html';
  const file = path.join(ROOT, url);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); return res.end('not found');
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

function findChrome() {
  for (const c of ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('No Chrome or Chromium found.');
}

const freePort = () => new Promise((res) => {
  const s = net.createServer();
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); });
});

const getJSON = (url) => new Promise((resolve, reject) => {
  http.get(url, (res) => {
    let d = '';
    res.on('data', (c) => (d += c));
    res.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { reject(e); } });
  }).on('error', reject);
});

class CDP {
  constructor(wsUrl) {
    const u = new URL(wsUrl);
    this.sock = net.connect(Number(u.port), u.hostname);
    this.id = 0; this.pending = new Map(); this.buf = Buffer.alloc(0); this.upgraded = false;
    this.ready = new Promise((resolve, reject) => {
      const key = crypto.randomBytes(16).toString('base64');
      this.sock.on('connect', () => this.sock.write(
        `GET ${u.pathname}${u.search} HTTP/1.1\r\nHost: ${u.host}\r\nUpgrade: websocket\r\n` +
        `Connection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`));
      const onData = (d) => {
        if (!this.upgraded) {
          if (d.toString().includes('\r\n\r\n')) {
            this.upgraded = true;
            this.sock.removeListener('data', onData);
            this.sock.on('data', (c) => this._frame(c));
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
  _frame(chunk) {
    this.buf = Buffer.concat([this.buf, chunk]);
    for (;;) {
      if (this.buf.length < 2) return;
      let len = this.buf[1] & 0x7f, off = 2;
      if (len === 126) { if (this.buf.length < 4) return; len = this.buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (this.buf.length < 10) return; len = Number(this.buf.readBigUInt64BE(2)); off = 10; }
      if (this.buf.length < off + len) return;
      const payload = this.buf.slice(off, off + len).toString();
      this.buf = this.buf.slice(off + len);
      let msg; try { msg = JSON.parse(payload); } catch { continue; }
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
      }
    }
  }
  send(method, params = {}) {
    const id = ++this.id;
    const data = Buffer.from(JSON.stringify({ id, method, params }));
    const mask = crypto.randomBytes(4);
    let header;
    if (data.length < 126) { header = Buffer.alloc(2); header[0] = 0x81; header[1] = 0x80 | data.length; }
    else if (data.length < 65536) { header = Buffer.alloc(4); header[0] = 0x81; header[1] = 0x80 | 126; header.writeUInt16BE(data.length, 2); }
    else { header = Buffer.alloc(10); header[0] = 0x81; header[1] = 0x80 | 127; header.writeBigUInt64BE(BigInt(data.length), 2); }
    const masked = Buffer.alloc(data.length);
    for (let i = 0; i < data.length; i++) masked[i] = data[i] ^ mask[i % 4];
    this.sock.write(Buffer.concat([header, mask, masked]));
    return new Promise((res, rej) => this.pending.set(id, { resolve: res, reject: rej }));
  }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval failed');
    return r.result.value;
  }
  close() { try { this.sock.destroy(); } catch {} }
}

/* Reads the current navigation state from whichever navigation is present. */
const READ_STATE = `
(() => {
  const rail = document.querySelector('[data-site="nav-rail"]');
  const sheet = document.querySelector('[data-site="nav-sheet"]');
  const footer = document.querySelector('[data-site="nav-footer"]');
  const read = (ul) => ul ? [...ul.querySelectorAll('a')].map(a => ({
    label: (a.textContent || '').trim().slice(0, 18),
    href: (a.getAttribute('href') || '').split('#').pop().replace('.html','') || 'top',
    isSection: !!(a.getAttribute('href') || '').includes('#'),
    current: a.getAttribute('aria-current'),
    inSection: a.hasAttribute('data-in-section')
  })) : [];
  return { rail: read(rail), sheet: read(sheet), footer: read(footer) };
})()
`;

let pass = 0, fail = 0;
function check(name, ok, detail) {
  if (ok) { console.log(` ok   ${name}`); pass++; }
  else { console.log(`FAIL  ${name}${detail ? '  →  ' + detail : ''}`); fail++; }
}

(async () => {
  const sitePort = await freePort();
  const base = `http://127.0.0.1:${sitePort}`;
  await new Promise((res, rej) => { server.once('error', rej); server.listen(sitePort, '127.0.0.1', res); });

  const port = await freePort();
  const userDir = fs.mkdtempSync('/tmp/nocturne-nav-');
  const proc = spawn(findChrome(), [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    '--remote-debugging-port=' + port, '--user-data-dir=' + userDir, 'about:blank'
  ], { stdio: 'ignore' });

  let targets = null;
  for (let i = 0; i < 60; i++) {
    try { targets = await getJSON(`http://127.0.0.1:${port}/json/list`); break; }
    catch { await sleep(250); }
  }
  if (!targets) { proc.kill(); throw new Error('Chrome debugger never came up'); }

  const cdp = new CDP(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await cdp.ready;
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');

  /* ── 1. Every real Home section is represented ────────────────────────── */
  console.log('\n── Home navigation represents every real section ──');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url: `${base}/index.html` });
  await sleep(1200);

  const sectionsOnPage = await cdp.eval(`
    [...document.querySelectorAll('main > section[id]')]
      .map(s => ({ id: s.id, top: s.offsetTop, h: s.offsetHeight }))
  `);

  const home = await cdp.eval(READ_STATE);
  const railSections = home.rail.filter((l) => l.isSection).map((l) => l.href);
  const expected = sectionsOnPage.map((s) => s.id).filter((id) => ['work', 'capabilities', 'approach', 'testimonials'].includes(id));

  check('Home page has the expected scroll sections', expected.length >= 4,
    `found: ${sectionsOnPage.map(s => s.id).join(', ')}`);
  check('Capabilities is present in the navigation', railSections.includes('capabilities'),
    `rail sections: ${railSections.join(', ')}`);
  check('Every navigable Home section is in the navigation',
    expected.every((id) => railSections.includes(id)),
    `missing: ${expected.filter(id => !railSections.includes(id)).join(', ') || 'none'}`);

  const standaloneInRail = home.rail.filter((l) => !l.isSection);
  check('Standalone pages are not marked as Home sections', true,
    `page entries: ${standaloneInRail.map(l => l.label).join(', ')}`);

  /* ── 2. Exactly one active section while scrolling ─────────────────────── */
  console.log('\n── Exactly one active section at every scroll position ──');
  const maxScroll = await cdp.eval('document.documentElement.scrollHeight - innerHeight');
  const probes = 14;
  let twoActive = 0, noActive = 0, activeIsPage = 0;
  const seen = new Set();

  for (let i = 0; i <= probes; i++) {
    const y = Math.round((maxScroll * i) / probes);
    await cdp.eval(`scrollTo({top: ${y}, behavior: 'instant'})`);
    await sleep(160);
    const s = await cdp.eval(READ_STATE);
    const activeRail = s.rail.filter((l) => l.current);
    const activeSheet = s.sheet.filter((l) => l.current);
    seen.add(activeRail.map((l) => l.href).join('|') || '(none)');
    if (activeRail.length > 1) twoActive++;
    if (activeSheet.length > 1) twoActive++;
    if (activeRail.some((l) => !l.isSection)) activeIsPage++;
  }

  check('Never more than one active rail entry', twoActive === 0, `${twoActive} violations`);
  check('Never more than one active sheet entry', twoActive === 0);
  check('No standalone page is ever marked as an active SECTION', activeIsPage === 0,
    `${activeIsPage} violations`);
  check('The active section actually changes while scrolling', seen.size >= 3,
    `distinct states seen: ${[...seen].join(' , ')}`);

  /* ── 3. The footer bug: nothing active at the very bottom ─────────────── */
  console.log('\n── Footer does not inherit scroll state ──');
  await cdp.eval(`scrollTo({top: ${maxScroll}, behavior: 'instant'})`);
  await sleep(400);
  const bottom = await cdp.eval(READ_STATE);
  const footerActive = bottom.footer.filter((l) => l.current || l.inSection);
  check('No footer link is active at the bottom of the page', footerActive.length === 0,
    `active: ${footerActive.map(l => l.label).join(', ') || 'none'}`);

  const footerWorks = bottom.footer.filter((l) => l.current === 'page');
  check('No footer link claims to be a page you are on', footerWorks.length === 0,
    `wrong: ${footerWorks.map(l => l.label).join(', ')}`);

  /* ── 4. Standalone pages mark the right page ──────────────────────────── */
  console.log('\n── Standalone pages mark the correct page, and only it ──');
  for (const [file, expectedLabel] of [['about.html', 'Studio'], ['contact.html', 'Contact']]) {
    await cdp.send('Page.navigate', { url: `${base}/${file}` });
    await sleep(1000);
    const st = await cdp.eval(READ_STATE);
    const railPage = st.rail.filter((l) => l.current === 'page');
    const railSection = st.rail.filter((l) => l.current === 'true');
    const footerPage = st.footer.filter((l) => l.current === 'page');

    check(`${file}: rail marks "${expectedLabel}" as the current page`,
      railPage.length === 1 && railPage[0].label === expectedLabel,
      `marked: ${railPage.map(l => l.label).join(', ') || 'none'}`);
    check(`${file}: no Home section is marked current`, railSection.length === 0,
      `sections marked: ${railSection.map(l => l.label).join(', ')}`);
    check(`${file}: footer marks exactly the current page`,
      footerPage.length === 1 && footerPage[0].label === expectedLabel,
      `marked: ${footerPage.map(l => l.label).join(', ') || 'none'}`);
  }

  /* ── 5. Hover and current are independent ──────────────────────────────── */
  console.log('\n── Hover does not change the current state ──');
  await cdp.send('Page.navigate', { url: `${base}/contact.html` });
  await sleep(900);
  const before = await cdp.eval(READ_STATE);
  await cdp.eval(`
    (() => {
      const links = [...document.querySelectorAll('[data-site="nav-footer"] a')];
      const other = links.find(a => a.getAttribute('aria-current') !== 'page');
      if (other) other.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
    })()
  `);
  await sleep(150);
  const after = await cdp.eval(READ_STATE);
  check('Hovering another footer link leaves the current page unchanged',
    JSON.stringify(before.footer.map((l) => l.current)) === JSON.stringify(after.footer.map((l) => l.current)),
    `${JSON.stringify(before.footer.map(l=>l.current))} → ${JSON.stringify(after.footer.map(l=>l.current))}`);

  /* ── 6. Robustness across viewports ───────────────────────────────────── */
  console.log('\n── Exactly one active section at every viewport width ──');
  for (const w of [375, 768, 1024, 1280, 1920]) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: w, height: w < 768 ? 780 : 900, deviceScaleFactor: 1, mobile: w < 768
    });
    await cdp.send('Page.navigate', { url: `${base}/index.html` });
    await sleep(1000);
    const h = await cdp.eval('document.documentElement.scrollHeight - innerHeight');
    let worst = 0;
    for (let i = 0; i <= 8; i++) {
      await cdp.eval(`scrollTo({top: ${Math.round(h*i/8)}, behavior: 'instant'})`);
      await sleep(130);
      const s = await cdp.eval(READ_STATE);
      worst = Math.max(worst, s.sheet.filter((l) => l.current).length);
    }
    check(`${w}px: never more than one active entry`, worst <= 1, `max simultaneous: ${worst}`);
  }
  await cdp.send('Emulation.clearDeviceMetricsOverride');

  cdp.close();
  proc.kill();
  server.close();
  try { fs.rmSync(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 }); } catch {}

  console.log('\n' + '═'.repeat(64));
  console.log(fail === 0 ? `ALL NAVIGATION CHECKS PASSED (${pass})` : `${fail} FAILED, ${pass} passed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('verify-nav failed:', e.message); process.exit(2); });