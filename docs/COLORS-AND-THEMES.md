# Colors & themes

Every colour in the template is a design token in `assets/css/theme.css`. No
other stylesheet hard-codes a value. This is why the whole site restyles from
one file — and why the canvas background follows along.

---

## The palette

The whole design rests on a warm near-black, four steps of ink, three weights
of hairline, and exactly one accent.

### Ground

```css
--bg:        #08080a;   /* the page */
--bg-raised: #0c0c0f;   /* panels, the index sheet */
--bg-panel:  #101014;   /* cards, inputs */
--bg-inset:  #141419;   /* focused inputs */
```

**Warm, not blue-black.** A neutral `#000`-ish ground with a blue cast reads as
a developer tool. These have red ≥ green ≥ blue, which is what makes the page
feel editorial. Shifting them toward blue is the fastest way to make the
template look generic.

### Ink

```css
--ink:    #f4f3f1;
--ink-2:  #a8a8b2;
--ink-3:  #7c7c88;
--ink-4:  #5f5f6b;
```

| Token | Contrast on `--bg` | Use |
|---|---|---|
| `--ink` | 18.0:1 | Headings, primary text |
| `--ink-2` | 10.2:1 | Body copy, secondary |
| `--ink-3` | 4.8:1 | Supporting copy, descriptions — **passes AA** |
| `--ink-4` | 3.2:1 | **Ornament only** |

**About `--ink-4`.** It is below the WCAG AA threshold for text. It is used
exclusively for decorative marks — rule ends, tick indicators, carousel
arrows — and every element using it is `aria-hidden`.

That is a deliberate design decision, not an oversight: those marks are
redundant, so a contrast exception is correct. If you add your own `--ink-4`
elements, either raise the value to at least `#7c7c88` or mark them
`aria-hidden`. This is the one place where the template knowingly sits outside
AA, and it does so only for decoration.

### Hairlines

```css
--line:   rgba(255,255,255,.07);   /* section dividers */
--line-2: rgba(255,255,255,.13);   /* input borders, chips */
--line-3: rgba(255,255,255,.22);   /* hover, focus */
```

Three weights, used consistently. That consistency is what makes a dark layout
feel composed rather than merely dark.

### Accent

```css
--accent:        #ffae2e;
--accent-bright: #ffc76b;
--accent-deep:   #c97c14;
--accent-wash:   rgba(255,174,46,.14);
--accent-edge:   rgba(255,174,46,.30);
--accent-glow:   rgba(255,174,46,.55);
--on-accent:     #17120a;
```

| Token | Role |
|---|---|
| `--accent` | Section numbers, the caret, links, the canvas field |
| `--accent-bright` | Highlights |
| `--accent-deep` | Shadows on accent |
| `--accent-wash` | Hover fills on neutral surfaces |
| `--accent-edge` | Focus rings, active borders |
| `--accent-glow` | The pulse around live dots |
| `--on-accent` | Text **on** a solid accent fill |

`--on-accent` is the one to watch. The default amber is light enough to need
near-black text on top. If you pick a much darker accent, move `--on-accent`
toward white or contrast will fail on every button.

---

## The five bundled themes

Amber is the default — chosen because it is not the blue, green or purple most
technology sites reach for.

### Preview any of them without editing a file

```
index.html?accent=cobalt
index.html?accent=violet
index.html?accent=moss
index.html?accent=rose
```

This works on every page, including case studies. The `?accent=` parameter is
handled in `content.js` and only sets the attribute — nothing else changes.

### Make one permanent

```html
<html lang="en" data-accent="cobalt">
```

Each theme is a complete block in `theme.css`. Copy one, change the values,
and add your own name.

| Theme | Accent | Character |
|---|---|---|
| `amber` (default) | `#ffae2e` | Warm, editorial, confident |
| `cobalt` | `#4d9fff` | Cool, technical, product-focused |
| `violet` | `#a78bfa` | Soft, creative, studio-like |
| `moss` | `#8fbf6a` | Natural, calm, less common |
| `rose` | `#f2789f` | Warm, distinctive, design-led |

### How the canvas field follows

The hero background reads the accent from the stylesheet at runtime:

```js
// assets/js/main.js
var ACCENT = CSS.getPropertyValue('--accent').trim();
```

There is no second copy of the colour anywhere. Change `--accent` and the
connected-node field recolours with everything else — including the nodes near
the pointer, which brighten toward it.

---

## Changing the accent

### Single line

```css
/* theme.css */
--accent: #ff6b35;
```

Then update the five derived tokens to match. They are all the same hue at
different lightness or opacity, and mixing hues shows:

```css
--accent:        #ff6b35;                    /* your colour */
--accent-bright: #ffa07a;                    /* lighter */
--accent-deep:   #b8481f;                    /* darker */
--accent-wash:   rgba(255,107,53,.14);       /* 14% wash */
--accent-edge:   rgba(255,107,53,.30);       /* 30% edge */
--accent-glow:   rgba(255,107,53,.55);       /* 55% glow */
```

Or compute the alpha variants from the hex directly.

### Contrast check

Three things must hold with your accent:

1. **`--accent` on `--bg`** — aim for 7:1 or better. Amber scores 9.8:1.
2. **`--on-accent` on `--accent`** — aim for 4.5:1. `#17120a` on `#ffae2e` scores 11.4:1.
3. **`--accent` as text** — eyebrows and section numbers. The same 7:1 target.

```bash
# quick check with Python
python3 -c "
def lum(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    c=[(x/12.92 if x<=.03928 else ((x+.055)/1.055)**2.4) for x in c]
    return .2126*c[0]+.7152*c[1]+.0722*c[2]
def ratio(a,b):
    l1,l2=sorted([lum(a),lum(b)],reverse=True); return (l1+.05)/(l2+.05)
print('accent on bg    :', round(ratio('#ff6b35','#08080a'),2))
print('on-accent/accent:', round(ratio('#17120a','#ff6b35'),2))
"
```

If the first number is under 4.5, lighten the accent rather than darkening the
ground.

---

## Adding your own theme

Copy any block in `theme.css` and change the name:

```css
[data-accent="teal"] {
  --accent:        #2dd4bf;
  --accent-bright: #7ff0e2;
  --accent-deep:   #149b8a;
  --accent-wash:   rgba(45,212,191,.14);
  --accent-edge:   rgba(45,212,191,.30);
  --accent-glow:   rgba(45,212,191,.55);
  --on-accent:     #04211f;
}
```

Then:

```html
<html lang="en" data-accent="teal">
```

and it works with `?accent=teal` too, with no JavaScript change — the
parameter only sets the attribute.

---

## One accent, on purpose

The template uses exactly one accent colour. This is a constraint, not a
limitation, and it is the single decision that most makes the design read as
one system rather than a collection of components.

Two accents split attention. Three turn a portfolio into a poster. The single
accent is what lets the eye rest, and what makes a small amber dot next to
"Available for select projects" feel like a signal rather than decoration.

If you add a second colour — for a client section, a special category — keep it
desaturated and use it far less often than the accent, or it will read as an
error.

---

## Dark mode to light mode

**Not a toggle.** The design is dark-first, and the ink ramp, the hairline
opacities, the gradients and the canvas colours are all calibrated for a
near-black ground.

To go light you would need to:

1. Invert the ink ramp (`--ink` dark, `--ink-4` light)
2. Replace every `rgba(255,255,255,…)` hairline with its dark equivalent
3. Recalculate the wordmark gradient — the current one is a light ramp
4. Re-check contrast section by section
5. Re-tune the canvas field, which draws light-grey nodes and links
6. Re-tune the grain overlay, which uses `mix-blend-mode: overlay`

Expect an afternoon, and re-run `verify.js` when you are done — its contrast
and overflow checks will catch most of what you miss by eye.

A dark portfolio is also the stronger choice for this design language; the
warm near-black with amber is a specific look, and it works.

---

## Where each colour is used

| Element | Tokens |
|---|---|
| Page ground | `--bg` |
| Panels, index sheet, inputs | `--bg-raised`, `--bg-panel`, `--bg-inset` |
| Headings | `--ink` |
| Body copy | `--ink-2` |
| Descriptions | `--ink-3` |
| Dots, rules, arrows | `--ink-4` |
| Section dividers | `--line` |
| Borders, chips | `--line-2` |
| Hover borders | `--line-3` |
| Section numbers, caret, links | `--accent` |
| Live indicator | `--accent` + `--accent-glow` |
| Hover fills | `--accent-wash` |
| Focus rings | `--accent-edge` |
| Text on accent | `--on-accent` |
| Canvas nodes (cool) | fixed `rgba(204,206,214,…)` |
| Canvas nodes (hot) | `--accent`, read at runtime |

The canvas is the only place with a fixed colour, and it is deliberate: the
cool nodes must stay neutral so the accent-tinted nodes near the pointer are
the only warm thing in the field.