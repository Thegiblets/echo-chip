# Dev tool: turn James's object art into game sprites -> assets/fx/*.png
# python tools/slice_fx.py   (reads ../echo-chip-raw/src, or $EC_RAW)
#  black background  -> 'glow': alpha from brightness (glow fades out smoothly), drawn normally
#  magenta background -> 'key':  hard cut-out like the props
import os
from PIL import Image
import numpy as np
SRC = os.environ.get('EC_RAW', '../echo-chip-raw/src')
os.makedirs('assets/fx', exist_ok=True)
# name: (source, mode, output height px)
FX = {
    'anchor':     ('fx-anchor.jpg',     'glow', 24),
    'wave':       ('fx-wave.jpg',       'glow', 96),   # scaled to the wave radius in game
    'beacon':     ('fx-beacon.jpg',     'glow', 30),
    'part-servo': ('fx-part-servo.jpg', 'key',  18),
    'part-shard': ('fx-part-shard.jpg', 'key',  18),
    'crate':      ('fx-crate.jpg',      'key',  24),
    'block':      ('fx-block.jpg',      'key',  40),
    # 'fragment2':  ('fx-fragment2.jpg',  'glow', 24),
}
def bbox(mask, pad):
    ys, xs = np.where(mask); return max(0, xs.min() - pad), max(0, ys.min() - pad), xs.max() + 1 + pad, ys.max() + 1 + pad
for name, (src, mode, th) in FX.items():
    im = Image.open(os.path.join(SRC, src)).convert('RGB'); a = np.array(im).astype(float)
    if mode == 'glow':
        al = a.max(2)                                   # brightness = coverage
        al = np.clip((al - 18) / (255 - 18), 0, 1)      # kill JPEG noise in the black
        rgb = np.where(al[..., None] > 0, a / np.maximum(al[..., None], 1e-3), 0).clip(0, 255)
        rgba = np.dstack([rgb, al * 255]).astype('uint8')
        x0, y0, x1, y1 = bbox(al > 0.05, 4)
    else:
        r, g, b = a[..., 0], a[..., 1], a[..., 2]
        fg = ~(((r > 140) & (b > 140) & (g < 120)) | ((r - g > 70) & (b - g > 70)))
        rgba = np.dstack([a, fg * 255]).astype('uint8')
        x0, y0, x1, y1 = bbox(fg, 0)
    spr = Image.fromarray(rgba, 'RGBA').crop((x0, y0, x1, y1))
    w = max(1, round(spr.width * th / spr.height))
    p = np.array(spr).astype(float); p[..., :3] *= p[..., 3:4] / 255           # premultiplied downscale: no fringes
    p = np.array(Image.fromarray(p.astype('uint8'), 'RGBA').resize((w, th), Image.BOX)).astype(float)
    al = p[..., 3:4]; p[..., :3] = np.where(al > 0, p[..., :3] * 255 / np.maximum(al, 1), 0)
    if mode == 'key': p[..., 3] = np.where(p[..., 3] > 128, 255, 0)
    Image.fromarray(p.clip(0, 255).astype('uint8'), 'RGBA').save(f'assets/fx/{name}.png')
    print(name, w, 'x', th)
