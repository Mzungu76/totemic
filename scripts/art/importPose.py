#!/usr/bin/env python3
"""Pose degli animali vivi (vista frontale): ali dell'Aquila, ciuffi del Gufo, orecchie piegate di Lupo, Puma e Orso.

  importPose.py import <animale> <posa> <immagine.png>
      Prende un ridisegno della vista frontale (art-src/<animale>-0.webp) in cui cambia solo la parte che si muove, con lo
      sfondo verde pieno (#00FF00), lo scontorna, lo allinea all'originale e incolla SOLO la parte che cambia: il resto
      della testa resta identico al pixel. Scrive art-src/pose/<animale>-<posa>.webp, poi rifà l'atlante.
      Pose: eagle up|down (ali), owl up|down (ciuffi), wolf|puma|bear left|right (orecchio piegato, sinistra/destra di chi guarda).
  importPose.py atlas
      Atlante per animale src/assets/art/<animale>-pose-atlas.webp: 2 tessere 352x240 nell'ordine di POSES.

Richiede numpy, pillow e scipy.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

TW, TH = 352, 240
# ordine delle tessere nell'atlante (lo stesso di POSE_TILES in src/rendering/scene/animalFx.ts)
POSES = {'eagle': ['up', 'down'], 'owl': ['up', 'down'], 'wolf': ['left', 'right'], 'puma': ['left', 'right'], 'bear': ['left', 'right']}
# occhi nella tessera frontale 352x240 (come FEATURES in animalFx.ts): le orecchie stanno sopra, la parte sotto non si tocca
EYES = {'eagle': [(143, 90), (212, 90)], 'owl': [(141, 97), (211, 97)], 'puma': [(143, 100), (214, 100)],
        'wolf': [(150, 112), (207, 112)], 'bear': [(149, 102), (205, 102)]}
# Aquila: il palo (colonne della tessera) resta quello originale, le ali sono tutto ciò che sta ai lati
EAGLE_BODY = (124, 228)


def key_green(img):
    """Sfondo verde → trasparente; il verde che sborda sui contorni diventa scuro."""
    a = np.asarray(img.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    spill = g - np.maximum(r, b)
    alpha = np.clip(1 - (spill - 30) / 70, 0, 1)
    g2 = np.where(spill > 0, np.maximum(r, b), g)
    return Image.fromarray(np.dstack([r, g2, b, alpha * 255]).astype(np.uint8), 'RGBA')


def place(img, s, dx, dy, W, H):
    r = img.resize((int(round(img.width * s)), int(round(img.height * s))), Image.LANCZOS)
    c = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    c.paste(r, (int(dx), int(dy)))
    return c


def register(orig, img):
    """Scala e spostamento che sovrappongono il ridisegno all'originale (errore robusto: le parti cambiate pesano poco)."""
    W, H = orig.size
    O = np.asarray(orig).astype(np.float32)
    body = O[..., 3] > 200
    rgb = img.convert('RGB')
    cache = {}

    def err(s, dx, dy):
        k = round(s, 5)
        if k not in cache:
            cache[k] = np.asarray(rgb.resize((int(round(rgb.width * s)), int(round(rgb.height * s))), Image.LANCZOS)).astype(np.float32)
        r = cache[k]
        C = np.zeros((H, W, 3), np.float32)
        x0, y0 = int(dx), int(dy)
        sx0, sy0, tx0, ty0 = max(0, -x0), max(0, -y0), max(0, x0), max(0, y0)
        w, h = min(r.shape[1] - sx0, W - tx0), min(r.shape[0] - sy0, H - ty0)
        C[ty0:ty0 + h, tx0:tx0 + w] = r[sy0:sy0 + h, sx0:sx0 + w]
        d = np.abs(C - O[..., :3]).sum(2)[body]
        return np.median(d) + d.mean() * 0.3

    base = W / img.width
    best = None
    for s in np.linspace(base * 0.94, base * 1.06, 25):
        cx, cy = (W - img.width * s) / 2, (H - img.height * s) / 2
        for dx in range(int(cx) - 10, int(cx) + 11, 2):
            for dy in range(int(cy) - 10, int(cy) + 11, 2):
                e = err(s, dx, dy)
                if best is None or e < best[0]:
                    best = (e, s, dx, dy)
    _, s, dx, dy = best
    for s2 in np.linspace(s * 0.99, s * 1.01, 9):
        for ddx in range(-2, 3):
            for ddy in range(-2, 3):
                e2 = err(s2, dx + ddx, dy + ddy)
                if e2 < best[0]:
                    best = (e2, s2, dx + ddx, dy + ddy)
    return best[1:]


def blur(m, r):
    return np.asarray(Image.fromarray((m * 255).astype('uint8') if m.dtype == bool else m.astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)


def mask_for(animal, pose, O, R):
    """Quanto prendere del ridisegno (0..255) in ogni pixel."""
    H, W = O.shape[:2]
    z = W / TW
    if animal == 'eagle':
        side = np.ones((H, W), bool)
        side[:, int(EAGLE_BODY[0] * z):int(EAGLE_BODY[1] * z)] = False
        return blur(side, 2.5)
    eye_y = EYES[animal][0][1]
    if animal == 'owl' and pose == 'down':
        # ciuffi abbassati: tutta la fascia sopra gli occhi (sopracciglia comprese, si abbassano con i ciuffi)
        cut = int(92 / 469 * W)
        soft = blur((np.arange(H)[:, None] < cut) & np.ones((H, W), bool), 4)
        soft[(np.arange(H)[:, None] < cut + 10) & ((O[..., 3] < 128) | (R[..., 3] < 128))] = 255
        return soft
    ylim = int((eye_y - (30 if animal == 'owl' else 18)) * z)
    zone = np.zeros((H, W), bool)
    zone[:ylim, :] = True
    d = np.abs(O[..., 3] - R[..., 3]) / 255 + (np.abs(O[..., :3] - R[..., :3]).sum(2) / 765) * np.minimum(O[..., 3], R[..., 3]) / 255
    m = ndi.binary_opening(d > 0.3, iterations=2) & zone
    blue = np.zeros((H, W), bool)
    if animal == 'owl':
        # ciuffi alzati: solo le piume rosse (prima e dopo), mai le sopracciglia blu
        red = lambda X: (X[..., 0] > 140) & (X[..., 1] < 110) & (X[..., 2] < 100) & (X[..., 3] > 128)  # noqa: E731
        m = ndi.binary_dilation(red(O) | red(R), iterations=4) & zone
        blue = (O[..., 2] > (O[..., 0] + 20)) & (O[..., 3] > 128)
        m &= ~ndi.binary_dilation(blue, iterations=5)
    lab, k = ndi.label(m)
    if k:
        sizes = ndi.sum(m, lab, range(1, k + 1))
        m = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s >= max(60, sizes.max() * 0.08)])
    m = ndi.binary_fill_holes(ndi.binary_closing(m, iterations=6))
    # riquadro attorno alla parte che cambia; sotto la fronte scende solo ai lati (un orecchio piegato può ricadere), mai sugli occhi
    box = np.zeros((H, W), bool)
    lab, _ = ndi.label(m)
    for sl in ndi.find_objects(lab):
        box[max(0, sl[0].start - 22):min(H, sl[0].stop + 80), max(0, sl[1].start - 22):min(W, sl[1].stop + 22)] = True
    ex = [x * z for x, _ in EYES[animal]]
    box[ylim:, int(ex[0] - 30):int(ex[1] + 30)] = False
    m &= box
    m = ndi.binary_dilation(m, iterations=2 if animal == 'owl' else 7) & box
    if animal == 'owl':
        m &= ~ndi.binary_dilation(blue, iterations=4)
    # ciò che c'è solo nel disegno nuovo (l'orecchio che ricade) entra intero
    m |= box & (R[..., 3] > 128) & (O[..., 3] < 128)
    m = ndi.binary_dilation(m, iterations=2) & box
    soft = blur(m, 1.5 if animal == 'owl' else 3)
    # fuori dalla testa in uno dei due disegni decide il nuovo: niente aloni della parte di prima
    soft[box & ((O[..., 3] < 128) | (R[..., 3] < 128))] = 255
    return soft


def match_wings(O, R):
    """Ali dell'Aquila: stessi colori medi dell'originale (i ridisegni tendono a essere più accesi); i contorni restano neri."""
    H, W = O.shape[:2]
    z = W / TW
    side = np.ones((H, W), bool)
    side[:, int(EAGLE_BODY[0] * z) - 3:int(EAGLE_BODY[1] * z) + 3] = False
    sel = lambda A: side & (A[..., 3] > 200) & (A[..., :3].sum(2) > 150)  # noqa: E731
    mo, so = O[sel(O)][:, :3].mean(0), O[sel(O)][:, :3].std(0)
    mn, sn = R[sel(R)][:, :3].mean(0), R[sel(R)][:, :3].std(0)
    k = side & (R[..., 3] > 0) & (R[..., :3].sum(2) >= 150)
    out = R.copy()
    out[..., :3][k] = np.clip((R[..., :3][k] - mn) * (so / sn) + mo, 0, 255)
    return out


def import_pose(animal, pose, path):
    orig = Image.open(f'art-src/{animal}-0.webp').convert('RGBA')
    W, H = orig.size
    img = key_green(Image.open(path))
    s, dx, dy = register(orig, img)
    O = np.asarray(orig).astype(float)
    R = np.asarray(place(img, s, dx, dy, W, H)).astype(float)
    if animal == 'eagle':
        R = match_wings(O, R)
    M = mask_for(animal, pose, O, R)[..., None] / 255
    Of, Rf = O / 255, R / 255
    ap = Of[..., 3:] * (1 - M) + Rf[..., 3:] * M
    cp = Of[..., :3] * Of[..., 3:] * (1 - M) + Rf[..., :3] * Rf[..., 3:] * M
    c = np.where(ap > 1e-4, cp / np.maximum(ap, 1e-4), 0)
    os.makedirs('art-src/pose', exist_ok=True)
    Image.fromarray((np.dstack([c, ap]) * 255).round().astype('uint8'), 'RGBA').save(f'art-src/pose/{animal}-{pose}.webp', lossless=True)
    print(animal, pose, 'scala %.4f spostamento %d,%d' % (s, dx, dy))


def build_atlas():
    for animal, poses in POSES.items():
        frames = [f'art-src/pose/{animal}-{p}.webp' for p in poses]
        if not all(os.path.exists(f) for f in frames):
            continue
        sheet = Image.new('RGBA', (TW * 2, TH), (0, 0, 0, 0))
        for i, f in enumerate(frames):
            sheet.paste(Image.open(f).convert('RGBA').resize((TW, TH), Image.LANCZOS), (i * TW, 0))
        sheet.save(f'src/assets/art/{animal}-pose-atlas.webp', quality=88, method=6)
        print(animal, sheet.size)


if __name__ == '__main__':
    if len(sys.argv) == 5 and sys.argv[1] == 'import' and sys.argv[3] in POSES.get(sys.argv[2], []):
        import_pose(sys.argv[2], sys.argv[3], sys.argv[4])
        build_atlas()
    elif len(sys.argv) == 2 and sys.argv[1] == 'atlas':
        build_atlas()
    else:
        sys.exit(__doc__)
