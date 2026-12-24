"""Draws the copper and steel plates of the site as plain SVG and writes src/plate.js.

    python3 art/plate.py        (needs: pip install fonttools brotli)

The plate is a flat metal sheet seen by a camera. Every outline, the letters of Vazirmatn
included, is projected here, so that the pages carry a small sharp drawing and no picture file.
The words are the public sample of BIP39 tools, never a real phrase.
"""
import math, random, pathlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen

ROOT = pathlib.Path(__file__).resolve().parent.parent
WORDS = 'shoot island position soft burden budget tooth cruel issue economy destroy above'.split()
W, H, CUT = 8.6, 5.6, .75
COPPER = dict(ink='#451406', hi='#ffd9b8', rim='#ffd0a4', side=('#6b2a12', '#1f0903'),
              stops=['#5a200e', '#7d3216', '#a94f29', '#d07a49', '#eea16c', '#f3b07d', '#e59a66', '#cf7c4b'])
STEEL = dict(ink='#1b2026', hi='#ffffff', rim='#ffffff', side=('#5d646c', '#15181b'),
             stops=['#7d848b', '#959ba1', '#b4b9be', '#d0d4d8', '#e6e8eb', '#eceef0', '#dcdfe2', '#c3c8cc'])


def camera(rot, eye, look, fov, w, h):
    a, b, c = rot
    ca, sa, cb, sb, cc, sc = math.cos(a), math.sin(a), math.cos(b), math.sin(b), math.cos(c), math.sin(c)
    m = [[cb * cc, -cb * sc, sb], [ca * sc + sa * sb * cc, ca * cc - sa * sb * sc, -sa * cb], [sa * sc - ca * sb * cc, sa * cc + ca * sb * sc, ca * cb]]
    sub = lambda p, q: [x - y for x, y in zip(p, q)]
    dot = lambda p, q: sum(x * y for x, y in zip(p, q))
    cross = lambda p, q: [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]
    unit = lambda p: [x / math.sqrt(dot(p, p)) for x in p]
    back = unit(sub(eye, look)); right = unit(cross([0, 1, 0], back)); up = cross(back, right)
    f = h / 2 / math.tan(math.radians(fov) / 2)

    def project(x, y, z=0):
        p = sub([dot(r, [x, y, z]) for r in m], eye)
        d = -dot(p, back)
        return w / 2 + f * dot(p, right) / d, h / 2 - f * dot(p, up) / d
    return project


def fonts():
    path = ROOT / 'vendor/vazirmatn/fonts/webfonts/Vazirmatn[wght].woff2'
    return {weight: instantiateVariableFont(TTFont(path), {'wght': weight}) for weight in (500, 800)}


def glyphs(font, text, x, y, size):
    """The outlines of a text in plate units, cut into (command, points)."""
    names, order, scale = font.getBestCmap(), font.getGlyphSet(), size / font['head'].unitsPerEm
    for ch in text:
        pen = DecomposingRecordingPen(order); order[names[ord(ch)]].draw(pen)
        for op, pts in pen.value:
            yield op, [(x + px * scale, y + py * scale) for px, py in pts]
        x += order[names[ord(ch)]].width * scale


def path(parts, project):
    out = []
    say = lambda p: '%.1f %.1f' % project(*p)
    for op, pts in parts:
        if op == 'moveTo': out.append('M' + say(pts[0]))
        elif op == 'lineTo': out.append('L' + say(pts[0]))
        elif op == 'curveTo': out.append('C' + ' '.join(map(say, pts)))
        elif op == 'qCurveTo':
            for i, p in enumerate(pts[:-1]):
                end = pts[-1] if i == len(pts) - 2 else ((p[0] + pts[i + 1][0]) / 2, (p[1] + pts[i + 1][1]) / 2)
                out.append('Q' + say(p) + ' ' + say(end))
        elif op == 'closePath': out.append('Z')
    return ''.join(out)


def poly(pts, project, z=0):
    return 'M' + 'L'.join('%.1f %.1f' % project(x, y, z) for x, y in pts) + 'Z'


def draw(name, view, w, h, metal, font, missing=None):
    project, a, b = camera(*view, w, h), W / 2, H / 2
    edge = [(-a + CUT, -b), (a - CUT, -b), (a, -b + CUT), (a, b - CUT), (a - CUT, b), (-a + CUT, b), (-a, b - CUT), (-a, -b + CUT)]
    out = []
    area = lambda q: sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q)))
    front = area([project(*p) for p in edge])
    for i, p in enumerate(edge):  # the thickness, where it faces the camera
        q = edge[(i + 1) % 8]
        side = [project(*p), project(*p, -.27), project(*q, -.27), project(*q)]
        if area(side) * front > 0:
            tone = metal['side'][0] if p[0] == q[0] or q[0] > p[0] and p[1] > -b else metal['side'][1]
            out.append(f'<path fill="{metal["side"][1]}" d="M' + 'L'.join('%.1f %.1f' % s for s in side) + 'Z"/>')
            if tone != metal['side'][1]: out.append(f'<path fill="{tone}" opacity=".55" d="M' + 'L'.join('%.1f %.1f' % s for s in side) + 'Z"/>')
    x1, y1 = project(-a, 0); x2, y2 = project(a, 0)
    n = len(metal['stops'])
    stops = ''.join(f'<stop offset="{i / (n - 1):.3f}" stop-color="{c}"/>' for i, c in enumerate(metal['stops']))
    head = f'<defs><linearGradient id="{name}-metal" gradientUnits="userSpaceOnUse" x1="{x1:.0f}" y1="{y1:.0f}" x2="{x2:.0f}" y2="{y2:.0f}">{stops}</linearGradient><clipPath id="{name}-face"><path d="{poly(edge, project)}"/></clipPath></defs>'
    out.append(f'<path fill="url(#{name}-metal)" d="{poly(edge, project)}"/>')
    rnd = random.Random(12)
    for color, count in ((metal['hi'], 210), (metal['side'][1], 210)):  # the brush strokes
        for thick, opacity in ((.8, .13), (1.8, .06)):
            d = ''
            for _ in range(count // 2):
                x, y, long = rnd.uniform(-a - 1, a), rnd.uniform(-b, b), rnd.uniform(.8, 4)
                p, q = project(x, y), project(min(a, x + long), y)
                d += 'M%.0f %.1fL%.0f %.1f' % (*p, *q)
            out.append(f'<path clip-path="url(#{name}-face)" fill="none" stroke="{color}" stroke-width="{thick}" opacity="{opacity}" d="{d}"/>')
    text, small, rules = [], [], []
    for i, word in enumerate(WORDS):
        x, y = -a + .62 + i % 3 * 2.6, b - .95 - i // 3 * 1.13
        small += glyphs(font[500], str(i + 1), x, y - .33, .2)
        if i != missing: text += glyphs(font[800], word, x + .3, y - .33, .42)
        rules.append([(x, y - .56), (x + 2.2, y - .56), (x + 2.2, y - .575), (x, y - .575)])
    letters, numbers = path(text, project), path(small, project)
    lines = ''.join(poly(r, project) for r in rules)
    out.append(f'<defs><path id="{name}-words" d="{letters}"/></defs><g fill="{metal["hi"]}" opacity=".6" transform="translate(1 1.6)"><use href="#{name}-words"/><path d="{lines}"/></g><g fill="{metal["ink"]}"><use href="#{name}-words"/><path opacity=".8" d="{numbers}{lines}"/></g>')
    ring = lambda x, y, r: [(x + r * math.cos(t * math.pi / 14), y + r * math.sin(t * math.pi / 14)) for t in range(28)]
    for x in (-1, 1):
        for y in (-1, 1):
            c = (x * (a - .62), y * (b - .42))
            out.append(f'<path fill="{metal["rim"]}" d="{poly(ring(*c, .142), project)}"/><path fill="{metal["side"][1]}" d="{poly(ring(*c, .125), project)}"/>')
    out.append(f'<path fill="none" stroke="{metal["rim"]}" stroke-width="2" stroke-linejoin="round" opacity=".8" d="{poly(edge, project)}"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" class="metal" viewBox="0 0 {w} {h}" aria-hidden="true">{head}{"".join(out)}</svg>'


tilt = (-.75, -.35, .28)
font = fonts()
plates = {
    'hero': draw('hero', (tilt, (2.75, .35, 10.4), (2.75, 0, 0), 28), 1440, 820, COPPER, font),
    'gap': draw('gap', (tilt, (-.6, .3, 7.5), (-.6, -.05, 0), 28), 1000, 760, COPPER, font, missing=7),
    'steel': draw('steel', ((-.7, -.36, .26), (.15, .6, 16), (.15, -.1, 0), 28), 1000, 750, STEEL, font),
}
(ROOT / 'src/plate.js').write_text('// Written by art/plate.py. The words are the public sample, never a real phrase.\nexport const PLATES = ' + '{\n' + ''.join(f"  {k}: '{v}',\n" for k, v in plates.items()) + '};\n')
print({k: len(v) // 1024 for k, v in plates.items()}, 'KB')
