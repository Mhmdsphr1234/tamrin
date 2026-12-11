#!/usr/bin/env python3
"""Android splash images (pre-Android-12 fallback): dark background with the app icon centred.
Run from the repo root after scripts/icons.mjs: python3 scripts/splash.py (needs Pillow). Outputs are committed."""
from PIL import Image

ICON = Image.open('public/pwa-512.png').convert('RGBA')
RES = 'android/app/src/main/res'
BG = (11, 17, 20, 255)  # #0b1114
sizes = {'mdpi': (320, 480), 'hdpi': (480, 800), 'xhdpi': (720, 1280), 'xxhdpi': (960, 1600), 'xxxhdpi': (1280, 1920)}


def splash(w, h, path):
    im = Image.new('RGBA', (w, h), BG)
    s = min(w, h) // 3
    ic = ICON.resize((s, s), Image.LANCZOS)
    im.alpha_composite(ic, ((w - s) // 2, (h - s) // 2))
    im.convert('RGB').save(path)


for d, (w, h) in sizes.items():
    splash(w, h, f'{RES}/drawable-port-{d}/splash.png')
    splash(h, w, f'{RES}/drawable-land-{d}/splash.png')
splash(480, 320, f'{RES}/drawable/splash.png')
print('splash written')
