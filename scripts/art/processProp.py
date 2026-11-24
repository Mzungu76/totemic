#!/usr/bin/env python3
"""Taglia un foglio 3x2 di un oggetto di scena (es. tenda) in 6 sprite WebP trasparenti con ancora comune.
Uso: python3 scripts/art/processProp.py <foglio.png> <nome>
Scrive src/assets/art/<nome>-<angolo>.webp (angoli 0,60,…,300 nell'ordine del foglio, senza scambi)."""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

sheet, name = sys.argv[1], sys.argv[2]
im = Image.open(sheet).convert('RGB')
W, H = im.size
cw, ch = W / 3, H / 2
angles = [0, 60, 120, 180, 240, 300]
crops = []
for i, n in enumerate(angles):
    cx, cy = (i % 3) * cw, (i // 3) * ch
    c = im.crop((int(cx + cw * 0.03), int(cy + ch * 0.03), int(cx + cw * 0.97), int(cy + ch * 0.862)))
    a = np.array(c).astype(int)
    white = a.min(axis=2) > 225
    lab, _ = ndimage.label(white)
    edge = set(lab[0, :]) | set(lab[-1, :]) | set(lab[:, 0]) | set(lab[:, -1])
    edge.discard(0)
    bg = np.isin(lab, list(edge))
    crops.append(Image.fromarray(np.dstack([a, np.where(bg, 0, 255)]).astype('uint8'), 'RGBA'))
# riquadro comune: unione dei bordi opachi, così base e vertice restano allineati tra le viste
boxes = [c.getbbox() for c in crops]
x0 = min(b[0] for b in boxes); y0 = min(b[1] for b in boxes)
x1 = max(b[2] for b in boxes); y1 = max(b[3] for b in boxes)
print('riquadro', x0, y0, x1, y1)
for c, n in zip(crops, angles):
    c.crop((x0, y0, x1, y1)).save(f'src/assets/art/{name}-{n}.webp', quality=88, method=6)
