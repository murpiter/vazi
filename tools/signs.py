"""Hanging puppets for the level signs, transparent. Usage: signs.py OUT"""
import sys, numpy as np, cv2
from multiprocessing import Pool
from PIL import Image
from oil import *
from puppets import FIGURES
SIGNS = [('angel', 270, 1.55), ('fish', 270, 1.35), ('man', 280, 1.5), ('loco', 250, 1.45), ('donkey', 265, 1.5), ('lady', 260, 1.62), ('clock', 245, 1.7), ('crescent', 290, 1.45), ('crow', 280, 1.5)]
def job(a):
    i, (name, k, top), out = a; W, H = 420, 480; cv2.setNumThreads(1); cv = Canvas(W, H, 40 + i); r = Ref(W, H, 40 + i); r.c[:] = rgb('#8a6a50')
    f = FIGURES[name](r, 205 - (20 if name in ('man', 'lady', 'donkey', 'crow') else 0), 452, k, rot=.09 if name == 'clock' else 0, strings=True); f.finish(cv, thread='#dcc39a')
    im = np.dstack([cv.finish(vig=0), np.clip(cv.a * 1.1, 0, 1)]); Image.fromarray((im * 255).astype(np.uint8), 'RGBA').resize((315, 360), Image.LANCZOS).save(f'{out}/sign-{i + 1}.webp', quality=84, method=6)
if __name__ == '__main__':
    with Pool(4) as p: p.map(job, [(i, s, sys.argv[1]) for i, s in enumerate(SIGNS)], 1)
