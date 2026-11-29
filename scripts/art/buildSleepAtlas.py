#!/usr/bin/env python3
"""Atlanti degli animali con gli OCCHI CHIUSI (variante Sonno): art-src/sleep/<animale>-<angolo>.(png|webp) -> src/assets/art/<animale>-sleep-atlas.webp
Uso: python3 scripts/art/buildSleepAtlas.py [sleep|rage]. Con `rage` (animali ARRABBIATI, variante Rabbia): art-src/rage/ -> src/assets/art/<animale>-rage-atlas.webp (docs/facce-arrabbiate.md).
Stessa griglia dell'atlante normale (4 colonne x 3 righe, tessere 352x240, tessera = angolo/30). Le tessere che mancano restano quelle normali
(occhi aperti): servono solo gli angoli 0, 30, 60, 300, 330 (vedi docs/prompt-occhi-chiusi.md). Se per un animale non c'è nessuna immagine, non scrive nulla."""
import os
import sys
from PIL import Image

KIND = sys.argv[1] if len(sys.argv) > 1 else 'sleep'  # sleep | rage | fear

TW, TH, COLS = 352, 240, 4
NEEDED = [0, 30, 60, 300, 330]
for animal in ['eagle', 'wolf', 'bear', 'owl', 'bison', 'puma']:
    found = {}
    for a in NEEDED + [150, 210]:
        for ext in ('png', 'webp'):
            p = f'art-src/{KIND}/{animal}-{a}.{ext}'
            if os.path.exists(p):
                found[a] = p
                break
    if not found:
        print(animal, 'nessuna immagine in art-src/' + KIND + ': salto')
        continue
    sheet = Image.new('RGBA', (TW * COLS, TH * 3), (0, 0, 0, 0))
    for i in range(12):
        a = i * 30
        src = found.get(a, f'art-src/{animal}-{a}.webp')
        im = Image.open(src).convert('RGBA').resize((TW, TH), Image.LANCZOS)
        sheet.paste(im, ((i % COLS) * TW, (i // COLS) * TH))
    out = f'src/assets/art/{animal}-{KIND}-atlas.webp'
    sheet.save(out, quality=88, method=6)
    missing = [a for a in NEEDED if a not in found]
    print(animal, out, 'viste importate:', sorted(found), '| mancano (restano aperti):', missing)
