#!/usr/bin/env python3
"""Toglie il filetto chiaro dal contorno delle teste negli atlanti (src/assets/art/*-atlas.webp).
Il ritaglio dal fondo bianco lascia, sul bordo esterno semitrasparente, il colore bianco del foglio.
Qui i pixel entro ~2,5 px dal vuoto prendono il colore del contorno scuro più all'interno (alpha invariato,
quindi anche le maschere delle orecchie restano valide).
Uso: python3 scripts/art/defringe.py [file.webp ...]   (senza argomenti: tutti gli atlanti delle teste)"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt

RIM = 2.5       # entro questa distanza dal vuoto il colore viene rifatto
SRC = (3.2, 5)  # da pixel opachi a questa distanza (la riga d'inchiostro del contorno)

def defringe(path: Path) -> int:
    im = Image.open(path).convert('RGBA')
    a = np.array(im)
    al = a[..., 3]
    d = edt(al >= 20)
    fix = (d <= RIM) & (al > 0)
    src = (d >= SRC[0]) & (d <= SRC[1]) & (al >= 250)
    # per ogni pixel da correggere: il colore del pixel sorgente più vicino
    _, (iy, ix) = edt(~src, return_indices=True)
    out = a.copy()
    out[fix, :3] = a[iy[fix], ix[fix], :3]
    Image.fromarray(out, 'RGBA').save(path, quality=90, method=6, exact=True)
    return int(fix.sum())

if __name__ == '__main__':
    files = [Path(p) for p in sys.argv[1:]] or sorted(p for p in Path('src/assets/art').glob('*-atlas.webp') if not p.name.startswith('tent'))
    for f in files:
        print(f.name, defringe(f))
