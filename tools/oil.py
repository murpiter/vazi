"""A small oil-paint renderer: lays thousands of bristle strokes over a flat composition."""
import numpy as np, cv2, math

def rgb(h): h = h.lstrip('#'); return np.array([int(h[i:i+2], 16) for i in (0, 2, 4)], np.float32) / 255

def noise(h, w, cell, rng, octaves=3):
    out, amp, tot = np.zeros((h, w), np.float32), 1., 0.
    for o in range(octaves):
        c = max(2, cell / 2**o)
        g = rng.random((int(h / c) + 3, int(w / c) + 3)).astype(np.float32)
        big = cv2.resize(g, (int(g.shape[1] * c), int(g.shape[0] * c)), interpolation=cv2.INTER_CUBIC)
        out += amp * big[:h, :w]; tot += amp; amp *= .5
    return out / tot

def make_brushes(rng, n=14, h=40, w=120):
    out = []
    for _ in range(n):
        rows = cv2.GaussianBlur(rng.random((h, 1)).astype(np.float32), (1, 5), 1.1)
        rows = (rows - rows.min()) / (np.ptp(rows) + 1e-6)
        streak = cv2.GaussianBlur(rng.random((h, w)).astype(np.float32), (31, 3), 9, sigmaY=.7)
        streak = (streak - streak.min()) / np.ptp(streak)
        tex = .55 * rows + .45 * streak
        y = np.abs(np.linspace(-1, 1, h))[:, None]; x = np.linspace(0, 1, w)[None]
        start = .05 + .07 * rng.random((h, 1)); end = .72 + .26 * cv2.GaussianBlur(rng.random((h, 1)).astype(np.float32), (1, 7), 1.6)
        a = np.clip((x - start) * 22, 0, 1) * np.clip((end - x) * 14, 0, 1) * np.clip((1 - y**2.4) * 3.2, 0, 1)
        dry = np.clip(1.25 - 1.3 * x * (1 - tex), 0, 1)
        out.append((np.pad((a * dry).astype(np.float32), 2), np.pad(tex.astype(np.float32), 2)))
    return out

class Canvas:
    def __init__(s, w, h, seed=1, ground=None):
        s.w, s.h, s.rng = w, h, np.random.default_rng(seed)
        s.c = np.zeros((h, w, 3), np.float32); s.a = np.zeros((h, w), np.float32); s.z = np.zeros((h, w), np.float32)
        if ground is not None: s.c[:] = rgb(ground); s.a[:] = 1
        s.brushes = make_brushes(s.rng)
    def dab(s, x, y, ang, length, width, col, op=.92):
        ba, bt = s.brushes[s.rng.integers(len(s.brushes))]
        bh, bw = ba.shape; r = int(math.hypot(length, width) / 2 + 3)
        x0, y0 = int(x) - r, int(y) - r; X0, Y0, X1, Y1 = max(x0, 0), max(y0, 0), min(x0 + 2 * r, s.w), min(y0 + 2 * r, s.h)
        if X1 <= X0 or Y1 <= Y0: return
        ca, sa = math.cos(ang), math.sin(ang); sx, sy = length / bw, width / bh
        M = np.array([[ca * sx, -sa * sy, 0], [sa * sx, ca * sy, 0]], np.float32)
        M[0, 2] = r - (M[0, 0] * bw / 2 + M[0, 1] * bh / 2); M[1, 2] = r - (M[1, 0] * bw / 2 + M[1, 1] * bh / 2)
        fl = cv2.INTER_AREA if sy < .5 else cv2.INTER_LINEAR
        A = cv2.warpAffine(ba, M, (2 * r, 2 * r), flags=fl)[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0] * op
        T = cv2.warpAffine(bt, M, (2 * r, 2 * r), flags=fl)[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]
        sl = (slice(Y0, Y1), slice(X0, X1)); a0 = s.a[sl]; oa = A + a0 * (1 - A); k = (A / np.maximum(oa, 1e-4))[..., None]
        shade = 1 + (T - .5)[..., None] * .16
        s.c[sl] = s.c[sl] * (1 - k) + np.clip(col * shade, 0, 1) * k
        s.z[sl] = s.z[sl] * (1 - A) + (T * .7 + .3) * A * min(1.4, .5 + width / 26); s.a[sl] = oa
    def paint(s, ref, ang, sizes=((52, 150), (26, 84), (13, 42)), mask=None, jit=.035, thr=.045, op=.93):
        rng = s.rng
        for li, (wd, ln) in enumerate(sizes):
            soft = cv2.GaussianBlur(ref, (0, 0), max(.8, wd * .16)); st = wd * (.55 if li == 0 else .62)
            pts = [(x + rng.uniform(-.5, .5) * st, y + rng.uniform(-.5, .5) * st) for y in np.arange(0, s.h + st, st) for x in np.arange(0, s.w + st, st)]
            rng.shuffle(pts)
            for x, y in pts:
                xi, yi = int(min(max(x, 0), s.w - 1)), int(min(max(y, 0), s.h - 1))
                if mask is not None and mask[yi, xi] < .5: continue
                col = soft[yi, xi]
                if li and s.a[yi, xi] > .8 and np.abs(s.c[yi, xi] - col).max() < thr and rng.random() > .16: continue
                v = rng.normal(0, jit); hue = rng.normal(0, jit * .5, 3)
                s.dab(x, y, ang[yi, xi] + rng.normal(0, .16), ln * rng.uniform(.7, 1.15), wd * rng.uniform(.75, 1.15), np.clip(col * (1 + v) + hue, 0, 1), op)
    def line(s, pts, w0, w1, col, dry=.12, jit=.03, wob=1.):
        """A loaded brush dragged along a curve, thinning and running dry."""
        p = np.array(pts, np.float32); d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; L = d[-1]; t = 0.; col = rgb(col) if isinstance(col, str) else col
        while t < L:
            f = t / L; w = w0 + (w1 - w0) * f; x, y = np.interp(t, d, p[:, 0]), np.interp(t, d, p[:, 1]); q = min(L, t + max(4, w * 1.5))
            x2, y2 = np.interp(q, d, p[:, 0]), np.interp(q, d, p[:, 1]); ang = math.atan2(y2 - y, x2 - x)
            if s.rng.random() > dry * f: s.dab(x + s.rng.normal(0, .06 * w * wob), y + s.rng.normal(0, .06 * w * wob), ang, max(9, w * 4.2), max(2.2, w * s.rng.uniform(.85, 1.2)), np.clip(col * (1 + s.rng.normal(0, jit * 2)), 0, 1), .95)
            t += max(3, w * .95)
    def finish(s, relief=.55, weave=.02, vig=.12):
        z = cv2.GaussianBlur(s.z, (0, 0), .7); lit = (cv2.Sobel(z, cv2.CV_32F, 1, 0, ksize=3) + cv2.Sobel(z, cv2.CV_32F, 0, 1, ksize=3)) * .25
        yy, xx = np.mgrid[0:s.h, 0:s.w]; cloth = (np.sin(xx * 2.1) * np.sin(yy * 2.1)).astype(np.float32) * weave * .5 + s.rng.normal(0, weave * .5, (s.h, s.w)).astype(np.float32)
        out = s.c * (1 + np.clip(lit * relief, -.2, .24) + cloth)[..., None]
        tone = noise(s.h, s.w, 330, s.rng)[..., None] - .5; out = out * (1 + tone * .3); g = out.mean(2, keepdims=True); out = (g + (out - g) * .9) * np.array([1.03, 1., .94], np.float32)
        if vig: out *= (1 - vig * (((xx / s.w - .5) * 2)**2 * .8 + ((yy / s.h - .5) * 2)**2 * .25))[..., None]
        return np.clip(out, 0, 1)

class Ref:
    """Flat composition the painter works from, plus the direction each stroke should follow."""
    def __init__(s, w, h, seed=1): s.w, s.h, s.rng = w, h, np.random.default_rng(seed + 99); s.c = np.zeros((h, w, 3), np.float32); s.ang = np.zeros((h, w), np.float32); s.y, s.x = np.mgrid[0:h, 0:w].astype(np.float32)
    def sky(s, stops, blotch=.05, ang=0.):
        t = np.clip(s.y / s.h + (noise(s.h, s.w, 260, s.rng) - .5) * .16, 0, 1); ps = [p for p, _ in stops]; cs = np.array([rgb(c) for _, c in stops])
        for k in range(3): s.c[..., k] = np.interp(t, ps, cs[:, k])
        s.c += ((noise(s.h, s.w, 130, s.rng) - .5) * 2 * blotch)[..., None]; s.ang[:] = ang + (noise(s.h, s.w, 300, s.rng) - .5) * 1.8
    def mask(s, pts, soft=1.2):
        m = np.zeros((s.h, s.w), np.uint8); cv2.fillPoly(m, [np.round(np.array(pts) * 8).astype(np.int32)], 255, cv2.LINE_AA, 3); return cv2.GaussianBlur(m, (0, 0), soft).astype(np.float32) / 255
    def put(s, m, col, col2=None, ang=None, var=.05, axis='y'):
        c = rgb(col); f = np.broadcast_to(c, s.c.shape).copy()
        if col2:
            r = np.where(m > .5); lo, hi = (r[0].min(), r[0].max()) if axis == 'y' else (r[1].min(), r[1].max()); t = np.clip(((s.y if axis == 'y' else s.x) - lo) / max(1, hi - lo), 0, 1)[..., None]; f = c * (1 - t) + rgb(col2) * t
        f = f * (1 + (noise(s.h, s.w, 46, s.rng)[..., None] - .5) * 2 * var * 1.6); s.c = s.c * (1 - m[..., None]) + f * m[..., None]
        if ang is not None: s.ang = np.where(m > .5, ang, s.ang)
        return m
    def poly(s, pts, col, col2=None, ang=None, **k): return s.put(s.mask(pts), col, col2, ang, **k)
    def ell(s, x, y, rx, ry, col, col2=None, rot=0, ang=None, **k):
        t = np.linspace(0, 2 * np.pi, 60); a, b = rx * np.cos(t), ry * np.sin(t); c, d = math.cos(rot), math.sin(rot)
        m = s.mask(np.c_[x + a * c - b * d, y + a * d + b * c]); 
        if ang is None: s.ang = np.where(m > .5, np.arctan2(s.y - y, s.x - x) + np.pi / 2, s.ang)
        return s.put(m, col, col2, ang, **k)
    def ridge(s, base, amp, cell, col, col2=None, ang=None, peaks=(), rough=.35, to=None):
        """Mountain silhouette: named peaks [(x, height, width)] plus broken noise."""
        xs = np.arange(0, s.w + 8, 8); n = noise(8, s.w + 40, cell, s.rng, 4)[2, xs]; h = (n - .5) * amp * 2
        for px, ph, pw in peaks: h = np.maximum(h, ph * np.clip(1 - np.abs(xs - px) / pw, 0, 1)**1.05 + (n - .5) * amp * rough * 2)
        top = base - h; bottom = to or s.h; return s.poly(np.r_[np.c_[xs, top], [[s.w + 9, bottom], [-9, bottom]]], col, col2, ang), xs, top
