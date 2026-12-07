# Installation

Everything here is optional. There is no build step, no package.json and
nothing to compile.

---

## 1 · Open it

**Just look at it**

Double-click `index.html`. Works in any modern browser.

**Serve it (better)**

Some browsers restrict features on `file://` URLs. Serving the folder is
closer to how it will actually behave once deployed.

```bash
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

Prefer not to use Python? Any of these do the same job:

```bash
npx serve .                    # Node
php -S localhost:8000          # PHP
ruby -run -e httpd . -p 8000   # Ruby
```

To stop the server, press `Ctrl+C` in the terminal.

---

## 2 · What you need to know

**Nothing to learn before editing.** The files are plain HTML, CSS and
JavaScript. Open them in any text editor — VS Code, Sublime Text, even
Notepad — and edit.

The one file you will edit most is `assets/js/site.config.js`. It holds your
name, email and links. See [CUSTOMIZATION.md](CUSTOMIZATION.md).

---

## 3 · Check it works

Open the browser console (F12 on Windows and Linux, Cmd+Opt+I on macOS) and
confirm it is empty. The template ships with no console errors or warnings.

If you see a warning about the manifest or a missing icon, you are serving from
a folder other than the project root — `site.webmanifest` and `assets/img/`
must sit alongside `index.html`.

---

## 4 · Optional: run the checks

A QA harness is included. It is a development tool with no runtime role — it
does nothing when the site is served, and you can delete it.

```bash
node verify.js                  # console, links, a11y, overflow, reduced motion
node verify-nav.js              # navigation state machine
node verify-capabilities.js     # capability row geometry
```

`verify.js` checks every page for console errors, dead links, missing alt text,
heading-hierarchy problems, unlabelled form fields, small touch targets,
overlapping text boxes and horizontal overflow at nine viewport widths, then
re-tests the site with reduced motion emulated.

`verify-nav.js` and `verify-capabilities.js` are focused harnesses for the two
most fragile systems — the navigation state machine and the capability rows.
Run all three after any significant edit.

Requires Node and a local Chrome or Chromium. Output looks like:

```
 ok   index.html                   reveals 25/29 pending
 ok   about.html                   reveals 17/19 pending
...
 ok    1920px  scrollWidth 1920 / 1920

── Reduced motion ──
 ok   content hidden under reduced motion: 0

════════════════════════════════════════════════════════════════
ALL CHECKS PASSED
```

Run it again after you finish editing.

---

## 5 · The contact form

### How it works out of the box

The form has **no backend**. On submit it validates the fields, then builds a
`mailto:` link containing a pre-filled message and hands it to the visitor's
mail client. Nothing is sent from the page, nothing is stored, and no
third-party service is involved.

This is deliberate. It means the template works on any static host with no
server and no configuration, and a visitor's message never reaches a service
they did not choose to trust.

For most portfolio sites this is genuinely enough — enquiries are low-volume
and the visitor is writing to a specific person anyway.

### Swapping in a real form handler

If you would rather collect submissions directly, replace the `data-form`
attribute's handler. In `assets/js/main.js`, find module 10 and replace the
`form.addEventListener('submit', …)` body with a `fetch()` to your endpoint.

**Netlify Forms** — no backend at all, submissions land in your Netlify admin:

```html
<form class="form" name="enquiry" method="POST" data-netlify="true">
  <input type="hidden" name="form-name" value="enquiry">
  ...
</form>
```

Add the same hidden input to any static HTML form on the site. No JavaScript
needed. Remember to delete `data-form` so the mailto handler does not also run.

**Formspree, Basin, Web3Forms** — paste the endpoint they give you:

```js
fetch('https://formspree.io/f/YOUR_ID', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(Object.fromEntries(new FormData(form)))
});
```

Whichever you choose, keep the validation and the `.form-success` panel — both
work with any handler and they are what makes the form usable without a mouse.

### If you leave the default

Change the destination address in one place:

```js
// assets/js/site.config.js
email: 'hello@rowanvale.example',
```

That is what every `mailto:` on every page uses.

---

## 6 · Optional: use the page generators

Two generator scripts exist. Neither is required to use the template — you can
edit the HTML directly and ignore them.

**`tools/make-art.js`** generates the ten demo project images as SVG.

```bash
python3 tools/make-art.js
```

**`tools/make-pages.js`** generates the case studies, the about page, the
contact page and the 404.

```bash
node tools/make-pages.js
```

Two reasons they exist:

- *Case studies.* Six files × 200 lines of identical structure is duplication
  to keep in sync. Generating them means the layout is fixed in one place. Edit
  `tools/project-data.js` and re-run.
- *Chrome.* The navigation, footer and mobile bar are identical on all ten
  pages and must stay identical — if the rail changes on one page and not the
  others, the site stops feeling like one product. The generator defines that
  chrome once.

**A warning:** running `make-pages.js` overwrites `about.html`,
`contact.html`, `404.html` and everything in `projects/`. `index.html` is
hand-written and is **never** touched. If you edit those pages directly, either
skip the generator or fold your changes back into `make-pages.js` first.

---

## 7 · Deploying

See [DEPLOYMENT.md](DEPLOYMENT.md) for full instructions.

The short version: your entire site is a folder of files, so any static host
works.

```bash
# Netlify — drag the folder onto app.netlify.com/drop, or:
netlify deploy --prod --dir .

# Vercel
vercel --prod

# GitHub Pages — push the folder to a repo and enable Pages in settings

# Anything else — upload the folder over FTP or SFTP
```

Before your first deploy, work through the checklist in the main
[README](../README.md) — particularly setting the canonical URL and replacing
`example.com` in every `<head>`.

---

## Troubleshooting

**The page is unstyled**
The CSS paths are relative. Open the site from the project root, not from
inside `assets/`.

**Fonts look wrong, or text jumps on load**
The `assets/fonts/` folder is missing or incomplete. It must sit next to
`assets/css/`. Check the console for 404s on `.woff2`.

**The background field is not moving**
Check `prefers-reduced-motion` — under `reduce` the field is deliberately
static. Also confirm it only runs above the fold; it pauses when scrolled away.

**A project image shows a broken icon**
The file is missing from `assets/img/projects/`. The demo images are generated,
so run `python3 tools/make-art.js` if you deleted them.

**The navigation links 404 on a case-study page**
Something rewrote the relative paths. A page in `projects/` needs
`../index.html`, not `index.html`. If you added a page by hand, copy the
relative prefixes from an existing case study.

**"Rowan Vale" still appears after I changed the name**
Two places hold the name. `site.config.js` handles the shared values; the
`<title>`, meta description and fallback text inside each `<head>` are
hard-coded, because they must be correct before JavaScript runs. Search the
HTML for `Rowan Vale`.

**My email did not change**
Same reason — the fallback text inside the HTML. Search for
`hello@rowanvale.example`.