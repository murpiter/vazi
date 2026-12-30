"""Puppet-theatre figures: painted shapes held together by a trembling pen line. Used by scenes and by the level signs."""
import math, numpy as np, cv2
from oil import *
INK = '#2b1d26'

def pen(cv, pts, w=2.4, col=INK, wob=1.5, closed=False):
    """An unsteady ink line of uneven weight."""
    p = np.array(pts, np.float32)
    if closed: p = np.r_[p, p[:1]]
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    if d[-1] < 2: return
    n = max(3, int(d[-1] / 3)); t = np.linspace(0, d[-1], n); q = np.c_[np.interp(t, d, p[:, 0]), np.interp(t, d, p[:, 1])]
    sm = lambda a, k: np.convolve(np.pad(a, k, 'edge'), np.ones(2 * k + 1) / (2 * k + 1), 'valid')
    if n > 9: q = np.c_[sm(q[:, 0], 1), sm(q[:, 1], 1)]
    m = max(2, n // 7 + 2); shake = lambda a: np.interp(np.linspace(0, m - 1, n), np.arange(m), cv.rng.normal(0, a, m)); q += np.c_[shake(wob), shake(wob)]
    wd = np.clip(w * (1 + shake(.35)), .8, None)
    lo = np.floor(q.min(0) - w * 2 - 3).astype(int); lo = np.maximum(lo, 0); hi = np.minimum(np.ceil(q.max(0) + w * 2 + 3).astype(int), [cv.w, cv.h])
    if (hi <= lo).any(): return
    k = 3; mk = np.zeros(((hi[1] - lo[1]) * k, (hi[0] - lo[0]) * k), np.uint8); P = np.round((q - lo) * k).astype(int)
    for i in range(n - 1): cv2.line(mk, tuple(map(int, P[i])), tuple(map(int, P[i + 1])), 255, max(1, int(round(wd[i] * k))), cv2.LINE_AA)
    a = cv2.resize(mk, tuple(map(int, hi - lo)), interpolation=cv2.INTER_AREA).astype(np.float32) / 255 * .9; sl = (slice(lo[1], hi[1]), slice(lo[0], hi[0]))
    cv.c[sl] = cv.c[sl] * (1 - a[..., None]) + rgb(col) * a[..., None]; cv.a[sl] = np.maximum(cv.a[sl], a)

def ring(x, y, rx, ry=None, rot=0, a0=0, a1=6.283, n=40):
    t = np.linspace(a0, a1, n); a, b = rx * np.cos(t), (ry or rx) * np.sin(t); c, s = math.cos(rot), math.sin(rot); return np.c_[x + a * c - b * s, y + a * s + b * c]

class Fig:
    """Collects shapes in local units (x right, y down, height about 1) and paints them over a Ref, then inks them."""
    def __init__(s, r, x, y, k, flip=1, rot=0.): s.r, s.x, s.y, s.k, s.f, s.rot = r, x, y, k, flip, rot; s.ink, s.thread, s.m = [], [], np.zeros((r.h, r.w), np.float32)
    def P(s, pts): p = np.array(pts, np.float32); c, d = math.cos(s.rot), math.sin(s.rot); u, v = p[:, 0] * s.f, p[:, 1]; return np.c_[s.x + (u * c - v * d) * s.k, s.y + (u * d + v * c) * s.k]
    def poly(s, pts, col, col2=None, ang=None, line=2.4):
        q = s.P(pts); m = s.r.poly(q, col, col2, ang); s.m = np.maximum(s.m, m)
        if line: s.ink.append((q, line, True))
    def ell(s, x, y, rx, ry, col, col2=None, rot=0, line=2.4): s.poly(ring(x, y, rx, ry, rot)[:-1], col, col2, .8, line)
    def limb(s, pts, w0, w1, col, line=2.2):
        p = np.array(pts, np.float32); t = np.gradient(p, axis=0); n = np.c_[-t[:, 1], t[:, 0]] / np.maximum(np.hypot(*t.T), 1e-6)[:, None]; w = np.linspace(w0, w1, len(p))[:, None] / 2
        s.poly(np.r_[p + n * w, (p - n * w)[::-1]], col, line=line)
    def line(s, pts, w=2.2): s.ink.append((s.P(pts), w, False))
    def dot(s, x, y, w=5): s.ink.append((s.P([(x - .004, y), (x + .004, y + .003), (x, y - .003)]), w, True))
    def finish(s, cv, sizes=None, thread=INK):
        k = s.k; cv.paint(s.r.c, s.r.ang, sizes or ((max(9, k * .06), max(22, k * .16)), (max(5, k * .028), max(12, k * .075))), mask=s.m, jit=.035, thr=.02)
        for q, w in s.thread: pen(cv, q, w, thread, .7)
        for q, w, closed in s.ink: pen(cv, q, w, closed=closed, wob=min(1.7, .5 + k / 300))
    def strings(s, tops, bar, line=1.5):
        """Threads from the joints up to a wooden cross."""
        bx, by = bar; s.poly([(bx - .24, by - .015), (bx + .24, by - .045), (bx + .24, by - .015), (bx - .24, by + .015)], '#a4663c', '#6b3c30'); s.poly([(bx - .02, by - .11), (bx + .025, by - .11), (bx + .02, by + .08), (bx - .025, by + .08)], '#b87a48', '#6b3c30')
        for i, (x, y) in enumerate(tops): s.thread.append((s.P([(bx - .22 + .44 * i / max(1, len(tops) - 1), by), (x, y)]), line))

FACE = '#e9cfa4'
def head(f, x, y, r, hat=None, moustache=False, hair=None):
    if hair: f.ell(x, y - r * .1, r * 1.15, r * 1.12, hair)
    f.ell(x, y, r * .86, r, FACE, '#cf9f78'); f.poly([(x + r * .05, y - r * .1), (x + r * 1.12, y + r * .32), (x + r * .1, y + r * .36)], '#dba982', ang=.3)
    f.dot(x - r * .3, y - r * .18, 4); f.dot(x + r * .34, y - r * .22, 4); f.line([(x - r * .5, y - r * .42), (x - r * .12, y - r * .5)]); f.line([(x + r * .2, y - r * .52), (x + r * .55, y - r * .4)]); f.ell(x - r * .5, y + r * .28, r * .16, r * .13, '#c96a58', line=0)
    if moustache: f.poly([(x - r * .62, y + r * .5), (x - r * .1, y + r * .34), (x + r * .3, y + r * .38), (x + r * .86, y + r * .56), (x + r * .3, y + r * .6), (x, y + r * .54)], '#4a3038')
    else: f.line([(x - r * .15, y + r * .6), (x + r * .12, y + r * .66), (x + r * .36, y + r * .56)])
    if hat: f.poly([(x - r * 1.35, y - r * .6), (x + r * 1.3, y - r * .78), (x + r * 1.28, y - r * .58), (x - r * 1.3, y - r * .4)], hat); f.poly([(x - r * .75, y - r * .55), (x - r * .66, y - r * 1.5), (x + r * .55, y - r * 1.62), (x + r * .72, y - r * .72)], hat, '#33222a')

def man(r, x, y, k, flip=1, rot=0., coat='#4f6a76', strings=True):
    f = Fig(r, x, y, k, flip, rot)
    f.limb([(-.07, -.42), (-.1, -.22), (-.06, -.02)], .1, .07, '#4a3a44'); f.limb([(.08, -.42), (.13, -.24), (.2, -.05)], .1, .07, '#5a4650'); f.poly([(-.12, -.04), (.04, -.04), (.05, .01), (-.13, .01)], '#6d3038'); f.poly([(.13, -.07), (.3, -.1), (.32, -.05), (.14, -.02)], '#6d3038')
    f.limb([(-.12, -.72), (-.26, -.6), (-.3, -.42)], .1, .07, coat); f.poly([(-.12, -.77), (.1, -.77), (.19, -.36), (-.2, -.34)], coat, '#33424c', 1.4); f.poly([(-.03, -.77), (.06, -.77), (.03, -.5)], '#ece0c4'); f.limb([(.1, -.72), (.26, -.68), (.36, -.82)], .1, .07, coat); f.ell(-.305, -.385, .035, .045, FACE); f.ell(.375, -.86, .035, .045, FACE)
    for q in (-.62, -.53, -.44): f.dot(.03, q, 4)
    head(f, 0, -.9, .125, '#7a2f38', True)
    if strings: f.strings([(-.3, -.43), (-.05, -1.09), (.05, -1.1), (.375, -.9)], (.02, -1.5))
    return f
def lady(r, x, y, k, flip=1, rot=0., strings=True):
    f = Fig(r, x, y, k, flip, rot)
    f.poly([(-.08, -.6), (.08, -.6), (.17, -.35), (.3, -.05), (.12, -.08), (0, -.03), (-.13, -.08), (-.3, -.04), (-.18, -.35)], '#a8413c', '#6d2436', 1.4); f.line([(-.05, -.5), (-.12, -.12)]); f.line([(.05, -.5), (.12, -.12)]); f.poly([(-.1, -.03), (-.02, -.04), (-.02, .01), (-.11, .01)], INK); f.poly([(.05, -.04), (.13, -.04), (.14, .01), (.05, .01)], INK)
    f.poly([(-.1, -.78), (.1, -.78), (.09, -.58), (-.09, -.58)], '#d9a04c', '#a8693c', 1.4); f.limb([(-.09, -.74), (-.22, -.66), (-.2, -.5)], .075, .055, '#d9a04c'); f.limb([(.09, -.74), (.22, -.76), (.27, -.9)], .075, .055, '#d9a04c')
    t = np.linspace(np.pi, 2 * np.pi, 13); f.poly(np.r_[np.c_[.3 + .3 * np.cos(t), -1.16 + .24 * np.sin(t)], [(.45, -1.12), (.3, -1.15), (.15, -1.12)]], '#5f7f86', '#3f5a62', .4)
    for a in (-.16, 0, .16): f.line([(.3, -1.4), (.3 + a, -1.15)], 1.8)
    f.line([(.27, -.84), (.3, -1.4)], 3); f.ell(.27, -.92, .03, .035, FACE); head(f, 0, -.91, .115, None, False, '#5a3032')
    if strings: f.strings([(-.2, -.52), (-.05, -1.04), (.06, -1.04), (.3, -1.4)], (.03, -1.62))
    return f
def donkey(r, x, y, k, flip=1, rot=0., strings=True):
    f = Fig(r, x, y, k, flip, rot); b, d = '#8f8a90', '#5f5a66'
    for a, q in ((-.3, -.34), (-.2, -.14), (.16, .22), (.27, .3)): f.limb([(a, -.4), ((a + q) / 2 - .01, -.2), (q, -.02)], .085, .055, d if a in (-.2, .16) else b); f.poly([(q - .04, -.05), (q + .04, -.05), (q + .05, .01), (q - .05, .01)], INK)
    f.poly([(-.36, -.6), (-.2, -.66), (.1, -.62), (.3, -.68), (.36, -.5), (.28, -.34), (0, -.3), (-.3, -.34), (-.4, -.46)], b, d, .2); f.line([(-.38, -.56), (-.5, -.42), (-.47, -.3)], 3); f.poly([(-.5, -.32), (-.44, -.3), (-.46, -.18), (-.52, -.22)], INK)
    f.poly([(-.14, -.68), (.1, -.66), (.12, -.42), (-.14, -.42)], '#a8413c', '#7a2236', 1.4); f.line([(-.13, -.6), (.11, -.58)], 3); f.line([(-.13, -.5), (.11, -.49)], 3)
    f.poly([(.22, -.64), (.34, -.9), (.48, -.94), (.44, -.7), (.34, -.5)], b, d, 1.2); f.poly([(.36, -.92), (.3, -1.16), (.38, -1.2), (.44, -.95)], b); f.poly([(.45, -.95), (.47, -1.2), (.55, -1.17), (.52, -.93)], b); f.poly([(.36, -.94), (.54, -.96), (.72, -.74), (.68, -.64), (.56, -.64), (.4, -.74)], b, '#d8cdb8', .8, 2.4); f.dot(.5, -.86, 5); f.dot(.66, -.7, 3); f.line([(.58, -.66), (.68, -.68)])
    if strings: f.strings([(-.3, -.62), (.05, -.66), (.42, -.95), (.66, -.75)], (.12, -1.5))
    return f
def angel(r, x, y, k, flip=1, rot=0., strings=True):
    f = Fig(r, x, y, k, flip, rot)
    for sgn in (-1, 1):
        f.poly([(sgn * .05, -.7), (sgn * .22, -.98), (sgn * .46, -1.02), (sgn * .5, -.8), (sgn * .42, -.6), (sgn * .3, -.44), (sgn * .1, -.48)], '#efe3c8', '#b9aab4', .7 * sgn)
        for a, b in ((.44, -.9), (.42, -.75), (.34, -.6)): f.line([(sgn * .12, -.62), (sgn * a, b)], 1.8)
    f.poly([(-.09, -.76), (.09, -.76), (.16, -.4), (.22, -.06), (-.2, -.03), (-.15, -.4)], '#d8c79c', '#b07f4c', 1.4); f.line([(-.05, -.6), (-.1, -.1)]); f.line([(.04, -.6), (.07, -.08)]); f.limb([(-.1, -.04), (-.1, .06)], .05, .04, FACE); f.limb([(.08, -.06), (.1, .05)], .05, .04, FACE)
    f.limb([(-.08, -.7), (-.2, -.56), (-.12, -.44)], .08, .06, '#d8c79c'); f.limb([(.08, -.7), (.24, -.68), (.33, -.56)], .08, .06, '#d8c79c'); f.ell(.34, -.54, .03, .035, FACE)
    f.poly([(.3, -.46), (.38, -.46), (.41, -.36), (.45, -.3), (.24, -.3), (.27, -.36)], '#e0a044', '#a4603f'); f.ell(.345, -.28, .025, .025, INK); f.line([(.34, -.54), (.34, -.46)], 3)
    head(f, 0, -.88, .11, None, False, '#8a4a34'); f.poly(ring(0, -1.07, .13, .035)[:-1], '#e9ab42')
    if strings: f.strings([(-.4, -1.0), (0, -1.08), (.4, -1.0)], (0, -1.55))
    return f
def fish(r, x, y, k, flip=1, rot=0., strings=True):
    f = Fig(r, x, y, k, flip, rot); f.poly([(-.4, -.5), (-.68, -.72), (-.62, -.5), (-.7, -.28)], '#a8413c', '#7a2236', .4); f.poly([(-.1, -.7), (.08, -.92), (.22, -.7)], '#d9964a', ang=1.2)
    t = np.linspace(0, 6.283, 30)[:-1]; f.poly(np.c_[.05 + .5 * np.cos(t), -.5 + .24 * np.sin(t) * (1 - .25 * np.cos(t + 3.1))], '#5f8a92', '#d8c79c', .1); f.line(ring(.28, -.5, .1, .2, 0, 1.7, 4.6)); f.ell(.38, -.56, .045, .045, '#ece0c4'); f.dot(.39, -.56, 5); f.line([(.5, -.44), (.42, -.42)])
    for i in range(3):
        for j in range(3): f.line(ring(-.22 + i * .14, -.62 + j * .11, .05, .055, 0, 1.6, 4.7, 9), 1.8)
    f.poly([(.0, -.4), (-.1, -.24), (.12, -.32)], '#d9964a', ang=1.)
    if strings: f.strings([(-.5, -.6), (.08, -.9), (.4, -.68)], (0, -1.3))
    return f
def crow(r, x, y, k, flip=1, rot=0., strings=True):
    f = Fig(r, x, y, k, flip, rot)
    for a in (-.03, .1): f.line([(a, -.3), (a + .02, -.02)], 3.4); f.line([(a - .05, .0), (a + .02, -.02), (a + .1, .0)], 3)
    f.poly([(-.28, -.42), (-.62, -.26), (-.56, -.16), (-.2, -.28)], '#3f4a55', '#2c3340', .3); f.poly([(-.3, -.52), (-.1, -.7), (.12, -.74), (.24, -.6), (.2, -.4), (.04, -.27), (-.16, -.27)], '#4f5f6d', '#33404c', .6); f.poly([(-.32, -.46), (-.08, -.6), (.06, -.5), (-.04, -.36), (-.24, -.3)], '#5f7480', '#3a4652', .4); f.line([(-.22, -.38), (.0, -.46)]); f.line([(-.18, -.33), (.0, -.4)])
    f.ell(.2, -.8, .13, .125, '#4f5f6d', '#3a4652'); f.poly([(.31, -.86), (.56, -.77), (.31, -.73)], '#d9964a', '#b0662f', .2); f.line([(.32, -.79), (.52, -.77)]); f.ell(.24, -.83, .035, .035, '#ece0c4'); f.dot(.25, -.83, 4)
    f.poly([(.04, -.92), (.36, -.97), (.37, -.93), (.05, -.87)], '#7a2f38'); f.poly([(.1, -.93), (.11, -1.12), (.28, -1.15), (.31, -.96)], '#7a2f38', '#4a2230'); f.poly([(.08, -.7), (.26, -.67), (.27, -.62), (.07, -.64)], '#e0a044')
    if strings: f.strings([(-.5, -.27), (-.05, -.68), (.2, -1.14)], (-.1, -1.55))
    return f
def loco(r, x, y, k, flip=1, rot=0., strings=False):
    f = Fig(r, x, y, k, flip, rot); f.poly([(-.62, -.72), (-.2, -.72), (-.2, -.2), (-.6, -.2)], '#a8413c', '#6d2436', 1.4); f.poly([(-.68, -.78), (-.14, -.8), (-.16, -.71), (-.66, -.69)], '#33424c'); f.poly([(-.53, -.63), (-.3, -.64), (-.3, -.46), (-.53, -.45)], '#e9c46c'); f.poly([(-.2, -.52), (.46, -.5), (.5, -.36), (.46, -.2), (-.2, -.2)], '#5c7f7a', '#38524f', 0); f.ell(.47, -.35, .05, .155, '#d9a04c', '#a4603f')
    f.poly([(.24, -.51), (.22, -.76), (.17, -.86), (.42, -.86), (.37, -.76), (.35, -.51)], '#33424c'); f.poly(np.r_[ring(0, -.51, .08, .09, 0, 3.14, 6.283, 9)], '#e0a044'); f.poly([(-.66, -.21), (.58, -.21), (.6, -.14), (-.66, -.14)], '#4a3038')
    for a, R in ((-.44, .15), (-.1, .15), (.2, .1), (.42, .1)): f.ell(a, -R, R, R, '#c98a3c', '#8c4a30'); f.ell(a, -R, R * .3, R * .3, '#4a3038'); [f.line([(a, -R), (a + R * .85 * math.cos(q), -R + R * .85 * math.sin(q))], 1.8) for q in (.5, 1.6, 2.6, 3.7, 4.7, 5.8)]
    f.line([(-.44, -.12), (-.1, -.17)], 4); f.poly([(.58, -.14), (.72, .0), (.55, .0)], '#6d3038'); f.line([(-.75, .005), (.8, .005)], 3)
    if strings: f.strings([(-.4, -.8), (.0, -.6), (.3, -.87)], (0, -1.4))
    return f
def clock(r, x, y, k, flip=1, rot=0., strings=False):
    """A patched, leaning clock tower propped by a beam."""
    f = Fig(r, x, y, k, flip, rot)
    f.poly([(.2, -.02), (.26, -.02), (.12, -.62), (.07, -.6)], '#7a5038', ang=1.3); f.poly([(-.2, 0), (.16, 0), (.12, -.36), (-.19, -.35)], '#b98a5e', '#8c5c48', 1.5); f.poly([(-.23, -.35), (.15, -.38), (.1, -.72), (-.16, -.71)], '#c9a878', '#8f6a55', 1.5); f.poly([(-.13, -.71), (.13, -.74), (.12, -1.0), (-.08, -1.0)], '#a86a50', '#7a4438', 1.5); f.poly([(-.18, -1.0), (.19, -1.04), (.06, -1.24), (-.03, -1.24)], '#5f7a72', '#3a4c50', 1.2); f.line([(.02, -1.24), (.03, -1.36)], 3); f.poly([(.03, -1.36), (.13, -1.33), (.03, -1.29)], '#a8413c')
    f.ell(-.035, -.54, .115, .12, '#efe3c8', '#d8c08c'); f.line([(-.035, -.54), (-.03, -.63)], 3.4); f.line([(-.035, -.54), (.03, -.51)], 3.4); [f.dot(-.035 + .09 * math.cos(q), -.54 + .095 * math.sin(q), 3) for q in np.arange(0, 6.2, .785)]
    f.poly([(-.03, -.77), (.07, -.78), (.07, -.93), (-.02, -.93)], INK); f.poly([(-.0, -.9), (.05, -.9), (.07, -.82), (-.02, -.82)], '#e0a044'); f.poly([(-.12, 0), (-.0, 0), (-.0, -.2), (-.06, -.24), (-.12, -.2)], '#4a3038')
    for a, b, c in ((-.17, -.12, '#7a2f38'), (.05, -.27, '#5f8a92'), (.02, -.09, '#d9a04c'), (-.15, -.28, '#5f8a92'), (.04, -.42, '#a8413c'), (-.17, -.43, '#d9a04c'), (.06, -.67, '#5f8a92')): f.poly([(a, b), (a + .06, b - .005), (a + .057, b - .055), (a + .003, b - .05)], c, line=1.8)
    f.poly([(.12, -.35), (.3, -.36), (.29, -.33), (.12, -.32)], '#7a5038'); [f.line([(q, -.36), (q + .005, -.45)], 1.8) for q in (.15, .2, .25, .285)]; f.line([(.12, -.45), (.3, -.46)], 2.4)
    if strings: f.strings([(-.12, -1.0), (.02, -1.3), (.16, -1.02)], (0, -1.7))
    return f
def crescent(r, x, y, k, flip=1, rot=0., strings=True):
    f = Fig(r, x, y, k, flip, rot); a = ring(0, -.55, .42, .42, 0, .75, 5.5, 40); b = ring(.2, -.6, .34, .33, 0, 5.1, .95, 34); f.poly(np.r_[a, b], '#efb850', '#d98f3a', 1.2); f.dot(-.2, -.66, 5); f.line([(-.28, -.74), (-.14, -.76)]); f.line([(-.14, -.36), (-.06, -.32), (.02, -.36)])
    f.poly([(-.09, -.62), (.04, -.52), (-.1, -.5)], '#e0a044')
    for q in (.3, .42): f.line([(q, -.02), (q - .16, -.92)], 3.4)
    for i in range(7): v = -.1 - i * .115; o = -.16 * (v + .02) / -.9; f.line([(.3 + o, v), (.42 + o, v - .01)], 2.6)
    if strings: f.strings([(-.35, -.8), (-.02, -.97), (.26, -.9)], (-.03, -1.45))
    return f
FIGURES = dict(man=man, lady=lady, donkey=donkey, angel=angel, fish=fish, crow=crow, loco=loco, clock=clock, crescent=crescent)
