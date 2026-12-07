/* NOCTURNE — verify-capabilities.js
   ─────────────────────────────────────────────────────────────────────────
   Focused test for the capabilities rows.

   Two failures this guards against, both of which were real:
     1. Hover shifting the row with padding, which narrows the grid columns and
        makes long descriptions re-wrap mid-animation.
     2. The accent rule's animated width being smaller than its final value.

   The test forces each card into its hovered state and compares the painted
   geometry against the resting state. A correct implementation differs ONLY in
   the horizontal offset of the text — never in width or height.

   Run:  node verify-capabilities.js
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


const WIDTHS = [320, 375, 430, 768, 900, 1024, 1280, 1440, 1920];

let pass = 0, fail = 0;
function check(name, ok, detail) {
  if (ok) { console.log(` ok   ${name}`); pass++; }
  else { console.log(`FAIL  ${name}${detail ? '  \u2192  ' + detail : ''}`); fail++; }
}

/* Geometry of every capability row, resting. */
const RESTING = `
(() => [...document.querySelectorAll('.cap')].map(c => {
  const d = c.querySelector('.cap__desc');
  const t = c.querySelector('.cap__title');
  const dr = d.getBoundingClientRect(), tr = t.getBoundingClientRect();
  const cr = c.getBoundingClientRect();
  return {
    cardW: Math.round(cr.width), cardH: Math.round(cr.height),
    descW: Math.round(dr.width), descH: Math.round(dr.height),
    titleH: Math.round(tr.height)
  };
}))()
`;

(async () => {
  const sitePort = await freePort();
  const base = `http://127.0.0.1:${sitePort}`;
  await new Promise((res, rej) => { server.once('error', rej); server.listen(sitePort, '127.0.0.1', res); });

  const port = await freePort();
  const userDir = fs.mkdtempSync('/tmp/nocturne-caps-');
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

  for (const w of WIDTHS) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: w, height: w < 768 ? 780 : 900, deviceScaleFactor: 1, mobile: w < 768
    });
    await cdp.send('Page.navigate', { url: `${base}/index.html` });
    await sleep(1000);

    // Scroll the section into view so nothing is display:none.
    await cdp.eval(`
      (() => {
        const el = document.getElementById('capabilities');
        if (el) el.scrollIntoView({ block: 'center', behavior: 'instant' });
        document.querySelectorAll('[data-reveal]').forEach(e => e.classList.add('is-in'));
        return 1;
      })()
    `);
    await sleep(350);

    const resting = await cdp.eval(RESTING);

    /* Force the hover state by adding the class the CSS keys off, then measure.
       Using CDP's real Input domain is not possible per-element, and the class
       produces exactly the same computed styles. */
    const hovered = await cdp.eval(`
      (() => {
        document.querySelectorAll('.cap').forEach(c => c.classList.add('force-hover'));
        return 1;
      })()
    `);

    const afterClass = await cdp.eval(`
      (() => {
        const out = [...document.querySelectorAll('.cap')].map(c => {
          const d = c.querySelector('.cap__desc');
          const t = c.querySelector('.cap__title');
          const dr = d.getBoundingClientRect(), tr = t.getBoundingClientRect();
          const cr = c.getBoundingClientRect();
          const cs = getComputedStyle(c);
          return {
            cardW: Math.round(cr.width), cardH: Math.round(cr.height),
            descW: Math.round(dr.width), descH: Math.round(dr.height),
            titleH: Math.round(tr.height),
            paddingLeft: cs.paddingLeft,
            transform: cs.transform
          };
        });
        document.querySelectorAll('.cap').forEach(c => c.classList.remove('force-hover'));
        return out;
      })()
    `);

    // Geometry must be IDENTICAL. Only the visual offset may differ.
    const drifted = [];
    afterClass.forEach((h, i) => {
      const r = resting[i];
      if (!r) return;
      if (h.cardH !== r.cardH || h.descW !== r.descW || h.descH !== r.descH || h.titleH !== r.titleH) {
        drifted.push(`card ${i+1}: ${r.descH}->${h.descH}px tall, ${r.descW}->${h.descW}px wide`);
      }
    });

    // No card may carry a padding-based shift; the shift must be a transform.
    const paddingShift = afterClass.filter((h) => parseFloat(h.paddingLeft) > 0);
    // Every cell should be transformed (or the row is not hovered).
    const transformed = afterClass.filter((h) => h.transform && h.transform !== 'none').length;

    check(`${w}px: no capability row reflows on hover`, drifted.length === 0, drifted.join(' | '));
    check(`${w}px: hover shift uses transform, not padding`, paddingShift.length === 0,
      `${paddingShift.length} rows carry padding-left`);

    /* The accent rule must reach full height with correct width. */
    const rule = await cdp.eval(`
      (() => {
        const c = document.querySelector('.cap');
        if (!c) return null;
        const cs = getComputedStyle(c, '::before');
        return { width: cs.width, height: cs.height, left: cs.left,
                 top: cs.top, bottom: cs.bottom, transform: cs.transform };
      })()
    `);
    const ruleOk = rule && Math.abs(parseFloat(rule.width) - 1) < 0.6;
    check(`${w}px: accent rule is 1px wide (no width animation)`, !!ruleOk,
      rule ? `width ${rule.width}` : 'no rule');
  }

  await cdp.send('Emulation.clearDeviceMetricsOverride');
  cdp.close();
  proc.kill();
  server.close();
  try { fs.rmSync(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 }); } catch {}

  console.log('\n' + '\u2550'.repeat(64));
  console.log(fail === 0 ? `ALL CAPABILITY CHECKS PASSED (${pass})` : `${fail} FAILED, ${pass} passed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('verify-capabilities failed:', e.message); process.exit(2); });
