#!/usr/bin/env python3
"""Battito di ciglia: fotogrammi «occhi socchiusi» e «occhi chiusi» della vista frontale di ogni animale.

  importBlink.py import <animale> <socchiusi.png> <chiusi.png>
      Prende due ridisegni della vista frontale (art-src/<animale>-0.webp) in cui cambiano solo gli occhi (anche con lo
      sfondo pieno e a un'altra risoluzione), li allinea all'originale e incolla SOLO la zona degli occhi, sfumata, sopra
      l'originale: il resto della testa resta identico al pixel e nel battito non trema nulla.
      Scrive art-src/blink/<animale>-half.webp e art-src/blink/<animale>-closed.webp, poi rifà l'atlante.
  importBlink.py atlas
      Atlante per animale src/assets/art/<animale>-blink-atlas.webp: 2 tessere 352x240 (socchiusi, chiusi).
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

TW, TH = 352, 240
ANIMALS = ['eagle', 'wolf', 'bear', 'owl', 'bison', 'puma']
# centri degli occhi nella tessera frontale 352x240 (come FEATURES in src/rendering/scene/animalFx.ts)
EYES = {'eagle': [(143, 90), (212, 90)], 'owl': [(141, 97), (211, 97)], 'puma': [(143, 100), (214, 100)],
        'wolf': [(150, 112), (207, 112)], 'bison': [(145, 112), (208, 112)], 'bear': [(149, 102), (205, 102)]}
# semiassi dell'ovale incollato (x, y sopra, y sotto) in px di art-src: occhi e sopracciglia interi
OVAL = {'eagle': (30, 26, 18), 'owl': (46, 40, 38), 'puma': (42, 46, 28), 'wolf': (32, 26, 18), 'bison': (30, 24, 18), 'bear': (34, 30, 20)}


def place(img, s, dx, dy, W, H):
    r = img.resize((int(round(img.width * s)), int(round(img.height * s))), Image.LANCZOS)
    c = Image.new('RGB', (W, H))
    c.paste(r, (int(dx), int(dy)))
    return c


def oval_mask(animal, W, H, blur=4):
    z = W / TW
    m = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(m)
    ax, ayu, ayd = OVAL[animal]
    for ex, ey in EYES[animal]:
        x, y = ex * z, ey * z
        d.ellipse((x - ax, y - ayu, x + ax, y + ayd), fill=255)
    return m.filter(ImageFilter.GaussianBlur(blur)) if blur else m


def register(orig, img, animal):
    """Scala e spostamento che sovrappongono `img` all'originale: prima su tutta la testa, poi attorno agli occhi."""
    W, H = orig.size
    O = np.asarray(orig).astype(np.float32)

    def err(s, dx, dy, where):
        C = np.asarray(place(img, s, dx, dy, W, H)).astype(np.float32)
        return np.abs(C - O[..., :3]).sum(2)[where].mean()

    body = O[..., 3] > 200
    base = W / img.width
    best = None
    for s in np.linspace(base * 0.94, base * 1.06, 25):
        cx, cy = (W - img.width * s) / 2, (H - img.height * s) / 2
        for dx in range(int(cx) - 10, int(cx) + 11, 2):
            for dy in range(int(cy) - 10, int(cy) + 11, 2):
                e = err(s, dx, dy, body)
                if best is None or e < best[0]:
                    best = (e, s, dx, dy)
    inner = np.asarray(oval_mask(animal, W, H, 0)) > 0
    outer = np.asarray(oval_mask(animal, W, H, 0).filter(ImageFilter.MaxFilter(41))) > 0
    ring = outer & ~inner & body
    _, s, dx, dy = best
    best = None
    for s2 in np.linspace(s * 0.985, s * 1.015, 7):
        for ddx in range(-4, 5):
            for ddy in range(-4, 5):
                e = err(s2, dx + ddx, dy + ddy, ring)
                if best is None or e < best[0]:
                    best = (e, s2, dx + ddx, dy + ddy)
    return best[1:]


def import_frames(animal, half, closed):
    orig = Image.open(f'art-src/{animal}-0.webp').convert('RGBA')
    W, H = orig.size
    os.makedirs('art-src/blink', exist_ok=True)
    for kind, path in (('half', half), ('closed', closed)):
        img = Image.open(path).convert('RGB')
        s, dx, dy = register(orig, img, animal)
        top = place(img, s, dx, dy, W, H).convert('RGBA')
        m = np.minimum(np.asarray(oval_mask(animal, W, H)), np.asarray(orig)[..., 3])
        out = orig.copy()
        out.paste(top, (0, 0), Image.fromarray(m))
        out.save(f'art-src/blink/{animal}-{kind}.webp', lossless=True)
        print(animal, kind, 'scala %.4f spostamento %d,%d' % (s, dx, dy))


def build_atlas():
    for animal in ANIMALS:
        frames = [f'art-src/blink/{animal}-{k}.webp' for k in ('half', 'closed')]
        if not all(os.path.exists(f) for f in frames):
            continue
        sheet = Image.new('RGBA', (TW * 2, TH), (0, 0, 0, 0))
        for i, f in enumerate(frames):
            sheet.paste(Image.open(f).convert('RGBA').resize((TW, TH), Image.LANCZOS), (i * TW, 0))
        sheet.save(f'src/assets/art/{animal}-blink-atlas.webp', quality=88, method=6)
        print(animal, sheet.size)


if __name__ == '__main__':
    if len(sys.argv) >= 2 and sys.argv[1] == 'import' and len(sys.argv) == 5:
        import_frames(sys.argv[2], sys.argv[3], sys.argv[4])
        build_atlas()
    elif len(sys.argv) == 2 and sys.argv[1] == 'atlas':
        build_atlas()
    else:
        sys.exit(__doc__)
