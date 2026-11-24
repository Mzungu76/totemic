#!/usr/bin/env python3
"""Taglia un foglio di rotazione 3x2 di uno sciamano in 6 sprite WebP trasparenti, tutti della stessa dimensione (384x384).

Il foglio, su sfondo bianco, ha sei celle uguali (3 colonne x 2 righe, in ordine di lettura). Il personaggio sta fermo e gira su sé
stesso: cella 1 guarda la camera, cella 2 è girato di 60° verso la DESTRA dell'immagine, cella 3 di 120°, cella 4 di spalle (180°),
cella 5 a 240° e cella 6 a 300° (cioè di 60° verso la sinistra). I piedi stanno alla stessa altezza in tutte le celle e in tutti i fogli
dello stesso personaggio (la posa «idle» e la posa «cast»), e il personaggio ha la stessa grandezza: la scala si prende dalla cella,
non dal contenuto, così le due pose restano allineate.

Uso: python3 scripts/art/processShaman.py <foglio.png> <a|b> <idle|cast> [--swap] [--mirror-order]
  --swap          scambia le celle 3 e 5 (120°/240°), come per i fogli degli animali
  --mirror-order  il foglio gira dall'altra parte (cella 2 = 60° verso la sinistra): inverte l'ordine delle viste
Scrive src/assets/shamans/shaman-<a|b>-<idle|cast>-<0|60|120|180|240|300>.webp."""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

args = [a for a in sys.argv[1:] if not a.startswith('--')]
flags = {a for a in sys.argv[1:] if a.startswith('--')}
if len(args) != 3:
    sys.exit(__doc__)
sheet, who, pose = args
im = Image.open(sheet).convert('RGB')
W, H = im.size
cw, ch = W / 3, H / 2
angles = [0, 60, 120, 180, 240, 300]
if '--mirror-order' in flags:
    angles = [0, 300, 240, 180, 120, 60]
if '--swap' in flags:
    angles[2], angles[4] = angles[4], angles[2]
OUT = 384
for i, ang in enumerate(angles):
    cx, cy = (i % 3) * cw, (i // 3) * ch
    c = im.crop((int(cx + cw * 0.01), int(cy + ch * 0.01), int(cx + cw * 0.99), int(cy + ch * 0.99)))
    a = np.array(c).astype(int)
    white = a.min(axis=2) > 232
    lab, _ = ndimage.label(white)
    edge = set(lab[0, :]) | set(lab[-1, :]) | set(lab[:, 0]) | set(lab[:, -1])
    edge.discard(0)
    bg = np.isin(lab, list(edge))
    alpha = ndimage.gaussian_filter(np.where(bg, 0.0, 255.0), 0.7).clip(0, 255).astype('uint8')
    sp = Image.fromarray(np.dstack([a.astype('uint8'), alpha]), 'RGBA')
    # la cella diventa un quadrato OUT x OUT senza cambiare la scala (se non è quadrata si centra, con il fondo in basso)
    k = OUT / max(sp.width, sp.height)
    sp = sp.resize((max(1, int(sp.width * k)), max(1, int(sp.height * k))), Image.LANCZOS)
    canvas = Image.new('RGBA', (OUT, OUT), (0, 0, 0, 0))
    canvas.paste(sp, ((OUT - sp.width) // 2, OUT - sp.height))
    canvas.save(f'src/assets/shamans/shaman-{who}-{pose}-{ang}.webp', quality=90, method=6)
print('scritte 6 viste per', who, pose)
