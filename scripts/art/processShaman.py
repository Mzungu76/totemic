#!/usr/bin/env python3
"""Taglia un foglio a 2 colonne (sinistra: in piedi a braccia lungo i fianchi; destra: a braccia aperte che lancia la magia),
su sfondo bianco, in due sprite WebP trasparenti con i piedi sulla stessa linea.
Uso: python3 scripts/art/processShaman.py <foglio.png> <a|b>
Scrive src/assets/shamans/shaman-<a|b>-idle.webp e shaman-<a|b>-cast.webp."""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

sheet, who = sys.argv[1], sys.argv[2]
im = Image.open(sheet).convert('RGB')
W, H = im.size
crops = []
for i, pose in enumerate(['idle', 'cast']):
    c = im.crop((int(i * W / 2 + W * 0.01), int(H * 0.01), int((i + 1) * W / 2 - W * 0.01), int(H * 0.99)))
    a = np.array(c).astype(int)
    white = a.min(axis=2) > 232
    lab, _ = ndimage.label(white)
    edge = set(lab[0, :]) | set(lab[-1, :]) | set(lab[:, 0]) | set(lab[:, -1])
    edge.discard(0)
    bg = np.isin(lab, list(edge))
    # bordo morbido: un velo di sfumatura sul perimetro, per non avere aloni bianchi
    alpha = np.where(bg, 0, 255).astype('uint8')
    alpha = ndimage.gaussian_filter(alpha.astype(float), 0.7).clip(0, 255).astype('uint8')
    crops.append(Image.fromarray(np.dstack([a.astype('uint8'), alpha]), 'RGBA'))
boxes = [c.getbbox() for c in crops]
# stessa altezza dei piedi: allineo il fondo delle due pose e uso una tela comune
bottoms = [b[3] for b in boxes]
heights = [b[3] - b[1] for b in boxes]
width = max(b[2] - b[0] for b in boxes)
top = max(heights)
for c, b, name in zip(crops, boxes, ['idle', 'cast']):
    sp = c.crop(b)
    canvas = Image.new('RGBA', (width, top), (0, 0, 0, 0))
    canvas.paste(sp, ((width - sp.width) // 2, top - sp.height))
    scale = 420 / top
    canvas = canvas.resize((max(1, int(width * scale)), 420), Image.LANCZOS)
    canvas.save(f'src/assets/shamans/shaman-{who}-{name}.webp', quality=90, method=6)
    print(name, canvas.size)
