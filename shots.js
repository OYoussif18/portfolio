/* ══════════════════════════════════════════════════════════════════════════
   NOCTURNE — shots.js
   ─────────────────────────────────────────────────────────────────────────
   Screenshot harness. Development tool with no runtime role.

   Captures every page at a set of widths so layout regressions are visible
   rather than inferred. Unlike a browser screenshot tool, this disables
   scroll-triggered reveals before capturing, because a full-page capture never
   scrolls and the reveals would otherwise all still be at opacity 0.

       node shots.js              # all pages, all widths
       node shots.js index         # one page
       node shots.js index 375     # one page, one width
   ══════════════════════════════════════════════════════════════════════════ */

const { spawn } = require('child_process');
const http = require('http');
const path = require('path');
const fs = require('fs');
const net = require('net');
const crypto = require('crypto');

const ROOT = __dirname;
const OUT = path.join(ROOT, '.shots');

const PAGES = ['index.html', 'about.html', 'contact.html',
  'projects/tideline.html', '404.html'];
const WIDTHS = [375, 768, 1280, 1920];

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json'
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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findChrome() {
  for (const c of ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('No Chrome or Chromium found.');
}

function freePort() {
  return new Promise((res) => {
    const s = net.createServer();
    s.listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => res(p));
    });
  });
}

function getJSON(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let d = '';
      res.on('data', (c) => (d += c));
      res.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { reject(e); } });
    }).on('error', reject);
  });
}

/* Minimal WebSocket client — CDP speaks it, and this avoids a dependency. */
class CDP {
  constructor(wsUrl) {
    const u = new URL(wsUrl);
    this.sock = net.connect(Number(u.port), u.hostname);
    this.id = 0;
    this.pending = new Map();
    this.buf = Buffer.alloc(0);
    this.upgraded = false;
    this.ready = new Promise((resolve, reject) => {
      const key = crypto.randomBytes(16).toString('base64');
      this.sock.on('connect', () => this.sock.write(
        `GET ${u.pathname}${u.search} HTTP/1.1\r\nHost: ${u.host}\r\n` +
        `Upgrade: websocket\r\nConnection: Upgrade\r\n` +
        `Sec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`));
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

(async () => {
  /* Accept "index", "index.html" or "projects/tideline" — a bare name with no
     extension must not become a 404, which silently produces a screenshot of
     the error page rather than an obvious failure. */
  let argPage = process.argv[2];
  if (argPage && !/\.html$/.test(argPage)) argPage += '.html';
  const argW = process.argv[3] ? parseInt(process.argv[3], 10) : null;
  const pages = argPage ? [argPage] : PAGES;
  const widths = argW ? [argW] : WIDTHS;

  for (const p of pages) {
    if (!fs.existsSync(path.join(ROOT, p))) {
      console.error(`No such page: ${p}`);
      process.exit(2);
    }
  }

  fs.mkdirSync(OUT, { recursive: true });

  const sitePort = await freePort();
  const base = `http://127.0.0.1:${sitePort}`;
  await new Promise((res, rej) => { server.once('error', rej); server.listen(sitePort, '127.0.0.1', res); });

  const port = await freePort();
  const userDir = fs.mkdtempSync('/tmp/nocturne-shots-');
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

  let count = 0;
  for (const page of pages) {
    for (const w of widths) {
      const h = w < 768 ? 780 : 900;
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: w, height: h, deviceScaleFactor: 1, mobile: w < 768
      });
      await cdp.send('Page.navigate', { url: `${base}/${page}` });
      await sleep(1100);

      /* Resolve every scroll-triggered reveal and load every lazy image, then
         settle. Without this a full-page capture is mostly black, because the
         IntersectionObserver never fires for content the capture does not
         scroll through. */
      await cdp.eval(`(async () => {
        document.querySelectorAll('[data-reveal],[data-split]').forEach(e => {
          e.classList.add('is-in');
          e.querySelectorAll('.ch').forEach(c => c.classList.add('is-in'));
        });
        document.querySelectorAll('[data-step]').forEach(e => e.classList.add('is-in'));
        const spine = document.querySelector('[data-spine]');
        if (spine) spine.style.height = '76%';
        const fill = document.querySelector('[data-rail-fill]');
        if (fill) fill.style.height = '35%';
        document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; });
        window.scrollTo(0, 0);
        return 1;
      })()`);
      await sleep(700);

      const name = page.replace(/\//g, '-').replace('.html', '') + '-' + w + '.png';
      const file = path.join(OUT, name);
      const shot = await cdp.send('Page.captureScreenshot', {
        format: 'png', captureBeyondViewport: true, fromSurface: true
      });
      fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
      count++;
      console.log(`  ${name.padEnd(34)} ${(fs.statSync(file).size / 1024).toFixed(0).padStart(5)} KB`);
    }
  }

  await cdp.send('Emulation.clearDeviceMetricsOverride');
  cdp.close();
  proc.kill();
  server.close();
  try { fs.rmSync(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 }); } catch {}

  console.log(`\n${count} screenshots -> ${OUT}\n`);
  process.exit(0);
})().catch((e) => { console.error('shots failed:', e.message); process.exit(2); });