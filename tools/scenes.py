"""Original scenes for the path. Usage: scenes.py OUT [name ...]"""
import sys, math, numpy as np, cv2
from multiprocessing import Pool
from PIL import Image
from oil import *
W, H = 840, 1180
INK = '#33222a'
TWIG = .34

def branch(cv, x, y, ang, ln, w, col, depth, rng, bend=.25, up=-.05):
    pts = [(x, y)]; a = ang; n = max(3, int(ln / 26))
    for i in range(n): a += rng.normal(0, bend / 2) + up * math.cos(a); x += math.cos(a) * ln / n; y += math.sin(a) * ln / n; pts.append((x, y))
    cv.line(pts, w, w * .45, col, dry=.25)
    if depth:
        for i in range(1, n + 1):
            if rng.random() < TWIG: branch(cv, *pts[i], a + rng.choice([-1, 1]) * rng.uniform(.35, .95), ln * rng.uniform(.35, .62), max(2.2, w * .5), col, depth - 1, rng, bend, up)

def bird(cv, x, y, s, col, flip=1, tilt=0.):
    """Body as one fat stroke, wings as fans of feather strokes."""
    c, d = math.cos(tilt), math.sin(tilt); P = lambda u, v: (x + flip * (u * c - v * d) * s, y + (u * d + v * c) * s); k = rgb(col); rng = cv.rng
    for a, b, lean in ((-.05, -1.05, -.75), (.12, -.95, .1)):
        for q in range(4):
            f = q / 3; tip = P(a + lean * (1 - f * .2) - f * .28, b * (1 - f * .42)); mid = P(a + lean * .35 - f * .2, b * .55 - .06)
            cv.line([P(a - f * .3, 0), mid, tip], .24 * s, .07 * s, np.clip(k * rng.uniform(.82, 1.14), 0, 1), dry=.03)
    for w in (.1, 0, -.1): cv.line([P(-.25, .06), P(-.7, .1 + w), P(-1.05, .14 + w * 2)], .17 * s, .07 * s, k * .88, dry=.03)
    cv.line([P(-.55, .06), P(.02, .05)], .1 * s, .36 * s, k, dry=0); cv.line([P(-.05, .05), P(.45, -.08)], .36 * s, .2 * s, k, dry=0); cv.line([P(.45, -.08), P(.66, -.14)], .22 * s, .16 * s, k, dry=0); cv.line([P(.7, -.13), P(.88, -.09)], .09 * s, .04 * s, np.clip(k * .55 + .12, 0, 1), dry=0)

def crown(cv, x, y, w, h, cols, g, n=70):
    for i in range(n):
        a, q = g.uniform(0, 6.28), g.random()**.5; X, Y = x + math.cos(a) * q * w, y + math.sin(a) * q * h; c = rgb(cols[g.integers(len(cols))]) * (1.12 - .34 * (Y - y + h) / (2 * h))
        cv.dab(X, Y, a + 1.57 + g.normal(0, .5), max(17, w * .62), max(11, w * .36), np.clip(c, 0, 1))

def snow_faces(r, xs, top, peaks, lit, shade, reach):
    for px, ph, pw in peaks:
        i = int(np.argmin(top + np.where(np.abs(xs - px) < pw * .3, 0, 1e5))); X, Y = xs[i], top[i]; d = ph * reach
        L = [(X, Y), (X + 12, Y + d * .32), (X - 8, Y + d * .55), (X + 16, Y + d)]; j = lambda q: np.interp(q, xs, top)
        r.poly(L + [(X - pw * .16, Y + d * .72), (X - pw * .3, Y + d * .95), (X - pw * reach * .98, max(j(X - pw * reach), Y + d * .8))], lit, ang=2.2)
        r.poly(L[::-1] + [(X + pw * reach * .98, max(j(X + pw * reach), Y + d * .8)), (X + pw * .3, Y + d * .82), (X + pw * .17, Y + d * 1.02)], shade, ang=.95)

def peaks(cv, r, g):
    r.sky([(0, '#7f8f8c'), (.2, '#b3a89a'), (.33, '#e6b978'), (.5, '#d9a07a'), (1, '#8a6a70')])
    pk = [(430, 370, 330), (90, 210, 230), (760, 250, 240)]
    _, xs, t = r.ridge(640, 40, 120, '#6f7f8c', '#8f8290', 1.0, pk); snow_faces(r, xs, t, pk, '#f0e2c6', '#9da6ae', .62)
    r.ridge(690, 60, 200, '#5f6a70', '#7c6872', .4, [(230, 160, 260), (640, 130, 260)]); r.ridge(850, 60, 260, '#7b5a4c', '#4f3b42', .15); r.ridge(990, 40, 200, '#4c4a44', '#332a33', .1)
    cv.paint(r.c, r.ang)
    for i in range(70): x = g.uniform(0, W); y = g.uniform(860, 1170); cv.line([(x, y), (x + g.uniform(10, 50), y + g.uniform(-14, 8))], 12, 6, ['#8f6340', '#6d4a45', '#a8794a', '#5d6a60'][g.integers(4)])
    for x, y, s in [(180, 230, 34), (260, 175, 24), (660, 200, 30), (590, 140, 20)]: bird(cv, x, y, s, INK, 1 if x < 400 else -1, -.2)

def church_at(r, x, y, s, wall='#c9a27a', wall2='#8a5f52', roof='#6c3038', cone='#7a3a3c'):
    B = lambda a, b, c, d: [(x + a * s, y + b * s), (x + c * s, y + b * s), (x + c * s, y + d * s), (x + a * s, y + d * s)]
    r.poly(B(-1.3, -1.1, 1.3, 0), wall, wall2, 1.57); r.poly([(x - 1.45 * s, y - 1.05 * s), (x - .7 * s, y - 1.65 * s), (x + .7 * s, y - 1.65 * s), (x + 1.45 * s, y - 1.05 * s)], roof, ang=.1)
    r.poly(B(.35, -1.1, 1.3, 0), wall2, ang=1.57); r.poly(B(-.45, -2.55, .45, -1.5), wall, ang=1.57); r.poly(B(.1, -2.55, .45, -1.5), wall2, ang=1.57)
    r.poly([(x - .58 * s, y - 2.5 * s), (x, y - 3.75 * s), (x + .58 * s, y - 2.5 * s)], cone, ang=1.4); r.poly([(x, y - 3.75 * s), (x + .58 * s, y - 2.5 * s), (x + .12 * s, y - 2.5 * s)], '#4d2430', ang=1.3)
    for a in (-.26, .24): r.poly(B(a - .07, -2.3, a + .07, -1.75), INK, ang=1.57)
    r.poly(B(-.2, -.62, .16, 0), INK, ang=1.57)

def church(cv, r, g):
    r.sky([(0, '#4f6a6c'), (.25, '#7f9490'), (.42, '#c9bfa0'), (.55, '#dcae72'), (1, '#6b5a5a')])
    pk = [(560, 400, 380), (120, 200, 260)]; _, xs, t = r.ridge(620, 40, 130, '#74828c', '#978894', .9, pk); snow_faces(r, xs, t, pk, '#ece2cd', '#9aa5ad', .55)
    r.poly([(-10, 760), (120, 660), (300, 585), (430, 600), (600, 700), (850, 780), (850, 1190), (-10, 1190)], '#8d7a45', '#4a4038', .35); r.ridge(930, 50, 220, '#6a4a40', '#3a2c33', .2)
    church_at(r, 300, 612, 62); r.poly([(395, 612), (395, 470), (425, 445), (455, 470), (455, 622)], '#b08a69', '#7a5148', 1.57)
    cv.paint(r.c, r.ang)
    cv.line([(300, 380), (300, 352)], 6, 4, INK); cv.line([(290, 364), (311, 364)], 5, 4, INK)
    for i in range(60): x = g.uniform(0, W); y = g.uniform(760, 1160); cv.line([(x, y), (x + g.uniform(-26, 26), y - g.uniform(6, 26))], 9, 5, ['#a5823f', '#59603f', '#7c4a3e', '#8f7a48'][g.integers(4)])
    for x, y, s in [(110, 330, 28), (190, 280, 22), (80, 240, 18)]: bird(cv, x, y, s, INK, 1, -.1)

def tower(r, x, y, w, h, lit='#b79a78', sh='#6f5450'):
    r.poly([(x - w * .5, y), (x - w * .42, y - h), (x + w * .42, y - h), (x + w * .5, y)], lit, '#94775f', 1.57); r.poly([(x + w * .1, y), (x + w * .1, y - h), (x + w * .42, y - h), (x + w * .5, y)], sh, ang=1.57)
    r.poly([(x - w * .56, y - h * .98), (x - w * .56, y - h * 1.14), (x + w * .56, y - h * 1.14), (x + w * .56, y - h * .98)], lit, ang=1.57); r.poly([(x + w * .1, y - h * .98), (x + w * .1, y - h * 1.14), (x + w * .56, y - h * 1.14), (x + w * .56, y - h * .98)], sh, ang=1.57)
    r.poly([(x - w * .66, y - h * 1.13), (x, y - h * 1.26), (x + w * .66, y - h * 1.13)], '#4d3a40', ang=.2)
    for k in (-.34, 0, .34): r.ell(x + k * w, y - h * 1.03, w * .08, w * .13, INK)
    r.poly([(x - w * .16, y - h * .6), (x - w * .16, y - h * .68), (x - w * .03, y - h * .68), (x - w * .03, y - h * .6)], INK)

def towers(cv, r, g):
    r.sky([(0, '#6d7f83'), (.25, '#9d9aa0'), (.42, '#cdb6a2'), (1, '#7a6a66')])
    pk = [(180, 330, 300), (520, 260, 260), (800, 340, 280)]; _, xs, t = r.ridge(600, 40, 110, '#7d8792', '#9b8c98', 1., pk); snow_faces(r, xs, t, pk, '#ece3d4', '#a3a9b4', .6)
    r.ridge(660, 60, 200, '#59685a', '#6d6a4c', .4, [(60, 120, 240), (700, 130, 300)]); r.poly([(-10, 780), (300, 740), (850, 800), (850, 1190), (-10, 1190)], '#9a8748', '#5b4a3c', .1)
    for x, y, w, h in [(640, 760, 62, 210), (395, 770, 58, 190), (250, 800, 84, 300), (530, 830, 92, 330), (745, 850, 80, 270), (95, 850, 78, 240)]: tower(r, x, y, w, h)
    for x, y, w, h in [(330, 850, 130, 70), (640, 890, 150, 80), (160, 905, 140, 70), (420, 930, 120, 64)]:
        r.poly([(x - w / 2, y), (x - w / 2, y - h), (x + w / 2, y - h), (x + w / 2, y)], '#a98a6c', '#705349', 1.57); r.poly([(x - w * .58, y - h * .95), (x, y - h * 1.5), (x + w * .58, y - h * .95)], '#6d3438', ang=.4); r.poly([(x - 10, y), (x - 10, y - h * .55), (x + 12, y - h * .55), (x + 12, y)], INK)
    r.ridge(1050, 40, 200, '#6f6038', '#3b2f33', .15); cv.paint(r.c, r.ang)
    for i in range(170): x = g.uniform(0, W); y = g.uniform(950, 1170); cv.line([(x, y), (x + g.uniform(-10, 10), y - g.uniform(14, 40))], 9, 4, ['#b8923f', '#8f7b40', '#85543c', '#6b7048'][g.integers(4)])

def table(cv, r, g):
    r.sky([(0, '#55686a'), (.35, '#6f7c78'), (.5, '#8d8077'), (1, '#8d8077')], .08, 1.2)
    r.poly([(500, 0), (850, 0), (850, 470), (500, 470)], '#a9b0a4', '#e0bf86', .2); r.poly([(500, 330), (620, 250), (740, 320), (850, 260), (850, 470), (500, 470)], '#76808a', '#9a8a90', .7); r.poly([(665, 0), (685, 0), (685, 470), (665, 470)], '#5b3a36', ang=1.57); r.poly([(484, 0), (508, 0), (508, 490), (484, 490)], '#5b3a36', ang=1.57); r.poly([(484, 462), (850, 462), (850, 492), (484, 492)], '#6b4338', ang=0)
    r.poly([(-10, 640), (850, 610), (850, 1190), (-10, 1190)], '#7c2f38', '#4b1f2c', .05); r.poly([(-10, 640), (850, 610), (850, 636), (-10, 668)], '#b5573f', ang=0)
    for k in range(7): r.poly([(k * 130 - 30, 960), (k * 130 + 35, 905), (k * 130 + 100, 960), (k * 130 + 35, 1015)], '#c08a3e', ang=.6)
    # jug
    r.ell(225, 860, 150, 26, '#3f1a26'); r.ell(220, 700, 118, 150, '#a4603f', '#5f2f30'); r.poly([(180, 585), (192, 470), (250, 470), (262, 585)], '#a4603f', '#8c4b38', 1.57); r.ell(221, 468, 44, 15, '#c78a58'); r.ell(221, 469, 30, 8, INK); r.ell(180, 680, 34, 84, '#cf8f5a', rot=.15)
    # khachapuri
    r.ell(560, 815, 215, 40, '#3f1a26'); t = np.linspace(-1, 1, 40); B = lambda a, b, dy: np.r_[np.c_[560 + a * t, 765 + dy - b * (1 - t**2)**.8], np.c_[560 + a * t[::-1], 765 + dy + b * .9 * (1 - t[::-1]**2)**.8]]; r.poly(B(258, 88, 0), '#cf9145', '#8c5230', 0); r.poly(B(172, 54, -12), '#ecd9a0', ang=0); r.ell(566, 750, 42, 27, '#e59a2f'); r.ell(556, 743, 14, 8, '#f7d98a')
    # glass
    r.poly([(388, 560), (400, 690), (446, 690), (458, 560)], '#9fa9a0', ang=1.57); r.poly([(392, 598), (401, 686), (445, 686), (454, 598)], '#7d1f33', '#4d1022', 1.57)
    for x, y in [(690, 650), (722, 636), (755, 655), (706, 676), (738, 680), (770, 684), (722, 704), (754, 710), (738, 734)]: r.ell(x, y, 22, 22, '#5b2440', '#371528'); r.ell(x - 7, y - 7, 6, 5, '#a4788e')
    cv.paint(r.c, r.ang)
    cv.line([(150, 520), (110, 560), (108, 640), (140, 670)], 22, 16, '#8c4b38'); cv.line([(735, 640), (760, 590), (800, 570)], 8, 4, '#4a3a2a'); cv.line([(196, 480), (186, 570)], 9, 4, '#d9a06a')
    for x in range(20, 840, 46): cv.line([(x, 1060), (x + 20, 1090), (x + 42, 1060)], 8, 6, '#d8a452')

def sun(cv, x, y, R, g, col='#eaa038', rays=13):
    r2 = Ref(cv.w, cv.h, int(x)); r2.ell(x, y, R, R * .97, col, '#e08f35'); m = r2.mask(np.c_[x + R * np.cos(np.linspace(0, 6.3, 40)), y + R * np.sin(np.linspace(0, 6.3, 40))])
    ph = g.uniform(0, 1)
    for k in range(rays):
        a = (k + ph + g.uniform(-.25, .25)) * 2 * np.pi / rays; d0, d1 = R * g.uniform(1.03, 1.25), R * g.uniform(1.6, 2.35)
        cv.line([(x + math.cos(a) * d1, y + math.sin(a) * d1), (x + math.cos(a + .03) * d0, y + math.sin(a + .03) * d0)], R * .1, R * .17, ['#e6a147', '#d9964a', '#eeb25a'][g.integers(3)], dry=.05)
    cv.paint(r2.c, r2.ang, sizes=((max(10, R * .42), R * .9), (max(6, R * .2), R * .5)), mask=m, jit=.025)

def suns(cv, r, g):
    r.sky([(0, '#4d6266'), (.3, '#5c7378'), (.6, '#6d8087'), (1, '#4c5b66')], .07, 1.5); cv.paint(r.c, r.ang, jit=.045)
    for x in [40, 130, 330, 505, 700, 800]: branch(cv, x, -10, 1.57, 1230, 9, '#33424c', 1, g, .12, 0)
    for x, y, R in [(150, 170, 58), (640, 130, 74), (400, 330, 40), (720, 430, 60), (190, 520, 88), (500, 640, 56), (770, 760, 70), (90, 860, 62), (380, 930, 92), (680, 1050, 66)]: sun(cv, x, y, R, g)
    for x, w in [(300, 26), (610, 20), (30, 30)]: branch(cv, x, -10, 1.5 + g.uniform(-.08, .12), 1230, w, '#352a36', 1, g, .2, 0)

def tbilisi(cv, r, g):
    r.sky([(0, '#8b9a9a'), (.14, '#b9ada4'), (.27, '#e6cf96'), (.36, '#dcb98a'), (1, '#7a6a6a')], .07)
    r.ridge(440, 50, 260, '#7387a0', '#8f8ba0', .1, [(150, 90, 300), (700, 110, 340)]); r.ridge(520, 40, 200, '#69706a', '#5f6450', .3, [(620, 120, 300)])
    # fortress wall
    r.poly([(470, 420), (490, 380), (520, 382), (522, 402), (640, 372), (642, 340), (680, 338), (684, 372), (780, 392), (785, 440), (470, 452)], '#b08a6a', '#7d5a50', 1.4)
    r.poly([(-10, 560), (850, 500), (850, 1190), (-10, 1190)], '#57624f', '#3c3338', .4)
    walls, roofs = ['#c98f5e', '#b8694a', '#d9b27c', '#a88b78', '#c4785a', '#93a09a'], ['#7d3a36', '#93453a', '#5f2c34']
    hs = sorted([(g.uniform(-10, 850), g.uniform(560, 1120)) for _ in range(46)], key=lambda p: p[1])
    for x, y in hs:
        k = .55 + (y - 560) / 700; w, h = g.uniform(80, 130) * k, g.uniform(60, 100) * k; c = walls[g.integers(6)]
        r.poly([(x - w / 2, y), (x - w / 2, y - h), (x + w / 2, y - h), (x + w / 2, y)], c, ang=1.57); r.poly([(x + w * .22, y), (x + w * .22, y - h), (x + w / 2, y - h), (x + w / 2, y)], '#6a4a4a', ang=1.57)
        r.poly([(x - w * .58, y - h * .96), (x - w * .3, y - h * 1.36), (x + w * .34, y - h * 1.36), (x + w * .58, y - h * .96)], roofs[g.integers(3)], ang=.05)
        for q in (-.33, -.12, .08): r.poly([(x + q * w - 4 * k, y - h * .35), (x + q * w - 4 * k, y - h * .72), (x + q * w + 5 * k, y - h * .72), (x + q * w + 5 * k, y - h * .35)], INK)
        if g.random() < .6: r.ell(x + w * .75, y - h * .2, w * .28, h * .45, ['#3f4f42', '#55603f', '#7d7a3c'][g.integers(3)])
    church_at(r, 270, 640, 58, '#cf9a6c', '#8c5348', '#5d6f62', '#5f7468'); cv.paint(r.c, r.ang, sizes=((46, 130), (22, 60), (10, 30), (6, 18)))
    for x, y in hs:
        k = .55 + (y - 560) / 700
        if g.random() < .5: w = 100 * k; cv.line([(x - w * .5, y - 26 * k), (x + w * .2, y - 26 * k)], 4 * k + 1, 3, '#e2c79a'); [cv.line([(x + q * w, y - 26 * k), (x + q * w, y - 6 * k)], 2.6, 2.2, '#e2c79a') for q in (-.45, -.3, -.15, 0, .15)]
    cv.line([(270, 424), (270, 398)], 5, 4, INK); cv.line([(261, 408), (280, 408)], 4, 4, INK)

def road(cv, r, g):
    r.sky([(0, '#5b5f72'), (.22, '#8b7f90'), (.38, '#cf9f88'), (.47, '#e9b45f'), (1, '#7a5a58')]); r.ell(560, 480, 62, 60, '#efb04a')
    r.ridge(560, 40, 240, '#6f6f86', '#8d7788', .1, [(200, 120, 320), (760, 90, 260)]); r.poly([(-10, 600), (850, 570), (850, 1190), (-10, 1190)], '#8b7440', '#4c3a3a', .12); r.poly([(-10, 700), (400, 620), (360, 1190), (-10, 1190)], '#5f6446', '#3a3638', .2)
    r.poly([(500, 585), (516, 585), (500, 660), (580, 760), (470, 900), (640, 1190), (150, 1190), (300, 900), (450, 760), (440, 660)], '#d6b283', '#8d6a63', .9)
    for x, y, h in [(395, 660, 150), (352, 720, 215), (285, 830, 310), (170, 1000, 470), (610, 700, 180), (672, 790, 260), (780, 940, 400)]: r.ell(x, y - h * .5, h * .085, h * .52, '#3c4a40', '#2f2a32', ang=1.57); r.ell(x - h * .03, y - h * .5, h * .03, h * .42, '#6a7350', ang=1.57)
    cv.paint(r.c, r.ang)
    for x, y, h in [(395, 660, 150), (352, 720, 215), (285, 830, 310), (170, 1000, 470), (610, 700, 180), (672, 790, 260), (780, 940, 400)]: cv.line([(x, y), (x + h * .55, y + h * .16)], h * .06, 3, '#5b3f45')
    for x, y, s in [(140, 210, 30), (220, 260, 22), (270, 190, 18), (700, 240, 26)]: bird(cv, x, y, s, INK, 1, -.1)

def hills(cv, r, g):
    r.sky([(0, '#7d9190'), (.2, '#b5b5a0'), (.33, '#e3c58c'), (1, '#8a7060')])
    cols = [('#8b93a6', '#a08fa0'), ('#c98a3c', '#a05a38'), ('#7f2f3a', '#5e2434'), ('#d9ae58', '#b07a40'), ('#5f7454', '#4a5a48'), ('#a8523c', '#70303a'), ('#e0bb6a', '#a98046'), ('#4c6670', '#3a4452'), ('#8a3a3c', '#46202e')]
    y = 380
    for i, (a, b) in enumerate(cols):
        r.ridge(y, 30 + i * 4, 260, a, b, [.15, -.3, .35, -.2, .3, -.35, .2, -.15, .1][i], [(g.uniform(0, W), 90, 340)]); y += 62 + i * 8
    cv.paint(r.c, r.ang, jit=.045)
    for i in range(60): x = g.uniform(0, W); y = g.uniform(470, 1150); k = (y - 380) / 700; cv.line([(x, y), (x + 60 * k, y - 16 * k)], 10 * k + 3, 3, ['#f0c868', '#7b2c3a', '#6f8464', '#d98f4a', '#56707a'][g.integers(5)])
    for x, y, h in [(120, 640, 70), (190, 655, 56), (660, 760, 95), (735, 775, 80), (330, 900, 110), (90, 1010, 130)]: cv.line([(x, y), (x + 3, y - h)], h * .1, h * .06, INK); crown(cv, x, y - h * 1.15, h * .42, h * .55, ['#d08a36', '#b0522f', '#e4b250'], g, 60)

def forest(cv, r, g):
    r.sky([(0, '#93a39e'), (.24, '#a9a9a6'), (.38, '#9c8791'), (.5, '#8a6a62'), (1, '#9aa7ab')], .06, 1.5)
    r.poly([(-10, 560), (300, 540), (600, 570), (850, 530), (850, 1190), (-10, 1190)], '#d9d6c4', '#8fa0a9', .2)
    for a in [[(-10, 640), (240, 610), (430, 680), (180, 760), (-10, 740)], [(500, 760), (850, 700), (850, 800), (620, 850)], [(-10, 940), (200, 900), (330, 1010), (-10, 1080)], [(520, 960), (850, 900), (850, 1100), (640, 1060)]]: r.poly(a, '#8e9db0', ang=.15)
    r.poly([(470, 640), (520, 640), (560, 720), (470, 800), (520, 880), (430, 980), (380, 1190), (150, 1190), (260, 1000), (330, 880), (400, 800), (430, 720)], '#c98f45', '#5f2c34', .9); r.poly([(150, 590), (330, 575), (430, 620), (250, 650)], '#e0b956', ang=.1)
    cv.paint(r.c, r.ang)
    for i in range(110): x = g.uniform(0, W); y = 590 + g.uniform(-40, 30); cv.line([(x, y), (x + g.uniform(-14, 14), y - g.uniform(120, 330))], g.uniform(4, 9), 2.4, ['#8c5a4e', '#6f4a58', '#b0774a', '#7d6a78', '#c99350', '#5a4452'][g.integers(6)])
    for x, y, w, l in [(110, 700, 24, 640), (640, 740, 28, 680), (745, 860, 34, 780), (300, 640, 14, 480), (30, 900, 34, 800)]: branch(cv, x, y, -1.57 + g.uniform(-.1, .1), l, w, '#46303c', 2, g, .16, 0)
    for i in range(14): x, y = g.uniform(0, W), g.uniform(700, 1160); cv.line([(x, y), (x + g.uniform(-70, 70), y - g.uniform(5, 40))], 7, 2.4, INK)

def gorge(cv, r, g):
    r.sky([(0, '#6f8a90'), (.2, '#a7b0a6'), (.34, '#e2cb98'), (1, '#55606a')]); pk = [(420, 260, 300)]; _, xs, t = r.ridge(430, 30, 110, '#8791a0', '#a09aa4', .9, pk); snow_faces(r, xs, t, pk, '#f0e6d2', '#aab0bb', .6)
    r.poly([(-10, 260), (90, 250), (170, 330), (210, 470), (300, 560), (330, 760), (250, 900), (300, 1190), (-10, 1190)], '#7d6a62', '#3f3440', 1.2); r.poly([(850, 200), (760, 230), (690, 360), (640, 420), (600, 560), (540, 640), (570, 800), (500, 960), (560, 1190), (850, 1190)], '#94705a', '#46323c', 1.9)
    r.poly([(850, 330), (770, 380), (720, 560), (680, 700), (740, 900), (850, 960)], '#59503f', '#3a3438', 1.8); r.poly([(-10, 420), (70, 440), (130, 620), (110, 800), (-10, 860)], '#5b6a4c', '#3d423c', 1.3)
    r.poly([(190, 440), (330, 470), (420, 505), (520, 470), (650, 440), (640, 860), (230, 860)], '#77686a', '#4c4450', 1.5); r.poly([(180, 420), (320, 440), (400, 492), (450, 490), (530, 440), (670, 410), (650, 470), (530, 500), (450, 525), (390, 525), (320, 500), (190, 480)], '#7d8353', '#5c6444', .3); r.poly([(395, 505), (445, 503), (455, 700), (474, 860), (376, 865), (390, 700)], '#dfe3d8', '#b3c0c0', 1.57); r.poly([(300, 850), (500, 840), (560, 960), (520, 1190), (240, 1190), (280, 960)], '#6f949a', '#3d5a68', .15); 
    cv.paint(r.c, r.ang)
    for i in range(16): x = 392 + g.uniform(0, 58); cv.line([(x, 520), (x + g.uniform(-8, 10), 850)], 6, 5, ['#f4f1e4', '#c5d0cd', '#aebfc4'][g.integers(3)])
    for i in range(22): y = g.uniform(870, 1170); x = g.uniform(280, 480); cv.line([(x, y), (x + g.uniform(30, 90), y + 6)], 8, 3, ['#dfe6dc', '#86a9ad', '#345060'][g.integers(3)])
    for x, y, h in [(60, 700, 150), (130, 830, 170), (30, 980, 200), (780, 620, 140), (720, 820, 180), (810, 1000, 210), (650, 1060, 170), (170, 1090, 180)]:
        for k in range(9): w = h * .32 * (k + 1.5) / 9; yy = y - h + h * k / 9; cv.line([(x - w, yy + w * .5), (x, yy), (x + w, yy + w * .5)], h * .075, h * .05, ['#3d5044', '#2f3d3a', '#5a6b48'][g.integers(3)])
    bird(cv, 270, 250, 92, '#4a3038', 1, -.12)

def leafy(cv, x, y, s, g, cols):
    crown(cv, x, y, s * .8, s * .55, cols, g, 44)
def grapes(cv, x, y, s, g):
    for row, n in enumerate([4, 5, 4, 3, 2, 1]):
        for k in range(n): X, Y = x + (k - (n - 1) / 2) * s * 1.05, y + row * s * .95; [cv.dab(X, Y, g.uniform(0, 3), s * 1.25, s * 1.05, rgb(['#5e2342', '#48193a', '#7a3350'][g.integers(3)])) for _ in range(3)]; cv.dab(X - s * .2, Y - s * .22, -.7, s * .5, s * .26, rgb('#b88aa2'))

def vineyard(cv, r, g):
    r.sky([(0, '#7a8f96'), (.17, '#b9b6a8'), (.3, '#ecc47e'), (1, '#8a6a50')]); pk = [(200, 170, 260), (520, 210, 280), (800, 160, 240)]; _, xs, t = r.ridge(440, 30, 120, '#7c89a0', '#a295a6', .9, pk); snow_faces(r, xs, t, pk, '#efe3d0', '#a7adbc', .5)
    r.ridge(480, 30, 240, '#7a8268', '#8b8350', .1); r.poly([(-10, 520), (850, 500), (850, 1190), (-10, 1190)], '#b98d4e', '#6d4038', .1); vx, vy = 440, 470
    for k in range(-7, 8): r.poly([(vx + k * 13 - 3, vy + 45), (vx + k * 13 + 4, vy + 45), (vx + k * 190 + 64, 1200), (vx + k * 190 - 46, 1200)], ['#66733f', '#8a7a3a', '#7f3b34'][k % 3], ['#4a5638', '#8f5a30', '#5c2632'][k % 3], math.atan2(730, k * 177))
    church_at(r, 650, 500, 22); cv.paint(r.c, r.ang)
    for i in range(230): k = g.integers(-7, 8); f = g.random()**.6; y = 520 + f * 660; q = (y - 470) / 730; x = 440 + k * (13 + 177 * q) + g.normal(0, 14 * q); cv.dab(x, y, g.uniform(-1, 1), 58 * q + 8, 26 * q + 5, rgb(['#7f8b44', '#c58a34', '#93402f', '#59683c', '#dba848'][g.integers(5)]))
    cv.line([(-10, 60), (150, 90), (330, 50), (520, 96), (700, 48), (850, 80)], 22, 12, '#46303a')
    for x, y in [(90, 90), (260, 80), (450, 88), (610, 86), (770, 74)]: leafy(cv, x + 50, y, 66, g, ['#7f8b44', '#a9743a', '#5f6f42', '#c79440']); leafy(cv, x - 26, y + 6, 54, g, ['#6d7c40', '#93402f', '#59683c'])
    for x, y in [(120, 130), (470, 140), (735, 120)]: grapes(cv, x, y, 27, g)

def moon(cv, r, g):
    r.sky([(0, '#3f5556'), (.35, '#587070'), (.6, '#7f8f85'), (.72, '#a39a86'), (1, '#4a4a4e')], .06); r.ridge(860, 30, 240, '#5d6672', '#6d6a74', .1, [(180, 130, 300), (640, 160, 340)]); r.ridge(940, 24, 200, '#4d5a4c', '#3a3a3e', .1); r.ridge(1060, 24, 200, '#44303a', '#2c2028', .1)
    cv.paint(r.c, r.ang, jit=.04); r2 = Ref(W, H, 5); r2.ell(590, 270, 118, 114, '#eeb544', '#e39f36'); t = np.linspace(0, 6.3, 60); cv.paint(r2.c, r2.ang, sizes=((40, 90), (18, 50)), mask=r2.mask(np.c_[590 + 118 * np.cos(t), 270 + 114 * np.sin(t)]), jit=.03)
    for i, (x, y, s, f, tl) in enumerate([(150, 180, 46, 1, -.2), (300, 330, 52, 1, .15), (180, 480, 40, 1, -.3), (420, 520, 56, -1, .1), (330, 150, 34, 1, .1), (650, 520, 44, -1, -.2), (520, 690, 50, 1, -.1), (260, 690, 42, -1, .25), (740, 660, 34, -1, 0)]): bird(cv, x, y, s, ['#c9c4a4', '#e0d9bb', '#a68f9c', '#d6cfae', '#5e2434'][i % 5], f, tl)
    for x, h in [(80, 250), (150, 180), (690, 280), (760, 210), (815, 160)]: crown(cv, x, 1000 - h / 2, h * .1, h * .5, ['#2f3a36', '#3c4a40', '#465446'], g, 260)

def marani(cv, r, g):
    r.sky([(0, '#4a3038'), (.4, '#6a4640'), (1, '#4a3038')], .08, .3); r.poly([(-10, 640), (850, 640), (850, 1190), (-10, 1190)], '#9a7050', '#4d3034', .05)
    for x in (210, 630):
        t = np.linspace(np.pi, 2 * np.pi, 24); r.poly(np.r_[np.c_[x + 150 * np.cos(t), 330 + 170 * np.sin(t)], [[x + 150, 650], [x - 150, 650]]], '#33222a', '#4d3034', 1.57)
        r.poly(np.r_[np.c_[x + 172 * np.cos(t), 330 + 194 * np.sin(t)], np.c_[x + 146 * np.cos(t[::-1]), 330 + 166 * np.sin(t[::-1])]], '#a86a4a', ang=.8)
    r.poly([(150, 250), (270, 250), (270, 420), (150, 420)], '#e8b75c', '#d98f42', 1.2); r.poly([(203, 250), (213, 250), (213, 420), (203, 420)], INK)
    r.poly([(150, 650), (290, 650), (560, 1190), (180, 1190)], '#c98f50', '#7d4a3c', .9, var=.08)
    for x, y, s in [(180, 760, .8), (420, 740, .75), (660, 760, .82), (290, 900, 1.05), (590, 930, 1.12), (110, 1060, 1.3), (430, 1110, 1.4), (760, 1090, 1.3)]: r.ell(x, y + 10 * s, 92 * s, 34 * s, '#3c2228'); r.ell(x, y, 80 * s, 28 * s, '#b86a45', '#8a4438'); r.ell(x, y, 58 * s, 18 * s, '#2a1520'); r.ell(x + 8 * s, y + 4 * s, 40 * s, 10 * s, '#7a1f34')
    r.ell(630, 560, 62, 82, '#b9704a', '#6a3436'); r.poly([(608, 490), (614, 430), (648, 430), (654, 490)], '#b9704a', '#93543f', 1.57); cv.paint(r.c, r.ang)
    cv.line([(592, 470), (566, 500), (572, 550)], 13, 9, '#93543f')

SCENES = dict(peaks=peaks, church=church, towers=towers, table=table, suns=suns, tbilisi=tbilisi, road=road, hills=hills, forest=forest, gorge=gorge, vineyard=vineyard, moon=moon, marani=marani)
def run(a):
    name, out = a; seed = sum(map(ord, name)); cv2.setNumThreads(1); cv = Canvas(W, H, seed, '#6d5a55'); r = Ref(W, H, seed); SCENES[name](cv, r, np.random.default_rng(seed))
    Image.fromarray((cv.finish() * 255).astype(np.uint8)).save(f'{out}/{name}.webp', quality=74, method=6); return name
if __name__ == '__main__':
    sys.modules['scenes'] = sys.modules['__main__']; from scenes_more import MORE; SCENES.update(MORE)
    out = sys.argv[1]; names = sys.argv[2:] or list(SCENES)
    with Pool(4) as p:
        for n in p.imap_unordered(run, [(n, out) for n in names]): print(n, flush=True)
