"""The second set of scenes: more of Georgia, and the puppet-theatre ones."""
import math, numpy as np
from oil import *
from puppets import *
from puppets import INK as PEN
import scenes as A
from scenes import W, H, INK, branch, bird, crown, snow_faces, church_at, tower, leafy, sun
N = 1190
def ground(r, pts, c1, c2, ang=.1): r.poly([(-10, pts[0])] + [(i * 860 / (len(pts) - 1) - 5, p) for i, p in enumerate(pts)] + [(850, N), (-10, N)], c1, c2, ang)
def grass(cv, g, y0, y1, cols, n=150, h=(12, 34)):
    for i in range(n): x, y = g.uniform(0, W), y0 + (y1 - y0) * g.random(); cv.line([(x, y), (x + g.uniform(-9, 9), y - g.uniform(*h))], 8, 4, cols[g.integers(len(cols))])
def house(r, x, y, w, h, wall, roof, side='#6a4a4a'):
    r.poly([(x - w / 2, y), (x - w / 2, y - h), (x + w / 2, y - h), (x + w / 2, y)], wall, ang=1.57); r.poly([(x + w * .22, y), (x + w * .22, y - h), (x + w / 2, y - h), (x + w / 2, y)], side, ang=1.57); r.poly([(x - w * .6, y - h * .96), (x - w * .3, y - h * 1.4), (x + w * .34, y - h * 1.4), (x + w * .6, y - h * .96)], roof, ang=.05)
def poplar(cv, x, y, h, g, cols=('#4c5f40', '#7d7a3c', '#a88a3e')): cv.line([(x, y), (x, y - h * .3)], h * .035 + 2, 3, INK); [crown(cv, x + g.normal(0, 2), y - h * (.2 + .13 * k), h * (.1 - .011 * k), h * .1, cols, g, 16) for k in range(7)]
def cypress(cv, x, y, h, g): crown(cv, x, y - h / 2, h * .1, h * .5, ['#2f3f38', '#3c4f42', '#4b5b44'], g, 120)
def water(cv, g, y0, y1, cols, n=90, x0=0, x1=W):
    for i in range(n): y = y0 + (y1 - y0) * g.random(); q = (y - y0) / (y1 - y0); x = g.uniform(x0 - 30, x1); cv.line([(x, y), (x + 30 + 110 * q, y + g.uniform(-5, 5))], 4 + 11 * q, 2 + 4 * q, cols[g.integers(len(cols))])

FINE = ((46, 130), (22, 60), (10, 26), (6, 15))
def limb(cv, x, y, a, ln, w, g, depth, tips, col='#3b2a34', bend=.16):
    """A branch that forks only from its own points; remembers where fruit can hang."""
    n = max(4, int(ln / 30)); pts = [(x, y)]
    for i in range(n): a += g.normal(0, bend); x += math.cos(a) * ln / n; y += math.sin(a) * ln / n; pts.append((x, y))
    cv.line(pts, w, w * .5, col, dry=0)
    if depth == 0: tips += pts[2:]
    else:
        for i, sgn in zip(range(max(1, n // 4), n + 1, max(1, n // 5)), [1, -1] * 9): f = i / n; limb(cv, *pts[i], a + sgn * g.uniform(.4, .8), ln * g.uniform(.42, .6), max(4, w * (1 - f * .5) * .52), g, depth - 1, tips, col, bend)

def bridge(cv, r, g):
    r.sky([(0, '#6f8a92'), (.2, '#b3b6a6'), (.36, '#ecc98a'), (1, '#6a6a6a')]); r.ridge(470, 40, 200, '#7f8fa0', '#a896a4', .8, [(200, 190, 280), (640, 240, 320)]); r.ridge(590, 40, 220, '#6c7a52', '#8a7a40', .3)
    church_at(r, 640, 590, 44); r.poly([(-10, 720), (850, 700), (850, N), (-10, N)], '#6f949a', '#37525f', .05)
    r.poly([(-10, 640), (120, 640), (250, 790), (180, 960), (-10, 1010)], '#8f7a46', '#4b4038', .6); r.poly([(850, 610), (720, 640), (610, 780), (690, 940), (850, 980)], '#a5733f', '#503a38', 2.4)
    t = np.linspace(np.pi, 2 * np.pi, 24); arch = np.c_[425 + 190 * np.cos(t), 850 + 190 * np.sin(t)]
    r.poly(np.r_[[(120, 700)], [(425, 575)], [(730, 690)], [(730, 850)], arch[::-1], [(120, 850)]], '#c39b72', '#7a564a', 0); r.poly(np.r_[arch, arch[::-1] * [1, 1] + [0, -20]], '#8a6350', ang=.4)
    cv.paint(r.c, r.ang, FINE); water(cv, g, 860, 1180, ['#dfe6dc', '#8fb0b0', '#2f4a58', '#c98f50'])
    for x in range(150, 710, 34): y = 700 - (1 - abs(x - 425) / 305) * 122; cv.line([(x, y + 26), (x + 17, y + 25)], 9, 6, ['#dbb98c', '#94705a', '#a88064'][g.integers(3)])
    for x, y, h in [(60, 700, 260), (110, 760, 210), (790, 680, 240), (740, 740, 170)]: poplar(cv, x, y, h, g)

def baths(cv, r, g):
    r.sky([(0, '#7a8a90'), (.25, '#c2a99a'), (.42, '#eab870'), (1, '#6a5055')]); r.ridge(520, 50, 240, '#7a7f7a', '#8a6f60', .3, [(620, 170, 340)]); r.poly([(500, 420), (520, 380), (560, 384), (640, 366), (700, 372), (780, 400), (780, 440), (500, 450)], '#b08a6a', '#7d5a50', 1.4)
    for i in range(12): house(r, g.uniform(0, W), 600 + i * 9, g.uniform(80, 130), g.uniform(70, 110), ['#c98f5e', '#d9b27c', '#a88b78', '#93a09a'][i % 4], ['#7d3a36', '#93453a', '#5f2c34'][i % 3])
    ground(r, [740, 700, 730], '#b0774f', '#57363c')
    for x, y, R in [(150, 800, 110), (400, 760, 90), (660, 810, 130), (270, 960, 150), (560, 1010, 165), (800, 1060, 140), (70, 1120, 130)]:
        t = np.linspace(np.pi, 2 * np.pi, 24); r.poly(np.r_[np.c_[x + R * np.cos(t), y + R * .86 * np.sin(t)], [(x + R, y + R * .3), (x - R, y + R * .3)]], '#cf8f5c', '#7d453f', .5); r.ell(x - R * .3, y - R * .45, R * .28, R * .2, '#e6b176', rot=-.6); r.poly([(x - 15, y - R * .84), (x - 13, y - R * 1.06), (x + 13, y - R * 1.06), (x + 15, y - R * .84)], '#8a5344', ang=1.57)
    cv.paint(r.c, r.ang, FINE)
    for x, y in [(150, 690), (400, 676), (660, 690), (270, 815), (560, 850)]:
        for k in range(10): q = k / 9; X = x + math.sin(k * .9 + x) * (8 + 26 * q); Y = y - 16 - k * 21; [cv.dab(X + g.normal(0, 8 + 14 * q), Y + g.normal(0, 7), g.uniform(-.7, .7), 34 + 40 * q, 20 + 20 * q, rgb(['#e9ddc6', '#d6c4b6', '#e4cda8'][g.integers(3)]), .34 * (1 - q * .75)) for _ in range(6)]

def still(cv, r, table='#7c2f38', table2='#43202c', wall=('#4f656a', '#7d8377'), y=690):
    r.sky([(0, wall[0]), (.6, wall[1]), (1, wall[1])], .08, 1.2); r.poly([(-10, y), (850, y - 26), (850, N), (-10, N)], table, table2, .05); r.poly([(-10, y), (850, y - 26), (850, y + 6), (-10, y + 32)], '#b5573f', ang=0)
def pomegranate(cv, r, g):
    still(cv, r, '#c39a5a', '#7a4a38')
    def fruit(x, y, R, open_=False):
        r.ell(x + 12, y + R * .8, R * 1.15, R * .28, '#5a3034'); r.ell(x, y, R, R * .95, '#b83a36', '#6d1f2f'); r.ell(x - R * .35, y - R * .4, R * .3, R * .2, '#e0785a', rot=-.7); r.poly([(x - R * .2, y - R * .86), (x - R * .28, y - R * 1.25), (x - R * .08, y - R * 1.08), (x, y - R * 1.3), (x + R * .1, y - R * 1.08), (x + R * .3, y - R * 1.22), (x + R * .2, y - R * .86)], '#a4552f', ang=1.57)
        if open_:
            r.ell(x + R * .08, y + R * .08, R * .72, R * .66, '#ecd9a8', '#d8b67c')
            for i in range(34): a, q = g.uniform(0, 6.28), g.random()**.5 * .56; r.ell(x + R * (.08 + q * math.cos(a)), y + R * (.08 + q * .92 * math.sin(a)), R * .085, R * .1, ['#a01f36', '#c83a44', '#7d1630'][i % 3], rot=a)
    fruit(560, 640, 120); fruit(260, 760, 150); fruit(520, 900, 185, True); fruit(150, 1010, 120)
    cv.paint(r.c, r.ang, ((46, 130), (22, 60), (11, 28))); 
    for x, y, a in [(700, 860, .4), (760, 900, 1.1), (320, 560, -.8), (380, 590, -.2), (720, 1040, .2)]: cv.line([(x, y), (x + 70 * math.cos(a), y + 50 * math.sin(a))], 30, 6, ['#66733f', '#8a8a44', '#4d5c38'][g.integers(3)], dry=0)
    for i in range(16): x, y = g.uniform(600, 820), g.uniform(960, 1120); cv.dab(x, y, .4, 22, 17, rgb('#a01f36'))
    cv.line([(-10, 90), (160, 150), (330, 176), (520, 170), (690, 215)], 22, 7, '#3a2832', dry=0); [leafy(cv, x, y, 44, g, ['#66733f', '#8a8a44', '#a9743a']) for x, y in [(110, 150), (290, 165), (400, 180), (560, 180), (680, 220)]]; 
    for x, y in [(200, 270), (480, 300)]: r2 = 42; cv.line([(x, y - 118), (x, y - r2)], 6, 4, INK); [cv.dab(x + g.normal(0, 9), y + g.normal(0, 9), g.uniform(0, 3), 70, 50, rgb(['#b83a36', '#93293a', '#d0573f'][k % 3])) for k in range(14)]
def persimmon(cv, r, g):
    r.sky([(0, '#6d858c'), (.4, '#a9b3aa'), (.7, '#d9c39a'), (1, '#8a7060')], .07, .6); r.ridge(820, 40, 240, '#8a93a4', '#a08fa0', .3, [(180, 150, 260), (640, 200, 320)]); ground(r, [1000, 960, 990], '#8f6a40', '#4a2f34'); house(r, 660, 1010, 240, 120, '#b98a64', '#6d3438'); cv.paint(r.c, r.ang)
    tips = []; cv.line([(330, 1190), (322, 1000), (350, 840), (340, 700)], 58, 40, '#3b2a34', dry=0)
    for y, a, l, w in [(860, -.45, 330, 24), (820, -2.6, 330, 24), (710, -1.95, 480, 30), (710, -1.1, 520, 30), (740, -.6, 420, 24), (760, -2.45, 400, 22)]: limb(cv, 342, y, a, l, w, g, 1, tips)
    spots = []
    for i in g.permutation(len(tips)):
        x, y = tips[i]
        if 20 < x < 820 and 60 < y < 900 and all((x - u)**2 + (y - v)**2 > 72**2 for u, v in spots): spots.append((x, y + 20))
    for x, y in spots[:40]:
        R = g.uniform(24, 33)
        for k in range(8): cv.dab(x + g.normal(0, R * .2), y + g.normal(0, R * .18), g.uniform(0, 3), R * 1.7, R * 1.25, rgb(['#e07a2c', '#cf5f28', '#ee9a3e'][k % 3]))
        cv.dab(x - R * .3, y - R * .3, -.6, R * .7, R * .36, rgb('#f9cf86')); cv.dab(x, y - R * .72, 0, R * .8, R * .3, rgb('#56602f'))
    for i in range(20): cv.dab(g.uniform(20, 560), g.uniform(1040, 1160), g.uniform(-.4, .4), 38, 17, rgb(['#cf5f28', '#a8412f', '#d9a04c'][g.integers(3)]))
def wheat(cv, r, g):
    r.sky([(0, '#4f6d7c'), (.2, '#8fa3a2'), (.36, '#e6cd98'), (1, '#9a6c40')], .08); r.ridge(480, 30, 240, '#7387a0', '#a08fa0', .2, [(250, 110, 300), (700, 80, 260)]); ground(r, [520, 500, 540], '#e0ae4c', '#7a4a34', .1); r.poly([(430, 520), (470, 520), (610, N), (240, N)], '#c98f50', '#7d5040', 1.4); cv.paint(r.c, r.ang)
    for i in range(520): f = g.random()**.7; y = 540 + f * 650; x = g.uniform(-10, W); s = .25 + f; cv.line([(x, y), (x + 12 * s, y - 70 * s)], 6 * s + 1, 9 * s, ['#f0c25c', '#d99a3a', '#b8742f', '#f7d98a', '#9a5a30'][g.integers(5)], dry=0)
    for i in range(16): x, y = g.uniform(0, W), g.uniform(760, 1150); [cv.dab(x + g.normal(0, 5), y + g.normal(0, 5), g.uniform(0, 3), 26, 18, rgb('#b5352f')) for _ in range(3)]
    for x, y, s in [(200, 190, 34), (280, 240, 24), (640, 160, 28)]: bird(cv, x, y, s, INK, 1, -.1)
def carpet(cv, r, g):
    r.sky([(0, '#6a4640'), (1, '#4a3038')], .06); r.poly([(60, 70), (780, 70), (780, 1130), (60, 1130)], '#7a2434', '#5f1c2e', 1.57); r.poly([(95, 110), (745, 110), (745, 1090), (95, 1090)], '#d9b06a', ang=1.57); r.poly([(112, 128), (728, 128), (728, 1072), (112, 1072)], '#2f4650', ang=1.57); r.poly([(170, 190), (670, 190), (670, 1010), (170, 1010)], '#9a2f38', '#7a2434', 1.57)
    for k in range(3):
        y = 330 + k * 270
        for R, c in ((150, '#e0b866'), (120, '#2f4650'), (86, '#cf6a3c'), (52, '#ece0c4'), (24, '#7a2434')): r.poly([(420 - R * 1.35, y), (420 - R * .7, y - R * .55), (420, y - R), (420 + R * .7, y - R * .55), (420 + R * 1.35, y), (420 + R * .7, y + R * .55), (420, y + R), (420 - R * .7, y + R * .55)], c, ang=0)
        for sx in (-1, 1): r.poly([(420 + sx * 205, y - 30), (420 + sx * 238, y), (420 + sx * 205, y + 30), (420 + sx * 178, y)], '#e0b866', ang=0)
    for i in range(16):
        y = 160 + i * 58
        for x in (141, 699): r.poly([(x - 18, y), (x, y - 20), (x + 18, y), (x, y + 20)], ['#cf6a3c', '#ece0c4', '#8a9a5a'][i % 3], ang=0)
    for i in range(10):
        for y in (159, 1041): r.poly([(190 + i * 51 - 16, y), (190 + i * 51, y - 18), (190 + i * 51 + 16, y), (190 + i * 51, y + 18)], ['#ece0c4', '#cf6a3c', '#8a9a5a'][i % 3], ang=0)
    cv.paint(r.c, r.ang, ((30, 70), (15, 34), (9, 20)), jit=.05)
    for x in range(66, 780, 13): [cv.line([(x, y), (x + g.uniform(-4, 4), y + d)], 5, 3, '#e6cf9c') for y, d in ((66, -44), (1134, 44))]
def sheep(cv, r, g):
    r.sky([(0, '#7d9296'), (.22, '#bcb8a6'), (.34, '#e9c98c'), (1, '#6a6048')]); pk = [(180, 260, 280), (600, 330, 340)]; _, xs, t = r.ridge(520, 36, 130, '#75849a', '#9d90a4', .9, pk); snow_faces(r, xs, t, pk, '#efe5d0', '#a3abba', .55); ground(r, [600, 540, 590, 560], '#8f9148', '#4d5236', .25); r.poly([(-10, 820), (400, 760), (850, 860), (850, N), (-10, N)], '#a8983f', '#565434', .1); cv.paint(r.c, r.ang); grass(cv, g, 640, 1180, ['#b9a844', '#73803f', '#cf9a40', '#5d6a3a'])
    for x, y, s in sorted([(g.uniform(40, 800), 640 + g.random()**.8 * 480) for _ in range(26)] and [(x, y, .35 + (y - 620) / 520) for x, y in [(g.uniform(40, 800), 640 + g.random()**.8 * 480) for _ in range(26)]], key=lambda p: p[1]):
        d = '#3a2a30' if g.random() < .14 else None
        for q in (-20, -8, 10, 22): cv.line([(x + q * s, y - 8 * s), (x + q * s, y + 20 * s)], 6 * s, 5 * s, '#3a2a30', dry=0)
        crown(cv, x, y - 18 * s, 34 * s, 21 * s, [d or '#f0e6cc', d or '#d9cbb2', d or '#c2b4ac'], g, 24); f = 1 if g.random() < .5 else -1; [cv.dab(x + f * 40 * s, y - 24 * s, f * .6, 32 * s, 21 * s, rgb('#4a3438')) for _ in range(3)]
def stars(cv, r, g):
    r.sky([(0, '#1f3142'), (.4, '#34506a'), (.62, '#6d7a90'), (.72, '#b99a86'), (1, '#2a2430')], .07); r.ridge(860, 40, 200, '#46546a', '#5d5668', .2, [(200, 170, 280), (650, 220, 340)]); r.ridge(980, 30, 220, '#3a4440', '#2a2830', .1); ground(r, [1080, 1050, 1090], '#40303a', '#221a24')
    t = np.linspace(np.pi, 2 * np.pi, 20); r.poly([(420, 1000), (420, 900), (560, 900), (560, 1000)], '#c9a27a', '#7a564e', 1.57); r.poly(np.r_[np.c_[490 + 76 * np.cos(t), 902 + 78 * np.sin(t)]], '#8f9aa4', '#4d5a6a', .6); r.poly([(505, 900), (530, 832), (545, 838), (528, 900)], '#1f2a38', ang=1.2); r.poly([(470, 1000), (470, 950), (500, 950), (500, 1000)], '#e9b04a', ang=1.57); cv.paint(r.c, r.ang, FINE)
    for i in range(170): q = g.random(); x = q * W * 1.1 - 40; y = 640 - q * 560 + g.normal(0, 52); cv.dab(x, y, -.6 + g.normal(0, .3), g.uniform(26, 60), g.uniform(8, 20), rgb(['#8a9ab4', '#b9b4c0', '#6d86a4', '#d9cbb8'][g.integers(4)]), .5)
    for i in range(85): x, y = g.uniform(0, W), g.random()**1.2 * 760; s = g.choice([4, 6, 9]); cv.dab(x, y, g.uniform(0, 3), s * 2, s * 1.5, rgb(['#f6e6b4', '#efc060', '#e9ddd0'][g.integers(3)]))
    for x, y, s in [(130, 170, 26), (330, 90, 18), (700, 300, 24), (560, 180, 16), (220, 420, 20), (640, 560, 18), (80, 620, 16)]:
        for k in range(6): a = k * 1.047 + .3; cv.line([(x + math.cos(a) * s * 1.7, y + math.sin(a) * s * 1.7), (x, y)], s * .18, s * .5, '#f2c665', dry=0)
    for x, h in [(90, 220), (160, 160), (720, 230), (790, 170)]: cypress(cv, x, 1090, h, g)
def batumi(cv, r, g):
    r.sky([(0, '#5f7f8c'), (.2, '#a3b0a8'), (.38, '#f0c27a'), (.47, '#e08f5a'), (1, '#4a4a5a')], .08); r.ell(600, 500, 56, 54, '#f6c452'); r.poly([(-10, 545), (850, 545), (850, 960), (-10, 960)], '#c98a62', '#3f6472', 0); r.poly([(-10, 520), (120, 500), (240, 545), (-10, 548)], '#6f7488', ang=.1); r.poly([(-10, 960), (300, 900), (850, 990), (850, N), (-10, N)], '#cfa878', '#7a5a50', .1); cv.paint(r.c, r.ang)
    water(cv, g, 552, 930, ['#f3c878', '#4f7480', '#8fa9a4', '#d98a5a', '#35566a'], 150)
    for i in range(110): cv.dab(g.uniform(0, W), g.uniform(970, 1170), g.uniform(-.3, .3), g.uniform(18, 40), g.uniform(12, 24), rgb(['#e6d3ac', '#94898c', '#b88a68', '#6d6470', '#d9b98c'][g.integers(5)]))
    for x, y, h, l in [(140, 1130, 640, .06), (700, 1100, 560, -.05), (245, 1080, 420, -.03)]:
        pts = [(x + l * h * (k / 8)**2 * 2, y - h * k / 8) for k in range(9)]; cv.line(pts, h * .05, h * .028, '#5a3f3c'); tx, ty = pts[-1]
        for a in np.linspace(-3.5, .36, 11): R = h * g.uniform(.3, .4); cv.line([(tx, ty), (tx + math.cos(a) * R * .55, ty + math.sin(a) * R * .55 - 8), (tx + math.cos(a) * R, ty + math.sin(a) * R + R * .36)], h * .035, 4, ['#3f5a40', '#5f7340', '#2f4438'][g.integers(3)], dry=0)
def snow(cv, r, g):
    r.sky([(0, '#6a7f90'), (.3, '#a3aab4'), (.45, '#d9c4b4'), (1, '#b9c0cc')]); pk = [(260, 280, 300), (640, 240, 280)]; _, xs, t = r.ridge(560, 30, 120, '#7f8da2', '#a9a6ba', .9, pk); snow_faces(r, xs, t, pk, '#f4ecdc', '#aab4c6', .75); ground(r, [640, 600, 650, 610], '#efe9dc', '#a9b6c8', .12); r.poly([(-10, 860), (320, 800), (850, 900), (850, N), (-10, N)], '#e4e2dc', '#8f9fb8', .1)
    for x, y, w, h, c in [(250, 760, 150, 80, '#a8593f'), (470, 720, 120, 70, '#c98f4c'), (620, 800, 170, 90, '#8a4a40')]: house(r, x, y, w, h, c, '#f3ecde', '#5a3a42'); r.poly([(x - 16, y - h * .3), (x - 16, y - h * .7), (x + 12, y - h * .7), (x + 12, y - h * .3)], '#f3c65a', ang=1.57)
    cv.paint(r.c, r.ang, FINE)
    for x, y, h in [(80, 760, 190), (150, 860, 230), (740, 760, 210), (800, 900, 270), (40, 1010, 300), (690, 1070, 260), (380, 660, 90)]:
        cv.line([(x, y), (x, y - h)], h * .05, 3, INK)
        for k in range(9): w = h * .32 * (k + 1.5) / 9; yy = y - h + h * k / 9; cv.line([(x - w, yy + w * .5), (x, yy), (x + w, yy + w * .5)], h * .075, h * .05, ['#3d5044', '#f0eadd', '#2f3d3a', '#d4dbe4'][(k + g.integers(2)) % 4])
    for i in range(130): cv.dab(g.uniform(0, W), g.uniform(0, 1180), g.uniform(0, 3), 12, 10, rgb('#fbf6ea'))
def vardzia(cv, r, g):
    r.sky([(0, '#7f979c'), (.16, '#c8bfa8'), (.26, '#eccb90'), (1, '#8a6a50')]); r.poly([(-10, 260), (120, 210), (330, 170), (520, 200), (700, 150), (850, 190), (850, 900), (-10, 960)], '#d6ab74', '#9a6448', .15)
    for y in (330, 470, 610, 750): r.poly([(-10, y + 20), (300, y - 6), (850, y - 26), (850, y), (300, y + 20), (-10, y + 46)], '#a87854', ang=0)
    caves = [(60 + i * 78 + g.uniform(-14, 14), y - (i * 5) + g.uniform(-12, 8), g.uniform(17, 28)) for y in (300, 430, 570, 710, 840) for i in range(10) if g.random() < .84]
    t = np.linspace(np.pi, 2 * np.pi, 14)
    for x, y, R in caves: r.poly(np.r_[np.c_[x + R * np.cos(t), y + R * 1.1 * np.sin(t)], [(x + R, y + R * .9), (x - R, y + R * .9)]], '#3a2632', '#5a3a3a', 1.57); r.poly([(x - R * 1.1, y + R * .85), (x + R * 1.1, y + R * .85), (x + R * 1.1, y + R * 1.15), (x - R * 1.1, y + R * 1.15)], '#e9c890', ang=0)
    ground(r, [960, 900, 880], '#7a7c44', '#3f3c34', .2); r.poly([(-10, 1080), (300, 1040), (600, 1060), (850, 1010), (850, 1080), (560, 1130), (280, 1110), (-10, 1160)], '#8fb0b0', '#54767e', .1); cv.paint(r.c, r.ang, FINE)
    for x, y, h in [(90, 1010, 130), (200, 990, 100), (640, 960, 120), (760, 940, 150)]: poplar(cv, x, y, h, g)
    for x, y, s in [(200, 110, 28), (300, 80, 20), (620, 90, 24)]: bird(cv, x, y, s, INK, 1, -.1)
def tea(cv, r, g):
    r.sky([(0, '#7a939a'), (.22, '#c2c4b0'), (.33, '#eed29a'), (1, '#5a6a44')]); r.ridge(470, 40, 200, '#7f92a2', '#9fa0a4', .4, [(480, 160, 340)]); ground(r, [540, 500, 560], '#6f8a4a', '#33482f', .1); house(r, 330, 556, 90, 50, '#d9b27c', '#8a3f36'); cv.paint(r.c, r.ang, FINE)
    for k in range(12):
        f = (k + .5) / 12; y = 560 + f**1.3 * 640; R = 14 + 42 * f
        for x in np.arange(-20, W + 40, R * 1.15): yy = y + math.sin(x / 150 + k * .4) * 24 * (.4 + f); cv.dab(x + g.normal(0, 4), yy, .1 + g.normal(0, .3), R * 2.3, R * 1.5, rgb(['#5c7a3c', '#7f9a48', '#48663a'][g.integers(3)])); cv.dab(x + g.normal(0, 4), yy - R * .5, .1, R * 1.5, R * .55, rgb(['#a9bb5c', '#8fa84e', '#c9c468'][g.integers(3)]))
    for x, y, h in [(90, 600, 150), (150, 590, 120), (760, 610, 170)]: poplar(cv, x, y, h, g)
def mill(cv, r, g):
    r.sky([(0, '#6d858c'), (.24, '#b6b6a4'), (.36, '#e2b980'), (1, '#5a5a4a')]); r.ridge(520, 50, 220, '#6d7a70', '#7d7a50', .3, [(200, 190, 320), (700, 150, 260)]); ground(r, [680, 640, 700], '#7d7a40', '#403a34', .2)
    r.poly([(200, 820), (200, 600), (500, 600), (500, 820)], '#b98f6a', '#6d4c46', 1.57); r.poly([(160, 610), (260, 470), (450, 460), (545, 604)], '#7a3a36', '#4d2830', .5); r.poly([(300, 820), (300, 700), (365, 700), (365, 820)], INK, ang=1.57); r.poly([(410, 700), (410, 650), (460, 650), (460, 700)], '#e9b85a', ang=1.57); r.poly([(545, 590), (850, 560), (850, 590), (545, 620)], '#6d4c3c', ang=0)
    r.poly([(480, 900), (850, 860), (850, N), (240, N), (330, 1010)], '#7fa3a4', '#38545e', .2); cv.paint(r.c, r.ang, FINE); cx, cy, R = 595, 760, 135; cv.line(ring(cx, cy, R), 20, 20, '#5a3a34', dry=0); cv.line(ring(cx, cy, R * .74), 11, 11, '#7a5040', dry=0)
    for k in range(12): a = k * .5236 + .1; cv.line([(cx, cy), (cx + math.cos(a) * R * 1.12, cy + math.sin(a) * R * 1.12)], 10, 13, '#6d4638', dry=0)
    for i in range(14): x = 700 + g.uniform(-20, 14); cv.line([(x, 610), (x + g.uniform(-14, 6), 780), (x - 10, 930)], 8, 6, ['#f4f1e4', '#c5d8d6', '#93b4b8'][g.integers(3)])
    water(cv, g, 900, 1180, ['#e6eae0', '#7fa3a4', '#2f4a58'], 70, 330, 850)
    for x, y, s in [(110, 640, 120), (760, 480, 100), (40, 800, 130)]: cv.line([(x, y + s), (x, y)], 20, 12, INK); crown(cv, x, y - s * .2, s * .8, s * .75, ['#7f7a38', '#c9903a', '#5a6a3a', '#a8593a'], g, 90)
def ananuri(cv, r, g):
    r.sky([(0, '#6f8790'), (.2, '#b0b4a8'), (.33, '#e8c284'), (1, '#4f6068')]); pk = [(180, 200, 280), (690, 250, 320)]; _, xs, t = r.ridge(500, 36, 140, '#7787a0', '#9a90a6', .8, pk); snow_faces(r, xs, t, pk, '#ece2d0', '#a3aabb', .4); r.ridge(620, 50, 220, '#5f7048', '#7a7440', .3); r.poly([(-10, 860), (850, 820), (850, N), (-10, N)], '#6fa0a4', '#2f5564', .05); r.poly([(120, 880), (200, 740), (420, 690), (700, 700), (850, 760), (850, 900), (500, 930)], '#94824a', '#5a4438', .3)
    r.poly([(210, 800), (214, 700), (400, 660), (640, 664), (800, 720), (800, 800), (620, 780), (400, 776)], '#c39a70', '#7f5a4a', 1.57)
    for x in range(222, 800, 30): y = np.interp(x, [214, 400, 640, 800], [700, 660, 664, 720]); r.poly([(x, y + 4), (x, y - 15), (x + 15, y - 15), (x + 15, y + 4)], '#c39a70', ang=1.57)
    church_at(r, 480, 690, 52, '#d6b084', '#94664f'); church_at(r, 660, 700, 34, '#c99f78', '#8a5f52'); tower(r, 305, 720, 62, 170); r.poly([(745, 740), (745, 600), (800, 600), (800, 750)], '#b38d6a', '#7a5548', 1.57); cv.paint(r.c, r.ang, FINE); water(cv, g, 930, 1180, ['#dfe6dc', '#7fb0b0', '#284a58', '#d9a868', '#a8c4be'], 100)
    for x, y, h in [(60, 860, 200), (140, 880, 150), (820, 880, 130)]: poplar(cv, x, y, h, g)
def poplars(cv, r, g):
    r.sky([(0, '#4d5f78'), (.25, '#8f8a9c'), (.4, '#d99a7a'), (.5, '#f0bc68'), (1, '#6a4a44')], .08); r.ridge(620, 30, 240, '#6a6f88', '#8a7488', .1, [(560, 100, 340)]); ground(r, [690, 670, 690], '#a8783f', '#45303a', .1); r.poly([(-10, 900), (850, 780), (850, 850), (-10, 1010)], '#cfa36c', '#a8755a', -.13); cv.paint(r.c, r.ang)
    for x, y, h in [(700, 720, 330), (780, 735, 370), (610, 715, 290), (520, 720, 260), (130, 860, 620), (270, 830, 560), (400, 800, 480)]: poplar(cv, x, y, h, g, ('#6a6a34', '#c9943a', '#8f5a34', '#e0b04a')); cv.line([(x, y + 4), (x - h * .4, y + h * .14)], h * .05, 3, '#4a3440')
    grass(cv, g, 1000, 1180, ['#c9943a', '#7a5a38', '#8a4238', '#a88a44'], 120)
def jvari(cv, r, g):
    r.sky([(0, '#6a8490'), (.2, '#b8b8a8'), (.36, '#f0cf90'), (1, '#6a7a70')]); r.ridge(600, 40, 240, '#8794a6', '#a89cae', .3, [(200, 130, 300), (720, 120, 300)]); r.poly([(-10, 700), (850, 660), (850, N), (-10, N)], '#7d8a50', '#4a5238', .1); r.poly([(-10, 780), (260, 760), (470, 800), (850, 760), (850, 830), (500, 880), (420, N), (200, N), (300, 890), (-10, 850)], '#6fa0a8', '#3f6a78', .1); r.poly([(-10, 790), (250, 770), (420, 810), (300, 850), (-10, 838)], '#b0986a', ang=.1)
    for i in range(16): house(r, g.uniform(40, 240), g.uniform(900, 960), 34, 20, '#c98f5e', '#8a3f36')
    r.poly([(330, N), (420, 900), (520, 700), (610, 560), (740, 540), (850, 580), (850, N)], '#a58a4a', '#54423a', 2.3); church_at(r, 670, 552, 62, '#d8ae7a', '#94644e'); cv.paint(r.c, r.ang, FINE); grass(cv, g, 960, 1180, ['#b99a44', '#6f7a3e', '#8a5a3c'], 60)
    cv.line([(670, 320), (670, 280)], 6, 5, INK); cv.line([(656, 296), (685, 296)], 5, 5, INK)
    for x, y, s in [(150, 200, 32), (240, 260, 24), (330, 170, 20), (90, 320, 18)]: bird(cv, x, y, s, INK, 1, -.15)
def garden(cv, r, g):
    r.sky([(0, '#5a7680'), (.3, '#9fb0a4'), (.42, '#e6d0a0'), (1, '#46582f')], .08); r.ridge(520, 40, 220, '#6d8090', '#8a8a94', .3, [(300, 120, 300)]); ground(r, [600, 580, 610], '#6d8444', '#2f3f2c', .3); cv.paint(r.c, r.ang); grass(cv, g, 620, 1180, ['#8fa04c', '#4d6a3a', '#b9b45a', '#38522f'], 260, (20, 60))
    for i in range(90):
        f = g.random()**.8; y = 660 + f * 500; x = g.uniform(0, W); R = 9 + 20 * f; c = [('#c23a34', '#7d1f2c'), ('#e6a23c', '#b0662f'), ('#efe2cc', '#c9a8a8'), ('#7a5a9a', '#4a3a6a'), ('#d9707a', '#a03a50')][g.integers(5)]; cv.line([(x, y + R * 3), (x, y)], 5, 4, '#4a5f34', dry=0)
        for k in range(6): a = k * 1.047 + g.random(); cv.dab(x + math.cos(a) * R * .6, y + math.sin(a) * R * .5, a, R * 1.5, R * .9, rgb(c[k % 2 if k % 3 else 0]))
        cv.dab(x, y, 0, R * .7, R * .6, rgb('#3a2430'))
    tips = []; limb(cv, 860, 150, 2.95, 520, 30, g, 1, tips, '#3f2c34'); bird(cv, 210, 420, 74, '#7a3040', 1, .05)
    for x, y in tips: crown(cv, x, y, 24, 19, ['#f0dcd0', '#e2a8a8', '#f7efe0'], g, 7)

# ---------- Puppet theatre ----------
def roofs(r, g, y0, y1, n, k=1.):
    for x, y in sorted([(g.uniform(-10, 850), g.uniform(y0, y1)) for _ in range(n)], key=lambda p: p[1]): w, h = g.uniform(90, 140) * k, g.uniform(70, 110) * k; house(r, x, y, w, h, ['#c98f5e', '#b8694a', '#d9b27c', '#a88b78', '#93a09a'][g.integers(5)], ['#7d3a36', '#93453a', '#5f2c34'][g.integers(3)]); [r.poly([(x + q * w - 5, y - h * .35), (x + q * w - 5, y - h * .7), (x + q * w + 6, y - h * .7), (x + q * w + 6, y - h * .35)], INK if g.random() < .6 else '#efb850') for q in (-.33, -.1)]
def clocktower(cv, r, g):
    r.sky([(0, '#5f7a88'), (.3, '#a3a8a4'), (.5, '#e9c288'), (1, '#6a5055')], .08); roofs(r, g, 640, 860, 22); ground(r, [900, 880, 910], '#a87a58', '#4a3038', .1); cv.paint(r.c, r.ang); r.ang[:] = .3
    f = clock(r, 400, 1050, 690, rot=.07); f.finish(cv); r.c = cv.c.copy(); a = angel(r, 610, 470, 190, -1, .12, False); a.finish(cv); r.c = cv.c.copy(); m = man(r, 690, 1090, 200, -1, 0, '#4f6a76', False); m.finish(cv); r.c = cv.c.copy(); c = crow(r, 150, 1120, 170, 1, 0, False); c.finish(cv)
    for x, y, s in [(140, 180, 26), (220, 130, 18), (720, 210, 22)]: bird(cv, x, y, s, INK, 1, -.1)
    for y in (960, 1020, 1090, 1150): pen(cv, [(-5, y), (180, y - 12), (420, y - 5), (640, y - 14), (845, y - 6)], 1.8)
def curtain(r, cv, c1='#8a2a38', c2='#521a2a'):
    for sgn in (0, 1):
        for i in range(6): x = i * 34 if not sgn else W - i * 34; w = 30; d = 1 if not sgn else -1; r.poly([(x - d * 20, -10), (x + d * w * 1.5, -10), (x + d * w * (1.3 - i * .1), 600), (x - d * (20 + i * 22) + d * 20, 1030 - i * 50), (x - d * 40, 1030)], c1 if i % 2 else '#6d2030', c2, 1.5)
    for i in range(7): x = i * 140; r.poly(np.r_[ring(x, 0, 84, 150, 0, 0, 3.14, 16)], '#a03a40' if i % 2 else '#7a2434', c2, 1.4)
def puppets(cv, r, g):
    r.sky([(0, '#3a4a5c'), (.4, '#5f7a86'), (.62, '#d9b27c'), (1, '#6a4a3a')], .07); r.ridge(700, 40, 200, '#5f7486', '#8a7a8c', .4, [(250, 200, 260), (560, 270, 300)]); r.ell(560, 330, 62, 62, '#f0c050'); r.poly([(-10, 900), (850, 900), (850, N), (-10, N)], '#a4683f', '#4a2a30', 0); r.poly([(-10, 896), (850, 896), (850, 922), (-10, 922)], '#d9a05a', ang=0); curtain(r, cv); cv.paint(r.c, r.ang)
    for args in [(man, 300, 1040, 380, 1), (lady, 535, 1060, 370, -1)]: r2 = Ref(W, H, 3); r2.c = cv.c.copy(); f = args[0](r2, *args[1:4], args[4]); f.finish(cv)
    for x in range(40, 840, 95): pen(cv, [(x, 925), (x - 14 + (x - 420) * .1, 1180)], 1.8)
def train(cv, r, g):
    r.sky([(0, '#6f8894'), (.24, '#b9b8a8'), (.38, '#eec88c'), (1, '#4f5a44')]); pk = [(200, 260, 280), (650, 210, 280)]; _, xs, t = r.ridge(560, 36, 140, '#75869c', '#9d92a6', .9, pk); snow_faces(r, xs, t, pk, '#efe5d2', '#a5adbc', .55); r.ridge(720, 40, 220, '#5f7048', '#70703e', .3); ground(r, [860, 850, 860], '#8f8244', '#45403a', .1)
    r.poly([(-10, 930), (850, 930), (850, 960), (-10, 960)], '#8a6a50', ang=0); [r.poly([(x, 958), (x + 24, 958), (x + 40, 1100), (x - 16, 1100)], '#a88a68', '#6a4c42', 1.57) for x in range(20, 850, 150)]; r.poly([(-10, 1090), (850, 1070), (850, N), (-10, N)], '#6f9aa0', '#355260', .05); cv.paint(r.c, r.ang)
    r.c = cv.c.copy(); f = loco(r, 500, 930, 300); f.finish(cv)
    for i, x in enumerate((180, -20)):
        r.c = cv.c.copy(); f = Fig(r, x, 930, 180); f.poly([(-.48, -.75), (.48, -.75), (.48, -.18), (-.48, -.18)], ['#d9a04c', '#5f8a92'][i], ['#a4603f', '#3a5a62'][i], 1.57); f.poly([(-.54, -.8), (.54, -.82), (.53, -.73), (-.53, -.71)], '#7a2f38'); [f.poly([(q - .1, -.62), (q + .1, -.62), (q + .1, -.4), (q - .1, -.4)], '#ece0c4') for q in (-.3, 0, .3)]; [f.ell(q, -.1, .11, .11, '#8c4a30') for q in (-.28, .28)]; f.finish(cv)
    px, py = 588, 660
    for k in range(13): px -= g.uniform(20, 46); py -= g.uniform(10, 34); crown(cv, px, py, 24 + k * 5, 18 + k * 4, ['#efe6d4', '#c9c2bc', '#ddd0bc'], g, 14); 
    for k in range(5): pen(cv, ring(590 - k * 75, 640 - k * 58, 30 + k * 8, 22 + k * 5, 0, .4, 5), 2)
def angelroof(cv, r, g):
    r.sky([(0, '#2f4458'), (.35, '#54708a'), (.6, '#a39aa8'), (.74, '#e0b490'), (1, '#4a4452')], .07); r.ridge(760, 40, 200, '#66748c', '#8a8496', .3, [(620, 150, 300)]); roofs(r, g, 820, 1180, 24, 1.15); church_at(r, 180, 880, 46, '#cf9a6c', '#8c5348', '#5d6f62', '#5f7468'); cv.paint(r.c, r.ang)
    for i in range(110): cv.dab(g.uniform(0, W), g.uniform(0, 1180), g.uniform(0, 3), 12, 10, rgb('#fbf3e0'))
    r.c = cv.c.copy(); f = angel(r, 440, 700, 440, 1, -.1, False); f.finish(cv); pen(cv, [(0, 900), (170, 935), (400, 925), (640, 940), (840, 900)], 2.2)
    for x, c in [(130, '#c23a34'), (240, '#ece0c4'), (520, '#5f8a92'), (690, '#e0a044')]: r.c = cv.c.copy(); y = np.interp(x, [0, 170, 400, 640, 840], [900, 935, 925, 940, 900]); f = Fig(r, x, y, 60); f.poly([(-.35, 0), (.35, .02), (.55, .3), (.32, .36), (.34, .95), (-.32, .95), (-.32, .36), (-.55, .28)], c, ang=1.57); f.finish(cv)
def boat(cv, r, g):
    r.sky([(0, '#4d6a7c'), (.25, '#93a5a6'), (.42, '#e6cfa0'), (1, '#2f4a5a')], .08); r.poly([(-10, 640), (850, 640), (850, N), (-10, N)], '#5f8f98', '#234252', 0); cv.paint(r.c, r.ang); r.c = cv.c.copy(); f = crescent(r, 660, 420, 250, -1, .1, False); f.finish(cv)
    water(cv, g, 650, 900, ['#dfe0cc', '#4f8490', '#e9c078', '#2f5868', '#8fb4b0'], 110); r.c = cv.c.copy(); f = Fig(r, 380, 930, 420, 1, -.05)
    f.poly([(-.62, -.3), (.66, -.34), (.5, 0), (-.46, .02)], '#a8413c', '#5f1f30', .1); f.poly([(-.6, -.31), (.65, -.35), (.63, -.29), (-.58, -.25)], '#ece0c4'); f.poly([(-.3, -.3), (-.3, -.54), (.2, -.56), (.2, -.32)], '#e6d0a0', '#b98f68', 1.57); f.poly([(-.36, -.53), (.26, -.56), (.25, -.6), (-.35, -.58)], '#5f8a92'); [f.ell(q, -.43, .045, .05, '#33424c') for q in (-.2, -.05, .1)]; f.poly([(-.1, -.58), (-.12, -.86), (.05, -.87), (.05, -.59)], '#33424c'); f.poly([(-.12, -.78), (-.115, -.7), (.05, -.71), (.05, -.79)], '#d9a04c'); f.line([(.42, -.33), (.44, -.82)], 3); f.poly([(.44, -.82), (.6, -.77), (.44, -.71)], '#e0a044'); [f.ell(q, -.15, .035, .035, '#e9c46c') for q in (-.35, -.1, .15, .38)]; f.finish(cv)
    px, py = 370, 560
    for k in range(9): px -= g.uniform(14, 40); py -= g.uniform(14, 34); crown(cv, px, py, 20 + k * 5, 15 + k * 4, ['#efe6d4', '#c9c2bc'], g, 12)
    water(cv, g, 930, 1180, ['#dfe0cc', '#4f8490', '#1f3f50', '#8fb4b0'], 70); r.c = cv.c.copy(); f = fish(r, 600, 1160, 170, -1, .1, False); f.finish(cv)
    for x, y in [(60, 1010), (240, 1060), (430, 1040), (120, 1130), (720, 960)]: pen(cv, [(x, y), (x + 30, y - 14), (x + 60, y), (x + 90, y - 14), (x + 120, y)], 2.4)
MORE = dict(bridge=bridge, baths=baths, pomegranate=pomegranate, persimmon=persimmon, wheat=wheat, carpet=carpet, sheep=sheep, stars=stars, batumi=batumi, snow=snow, vardzia=vardzia, tea=tea, mill=mill, ananuri=ananuri, poplars=poplars, jvari=jvari, garden=garden, clocktower=clocktower, puppets=puppets, train=train, angelroof=angelroof, boat=boat)
