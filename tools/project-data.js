/* ══════════════════════════════════════════════════════════════════════════
   NOCTURNE — project data
   ─────────────────────────────────────────────────────────────────────────
   The single source of truth for every project, used by two generators:

     tools/make-pages.js   builds projects/*.html case-study pages
     index.html            is hand-written and lists the same six projects

   WHY A GENERATOR FOR THE CASE STUDIES
   Six near-identical 200-line HTML files is 1,200 lines of duplication to keep
   in sync. The structure — hero, overview, challenge, approach, technologies,
   figures, outcomes, next-project link — is identical every time; only the
   words change. Generating them means the layout is fixed in one place, so a
   design change lands on all six at once.

   index.html is NOT generated. The home page is where a buyer spends the most
   time, so it stays hand-written and easy to edit directly.

   TO EDIT A CASE STUDY
   Change the text here and re-run:
       node tools/make-pages.js
   Or edit the generated HTML directly — it will simply be overwritten next
   time you run the generator, so keep the generator in sync if you do.

   PROJECT DEPTH
   Only the first three entries have caseStudy: true and get a generated page.
   The rest set caseStudy: false and appear on the Work grid as cards without a
   destination. That asymmetry is deliberate: a portfolio reads as more credible
   when depth is uneven and honest than when every entry is padded to the same
   length. Generating three thin case studies to fill the grid would have meant
   inventing detail that does not exist.

   Set caseStudy: true on any of them to generate a page for it — the generator
   builds one automatically.

   ⚠ ALL PROJECTS, CLIENTS AND FIGURES BELOW ARE FICTIONAL DEMO CONTENT.
   See docs/CONTENT-EDITING.md.
   ══════════════════════════════════════════════════════════════════════════ */

module.exports = {

  /* Order here is the display order, and it defines the "next project" chain
     that wraps around at the end. */
  projects: [

    {
      slug: 'tideline',
      title: 'Tideline',
      category: 'Web Application',
      filter: 'product',
      year: '2025',
      role: 'Design & front-end engineering',
      duration: '14 weeks',
      client: 'Infrastructure tooling startup',
      cover: 'tideline-cover.svg',
      coverAlt: 'Tideline interface: a dark observability dashboard with three metric ' +
                'tiles, a large area chart with a live trace, and a glowing marker at the ' +
                'leading edge.',
      summary: 'An observability console for teams drowning in charts that tell them ' +
               'nothing. Rebuilt around one question: what changed, and when.',
      tech: ['React', 'TypeScript', 'D3', 'WebSocket', 'Vite'],

      overview:
        'Tideline began as an internal tool built by two engineers who were tired of ' +
        'paging each other to ask what had just broken. It worked. It was also ' +
        'unusable by anyone else — the information density was tuned entirely for the ' +
        'people who had built it, and every question required knowing which of nine ' +
        'charts held the answer.',

      challenge:
        'The team had eleven months of usage data and one consistent pattern: engineers ' +
        'opened the console, moved the mouse across a wall of panels, and closed it ' +
        'without acting. The charts were not wrong. They were answering questions nobody ' +
        'was asking. The real need was closer to "what is different from the last ten ' +
        'minutes, and does it matter?" — a question the existing layout made slower to ' +
        'answer than reading a Slack thread.',

      approach:
        'We rebuilt the console around a single always-present comparison: everything on ' +
        'screen is drawn relative to a movable time baseline. Moving the baseline is the ' +
        'only interaction; every panel responds to it. This turned a collection of charts ' +
        'into a single instrument, and it made "what changed" a one-second operation ' +
        'rather than a search. Live updates were kept off by default — an always-moving ' +
        'chart is impossible to read, so the stream is opt-in per panel.',

      figures: [
        {
          src: 'fig-system',
          alt: 'A design-token table listing accent colour, spacing scale and transition ' +
               'durations against the components each one applies to.',
          caption: 'Token table. Every value below is a CSS custom property, so the ' +
                   'console themes itself from a single stylesheet.',
          wide: true
        },
        {
          src: 'fig-detail',
          alt: 'A close crop of the console header showing a primary action button in its ' +
               'focus state, annotated with the control label.',
          caption: 'Focus state on the primary action. Keyboard reachability was a ' +
                   'requirement from the first sketch, not a later pass.',
          wide: false
        },
        {
          src: 'fig-mobile',
          alt: 'The same console layout shown at tablet and desktop widths, with the type ' +
               'scale adapting as the viewport narrows.',
          caption: 'The comparison strip collapses to a single stat on narrow screens ' +
                   'rather than shrinking to illegibility.',
          wide: true
        }
      ],

      outcomes: [
        { k: 'Time to answer', v: 'Under 10s',
          note: 'Median time from opening the console to identifying a changed service, measured against the previous version.' },
        { k: 'Panels per view', v: '9 → 3',
          note: 'Consolidated from nine simultaneous charts to three panels driven by one time control.' },
        { k: 'Keyboard complete', v: '100%',
          note: 'Every panel, filter and time control operable without a pointer.' }
      ],

      outcomeNote:
        'The team shipped this to its own users first and kept the old console available ' +
        'behind a flag for six weeks. Nothing needed to be migrated — the new layout ' +
        'was the same data through a different arrangement, which is the main reason ' +
        'the redesign was low-risk to begin with.'
    },

    {
      slug: 'halcyon',
      title: 'Halcyon',
      category: 'Design System',
      filter: 'system',
      year: '2025',
      role: 'Design systems & documentation',
      duration: '20 weeks (ongoing)',
      client: 'Fintech platform, nine product teams',
      cover: 'halcyon-cover.svg',
      coverAlt: 'Halcyon design system: three layered component sheets on a measured grid, ' +
                'showing interface controls, text rows and a column of colour swatches.',
      summary: 'A design system for a fintech platform with nine product teams and no ' +
               'shared vocabulary. 118 components, four themes, one set of decisions.',
      tech: ['React', 'TypeScript', 'Storybook', 'Style Dictionary', 'Figma'],

      overview:
        'Nine teams, four button components, three date pickers and no agreement about ' +
        'any of them. A previous attempt at a shared library had been abandoned after ' +
        'three months because migrating to it required rewriting every screen — the ' +
        'components shipped, but adopting them cost more than the duplication they were ' +
        'meant to remove.',

      challenge:
        'The failure of the first attempt was not technical, it was adoption. A system ' +
        'that only pays off after a full migration is a system nobody starts. So the ' +
        'requirement was not "build 118 components" — it was "make the system cheaper ' +
        'to adopt than to ignore, from the first component".',

      approach:
        'Everything was built so it could be adopted one piece at a time. Components are ' +
        'independently importable, carry no global style assumptions, and ship with a ' +
        'codemod for the most common hand-rolled variants. The token layer was separated ' +
        'from the component layer, so a team could take the colour and spacing decisions ' +
        'immediately and replace components over months. Documentation lives in the ' +
        'component file itself, so it cannot drift out of date.',

      figures: [
        {
          src: 'fig-system',
          alt: 'A token reference table showing colour, typography and spacing tokens ' +
               'with the components each applies to.',
          caption: 'The token layer. Teams can adopt this alone, with no component changes ' +
                   'at all, and see immediate consistency.',
          wide: true
        },
        {
          src: 'fig-detail',
          alt: 'A component detail crop showing a primary button in its focus state ' +
               'alongside two secondary variants.',
          caption: 'Focus state is defined on the component, not left to each consuming ' +
                   'team to remember.',
          wide: false
        }
      ],

      outcomes: [
        { k: 'Components', v: '118',
          note: 'Each independently importable, each documented in its own source file.' },
        { k: 'Teams adopting', v: '9 / 9',
          note: 'Adopted incrementally over two quarters, with no screen-level rewrite required.' },
        { k: 'Duplicate buttons', v: '4 → 1',
          note: 'Measured by component name across all nine repositories.' }
      ],

      outcomeNote:
        'The most useful measure was not adoption count but the codemod. Transformations ' +
        'that could run in CI were what got teams from "interested" to "migrating" — ' +
        'handbook documentation alone produced documentation nobody read.'
    },

    {
      slug: 'northbound',
      title: 'Northbound',
      category: 'Interactive Website',
      filter: 'interactive',
      year: '2024',
      role: 'Design & creative development',
      duration: '6 weeks',
      client: 'Coastal trail network',
      cover: 'northbound-cover.svg',
      coverAlt: 'Northbound: a large set of concentric arcs and radiating ticks on the ' +
                'right, balanced by a bold editorial headline and an index list on the left.',
      summary: 'Wayfinding for a coastal trail network with no signage, no app and a user ' +
               'base of mostly people over sixty. Two pages, no build step.',
      tech: ['HTML', 'CSS', 'SVG', 'Canvas', 'OpenStreetMap data'],

      overview:
        'A network of coastal paths with unreliable mobile signal and a real audience of ' +
        'walkers in their sixties and seventies, many of whom do not use apps. The ' +
        'previous site was a PDF map that nobody carried.',

      challenge:
        'The content itself was fine — the paths, distances and hazards were all already ' +
        'documented. The problem was that everything a walker needed at a decision point ' +
        'required scrolling a document on a small screen in poor light, outdoors. It ' +
        'needed to work when wet, when cold, and on whatever phone was in a pocket.',

      approach:
        'Two pages, no build step, no framework. Everything a walker needs is in the ' +
        'first screen: current position, the next junction, distance remaining, and one ' +
        'hazard warning. Type is sized for outdoor reading, contrast is pushed well past ' +
        'the accessibility minimum, and every control is at least 44px because the ' +
        'audience is likely wearing gloves. The map is SVG rather than an embedded tile ' +
        'server, so it works with no signal once loaded.',

      figures: [
        {
          src: 'fig-mobile',
          alt: 'The wayfinding layout shown at tablet and desktop widths, with type ' +
               'scaling up as the viewport widens.',
          caption: 'One layout that scales by changing type size, not by hiding content. ' +
                   'Nothing is dropped at any width.',
          wide: true
        },
        {
          src: 'fig-detail',
          alt: 'A close crop of the junction detail card, showing the primary action in ' +
               'its focus state.',
          caption: 'The junction card. Everything needed to make the decision is on it — ' +
                   'no scrolling, no second screen.',
          wide: false
        }
      ],

      outcomes: [
        { k: 'Pages', v: '2',
          note: 'One index, one trail detail. No other views were needed once testing was done.' },
        { k: 'Works offline', v: 'Yes',
          note: 'Total page weight is small enough to be fully cached after the first visit.' },
        { k: 'Build step', v: 'None',
          note: 'Plain files on a static host, edited in any text editor.' }
      ],

      outcomeNote:
        'Testing with actual walkers changed the design more than any other single ' +
        'factor. The first version had a filter panel; nobody used it, because at a ' +
        'junctional moment the only question anyone asked was "which way".'
    },

    {
      slug: 'sable',
      caseStudy: false,
      title: 'Sable',
      category: 'Digital Product',
      filter: 'product',
      year: '2024',
      role: 'Product design & front-end engineering',
      duration: '18 weeks',
      client: 'Logistics firm, internal operations',
      cover: 'sable-cover.svg',
      coverAlt: 'Sable operations console: a dense application shell with an icon rail, a ' +
                'search field, and a table of items with status pills and owner avatars.',
      summary: 'Internal operations tooling for a firm still running on a spreadsheet from ' +
               '2014. Replaced with one console, designed keyboard-first.',
      tech: ['TypeScript', 'Vue', 'IndexedDB', 'Vite', 'Service Worker'],

      overview:
        'Dispatch, allocation and delivery tracking lived in a shared spreadsheet that ' +
        'around forty people edited simultaneously. It was slow, it was fragile, and ' +
        'nobody trusted it enough to build anything on top of.',

      challenge:
        'The hard constraint was not the interface — it was that the data was already a ' +
        'spreadsheet, and would remain one for months. Any tool that required a clean ' +
        'migration would not be adopted. It also had to work on the warehouse floor, on ' +
        'shared terminals, often with a keyboard but occasionally not a mouse.',

      approach:
        'Built as an offline-first application that treats the spreadsheet as its source ' +
        'of truth and syncs opportunistically. Every workflow is reachable by keyboard ' +
        'first, because the staff who used it most were on terminals with poor pointing ' +
        'devices. The table is the primary surface and can be driven entirely from ' +
        'keyboard, with the mouse as an accelerator rather than a requirement.',

      figures: [
        {
          src: 'fig-detail',
          alt: 'A close crop of the application header showing a search field and a ' +
               'primary action button in its focus state.',
          caption: 'Search takes focus on load. In a console used forty times a day, the ' +
                   'first keystroke should do something useful.',
          wide: true
        },
        {
          src: 'fig-system',
          alt: 'A token table showing spacing and colour values against the components ' +
               'they apply to.',
          caption: 'Spacing tokens shared with the console below, so a table row in Sable ' +
                   'matches a panel in Tideline.',
          wide: false
        }
      ],

      outcomes: [
        { k: 'Daily users', v: '~40',
          note: 'The spreadsheet it replaced had the same user count, entirely unprompted.' },
        { k: 'Offline capable', v: 'Full',
          note: 'The console functions with no network and reconciles on reconnect.' },
        { k: 'Keyboard complete', v: '100%',
          note: 'Every dispatch workflow completable without a pointing device.' }
      ],

      outcomeNote:
        'Shipping in slices mattered here more than anywhere else on this list. The first ' +
        'release covered allocation only; the team used it for three weeks before the rest ' +
        'existed, which surfaced workflow assumptions that a full build would have hidden.'
    },

    {
      slug: 'vessel',
      caseStudy: false,
      title: 'Vessel',
      category: 'Brand Experience',
      filter: 'brand',
      year: '2023',
      role: 'Identity, art direction & web',
      duration: '9 weeks',
      client: 'Ceramics studio',
      cover: 'vessel-cover.svg',
      coverAlt: 'Vessel identity: a geometric monogram built from nested rings and a ' +
                'chevron, surrounded by fine radial rays, above a row of colour swatches.',
      summary: 'Identity and launch site for a ceramics studio whose work deserved more ' +
               'care than a logo in a placeholder rectangle.',
      tech: ['HTML', 'CSS', 'SVG', 'Figma'],

      overview:
        'A two-person ceramics studio with an eleven-year back catalogue, no website, and ' +
        'work that consistently sold out through word of mouth. The brief was "a website", ' +
        'which would have been the wrong thing to build.',

      challenge:
        'Studio work resists the standard portfolio layout. Individual pieces are close ' +
        'photographs of objects with their own light, and setting them in a uniform grid ' +
        'flattens exactly the quality that makes them worth looking at. The identity also ' +
        'had to survive being printed on a card and embroidered on an apron.',

      approach:
        'The site is built around generous negative space and very few images per screen, ' +
        'so each piece is given room. Type does most of the work: one serif at two sizes ' +
        'and nothing else. The identity is geometric and derived from the throwing process ' +
        'itself — concentric rings and a single apex — which reads clearly at any size and ' +
        'reduces to one shape when embroidered.',

      figures: [
        {
          src: 'fig-system',
          alt: 'A palette reference table showing the brand ground, accent and ink values ' +
               'against where each is applied.',
          caption: 'Four colours, total. The palette is deliberately small so the work ' +
                   'stays the loudest thing on every page.',
          wide: true
        }
      ],

      outcomes: [
        { k: 'Colours', v: '4',
          note: 'Deliberate constraint — the ceramics supply all the colour on the page.' },
        { k: 'Typefaces', v: '1',
          note: 'One serif at two sizes. The discipline is what makes it read as considered.' },
        { k: 'Sells through', v: '~90%',
          note: 'Share of pieces sold through the site rather than in person.' }
      ],

      outcomeNote:
        'The most requested change after launch was to add a section. The client wanted ' +
        'less, not more — which is the clearest signal that the layout was doing its job.'
    },

    {
      slug: 'fieldnotes',
      caseStudy: false,
      title: 'Fieldnotes',
      category: 'Creative Development',
      filter: 'interactive',
      year: '2023',
      role: 'Open-source authoring & design',
      duration: 'Ongoing',
      client: 'Open source',
      cover: 'fieldnotes-cover.svg',
      coverAlt: 'Fieldnotes: a generative particle field of connected nodes with three ' +
                'glowing hot spots, beside a small code panel.',
      summary: 'A generative canvas for research papers to embed, under 20KB, rendering ' +
               'identically with JavaScript disabled.',
      tech: ['Canvas 2D', 'Web Components', 'TypeScript', 'Shadow DOM'],

      overview:
        'Figures in quantitative research papers are usually static images of data that ' +
        'went out of date the moment it was rendered. A paper about clustering should ' +
        'still show clustering when someone opens it five years later.',

      challenge:
        'The hard constraint was the environment, not the effect. Academic publishing ' +
        'pipelines aggressively strip JavaScript, many readers have JavaScript disabled, ' +
        'and a page with a dozen embedded figures cannot afford a framework per figure.',

      approach:
        'A single custom element, roughly 20KB with no dependencies, that renders a ' +
        'deterministic field from a seed — so a given paper always produces the same ' +
        'figure, and the rendering needs no server. The canvas is progressive ' +
        'enhancement: without JavaScript it falls back to a static SVG the component ' +
        'inlines, which is why the figures survive stripping.',

      figures: [
        {
          src: 'fig-detail',
          alt: 'A close crop of the figure component showing its control affordance in ' +
               'the focus state.',
          caption: 'The component. One custom element, no framework, and a static fallback ' +
                   'that survives a JavaScript-stripped publishing pipeline.',
          wide: true
        }
      ],

      outcomes: [
        { k: 'Bundle size', v: '<20KB',
          note: 'Total, uncompressed, with no dependencies of any kind.' },
        { k: 'Dependencies', v: '0',
          note: 'Nothing. Not even a build step — it ships as authored.' },
        { k: 'Deterministic', v: 'Seed-based',
          note: 'The same seed always renders the same figure, forever.' }
      ],

      outcomeNote:
        'Publishing three papers through a JavaScript-stripping pipeline was the real ' +
        'test, and it is the reason the static fallback exists. It was not worth building ' +
        'for a general website — but the users were researchers, and their environment is ' +
        'the product.'
    }
  ]
};