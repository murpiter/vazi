"""App icons: a painted bunch of grapes under a low sun. Usage: icon.py OUT"""
import sys, numpy as np
from PIL import Image
from oil import *
from scenes import crown, grapes, INK
g = np.random.default_rng(12); cv = Canvas(640, 640, 12, '#7a2236'); r = Ref(640, 640, 12)
r.sky([(0, '#8f2c42'), (.55, '#7a2236'), (1, '#4f1a30')], .07, .7); cv.paint(r.c, r.ang, ((70, 190), (34, 90)), jit=.03)
for k in range(16): a = k * .3927 + .1; q = g.uniform(270, 330); cv.line([(320 + 190 * np.cos(a), 318 + 190 * np.sin(a)), (320 + q * np.cos(a), 318 + q * np.sin(a))], 30, 22, ['#e9a83f', '#d98f3a', '#f2bd62'][k % 3], dry=.15)
r = Ref(640, 640, 5); r.c = cv.c.copy(); r.ell(320, 318, 176, 172, '#efae48', '#d98a35'); t = np.linspace(0, 6.3, 60); cv.paint(r.c, r.ang, ((60, 130), (30, 70)), mask=r.mask(np.c_[320 + 166 * np.cos(t), 318 + 162 * np.sin(t)]), jit=.03)
cv.line([(330, 92), (318, 150), (324, 205)], 26, 17, INK, dry=0)
crown(cv, 262, 196, 78, 36, ['#7f8b44', '#a9743a', '#5f6f42'], g, 46); crown(cv, 392, 188, 74, 34, ['#7f8b44', '#8f9a4c', '#5f6f42'], g, 46)
grapes(cv, 322, 246, 45, g)
im = Image.fromarray((cv.finish(vig=.06) * 255).astype(np.uint8))
for n in (180, 192, 512): im.resize((n, n), Image.LANCZOS).quantize(200, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(f'{sys.argv[1]}/icon-{n}.png', optimize=True)
