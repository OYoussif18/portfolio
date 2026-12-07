/* ══════════════════════════════════════════════════════════════════════════
   NOCTURNE — site.config.js
   ─────────────────────────────────────────────────────────────────────────
   THE ONE FILE FOR SITE-WIDE IDENTITY VALUES.

   Everything that appears on more than one page lives here: the name, the
   role, the email address, the social links, the navigation labels.

   HOW IT WORKS
     The HTML contains sensible fallback text inside elements carrying a
     data-site attribute. This file overwrites them on load. If you never open
     this file, the site still works — it just shows the fallbacks.

     This means you can change your email address ONCE and every page,
     every footer and every contact link follows.

   Page-specific content (project copy, section text, bios) lives in the HTML
   next to the content it controls, marked with comment banners. That is
   deliberate: you edit a heading in index.html while reading index.html.

   See docs/CONTENT-EDITING.md for the full field map.
   ══════════════════════════════════════════════════════════════════════════ */

window.SITE_CONFIG = {

  /* ── Identity ───────────────────────────────────────────────────────────
     Replace these with your own. They populate the navigation, the footer,
     the hero, the about page and the contact page at once.

     The `href` values here are the SINGLE SOURCE OF TRUTH for navigation.
     Anything pointing into the Home page carries an `anchor`, which marks it
     as a Home SECTION rather than a separate page:

       index.html#work   → a Home section, tracked by visibility on Home
       about.html         → a standalone page, marked current when you are on it

     Two different states, handled separately by content.js. See the
     `nav` block below for how they are kept apart. */
  name:      'Rowan Vale',
  shortName: 'Vale',
  initials:  'RV',
  role:      'Creative Developer & Interface Designer',
  roleShort: 'Creative Developer',

  /* Lowercase, no protocol. Used to build the mailto: link. */
  email:     'hello@rowanvale.example',

  location:  'Lisbon, Portugal',
  timezone:  'WET / UTC+0',

  /* ── Availability badge ──────────────────────────────────────────────────
     Shown next to the name in the hero and on the contact page.
     Set to null to hide the badge entirely. */
  availability: {
    open: true,
    label: 'Available for select projects'
  },

  /* ── Social links ─────────────────────────────────────────────────────────
     Set any value to null to hide that link everywhere it appears.
     Replace "your-handle" and the example URLs with your own. */
  social: [
    { key: 'github',   label: 'GitHub',   handle: 'rowanvale',   url: 'https://github.com/your-handle',   cursor: 'Open' },
    { key: 'linkedin', label: 'LinkedIn', handle: 'rowanvale',   url: 'https://linkedin.com/in/your-handle', cursor: 'Open' },
    { key: 'dribbble', label: 'Dribbble', handle: 'rowanvale',   url: 'https://dribbble.com/your-handle', cursor: 'Open' },
    { key: 'bluesky',  label: 'Bluesky',  handle: '@rowanvale',  url: 'https://bsky.app/profile/your-handle', cursor: 'Open' }
  ],

  /* ── Navigation ──────────────────────────────────────────────────────────
     TWO KINDS OF ENTRY. The distinction is what keeps the active-state
     system honest, and it is worth understanding before you edit anything.

     1. SECTION — `href` ends in #anchor.
        A section of the Home page. On index.html these are tracked by which
        section is actually in view, and exactly one is active at a time.
        On any other page they are ordinary links and are never marked active.

     2. PAGE — `href` is a bare page with no anchor.
        A standalone page. It is marked current only while you are on that
        page, and it is never tracked by scroll position.

     `short` is the 2–7 character label used for the desktop rail, where the
     column is only 78px wide. `label` is what everything else reads.

     Order here is display order, so it also determines the reading order of
     the rail, the mobile sheet and the footer. */

  nav: [
    /* Home sections, in the order they appear on the page. */
    { label: 'Work',         href: 'index.html#work',         short: 'Work' },
    { label: 'Capabilities', href: 'index.html#capabilities', short: 'Caps' },
    { label: 'Approach',     href: 'index.html#approach',     short: 'Appro.' },
    { label: 'Kind words',   href: 'index.html#testimonials', short: 'Words' },

    /* Standalone pages. */
    { label: 'Studio',   href: 'about.html',   short: 'Studio' },
    { label: 'Contact',  href: 'contact.html', short: 'Contact' }
  ],

  /* ── Studio entry point ─────────────────────────────────────────────────
     Studio is the About page. It is reached from an explicit link rather
     than from the section rail, because it is a different kind of thing: the
     rail answers "where am I on this page", and Studio is not on this page.

     EDIT THIS TEXT to describe yourself in a few words. It appears on the
     Home page next to the Studio link. */
  studioTeaser: 'Ten years of practice, the method behind it, and the tools it comes down to.',

  /* ── Footer ─────────────────────────────────────────────────────────────── */
  footerNote: 'Independent designer and developer, working with small teams on interfaces that have to feel considered.',
  copyright: '© 2026 Rowan Vale. All rights reserved.',

  /* ── Demo disclaimer ──────────────────────────────────────────────────────
     This template ships with entirely fictional demo content — the person,
     the projects, the clients and the testimonials are all invented for the
     purposes of showing what the template can do.

     KEEP THIS VISIBLE until you have replaced the demo content.
     Once every project, client and testimonial is your own, set to false and
     the notice disappears from the footer. */
  showDemoNotice: true
};