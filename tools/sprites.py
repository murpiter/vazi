"""Path medallions, badges and brush swatches with transparent edges. Usage: sprites.py OUT FONT"""
import sys, math, numpy as np, cv2
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
from oil import *
from scenes import bird, crown, grapes, church_at, tower, INK
import scenes
from puppets import FIGURES
OUT, FONT = sys.argv[1], sys.argv[2]
circle = lambda x, y, R, ry=None: np.c_[x + R * np.cos(np.linspace(0, 6.3, 60)), y + (ry or R) * np.sin(np.linspace(0, 6.3, 60))]

def save(cv, size):
    im = np.dstack([cv.finish(vig=0), np.clip(cv.a * 1.15 - .08, 0, 1)]); return Image.fromarray((im * 255).astype(np.uint8), 'RGBA').resize((size, size), Image.LANCZOS)
def disc(cv, x, y, R, c1, c2, seed=3, fine=True):
    r = Ref(cv.w, cv.h, seed); r.c[:] = rgb(c1); r.ell(x, y, R, R, c1, c2, var=.07); cv.paint(r.c, r.ang, ((R * .4, R * .85), (R * .2, R * .5)) if fine else ((R * .4, R * .9),), mask=r.mask(circle(x, y, R * .93)), jit=.03, thr=.02)
def rays(cv, x, y, R, g, n=14, col=('#e9a83f', '#d98f3a', '#f2bd62')):
    for k in range(n): a = (k + g.uniform(-.2, .2)) * 6.283 / n; d1 = R * g.uniform(1.42, 1.72); cv.line([(x + math.cos(a) * d1, y + math.sin(a) * d1), (x + math.cos(a) * R * 1.08, y + math.sin(a) * R * 1.08)], R * .1, R * .19, col[g.integers(3)], dry=.03)
def cut(cv, m): cv.a *= np.clip(m, 0, 1)
def jug(cv, body, dark, lite, seed=4):
    r = Ref(cv.w, cv.h, seed); r.c[:] = rgb(body); K = cv.w / 300
    t = np.linspace(0, 1, 30); prof = np.interp(t, [0, .06, .14, .3, .5, .72, .9, 1], [44, 50, 36, 84, 104, 82, 44, 26]) * K
    P = np.r_[np.c_[150 * K - prof, (26 + t * 250) * K], np.c_[150 * K + prof[::-1], (26 + t[::-1] * 250) * K]]; m = r.poly(P, body, dark, 1.57)
    r.ell(150 * K, 34 * K, 44 * K, 12 * K, lite); r.ell(150 * K, 36 * K, 32 * K, 8 * K, INK); r.poly([(76 * K, 120 * K), (100 * K, 100 * K), (96 * K, 190 * K), (80 * K, 180 * K)], lite, ang=1.5)
    cv.paint(r.c, r.ang, ((34 * K, 80 * K), (17 * K, 44 * K)), mask=r.mask(P), jit=.03, thr=.03)
    cut(cv, r.mask(P, 1.6))
    for y in (96, 208): cv.line([((150 - np.interp((y - 26) / 250, t, prof / K) * .94) * K, y * K), (150 * K, (y + 9) * K), ((150 + np.interp((y - 26) / 250, t, prof / K) * .94) * K, y * K)], 9 * K, 7 * K, lite)
def node(name):
    g = np.random.default_rng(7); cv = Canvas(420, 420, 11)
    if name == 'node-now': rays(cv, 210, 210, 122, g); disc(cv, 210, 210, 122, '#f2b64c', '#e09a38')
    if name == 'node-done': disc(cv, 210, 210, 150, '#e0a044', '#c07d34'); cv.line(circle(210, 210, 136)[4:50], 13, 8, '#8c4a30', dry=.1)
    if name == 'node-lock': disc(cv, 210, 210, 150, '#6f7f80', '#54636a'); cv.line(circle(210, 210, 136)[4:50], 13, 8, '#3c474e', dry=.1)
    if name.startswith('jug'):
        cv = Canvas(300, 300, 12); jug(cv, *{'jug-lock': ('#74807e', '#4c585c', '#94a09a'), 'jug-now': ('#c4663e', '#7a3230', '#eab45c'), 'jug-done': ('#84303c', '#4b1c2c', '#d9a04c')}[name])
    save(cv, 260).save(f'{OUT}/{name}.webp', quality=82, method=6)

# ---------- Badges ----------
def glyph(cv, ch, col, hi, size=250, dy=0):
    f = ImageFont.truetype(FONT, size); f.set_variation_by_axes([{b"Weight": 800, b"Width": 100}.get(a["name"], 800 if a["maximum"] >= 700 else 100) for a in f.get_variation_axes()]) if hasattr(f, 'set_variation_by_axes') else None
    im = Image.new('L', (cv.w, cv.h)); d = ImageDraw.Draw(im); b = d.textbbox((0, 0), ch, font=f); d.text(((cv.w - b[2] - b[0]) / 2, (cv.h - b[3] - b[1]) / 2 + dy), ch, 255, font=f); m = np.array(im, np.float32) / 255
    under = cv.c.copy(), cv.z.copy(); r = Ref(cv.w, cv.h, 6); r.put(np.ones_like(m), hi, col, 1.1); cv.paint(r.c, r.ang, ((30, 60), (15, 34)), mask=cv2.dilate(m, np.ones((15, 15))), jit=.05, thr=-1)
    sh = np.roll(cv2.GaussianBlur(m, (0, 0), 3), (5, 4), (0, 1))[..., None]; k = m[..., None]; cv.c = (under[0] * (1 - sh * .45)) * (1 - k) + cv.c * k; cv.z = under[1] * (1 - m) + cv.z * m
def inside(cv, draw, sizes=((30, 70), (15, 38), (8, 20))):
    r = Ref(cv.w, cv.h, 8); r.c = cv.c.copy(); r.ang[:] = .2; draw(r); cv.paint(r.c, r.ang, sizes, mask=r.mask(circle(210, 210, 158)), jit=.025, thr=.03)
def horn(cv):
    P = [(142, 128), (152, 208), (200, 272), (262, 290), (312, 262)]; cv.line(P, 58, 12, '#c79a62', dry=0); cv.line([(128, 140), (138, 215), (188, 284)], 11, 6, '#8a5a40'); cv.line([(158, 170), (170, 220), (212, 262)], 9, 5, '#efd6a0'); cv.line([(106, 130), (182, 112)], 26, 26, '#e6c888', dry=0); cv.line([(116, 124), (172, 111)], 12, 12, '#7d1f33', dry=0)
def flame(cv):
    def F(r, k, dy, a, b): t = np.array([(-.02, -1), (.2, -.62), (.5, -.3), (.62, .12), (.46, .56), (0, .74), (-.46, .56), (-.62, .1), (-.42, -.3), (-.3, -.12), (-.16, -.5)]); r.poly(np.c_[210 + t[:, 0] * k, 220 + dy + t[:, 1] * k], a, b, 1.5)
    inside(cv, lambda r: (F(r, 140, 6, '#b5452f', '#8f2f2e'), F(r, 98, 34, '#e0782f', '#d05a2c'), F(r, 58, 56, '#f8d878', '#efae46')))
def mountain(col1='#f0e2c6', body='#6f7f92'):
    def f(r): r.sky([(0, '#d99a4a'), (.6, '#e8bf74'), (1, '#8a5a50')]); r.poly([(30, 330), (150, 180), (210, 95), (270, 190), (390, 330), (390, 400), (30, 400)], body, '#5a5a70', .9); r.poly([(210, 95), (165, 160), (190, 178), (205, 160), (225, 185), (255, 168)], col1, ang=2.); r.ridge(330, 14, 90, '#6a4038', '#4a2a34', .2)
    return f
BADGES = {
  'first': lambda cv, g: inside(cv, mountain()),
  'letter-a': lambda cv, g: glyph(cv, 'ა', '#e8a63e', '#f6cf7c', 300, -10),
  'letters': lambda cv, g: glyph(cv, 'აბგ', '#e0cf9e', '#fbf3d8', 150, 0),
  'letter-q': lambda cv, g: glyph(cv, 'ყ', '#f0b64e', '#f9d88c', 250, -10),
  'grape': lambda cv, g: (crown(cv, 210, 108, 70, 26, ['#7f8b44', '#a9743a', '#5f6f42'], g, 40), grapes(cv, 210, 140, 32, g)),
  'vine': lambda cv, g: ([cv.line([(80, y), (210, y - 26), (340, y + 6)], 14, 8, INK) for y in (130, 250)], [crown(cv, x, y, 40, 30, ['#c58a34', '#93402f', '#7f8b44'], g, 26) for x, y in [(110, 125), (200, 100), (300, 128), (120, 240), (215, 222), (305, 248)]], [grapes(cv, x, y, 13, g) for x, y in [(150, 150), (260, 150), (165, 268), (260, 268)]]),
  'jug': lambda cv, g: inside(cv, lambda r: (r.ell(210, 240, 82, 92, '#c4663e', '#7a3230'), r.poly([(184, 160), (190, 90), (230, 90), (236, 160)], '#c4663e', ang=1.57), r.ell(210, 90, 32, 10, '#eab45c'), r.ell(180, 225, 20, 48, '#e39a5a'))),
  'horn': lambda cv, g: horn(cv),
  'sun3': lambda cv, g: [(rays(cv, x, y, R, g, 9), disc(cv, x, y, R, '#f2b64c', '#e09a38', fine=False)) for x, y, R in [(140, 165, 34), (275, 140, 28), (215, 275, 44)]],
  'sun7': lambda cv, g: (rays(cv, 210, 210, 74, g, 14), disc(cv, 210, 210, 74, '#f2b64c', '#e09a38')),
  'moon': lambda cv, g: (disc(cv, 262, 155, 62, '#f0bd58', '#dc9a3c'), bird(cv, 150, 240, 74, '#e0d9bb', 1, -.1), bird(cv, 262, 296, 44, '#c9c4a4', -1, .1)),
  'bird': lambda cv, g: bird(cv, 212, 250, 118, '#efe2c4', 1, -.12),
  'church': lambda cv, g: inside(cv, lambda r: (r.sky([(0, '#e6b862'), (1, '#c4764a')]), church_at(r, 210, 318, 58, '#e0c090', '#8a5f52'), r.ridge(322, 12, 80, '#5f6446', '#3a3638', .1))),
  'tower': lambda cv, g: inside(cv, lambda r: (r.sky([(0, '#9d9aa0'), (1, '#d8b48c')]), tower(r, 150, 330, 74, 190), tower(r, 265, 330, 62, 140), r.ridge(326, 12, 80, '#8a7a3e', '#4a3a34', .1))),
  'bread': lambda cv, g: inside(cv, lambda r: (r.poly([(62, 215), (120, 150), (210, 128), (300, 150), (358, 215), (300, 278), (210, 300), (120, 278)], '#d59a4c', '#8c5230', 0), r.poly([(112, 214), (150, 176), (210, 164), (270, 176), (308, 214), (270, 250), (210, 262), (150, 250)], '#f1e2b0', ang=0), r.ell(212, 212, 38, 28, '#e8922a'))),
  'fire': lambda cv, g: flame(cv),
  'glass': lambda cv, g: inside(cv, lambda r: (r.poly([(142, 100), (160, 215), (195, 240), (195, 300), (150, 318), (270, 318), (225, 300), (225, 240), (260, 215), (278, 100)], '#b9c2b8', ang=1.57), r.poly([(150, 142), (164, 208), (200, 232), (220, 232), (256, 208), (270, 142)], '#8d2238', '#4d1022', 1.57))),
  'heart': lambda cv, g: glyph(cv, 'წ', '#b23a44', '#e0745a', 280, -6),
}
def figure(cv, name, x, y, k, rot=0.):
    r = Ref(cv.w, cv.h, 8); r.c = cv.c.copy(); FIGURES[name](r, x, y, k, rot=rot, strings=False).finish(cv)
BADGES.update({n: (lambda cv, g, a=(n, *p): figure(cv, *a)) for n, p in dict(crow=(200, 318, 235), fish=(215, 345, 262), crescent=(190, 345, 270), loco=(215, 292, 205), donkey=(190, 330, 215), man=(205, 340, 262), clock=(200, 350, 205, .08), angel=(205, 335, 250)).items()})
GROUND = {'crow': '#c98f45', 'fish': '#b85a3c', 'crescent': '#33485c', 'loco': '#cdb48a', 'donkey': '#b8944a', 'man': '#c9a86a', 'clock': '#7f97a0', 'angel': '#4d6a80', 'first': '#d99a4a', 'letter-a': '#4c6670', 'letters': '#7a3038', 'letter-q': '#46303c', 'grape': '#c9a86a', 'vine': '#a9b0a0', 'jug': '#5c7378', 'horn': '#4f5f56', 'sun3': '#4d6266', 'sun7': '#54707a', 'moon': '#3f5556', 'bird': '#8b7f94', 'church': '#d79a55', 'tower': '#9d9aa0', 'bread': '#6d3038', 'fire': '#3c2a34', 'glass': '#c98f45', 'heart': '#e2cf9e'}
def badge(name):
    seed = sum(map(ord, name)); g = np.random.default_rng(seed); cv = Canvas(420, 420, seed); c = rgb(GROUND[name]); hx = lambda k: '#%02x%02x%02x' % tuple(int(v) for v in np.clip(c * k, 0, 1) * 255)
    disc(cv, 210, 210, 178, hx(1.08), hx(.84)); BADGES[name](cv, g); cv.line(np.r_[circle(210, 210, 170), circle(210, 210, 170)[:4]], 19, 15, '#b98443', dry=0); cv.line(circle(210, 210, 160)[8:44], 5, 3, '#5a3032', dry=.2)
    save(cv, 220).save(f'{OUT}/badge-{name}.webp', quality=80, method=6)
def swatch(name):
    """A single loaded stroke, used as a mask for buttons."""
    g = np.random.default_rng(5); cv = Canvas(900, 200, 5); white = np.ones(3, np.float32)
    for y in np.linspace(26, 174, 13): cv.line([(g.uniform(8, 26), y + g.normal(0, 3)), (450, y + g.normal(0, 4)), (g.uniform(868, 892), y + g.normal(0, 3))], 36, 34, white, dry=0, jit=0)
    a = np.clip(cv.a * 1.4, 0, 1); im = np.dstack([np.ones((200, 900, 3)), a]); Image.fromarray((im * 255).astype(np.uint8), 'RGBA').save(f'{OUT}/{name}.webp', quality=80, method=6)
def ground(name):
    """Tileless quiet canvas behind lessons."""
    cv = Canvas(1000, 1000, 21, '#4a5d60'); r = Ref(1000, 1000, 21); r.sky([(0, '#4c6266'), (.5, '#54696c'), (1, '#465860')], .06, .9); cv.paint(r.c, r.ang, ((90, 240), (46, 130)), jit=.02); Image.fromarray((cv.finish(.35, .012, 0) * 255).astype(np.uint8)).save(f'{OUT}/{name}.webp', quality=60, method=6)
def job(a): globals()[a[0]](a[1])
if __name__ == '__main__':
    jobs = [('node', n) for n in ['node-now', 'node-done', 'node-lock', 'jug-lock', 'jug-now', 'jug-done']] + [('badge', n) for n in BADGES] + [('swatch', 'swatch'), ('ground', 'canvas')]
    if len(sys.argv) > 3: jobs = [('badge', n) for n in sys.argv[3:]]
    with Pool(2) as p: p.map(job, jobs, 1)
