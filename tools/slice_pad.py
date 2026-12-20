# Dev tool: slice James's touch-button sheet (magenta bg) -> assets/pad/*.png
# python tools/slice_pad.py   (reads ../echo-chip-raw/src/pad-buttons.jpg, or $EC_RAW)
import os
from PIL import Image
import numpy as np
SRC = os.path.join(os.environ.get('EC_RAW', '../echo-chip-raw/src'), 'pad-buttons.jpg')
NAMES = [['dpad', 'jump', 'wave', 'mag', 'pause'], ['dpad_on', 'jump_on', 'wave_on', 'mag_push', 'mag_pull', 'pause_on']]
SCALE = 0.25                                   # ~6 px art pixels -> ~1.5 px; CSS scales it back up crisp
a = np.array(Image.open(SRC).convert('RGB')).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]
key = (r - g > 40) & (b - g > 40)              # magenta and the pink/purple glow halo
fg = ~key
def runs(cols, gap):
    out, st, miss = [], None, 0
    for x, on in enumerate(list(cols) + [False] * (gap + 1)):
        if on:
            if st is None: st = x
            miss = 0; end = x
        elif st is not None:
            miss += 1
            if miss > gap: out.append((st, end + 1)); st = None
    return out
H = a.shape[0]; rows = []
for y0, y1 in ((0, H // 2), (H // 2, H)):
    m = fg[y0:y1]; row = []
    for x0, x1 in runs(m.sum(0) > 6, 20):
        if x1 - x0 < 100: continue
        ys = np.where(m[:, x0:x1].sum(1) > 6)[0]; row.append((slice(ys[0] + y0, ys[-1] + 1 + y0), slice(x0, x1)))
    rows.append(row)
os.makedirs('assets/pad', exist_ok=True)
rgba = Image.fromarray(np.dstack([a, fg * 255]).astype('uint8'), 'RGBA')
for k, row in enumerate(rows):
    assert len(row) == len(NAMES[k]), (k, len(row))
    for s, name in zip(row, NAMES[k]):
        im = rgba.crop((s[1].start, s[0].start, s[1].stop, s[0].stop))
        w, h = max(1, round(im.width * SCALE)), max(1, round(im.height * SCALE))
        p = np.array(im.resize((w, h), Image.LANCZOS)); p[..., 3] = np.where(p[..., 3] > 128, 255, 0)
        Image.fromarray(p, 'RGBA').save('assets/pad/%s.png' % name); print(name, w, h)
