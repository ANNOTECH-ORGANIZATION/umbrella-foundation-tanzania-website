"""Builds The Umbrella Foundation Tanzania logo set as self-contained SVGs (text outlined)."""
import sys, os
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

FONT = sys.argv[1]
OUT = sys.argv[2]
os.makedirs(OUT, exist_ok=True)

_cache = {}
def font(w):
    if w not in _cache:
        _cache[w] = instantiateVariableFont(TTFont(FONT), {"wght": w})
    return _cache[w]

def text_path(txt, size, x, y, weight=700, tracking=0.0):
    """Return (svg path d, advance width) for txt with baseline at y."""
    f = font(weight)
    gs, cmap, hmtx = f.getGlyphSet(), f.getBestCmap(), f["hmtx"]
    s = size / f["head"].unitsPerEm
    pen = SVGPathPen(gs)
    cx = x
    for i, ch in enumerate(txt):
        g = cmap[ord(ch)]
        tp = TransformPen(pen, (s, 0, 0, -s, cx, y))
        gs[g].draw(tp)
        cx += hmtx[g][0] * s + (tracking * size if i < len(txt) - 1 else 0)
    return pen.getCommands(), cx - x

def text_width(txt, size, weight=700, tracking=0.0):
    return text_path(txt, size, 0, 0, weight, tracking)[1]

def ink_bounds(txt, size, weight=700):
    f = font(weight); gs, cmap = f.getGlyphSet(), f.getBestCmap()
    bp = BoundsPen(gs); s = size / f["head"].unitsPerEm; cx = 0
    for ch in txt:
        g = cmap[ord(ch)]; gs[g].draw(TransformPen(bp, (s, 0, 0, -s, cx, 0))); cx += f["hmtx"][g][0] * s
    return bp.bounds  # xmin, ymin(top, negative), xmax, ymax

# ---- palette (sampled from the T-shirt print) ----
YEL_TOP, YEL_BOT, RIB = "#FFD54A", "#FBB321", "#F29A12"
OR_TOP, OR_BOT = "#F9A11B", "#EF5A24"
FOUND = "#C9471B"
SHAFT = "#2E2A2B"

def umbrella(scale=1.0, shaft="M0 105 L0 262 A20 20 0 0 1 -40 262"):
    """Umbrella group in local coords: canopy top at (0,0), axis along +y."""
    scal = " ".join("A 35 22 0 0 0 %d 110" % (140 - 70 * (k + 1)) for k in range(4))
    return f'''
    <g stroke-linecap="round" stroke-linejoin="round">
      <path d="{shaft}" fill="none" stroke="{SHAFT}" stroke-width="11"/>
      <path d="M0 -26 L0 4" stroke="{SHAFT}" stroke-width="9"/>
      <path d="M-140 110 C-140 34 -76 0 0 0 C76 0 140 34 140 110 {scal} Z" fill="url(#gYel)"/>
      <path d="M0 2 Q-58 30 -70 108 M0 2 Q0 50 0 108 M0 2 Q58 30 70 108" fill="none" stroke="{RIB}" stroke-width="4" opacity=".9"/>
      <path d="M-128 72 C-112 28 -64 10 -20 8" fill="none" stroke="#FFF3B8" stroke-width="7" opacity=".55"/>
    </g>'''

DEFS = f'''<defs>
  <linearGradient id="gYel" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="{YEL_TOP}"/><stop offset="1" stop-color="{YEL_BOT}"/></linearGradient>
  <linearGradient id="gOr" gradientUnits="userSpaceOnUse" x1="0" y1="150" x2="0" y2="400">
    <stop offset="0" stop-color="{OR_TOP}"/><stop offset="1" stop-color="{OR_BOT}"/></linearGradient>
</defs>'''

def wordmark(mono=None, knock="#FFFFFF"):
    """Full logo. mono=None for colour, or a colour string for single-colour versions."""
    big, small, sub = 200, 92, 44
    x0 = 70
    base = 372
    um_d, um_w = text_path("Umbrella", big, x0, base, 700)
    # "The": sits above "mb", like the original
    the_x = x0 + text_width("U", big, 700) - 6
    the_d, _ = text_path("The", small, the_x, base - 150, 700)
    # "FOUNDATION TANZANIA": same size as original FOUNDATION, tighter tracking,
    # starts a little further left (under the U's right stem) and ends under the final "a"
    ub = ink_bounds("Umbrella", big)
    start = x0 + text_width("U", big, 700) * 0.62
    end = x0 + ub[2]
    label = "FOUNDATION TANZANIA"
    natural = text_width(label, sub, 600)
    gaps = len(label) - 1
    tracking = max(0.04, (end - start - natural) / (gaps * sub))
    f_d, f_w = text_path(label, sub, start, base + 66, 600, tracking)

    fill_word = mono or "url(#gOr)"
    fill_found = mono or FOUND
    # long handle reaching down to the "m", drawn over the letters with a thin
    # knockout outline in the background colour so it stays readable
    long_shaft = "M0 105 L0 282 A20 20 0 0 1 -40 282"
    canopy = umbrella(shaft="M0 105 L0 106")
    handle = (f'<path d="{long_shaft}" fill="none" stroke="{knock}" stroke-width="21" stroke-linecap="round"/>'
              f'<path d="{long_shaft}" fill="none" stroke="{SHAFT}" stroke-width="11" stroke-linecap="round"/>')
    if mono:
        canopy = (canopy.replace("url(#gYel)", mono).replace(SHAFT, mono)
                  .replace(f'stroke="{RIB}"', 'stroke="none"').replace('stroke="#FFF3B8"', 'stroke="none"'))
        handle = handle.replace(SHAFT, mono)
    w, h = int(end + 70), base + 66 + 40
    T = "translate(196 48) rotate(-17) scale(0.92)"
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="The Umbrella Foundation Tanzania">
<title>The Umbrella Foundation Tanzania</title>
{DEFS}
<g transform="{T}">{canopy}</g>
<path d="{um_d}" fill="{fill_word}"/>
<path d="{f_d}" fill="{fill_found}"/>
<g transform="{T}">{handle}</g>
<path d="{the_d}" fill="{fill_word}"/>
</svg>'''
    return svg

def mark(bg=None):
    rect = f'<rect width="512" height="512" rx="96" fill="{bg}"/>' if bg else ""
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" role="img" aria-label="The Umbrella Foundation Tanzania">
{DEFS}{rect}
<g transform="translate(266 92) rotate(-17) scale(1.25)">{umbrella()}</g>
</svg>'''

files = {
    "umbrella-foundation-tanzania-logo.svg": wordmark(),
    "umbrella-foundation-tanzania-logo-white.svg": wordmark("#FFFFFF", knock="#14325C"),
    "umbrella-foundation-tanzania-logo-orange.svg": wordmark("#EF6A1F"),
    "umbrella-foundation-tanzania-mark.svg": mark(),
    "umbrella-foundation-tanzania-mark-app.svg": mark("#FFFFFF"),
}
for n, s in files.items():
    open(os.path.join(OUT, n), "w").write(s)
print("ok", list(files))
