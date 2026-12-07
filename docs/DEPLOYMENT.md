# Deployment

Your whole site is a folder of files. No server, no database, no build step,
no environment variables. Any static host will serve it.

---

## Before you deploy

Do this first — most of it is one-time.

**1. All your content is in.**

```bash
grep -rniE "rowan vale|oy18|lorem ipsum|example\.com|placeholder name|northwind|cassini" \
  --include="*.html" --include="*.js" .
```

Anything that comes back is still demo content. See
[CONTENT-EDITING.md](CONTENT-EDITING.md).

**2. Your domain is set** in every `<head>`:

```bash
grep -rn "example.com" --include="*.html" .
```

Replace with your real domain. Both `<link rel="canonical">` and
`og:url` need it — relative paths are not resolved by most platforms.

**3. The demo notice is off:**

```js
// assets/js/site.config.js
showDemoNotice: false,
```

**4. The checks pass:**

```bash
node verify.js
```

**5. Test in a browser** at least once, after all of the above.

---

## Netlify

**Easiest.** Free tier, HTTPS, a real CDN, no configuration.

**By drag and drop**

Go to <https://app.netlify.com/drop> and drop the project folder. You get a
live URL immediately.

**By CLI**

```bash
npm install -g netlify-cli
netlify login
netlify deploy --prod --dir .
```

**Custom domain**

Netlify → your site → Domain settings → Add a custom domain. DNS is configured
for you. HTTPS is issued automatically.

**Forms, if you want them**

Rename the form's opening tag in `contact.html` and add a hidden input:

```html
<form class="form" name="enquiry" method="POST" data-netlify="true">
  <input type="hidden" name="form-name" value="enquiry">
```

Remove `data-form` so the built-in mailto handler does not also run.
Submissions appear in Netlify → Forms.

---

## Vercel

Free tier, instant HTTPS, good previews on every push.

```bash
npm install -g vercel
vercel          # preview
vercel --prod   # production
```

Or import the repository at <https://vercel.com/new>. Zero config for a static
site — no build command, output directory or framework preset to choose.

**Custom domain**

Vercel → Settings → Domains → Add. Update DNS as instructed.

---

## GitHub Pages

Free, and good if the project lives in a repository anyway.

**1. Create a repository** and push the folder to its root.

```bash
cd developer-portfolio-template
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOU/REPO.git
git push -u origin main
```

**2. Enable Pages**

Repository → Settings → Pages → Source: *Deploy from a branch* → branch
`main`, folder `/ (root)` → Save.

Your site appears at `https://YOU.github.io/REPO/`.

**Custom domain**

Settings → Pages → Custom domain → `yourdomain.com`. Add the CNAME record GitHub
shows, then Settings → Pages → tick *Enforce HTTPS*.

**⚠ Project pages live under a subpath.** Links like `assets/css/theme.css` work,
but absolute paths beginning `/` will 404. The template uses relative paths
throughout, specifically so it works on GitHub Pages without modification. Keep
it that way if you deploy here.

---

## Cloudflare Pages

Free, fast, and generous bandwidth.

```bash
npm install -g wrangler
wrangler pages deploy . --project-name your-portfolio
```

Or connect the repository in the Cloudflare dashboard. Build command: none.
Output directory: `/`.

---

## Traditional hosting

Any shared host with Apache or Nginx. Upload with FTP or SFTP.

```bash
scp -r ./index.html ./about.html ./contact.html ./404.html \
       ./projects ./assets ./site.webmanifest YOU@host:/public_html/
```

**On Apache**, add `.htaccess` in the document root:

```apache
# 404 handling
ErrorDocument 404 /404.html

# correct MIME type for web manifests
AddType application/manifest+json .webmanifest

# long cache for assets, short for HTML
<FilesMatch "\.(css|js|woff2|svg|png|jpg|webp)$">
  Header set Cache-Control "public, max-age=31536000, immutable"
</FilesMatch>
<FilesMatch "\.html$">
  Header set Cache-Control "public, max-age=0, must-revalidate"
</FilesMatch>

# force HTTPS
RewriteEngine On
RewriteCond %{HTTPS} !=on
RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
```

The `.htaccess` matters more than it looks: without `ErrorDocument 404`, a
dead link shows the host's default error page instead of your `404.html`.

---

## Subdirectory hosting

If the site will not sit at the domain root — `example.com/portfolio/` — the
relative paths throughout already handle it. Verify the canonical URLs, which
are absolute and do not.

`404.html` is the exception: it uses root-relative asset paths (`/assets/...`)
so a missing nested URL still loads the page. If the site lives under a
subpath, prefix those paths with your base (for example `/portfolio/assets/...`).
Also replace the `example.com` host in `robots.txt` and `sitemap.xml`.

---

## Performance

**Enable compression.** Every serious host does this by default, but Netlify
and Vercel need it spelled out for some file types. Brotli or gzip typically
takes 265 KB down to about 90 KB.

**Long cache headers on hashed assets** — shown in the Apache config above.
Without them, returning visitors re-download everything on every visit.

**HTTP/2 or HTTP/3** — automatic on all the hosts above. Do not configure it
manually.

**No build step is also a performance feature.** Nothing to compile, no
critical-CSS inlining to get wrong, no hydration cost. What you upload is what
the browser gets.

---

## After you deploy

Check these on the live URL:

**Console is clean.** Open DevTools on every page. Zero errors, zero warnings.

**The custom domain works** and forces HTTPS.

**A shared link preview works.** Paste the URL into
<https://www.opengraph.xyz> or a Slack channel — the OG image should appear.

**The 404 page works.** Visit a URL that does not exist.

**It works on a phone.** Use your browser's device emulation, or open it on a
real device. Check the hero typography, the mobile menu and the project cards.

**Reduced motion works.** Turn the setting on at the OS level and reload. The
site must remain fully readable — no content may depend on an animation.

---

## Keeping the files tidy

**Exclude the dev tools from what you upload.** `verify.js` and `tools/` are
development aids with no runtime role. Uploading them is harmless but
unnecessary. Add a `.gitignore` if you version the project:

```
node_modules/
.DS_Store
Thumbs.db
.verify-cache/
```

**Keep the source.** Upload the folder as-is; there is no compiled output to
lose. Your editable files *are* your production files.

---

## Troubleshooting

**The site works locally but not deployed**
Almost always a case-sensitivity problem. Linux servers distinguish
`Style.css` from `style.css`; macOS and Windows do not, so a path that works on
your machine 404s on the server. Check the console for 404s and compare the
paths character by character.

**The manifest 404s**
`site.webmanifest` must sit next to `index.html`, and your host must serve
`.webmanifest` as `application/manifest+json`. Some servers do not by default —
add the MIME type.

**Fonts load locally but not deployed**
Check the console. Usually a 404 on the `.woff2`, and almost always a
case-sensitivity issue again. If it is a CORS error, confirm the `crossorigin`
attribute is on the `<link rel="preload">` — fonts are always fetched in CORS
mode, even same-origin.

**A 404 page does not appear**
Set the host's 404 handler. On Apache that is the `ErrorDocument` line above; on
Netlify and Vercel, a `404.html` in the root is picked up automatically.

**GitHub Pages breaks on subpaths**
Something is using an absolute path. Search for `src="/` and `href="/` and make
them relative.

**Blank page in production but fine locally**
A JavaScript error. Open the console. The most common cause is a missing file —
and because `content.js` is what renders your navigation and footer, a failure
there removes the chrome. Every element it writes into also has fallback text
in the HTML, so check whether the page is missing content or just the nav.