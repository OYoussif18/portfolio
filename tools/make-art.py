#!/usr/bin/env python3
"""
make-art.py — generates the demo project artwork for the NOCTURNE template.

Run once:  python3 tools/make-art.py
Output:     assets/img/projects/*.svg

WHY SVG
  The demo ships with generated vector artwork rather than photographs so the
  package stays small and every image is a real, valid file a buyer can open,
  inspect and replace. Each composition is derived from the project's theme —
  the same design language as the site itself: hairlines, one accent, restraint.

REPLACING THE ART
  Drop your own image at the same path with the same filename and change the
  extension in the markup (or leave it and just overwrite). The layout does not
  care what is inside the frame. See docs/IMAGES.md.
"""

import math
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "img", "projects")

ACCENT = "#ffae2e"
INK = "#f4f3f1"


def svg(w, h, body, bg=("#0b0b0e", "#121216")):
    """Wrap content in a standard viewBox document."""
    gid = f"g{abs(hash(body)) % 99999}"
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img">
  <defs>
    <linearGradient id="{gid}bg" x1="0" y1="0" x2="0.7" y2="1">
      <stop offset="0%" stop-color="{bg[0]}"/>
      <stop offset="100%" stop-color="{bg[1]}"/>
    </linearGradient>
    <radialGradient id="{gid}vig" cx="0.5" cy="0.42" r="0.78">
      <stop offset="45%" stop-color="#000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#000" stop-opacity="0.55"/>
    </radialGradient>
    <filter id="{gid}b"><feGaussianBlur stdDeviation="9"/></filter>
  </defs>
  <rect width="{w}" height="{h}" fill="url(#{gid}bg)"/>
{body}
  <rect width="{w}" height="{h}" fill="url(#{gid}vig)"/>
</svg>
"""


def grid(w, h, step, op=0.05):
    """A faint engineering grid — the substrate under every composition."""
    out = ['  <g stroke="#ffffff" stroke-opacity="%s" stroke-width="0.5">' % op]
    x = step
    while x < w:
        out.append(f'    <line x1="{x}" y1="0" x2="{x}" y2="{h}"/>')
        x += step
    y = step
    while y < h:
        out.append(f'    <line x1="0" y1="{y}" x2="{w}" y2="{y}"/>')
        y += step
    out.append("  </g>")
    return "\n".join(out)


def wordmark_label(text, w, h, sub=None):
    """A small mono label anchored bottom-left, like a plate on a drawing."""
    y = h - 34 if sub else h - 30
    s = [f'  <text x="34" y="{y}" font-family="ui-monospace,Menlo,monospace" font-size="13" '
         f'letter-spacing="2.6" fill="{ACCENT}" fill-opacity="0.9">{text}</text>']
    if sub:
        s.append(f'  <text x="34" y="{h - 16}" font-family="ui-monospace,Menlo,monospace" font-size="10" '
                 f'letter-spacing="2" fill="#ffffff" fill-opacity="0.34">{sub}</text>')
    return "\n".join(s)


def frame(w, h, r=14):
    """Inner keyline — a plate edge, echoed from the site's card language."""
    return (f'  <rect x="1" y="1" width="{w-2}" height="{h-2}" rx="{r}" fill="none" '
            f'stroke="#ffffff" stroke-opacity="0.08" stroke-width="1"/>')


# ══════════════════════════════════════════════════════════════════
# 01 · HALCYON — Design System
#    A component library: stacked modules on a measured grid.
# ══════════════════════════════════════════════════════════════════
def halcyon(w=1200, h=750):
    b = [grid(w, h, 40, 0.045)]
    b.append('  <g>')
    # three stacked "component sheets", each smaller and brighter
    for i, (x, y, sw, sh, op) in enumerate([
        (120, 130, 620, 460, 0.05),
        (160, 168, 620, 460, 0.07),
        (200, 206, 620, 460, 0.10),
    ]):
        b.append(f'    <rect x="{x}" y="{y}" width="{sw}" height="{sh}" rx="10" '
                 f'fill="#ffffff" fill-opacity="{op}" stroke="#ffffff" stroke-opacity="0.13"/>')
    # inside the top sheet: real UI furniture
    b.append(f'    <rect x="232" y="238" width="556" height="26" rx="6" fill="#ffffff" fill-opacity="0.09"/>')
    for i in range(3):
        b.append(f'    <rect x="{232 + i*132}" y="242" width="96" height="8" rx="4" '
                 f'fill="{INK}" fill-opacity="0.16"/>')
    for i, (bx, bw, accent) in enumerate([(232, 168, True), (416, 176, False), (608, 180, False)]):
        b.append(f'    <rect x="{bx}" y="292" width="{bw}" height="40" rx="8" '
                 f'fill="{ACCENT if accent else "#ffffff"}" fill-opacity="{0.16 if accent else 0.05}" '
                 f'stroke="{ACCENT if accent else "#ffffff"}" stroke-opacity="{0.5 if accent else 0.12}"/>')
    for i in range(4):
        b.append(f'    <rect x="232" y="{356 + i*40}" width="{560 - i*46}" height="9" rx="4.5" '
                 f'fill="#ffffff" fill-opacity="0.07"/>')
    # token swatch column
    for i in range(5):
        b.append(f'    <circle cx="{762 + (i % 2) * 34}" cy="{404 + (i // 2) * 46}" r="11" '
                 f'fill="{ACCENT if i == 0 else "#ffffff"}" fill-opacity="{0.5 if i == 0 else 0.09}"/>')
    b.append("  </g>")
    b.append(wordmark_label("HALCYON", w, h, "DESIGN SYSTEM / 118 COMPONENTS"))
    b.append(frame(w, h))
    return svg(w, h, "\n".join(b))


# ══════════════════════════════════════════════════════════════════
# 02 · TIDELINE — Data Product
#    A dashboard: chart forms, axis rules, a live trace.
# ══════════════════════════════════════════════════════════════════
def tideline(w=1200, h=750):
    b = [grid(w, h, 50, 0.04)]
    b.append(f'  <rect x="80" y="96" width="1040" height="520" rx="12" fill="#ffffff" '
             f'fill-opacity="0.035" stroke="#ffffff" stroke-opacity="0.1"/>')
    # header bar
    b.append(f'  <rect x="112" y="128" width="164" height="11" rx="5.5" fill="{INK}" fill-opacity="0.3"/>')
    b.append(f'  <circle cx="1076" cy="134" r="6" fill="{ACCENT}" fill-opacity="0.85"/>')
    b.append(f'  <circle cx="1054" cy="134" r="6" fill="#ffffff" fill-opacity="0.14"/>')
    # KPI row
    for i in range(3):
        x = 112 + i * 340
        b.append(f'  <rect x="{x}" y="176" width="304" height="82" rx="9" fill="#ffffff" fill-opacity="0.04" '
                 f'stroke="#ffffff" stroke-opacity="0.08"/>')
        b.append(f'  <text x="{x+20}" y="{204}" font-family="ui-monospace,Menlo,monospace" font-size="9.5" '
                 f'letter-spacing="1.8" fill="#ffffff" fill-opacity="0.34">'
                 f'{["REQUESTS / MIN","ERROR RATE","P99 LATENCY"][i]}</text>')
        b.append(f'  <text x="{x+20}" y="{238}" font-family="ui-monospace,Menlo,monospace" font-size="26" '
                 f'fill="{INK}" fill-opacity="0.82">{["4.2k","0.04%","118ms"][i]}</text>')
    # chart: grid + area + trace
    cx, cy, cw, ch = 112, 288, 976, 292
    for i in range(1, 5):
        y = cy + ch * i / 5
        b.append(f'  <line x1="{cx}" y1="{y:.0f}" x2="{cx+cw}" y2="{y:.0f}" stroke="#ffffff" stroke-opacity="0.06"/>')
    pts = []
    n = 46
    for i in range(n):
        t = i / (n - 1)
        x = cx + t * cw
        v = (0.52 + 0.30*math.sin(t*7.4) + 0.20*math.sin(t*19.7+1.2) + 0.10*math.sin(t*41+0.4))
        v = min(0.94, max(0.08, v))
        pts.append((x, cy + ch*(1-v)))
    # area fill
    b.append(f'  <path d="M{pts[0][0]:.1f},{cy+ch} ' +
             " ".join(f"L{x:.1f},{y:.1f}" for x, y in pts) + f' L{pts[-1][0]:.1f},{cy+ch} Z" '
             f'fill="{ACCENT}" fill-opacity="0.12"/>')
    # trace
    b.append(f'  <path d="M' + " L".join(f"{x:.1f},{y:.1f}" for x, y in pts) + f'" fill="none" '
             f'stroke="{ACCENT}" stroke-opacity="0.85" stroke-width="1.6" stroke-linejoin="round"/>')
    # live head
    hx, hy = pts[-1]
    b.append(f'  <circle cx="{hx:.1f}" cy="{hy:.1f}" r="14" fill="{ACCENT}" fill-opacity="0.14"/>')
    b.append(f'  <circle cx="{hx:.1f}" cy="{hy:.1f}" r="4.5" fill="{ACCENT}"/>')
    b.append(wordmark_label("TIDELINE", w, h, "DATA PRODUCT / OBSERVABILITY"))
    b.append(frame(w, h))
    return svg(w, h, "\n".join(b))


# ══════════════════════════════════════════════════════════════════
# 03 · NORTHBOUND — Interactive Website
#    An editorial scroll: type, an arc system, wayfinding.
# ══════════════════════════════════════════════════════════════════
def northbound(w=1200, h=750):
    b = [grid(w, h, 60, 0.035)]
    # a large arc system — the site motif, reduced to pure geometry
    cx, cy = 880, 250
    for i, r in enumerate([70, 118, 168, 222, 280]):
        b.append(f'  <circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{ACCENT}" '
                 f'stroke-opacity="{0.30 - i*0.045:.2f}" stroke-width="{1.4 if i==1 else 0.8}"/>')
    b.append(f'  <circle cx="{cx}" cy="{cy}" r="34" fill="{ACCENT}" fill-opacity="0.1"/>')
    # radiating ticks
    for i in range(36):
        a = i * 10 * math.pi / 180
        r0, r1 = 292, 292 + (26 if i % 3 == 0 else 12)
        b.append(f'  <line x1="{cx+math.cos(a)*r0:.1f}" y1="{cy+math.sin(a)*r0:.1f}" '
                 f'x2="{cx+math.cos(a)*r1:.1f}" y2="{cy+math.sin(a)*r1:.1f}" '
                 f'stroke="#ffffff" stroke-opacity="{0.2 if i%3==0 else 0.1}" stroke-width="0.9"/>')
    # hero type block, left
    b.append(f'  <rect x="92" y="196" width="520" height="34" rx="4" fill="{INK}" fill-opacity="0.9"/>')
    b.append(f'  <rect x="92" y="248" width="392" height="34" rx="4" fill="{INK}" fill-opacity="0.55"/>')
    b.append(f'  <rect x="92" y="300" width="452" height="34" rx="4" fill="{ACCENT}" fill-opacity="0.62"/>')
    b.append(f'  <rect x="92" y="380" width="330" height="8" rx="4" fill="#ffffff" fill-opacity="0.16"/>')
    b.append(f'  <rect x="92" y="398" width="282" height="8" rx="4" fill="#ffffff" fill-opacity="0.10"/>')
    # index list, bottom-left
    for i in range(3):
        b.append(f'  <text x="92" y="{478 + i*30}" font-family="ui-monospace,Menlo,monospace" font-size="12" '
                 f'letter-spacing="1.6" fill="#ffffff" fill-opacity="0.30">0{i+1} — SECTIONS</text>')
        b.append(f'  <line x1="230" y1="{474 + i*30}" x2="560" y2="{474 + i*30}" '
                 f'stroke="#ffffff" stroke-opacity="0.07"/>')
    b.append(wordmark_label("NORTHBOUND", w, h, "INTERACTIVE WEBSITE / WAYFINDING"))
    b.append(frame(w, h))
    return svg(w, h, "\n".join(b))


# ══════════════════════════════════════════════════════════════════
# 04 · SABLE — Web Application
#    Dense application chrome: rails, panels, a command surface.
# ══════════════════════════════════════════════════════════════════
def sable(w=1200, h=750):
    b = [grid(w, h, 44, 0.03)]
    # app shell
    b.append(f'  <rect x="72" y="84" width="1056" height="546" rx="12" fill="#ffffff" fill-opacity="0.04" '
             f'stroke="#ffffff" stroke-opacity="0.1"/>')
    # left icon rail
    b.append(f'  <rect x="72" y="84" width="66" height="546" rx="12" fill="#ffffff" fill-opacity="0.03"/>')
    b.append(f'  <line x1="138" y1="84" x2="138" y2="630" stroke="#ffffff" stroke-opacity="0.08"/>')
    for i in range(6):
        active = (i == 2)
        y = 126 + i * 44
        col = ACCENT if active else "#ffffff"
        op = 0.75 if active else 0.13
        b.append(f'  <rect x="103" y="{y}" width="14" height="14" rx="3.5" fill="{col}" fill-opacity="{op}"/>')
        if active:
            b.append(f'  <rect x="86" y="{y-4}" width="2" height="22" rx="1" fill="{ACCENT}"/>')
    # top command bar
    b.append(f'  <line x1="138" y1="146" x2="1128" y2="146" stroke="#ffffff" stroke-opacity="0.08"/>')
    b.append(f'  <rect x="168" y="104" width="440" height="30" rx="8" fill="#ffffff" fill-opacity="0.05" '
             f'stroke="#ffffff" stroke-opacity="0.09"/>')
    b.append(f'  <text x="186" y="124" font-family="ui-monospace,Menlo,monospace" font-size="12" '
             f'fill="#ffffff" fill-opacity="0.28">Search or jump to…</text>')
    b.append(f'  <rect x="1004" y="104" width="106" height="30" rx="8" fill="{ACCENT}" fill-opacity="0.14" '
             f'stroke="{ACCENT}" stroke-opacity="0.36"/>')
    # table rows
    cols = [188, 470, 660, 880, 1030]
    b.append(f'  <text x="{cols[0]}" y="192" font-family="ui-monospace,Menlo,monospace" font-size="9.5" '
             f'letter-spacing="1.8" fill="#ffffff" fill-opacity="0.3">ITEM</text>')
    b.append(f'  <text x="{cols[1]}" y="192" font-family="ui-monospace,Menlo,monospace" font-size="9.5" '
             f'letter-spacing="1.8" fill="#ffffff" fill-opacity="0.3">STATUS</text>')
    b.append(f'  <text x="{cols[2]}" y="192" font-family="ui-monospace,Menlo,monospace" font-size="9.5" '
             f'letter-spacing="1.8" fill="#ffffff" fill-opacity="0.3">OWNER</text>')
    b.append(f'  <text x="{cols[3]}" y="192" font-family="ui-monospace,Menlo,monospace" font-size="9.5" '
             f'letter-spacing="1.8" fill="#ffffff" fill-opacity="0.3">UPDATED</text>')
    b.append(f'  <line x1="168" y1="208" x2="1104" y2="208" stroke="#ffffff" stroke-opacity="0.08"/>')
    for i in range(7):
        y = 208 + (i + 1) * 46
        b.append(f'  <line x1="168" y1="{y}" x2="1104" y2="{y}" stroke="#ffffff" stroke-opacity="0.05"/>')
        b.append(f'  <rect x="{cols[0]}" y="{y-24}" width="{118 + (i*37) % 130}" height="9" rx="4.5" '
                 f'fill="{INK}" fill-opacity="0.24"/>')
        # status pill
        tone = [("#8fbf6a", "0.5"), (ACCENT, "0.5"), ("#ffffff", "0.22")][i % 3]
        b.append(f'  <rect x="{cols[1]}" y="{y-27}" width="62" height="17" rx="4" fill="{tone[0]}" '
                 f'fill-opacity="0.16" stroke="{tone[0]}" stroke-opacity="0.34"/>')
        b.append(f'  <circle cx="{cols[2]+6}" cy="{y-19}" r="9" fill="#ffffff" fill-opacity="0.09"/>')
        b.append(f'  <rect x="{cols[2]+22}" y="{y-23}" width="72" height="8" rx="4" fill="#ffffff" fill-opacity="0.11"/>')
        b.append(f'  <rect x="{cols[3]}" y="{y-23}" width="58" height="8" rx="4" fill="#ffffff" fill-opacity="0.09"/>')
    b.append(wordmark_label("SABLE", w, h, "WEB APPLICATION / OPERATIONS CONSOLE"))
    b.append(frame(w, h))
    return svg(w, h, "\n".join(b))


# ══════════════════════════════════════════════════════════════════
# 05 · VESSEL — Brand Experience
#    A wordmark built from geometry, plus a palette specimen.
# ══════════════════════════════════════════════════════════════════
def vessel(w=1200, h=750):
    b = [grid(w, h, 40, 0.03)]
    # a geometric monogram: nested arcs + a stem
    cx, cy = 600, 300
    for i, r in enumerate([150, 118, 86]):
        b.append(f'  <circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{ACCENT}" '
                 f'stroke-opacity="{0.55 - i*0.12:.2f}" stroke-width="{2.2 if i==0 else 1}"/>')
    # mask the left half of the outer ring to imply a "V" opening
    b.append(f'  <path d="M{cx},{cy-150} L{cx},{cy+150}" stroke="#0b0b0e" stroke-width="10" stroke-opacity="0"/>')
    b.append(f'  <path d="M{cx-72},{cy-64} L{cx},{cy+78} L{cx+72},{cy-64}" fill="none" stroke="{INK}" '
             f'stroke-opacity="0.85" stroke-width="3" stroke-linecap="square"/>')
    b.append(f'  <circle cx="{cx}" cy="{cy}" r="9" fill="{ACCENT}"/>')
    # radial hair rays
    for i in range(48):
        a = i * 7.5 * math.pi / 180
        r0, r1 = 176, 176 + (34 if i % 4 == 0 else 15)
        b.append(f'  <line x1="{cx+math.cos(a)*r0:.1f}" y1="{cy+math.sin(a)*r0:.1f}" '
                 f'x2="{cx+math.cos(a)*r1:.1f}" y2="{cy+math.sin(a)*r1:.1f}" '
                 f'stroke="#ffffff" stroke-opacity="{0.18 if i%4==0 else 0.07}" stroke-width="0.8"/>')
    # palette specimen, bottom
    for i, (c, op) in enumerate([("#f4f3f1", 0.85), (ACCENT, 0.9), ("#7c7c88", 0.55), ("#141419", 0.9)]):
        x = 372 + i * 118
        b.append(f'  <rect x="{x}" y="508" width="92" height="92" rx="9" fill="{c}" fill-opacity="{op}" '
                 f'stroke="#ffffff" stroke-opacity="0.1"/>')
        b.append(f'  <text x="{x}" y="622" font-family="ui-monospace,Menlo,monospace" font-size="9" '
                 f'letter-spacing="1.4" fill="#ffffff" fill-opacity="0.3">{["INK","ACCENT","MUTED","GROUND"][i]}</text>')
    b.append(wordmark_label("VESSEL", w, h, "BRAND EXPERIENCE / IDENTITY SYSTEM"))
    b.append(frame(w, h))
    return svg(w, h, "\n".join(b))


# ══════════════════════════════════════════════════════════════════
# 06 · FIELDNOTES — Creative Development
#    A generative canvas: particle field with a live trace.
# ══════════════════════════════════════════════════════════════════
def fieldnotes(w=1200, h=750):
    b = [grid(w, h, 56, 0.03)]
    nodes = []
    n = 78
    for i in range(n):
        k = (i + 0.5) / n
        ang = i * 2.399963
        rad = 330 * math.sqrt(k)
        nodes.append((600 + math.cos(ang) * rad * 1.12, 330 + math.sin(ang) * rad * 0.82))
    # edges, batched by opacity into one path
    for lo, hi, op, col in [(0.60, 0.80, 0.05, "#ffffff"), (0.40, 0.60, 0.09, "#ffffff"), (0, 0.40, 0.16, ACCENT)]:
        b.append(f'  <g stroke="{col}" stroke-opacity="{op}" stroke-width="0.7" fill="none">')
        d = []
        for i in range(len(nodes)):
            for j in range(i + 1, len(nodes)):
                dx = nodes[i][0] - nodes[j][0]
                dy = nodes[i][1] - nodes[j][1]
                dist = math.hypot(dx, dy) / 210
                if lo <= dist < hi:
                    d.append(f"M{nodes[i][0]:.1f},{nodes[i][1]:.1f}L{nodes[j][0]:.1f},{nodes[j][1]:.1f}")
        if d:
            b.append("    <path d=\"" + "".join(d) + "\"/>")
        b.append("  </g>")
    # nodes
    b.append('  <g fill="#ffffff" fill-opacity="0.4">')
    d = []
    for (x, y) in nodes:
        d.append(f"M{x+1.7:.1f},{y:.1f}a1.7,1.7 0 1,0 -3.4,0a1.7,1.7 0 1,0 3.4,0")
    b.append("    <path d=\"" + "".join(d) + "\"/>")
    b.append("  </g>")
    # three hot nodes under the pointer field
    for (x, y, r) in [(470, 250, 22), (712, 396, 17), (588, 176, 13)]:
        b.append(f'  <circle cx="{x}" cy="{y}" r="{r}" fill="{ACCENT}" fill-opacity="0.12"/>')
        b.append(f'  <circle cx="{x}" cy="{y}" r="3.4" fill="{ACCENT}" fill-opacity="0.9"/>')
    # code gutter, left
    b.append(f'  <rect x="72" y="150" width="212" height="152" rx="10" fill="#ffffff" fill-opacity="0.035" '
             f'stroke="#ffffff" stroke-opacity="0.08"/>')
    for i in range(7):
        y = 178 + i * 17
        wch = [110, 68, 148, 92, 130, 54, 104][i]
        b.append(f'  <rect x="90" y="{y}" width="12" height="6" rx="3" fill="#ffffff" fill-opacity="0.14"/>')
        b.append(f'  <rect x="112" y="{y}" width="{wch}" height="6" rx="3" '
                 f'fill="{ACCENT if i==3 else "#ffffff"}" fill-opacity="{0.4 if i==3 else 0.1}"/>')
    b.append(wordmark_label("FIELDNOTES", w, h, "CREATIVE DEVELOPMENT / GENERATIVE"))
    b.append(frame(w, h))
    return svg(w, h, "\n".join(b))


# ══════════════════════════════════════════════════════════════════
# Case-study interior figures — wide banners with one idea each.
# ══════════════════════════════════════════════════════════════════
def fig_process(w=1600, h=560):
    b = [grid(w, h, 56, 0.03)]
    labels = ["01 FRAME", "02 SHAPE", "03 BUILD", "04 REFINE"]
    for i in range(4):
        x = 96 + i * 372
        b.append(f'  <circle cx="{x+34}" cy="200" r="26" fill="none" stroke="{ACCENT}" '
                 f'stroke-opacity="{0.7 - i*0.12:.2f}" stroke-width="1.6"/>')
        b.append(f'  <text x="{x+20}" y="207" font-family="ui-monospace,Menlo,monospace" font-size="17" '
                 f'fill="{ACCENT}" fill-opacity="{0.85 - i*0.1:.2f}">{i+1}</text>')
        b.append(f'  <text x="{x}" y="272" font-family="ui-monospace,Menlo,monospace" font-size="12" '
                 f'letter-spacing="2" fill="{INK}" fill-opacity="0.55">{labels[i]}</text>')
        b.append(f'  <rect x="{x}" y="292" width="{[300, 268, 322, 244][i]}" height="6" rx="3" '
                 f'fill="#ffffff" fill-opacity="0.1"/>')
        b.append(f'  <rect x="{x}" y="310" width="{[262, 210, 286, 198][i]}" height="6" rx="3" '
                 f'fill="#ffffff" fill-opacity="0.06"/>')
        if i < 3:
            b.append(f'  <line x1="{x+72}" y1="200" x2="{x+372-64}" y2="200" stroke="#ffffff" '
                     f'stroke-opacity="0.14" stroke-width="0.8" stroke-dasharray="3 5"/>')
    b.append(frame(w, h))
    return svg(w, h, "\n".join(b))


def fig_detail(w=1600, h=560):
    """A zoomed interface crop — shows how to use a real screenshot."""
    b = [grid(w, h, 48, 0.028)]
    b.append(f'  <rect x="240" y="70" width="1120" height="420" rx="14" fill="#ffffff" fill-opacity="0.04" '
             f'stroke="#ffffff" stroke-opacity="0.11"/>')
    b.append(f'  <line x1="240" y1="128" x2="1360" y2="128" stroke="#ffffff" stroke-opacity="0.08"/>')
    for i in range(3):
        b.append(f'  <circle cx="{278 + i*20}" cy="99" r="5.5" fill="#ffffff" fill-opacity="{0.2 - i*0.05}"/>')
    # focus ring drawn onto a control — the annotation
    b.append(f'  <rect x="400" y="188" width="300" height="44" rx="10" fill="{ACCENT}" fill-opacity="0.1" '
             f'stroke="{ACCENT}" stroke-opacity="0.5" stroke-width="1.4"/>')
    b.append(f'  <text x="418" y="216" font-family="ui-monospace,Menlo,monospace" font-size="13" '
             f'fill="{INK}" fill-opacity="0.7">PRIMARY ACTION</text>')
    for i in range(3):
        x = 760 + i * 168
        b.append(f'  <rect x="{x}" y="188" width="148" height="44" rx="10" fill="#ffffff" fill-opacity="0.05" '
                 f'stroke="#ffffff" stroke-opacity="0.12"/>')
    for i in range(5):
        b.append(f'  <rect x="400" y="{278 + i*38}" width="{[520, 448, 610, 386, 502][i]}" height="9" rx="4.5" '
                 f'fill="#ffffff" fill-opacity="{0.09 if i % 2 else 0.13}"/>')
    b.append(f'  <text x="400" y="452" font-family="ui-monospace,Menlo,monospace" font-size="10" '
             f'letter-spacing="1.8" fill="#ffffff" fill-opacity="0.28">DETAIL / FOCUS STATE</text>')
    b.append(frame(w, h))
    return svg(w, h, "\n".join(b))


def fig_system(w=1600, h=560):
    """A token table — the design-system figure."""
    b = [grid(w, h, 40, 0.025)]
    rows = 7
    x0, y0, tw, rh = 300, 96, 1000, 44
    heads = ["TOKEN", "VALUE", "APPLIES TO"]
    hx = [x0 + 28, x0 + 360, x0 + 620]
    for k, htext in enumerate(heads):
        b.append(f'  <text x="{hx[k]}" y="{y0 - 20}" font-family="ui-monospace,Menlo,monospace" font-size="10" '
                 f'letter-spacing="2" fill="#ffffff" fill-opacity="0.3">{htext}</text>')
    b.append(f'  <line x1="{x0}" y1="{y0}" x2="{x0+tw}" y2="{y0}" stroke="#ffffff" stroke-opacity="0.12"/>')
    data = [
        ("--accent",     "#ffae2e", "Focus rings, active state, signal"),
        ("--accent-wash", "14%",     "Hover fills on neutral surfaces"),
        ("--fs-h2",      "clamp()", "Section headings"),
        ("--measure",    "64ch",    "Long-form body copy"),
        ("--dur-reveal", "800ms",   "Scroll entrance"),
        ("--ease-out",   "cubic…",  "All UI transitions"),
    ]
    for i, (tok, val, use) in enumerate(data[:rows]):
        y = y0 + (i + 1) * rh
        b.append(f'  <line x1="{x0}" y1="{y}" x2="{x0+tw}" y2="{y}" stroke="#ffffff" stroke-opacity="0.05"/>')
        b.append(f'  <text x="{hx[0]}" y="{y-15}" font-family="ui-monospace,Menlo,monospace" font-size="13" '
                 f'fill="{ACCENT if i==0 else INK}" fill-opacity="{0.8 if i==0 else 0.55}">{tok}</text>')
        if i == 0:
            b.append(f'  <circle cx="{hx[1]+9}" cy="{y-19}" r="9" fill="{ACCENT}" fill-opacity="0.85"/>')
        b.append(f'  <text x="{hx[1]+ (28 if i==0 else 0)}" y="{y-15}" font-family="ui-monospace,Menlo,monospace" '
                 f'font-size="13" fill="#ffffff" fill-opacity="0.5">{val}</text>')
        b.append(f'  <text x="{hx[2]}" y="{y-15}" font-family="ui-monospace,Menlo,monospace" font-size="12" '
                 f'fill="#ffffff" fill-opacity="0.3">{use}</text>')
    b.append(frame(w, h))
    return svg(w, h, "\n".join(b))


def fig_mobile(w=1600, h=560):
    """Three device widths — the responsive figure."""
    b = [grid(w, h, 50, 0.022)]
    widths = [280, 340, 420]
    labels = ["768", "1024", "1440"]
    total = sum(widths) + 2 * 90
    x = (w - total) / 2
    for wd, lab in zip(widths, labels):
        ht = 400
        b.append(f'  <rect x="{x:.0f}" y="{(h-ht)/2:.0f}" width="{wd}" height="{ht}" rx="18" '
                 f'fill="#ffffff" fill-opacity="0.04" stroke="#ffffff" stroke-opacity="0.12"/>')
        b.append(f'  <text x="{x:.0f}" y="{(h-ht)/2 - 18:.0f}" font-family="ui-monospace,Menlo,monospace" '
                 f'font-size="10" letter-spacing="1.8" fill="#ffffff" fill-opacity="0.32">{lab} PX</text>')
        # type scaling inside each frame
        b.append(f'  <rect x="{x+22:.0f}" y="{(h-ht)/2+40:.0f}" width="{wd*0.62:.0f}" height="20" rx="3" '
                 f'fill="{INK}" fill-opacity="0.7"/>')
        b.append(f'  <rect x="{x+22:.0f}" y="{(h-ht)/2+72:.0f}" width="{wd*0.44:.0f}" height="12" rx="3" '
                 f'fill="{ACCENT}" fill-opacity="0.5"/>')
        for i in range(4):
            b.append(f'  <rect x="{x+22:.0f}" y="{(h-ht)/2+112+i*24:.0f}" width="{(wd-44)*0.9:.0f}" '
                     f'height="7" rx="3.5" fill="#ffffff" fill-opacity="{0.11 - i*0.02}"/>')
        x += wd + 90
    b.append(frame(w, h))
    return svg(w, h, "\n".join(b))


ART = {
    "halcyon-cover":      halcyon,
    "tideline-cover":     tideline,
    "northbound-cover":   northbound,
    "sable-cover":        sable,
    "vessel-cover":       vessel,
    "fieldnotes-cover":   fieldnotes,
    "fig-process":        fig_process,
    "fig-detail":         fig_detail,
    "fig-system":         fig_system,
    "fig-mobile":         fig_mobile,
}


def main():
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for name, fn in ART.items():
        svgtext = fn()
        path = os.path.join(OUT, name + ".svg")
        with open(path, "w", encoding="utf-8") as f:
            f.write(svgtext)
        size = os.path.getsize(path)
        total += size
        print(f"  {name+'.svg':<26} {size/1024:6.1f} KB")
    print(f"\n  {len(ART)} files, {total/1024:.1f} KB total -> {OUT}")


if __name__ == "__main__":
    main()