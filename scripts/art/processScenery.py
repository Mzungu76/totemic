#!/usr/bin/env python3
"""Taglia i fogli e le strisce del paesaggio (sfondo magenta #FF00FF) in WebP trasparenti.
Uso: python3 scripts/art/processScenery.py <cartella con i PNG originali>
File attesi: props-sheet.png (4x4), pines-sheet.png (3x2), clouds-sheet.png (3x2),
             forest-strip.png, mountains-strip.png. Scrive in src/assets/art/scenery/."""
import json
import os
import sys
import numpy as np
from PIL import Image

src = sys.argv[1]
out = 'src/assets/art/scenery'
os.makedirs(out, exist_ok=True)


def key_magenta(im):
    """Toglie lo sfondo magenta con alfa morbido e ripulisce l'alone sui bordi."""
    a = np.array(im.convert('RGB')).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.minimum(r, b) - g  # quanto è "magenta" il pixel (0 = nessuno, 255 = puro)
    alpha = np.clip(1 - (m - 10) / (215 - 10), 0, 1)
    t = 1 - alpha
    mag = np.array([255.0, 0.0, 255.0])
    with np.errstate(divide='ignore', invalid='ignore'):
        clean = (a - t[..., None] * mag) / np.maximum(alpha[..., None], 1e-3)
    clean = np.clip(clean, 0, 255)
    clean[alpha < 0.02] = 0
    return Image.fromarray(np.dstack([clean, alpha * 255]).astype('uint8'), 'RGBA')


def trim(im, pad=3):
    al = np.array(im)[..., 3]
    ys, xs = np.where(al > 12)
    box = (max(xs.min() - pad, 0), max(ys.min() - pad, 0), min(xs.max() + pad + 1, im.width), min(ys.max() + pad + 1, im.height))
    return im.crop(box)


SIZES = {}


def save(im, name, maxw=None):
    if maxw and im.width > maxw:
        im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    im.save(f'{out}/{name}.webp', quality=86, method=6)
    SIZES[name] = [im.width, im.height]
    print(name, im.size)


def grid(file, cols, rows, names, maxw):
    im = key_magenta(Image.open(f'{src}/{file}'))
    w, h = im.width / cols, im.height / rows
    for i, n in enumerate(names):
        c, r = i % cols, i // cols
        save(trim(im.crop((int(c * w), int(r * h), int((c + 1) * w), int((r + 1) * h)))), n, maxw)


grid('props-sheet.png', 4, 4, [f'{k}-{i}' for k in ('bush', 'rock', 'grass', 'flower') for i in range(4)], 150)
grid('pines-sheet.png', 3, 2, [f'pine-{i}' for i in range(6)], 260)
grid('clouds-sheet.png', 3, 2, [f'cloud-{i}' for i in range(6)], 220)
for f, n in (('forest-strip.png', 'forest'), ('mountains-strip.png', 'mountains')):
    im = key_magenta(Image.open(f'{src}/{f}'))
    al = np.array(im)[..., 3]
    ys = np.where((al > 12).any(axis=1))[0]
    im = im.crop((0, max(ys.min() - 2, 0), im.width, ys.max() + 1))  # solo l'altezza utile, tutta la larghezza
    if im.width > 1200:
        im = im.resize((1200, round(im.height * 1200 / im.width)), Image.LANCZOS)
    # I bordi dei fogli generati non combaciano: si specchia la striscia, così la ripetizione è senza giunzioni.
    pair = Image.new('RGBA', (im.width * 2, im.height))
    pair.paste(im, (0, 0))
    pair.paste(im.transpose(Image.FLIP_LEFT_RIGHT), (im.width, 0))
    save(pair, n)
# Varianti «lontane» già scurite: niente filtri CSS a ogni fotogramma (sui telefoni sono molto lenti).
from PIL import ImageEnhance


def darker(name, new, bright, sat, tint=None, maxw=None):
    im = Image.open(f'{out}/{name}.webp').convert('RGBA')
    if maxw and im.width > maxw:
        im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    a = im.getchannel('A')
    rgb = ImageEnhance.Color(im.convert('RGB')).enhance(sat)
    rgb = ImageEnhance.Brightness(rgb).enhance(bright)
    if tint:
        rgb = Image.blend(rgb, Image.new('RGB', rgb.size, tint), 0.12)
    rgb.putalpha(a)
    save(rgb, new)


for i in range(6):
    darker(f'pine-{i}', f'pine-{i}-far', 0.8, 0.9, maxw=150)
darker('mountains', 'mountains-far', 0.86, 0.85, maxw=1800)
darker('forest', 'forest-far', 0.62, 0.75, (40, 70, 90), maxw=1600)
with open(f'{out}/index.json', 'w') as fh:
    json.dump(SIZES, fh, indent=1)
