#!/usr/bin/env python3
"""Unisce le 12 viste di ogni animale (art-src/<animale>-<angolo>.webp) in un solo atlante
src/assets/art/<animale>-atlas.webp (4 colonne x 3 righe, tessere 352x240, tessera = angolo/30).
Una sola immagine per animale: il gioco cambia vista spostando la finestra, senza mai sostituire
l'immagine (e quindi senza sfarfallii di decodifica)."""
import numpy as np
from PIL import Image

TW, TH, COLS = 352, 240, 4
for animal in ['eagle', 'wolf', 'bear', 'owl', 'bison', 'puma']:
    sheet = Image.new('RGBA', (TW * COLS, TH * 3), (0, 0, 0, 0))
    for i in range(12):
        im = Image.open(f'art-src/{animal}-{i * 30}.webp').convert('RGBA').resize((TW, TH), Image.LANCZOS)
        sheet.paste(im, ((i % COLS) * TW, (i // COLS) * TH))
    sheet.save(f'src/assets/art/{animal}-atlas.webp', quality=88, method=6)
    print(animal, sheet.size)

# Tenda: 6 viste (0°,60°,…,300°) in un atlante 3x2 con tessere 300x265
TTW, TTH = 300, 265
sheet = Image.new('RGBA', (TTW * 3, TTH * 2), (0, 0, 0, 0))
for i in range(6):
    im = Image.open(f'art-src/tent-{i * 60}.webp').convert('RGBA').resize((TTW, TTH), Image.LANCZOS)
    sheet.paste(im, ((i % 3) * TTW, (i // 3) * TTH))
sheet.save('src/assets/art/tent-atlas.webp', quality=88, method=6)
print('tent', sheet.size)
