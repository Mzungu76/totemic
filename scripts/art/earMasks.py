"""
Maschere «orecchie» delle teste (src/assets/art/ears/<atlante>.png).

Nel totem lo sprite di sopra copre la fascia alta di quello di sotto: lì ci sono il tappo di legno del palo
(che deve restare coperto) e le orecchie, le corna, le piume (che devono stare davanti). Per ogni tessera la
maschera tiene, nella fascia alta, tutto tranne il palo: il tappo si trova riempiendo dal centro fino ai contorni
neri, poi si allarga al fianco di legno subito sotto; via anche il legno in ombra e i pezzetti rimasti.
Il gioco ridisegna solo questi pixel sopra la testa di sopra (campCanvas, «orecchie davanti»).

Uso: python3 scripts/art/earMasks.py   (serve numpy e scipy; l'Aquila sta sempre in cima e non serve)
"""
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ART = Path(__file__).resolve().parents[2] / 'src/assets/art'
OUT = ART / 'ears'
TILE_W, TILE_H = 352, 240
BAND = 0.19  # fascia alta coperta dalla testa di sopra (passo 90 su 108.8 unità di sprite) più un margine
COL = 0.25  # mezza larghezza del palo, in frazioni della tessera


def mask_tile(t: np.ndarray) -> np.ndarray:
    h, w = t.shape[:2]
    bh = int(h * BAND) + 2
    a = t[..., 3] > 40
    rgb = t[..., :3].astype(float)
    mx = rgb.max(-1)
    mn = rgb.min(-1)
    dark = mx < 70
    sat = (mx - mn) / (mx + 1e-9)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    k = (g - b) / (r - b + 1e-9)
    woodish = (r > g) & (g > b) & (sat > 0.3) & (sat < 0.86) & (k > 0.25) & (k < 0.6)
    cx = w // 2
    x0, x1 = int(cx - COL * w), int(cx + COL * w)
    # il tappo: dal centro della tessera fino ai contorni neri
    pole = np.zeros((h, w), bool)
    q = deque()
    for y in range(2, bh):
        if a[y, cx] and not dark[y, cx]:
            pole[y, cx] = True
            q.append((y, cx))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            yy, xx = y + dy, x + dx
            if 0 <= yy < bh + 6 and x0 <= xx < x1 and not pole[yy, xx] and a[yy, xx] and not dark[yy, xx]:
                pole[yy, xx] = True
                q.append((yy, xx))
    # il fianco del palo subito sotto il tappo
    for _ in range(16):
        g2 = pole.copy()
        g2[1:] |= pole[:-1]
        g2[:, 1:] |= pole[:, :-1]
        g2[:, :-1] |= pole[:, 1:]
        g2[:, :x0] = False
        g2[:, x1:] = False
        pole |= g2 & a & (woodish | dark)
    # i contorni scuri del palo
    p = pole.copy()
    for _ in range(4):
        g2 = p.copy()
        g2[1:] |= p[:-1]
        g2[:-1] |= p[1:]
        g2[:, 1:] |= p[:, :-1]
        g2[:, :-1] |= p[:, 1:]
        p |= g2 & dark & a
    ears = a.copy()
    ears[bh:] = False
    ears &= ~p
    colm = np.zeros_like(ears)
    colm[:, x0:x1] = True
    ears &= ~(woodish & (mx < 175) & colm)
    lab, n = ndimage.label(ears)
    if n:
        sizes = ndimage.sum(ears, lab, range(1, n + 1))
        ears &= ~np.isin(lab, [i + 1 for i, z in enumerate(sizes) if z < 100])
    return ears


def main() -> None:
    OUT.mkdir(exist_ok=True)
    for f in sorted(ART.glob('*-atlas.webp')):
        if f.name.startswith(('eagle', 'tent')):
            continue
        im = np.array(Image.open(f).convert('RGBA'))
        rows, cols = im.shape[0] // TILE_H, im.shape[1] // TILE_W
        m = np.zeros(im.shape[:2], np.uint8)
        for r in range(rows):
            for c in range(cols):
                sl = (slice(r * TILE_H, (r + 1) * TILE_H), slice(c * TILE_W, (c + 1) * TILE_W))
                m[sl] = mask_tile(im[sl]) * 255
        out = np.zeros(im.shape, np.uint8)
        out[..., :3] = 255
        out[..., 3] = m
        Image.fromarray(out).save(OUT / (f.stem + '.png'), optimize=True)
        print(f.stem, rows, 'x', cols)


if __name__ == '__main__':
    main()
