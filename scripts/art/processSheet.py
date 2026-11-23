#!/usr/bin/env python3
"""Taglia un foglio di rotazione 3x2 (0°,60°,120° / 180°,240°,300°) in 6 sprite WebP trasparenti.
Uso: python3 scripts/art/processSheet.py <foglio.png> <animale> [altezza_taglio=300] [mid]
"mid" = foglio con le viste intermedie 30°,90°,150°,210°,270°,330°.
Scrive src/assets/art/<animale>-<angolo>.webp."""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

sheet, animal = sys.argv[1], sys.argv[2]
cut = int(sys.argv[3]) if len(sys.argv) > 3 else 300
im = Image.open(sheet).convert('RGB')
W, H = im.size
cw, ch = W / 3, H / 2
# I fogli generati mostrano a 120° il profilo sinistro e a 240° quello destro: per avere una rotazione
# coerente (60° 3/4 destro → 120° profilo destro → 180° → 240° profilo sinistro → 300° 3/4 sinistro)
# le due celle vanno scambiate.
names = [0, 60, 240, 180, 120, 300]
if len(sys.argv) > 4 and sys.argv[4] == 'mid':
    # Foglio delle viste intermedie, già in ordine di rotazione (nessuno scambio).
    names = [30, 90, 150, 210, 270, 330]
OUT_W = 469
for i, n in enumerate(names):
    cx, cy = (i % 3) * cw, (i // 3) * ch
    c = im.crop((int(cx + cw * 0.028), int(cy + ch * 0.03), int(cx + cw * 0.972), int(cy + ch * 0.9)))
    a = np.array(c).astype(int)
    white = a.min(axis=2) > 225
    lab, _ = ndimage.label(white)
    edge = set(lab[0, :]) | set(lab[-1, :]) | set(lab[:, 0]) | set(lab[:, -1])
    edge.discard(0)
    bg = np.isin(lab, list(edge))
    rgba = Image.fromarray(np.dstack([a, np.where(bg, 0, 255)]).astype('uint8'), 'RGBA')
    k = OUT_W / rgba.width
    rgba = rgba.resize((OUT_W, round(rgba.height * k)), Image.LANCZOS)
    r = np.array(rgba.crop((0, 0, OUT_W, cut)))
    mid = OUT_W // 2
    for y in range(cut - 5, cut):
        for x in range(mid - 88, mid + 88):
            if r[y, x, 3] > 0:
                r[y, x] = [29, 19, 13, 255]
    Image.fromarray(r).save(f'src/assets/art/{animal}-{n}.webp', quality=88, method=6)
print('ok', animal)
