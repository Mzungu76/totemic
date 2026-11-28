#!/usr/bin/env python3
"""Importa una tavola generata con i 5 volti a occhi chiusi di un animale (ordine di lettura: 0°, 30°, 60°, 300°, 330°) e crea
art-src/sleep/<animale>-<angolo>.png: sfondo a scacchi tolto (trasparenza vera), ridimensionato e allineato alla vista originale
(altezza del palo e centro del palo), canvas 469x320.
Accetta sfondo a scacchi, bianco/grigio chiaro oppure trasparente vero (PNG con alfa).
Uso: python3 scripts/art/importSleepSheet.py <animale> <tavola.png> [angoli separati da virgola, default 0,30,60,300,330] [pole|bbox] [cartella: sleep (default) | rage] [moltiplicatore di scala, default 1; oppure una lista, uno per volto nell'ordine degli angoli, es. 1.1,1,1.05,1,1]
Il moltiplicatore serve se il volto generato risulta più piccolo/grande dell'originale (si confrontano area e larghezza con art-src/<animale>-<angolo>.webp): se > 1 il disegno resta ancorato in alto e l'eccesso in basso viene tagliato; se < 1 resta ancorato in basso (il palo tocca sempre il bordo inferiore).
Gli angoli si elencano nell'ORDINE DI LETTURA dei volti sulla tavola (righe dall'alto, poi da sinistra): se la tavola non è in ordine 0,30,60,300,330 basta scrivere gli angoli giusti (es. 60,300,0,30,330).
Con la cartella `rage` i volti arrabbiati finiscono in art-src/rage/ (vedi docs/facce-arrabbiate.md).
  pole (default): allinea l'altezza e il centro del palo; bbox: allinea altezza e centro dell'intero disegno (utile con corna o ali molto larghe)."""
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

W, H = 469, 320
animal, sheet = sys.argv[1], sys.argv[2]
angles = [int(x) for x in (sys.argv[3] if len(sys.argv) > 3 else '0,30,60,300,330').split(',')]
align = sys.argv[4] if len(sys.argv) > 4 else 'pole'
out_dir = sys.argv[5] if len(sys.argv) > 5 else 'sleep'
mults = [float(x) for x in (sys.argv[6] if len(sys.argv) > 6 else '1').split(',')]
if len(mults) == 1:
    mults = mults * len(angles)
os.makedirs(f'art-src/{out_dir}', exist_ok=True)
src = Image.open(sheet)
has_alpha = src.mode in ('RGBA', 'LA') and np.array(src.convert('RGBA'))[..., 3].min() < 250
rgba = np.array(src.convert('RGBA')).astype(int)
a = rgba[..., :3]
# sfondo: trasparente (alfa) oppure grigio/bianco chiaro (anche a scacchi)
gray = (rgba[..., 3] < 128) if has_alpha else ((abs(a[..., 0] - a[..., 1]) < 9) & (abs(a[..., 1] - a[..., 2]) < 9) & (a[..., 0] > 165))
fg_all = ndimage.binary_closing(~gray, iterations=3)
lab, n = ndimage.label(fg_all)
sizes = ndimage.sum(~gray, lab, range(1, n + 1))
objs = [(o, s) for o, s in zip(ndimage.find_objects(lab), sizes) if s > 20000]
# ordine di lettura: righe (y) poi x
objs.sort(key=lambda t: (round(t[0][0].start / 300), t[0][1].start))
if len(objs) != len(angles):
    sys.exit(f'trovati {len(objs)} volti, attesi {len(angles)}')

def main_mask(alpha):
    l, k = ndimage.label(alpha)
    s = ndimage.sum(alpha, l, range(1, k + 1))
    return l == (1 + int(np.argmax(s)))

def pole_span(mask):
    ys, xs = np.where(mask)
    y0, y1 = ys.min(), ys.max()
    if align == 'bbox':
        return (xs.min() + xs.max()) / 2, y0, y1
    rows = mask[y0 + int((y1 - y0) * 0.02): y0 + int((y1 - y0) * 0.08)]
    cols = np.where(rows.any(0))[0]
    return (cols.min() + cols.max()) / 2, y0, y1

for (sl, _), ang, mult in zip(objs, angles, mults):
    pad = 8
    y0, y1 = max(0, sl[0].start - pad), min(a.shape[0], sl[0].stop + pad)
    x0, x1 = max(0, sl[1].start - pad), min(a.shape[1], sl[1].stop + pad)
    crop = a[y0:y1, x0:x1]
    g = gray[y0:y1, x0:x1]
    l, _ = ndimage.label(g)
    border = set(np.unique(np.concatenate([l[0], l[-1], l[:, 0], l[:, -1]]))) - {0}
    fg = ndimage.binary_fill_holes(main_mask(~np.isin(l, list(border))))
    # niente aloni grigi: i pixel di bordo prendono il colore del pixel pieno più vicino
    dist, (iy, ix) = ndimage.distance_transform_edt(~ndimage.binary_erosion(fg, iterations=2), return_indices=True)
    rgb = crop.copy()
    edge = fg & (dist > 0)
    rgb[edge] = crop[iy[edge], ix[edge]]
    if has_alpha:
        alpha = rgba[y0:y1, x0:x1, 3] / 255.0 * fg  # l'alfa vero resta com'è (bordi già morbidi)
    else:
        alpha = ndimage.gaussian_filter(fg.astype(float), 0.8)
        alpha = np.clip((alpha - 0.5) * 2.2 + 0.5, 0, 1)
    gen = np.dstack([rgb.clip(0, 255).astype(np.uint8), (alpha * 255).astype(np.uint8)])
    # originale: allineamento per altezza e centro del palo
    orig = np.array(Image.open(f'art-src/{animal}-{ang}.webp').convert('RGBA'))
    om = main_mask(orig[..., 3] > 128)
    ocx, oy0, oy1 = pole_span(om)
    gcx, gy0, gy1 = pole_span(fg)
    s = (oy1 - oy0) / (gy1 - gy0) * mult
    gi = Image.fromarray(gen, 'RGBA')
    gi = gi.resize((max(1, round(gi.width * s)), max(1, round(gi.height * s))), Image.LANCZOS)
    ox = round(ocx - gcx * s)
    oy = round(oy0 - gy0 * s) if mult >= 1 else round(oy1 - gy1 * s)
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    out.paste(gi, (ox, oy), gi)
    out.save(f'art-src/{out_dir}/{animal}-{ang}.png')
    print(animal, ang, f'scala {s:.3f}', f'offset ({ox},{oy})')
