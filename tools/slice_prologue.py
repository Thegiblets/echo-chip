# Dev tool (not loaded by the game): prologue stills -> assets/prologue/pro_*.png at 640x360 (game is 560x300; margin for zoom/pan).
# python tools/slice_prologue.py   (reads ../echo-chip-raw/src, or $EC_RAW)
import os
from PIL import Image
SRC = os.environ.get('EC_RAW', '../echo-chip-raw/src')
for k in ['city', 'lab', 'order', 'skylab']:
    Image.open(os.path.join(SRC, f'prologue-{k}.jpg')).convert('RGB').resize((640, 360), Image.LANCZOS).save(f'assets/prologue/pro_{k}.png', optimize=True)
    print('pro_' + k)
