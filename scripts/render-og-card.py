#!/usr/bin/env python3
"""Render the share card and the raster icons.

    python3 scripts/render-og-card.py

The scene is the Studio's Three.js flight (Sophia as an astronaut on her rocket),
from its own cover render. Writes assets/og-card.png, which the build only
converts, so it needs no browser or installed fonts.
"""
import base64, io
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent

def file(path, mime):
    return f'data:{mime};base64,' + base64.b64encode((ROOT / path).read_bytes()).decode()

CARD = f'''<style>
@font-face {{ font-family: Display; src: url("{file('assets/fonts/itc-benguiat-bold.woff2', 'font/woff2')}"); }}
@font-face {{ font-family: Reading; src: url("{file('public/rhea/fonts/atkinson-regular.woff', 'font/woff')}"); }}
@font-face {{ font-family: Reading; font-weight: 700; src: url("{file('public/rhea/fonts/atkinson-bold.woff', 'font/woff')}"); }}
body {{ margin: 0; width: 1200px; height: 630px; overflow: hidden; position: relative; background: #070a17; color: #fff3dc; font-family: Reading; }}
div, img {{ position: absolute; white-space: nowrap; }}
.sky {{ left: 258px; top: -4px; width: 960px; height: 640px;
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 26%, #000 97%, transparent); }}
.veil {{ inset: 0; background: linear-gradient(90deg, #070a17f2 22%, #070a17a8 40%, #070a1700 52%); }}
.logo {{ left: 62px; top: 52px; border-radius: 50%; box-shadow: 0 0 0 1px #f2c14e; }}
.eyebrow {{ left: 154px; top: 72px; font: 700 18px/1.5 Reading; letter-spacing: 1px; color: #f2c14e; }}
.name {{ left: 60px; top: 172px; font: 72px/1.15 Display; }}
.roles {{ left: 64px; top: 288px; font: 31px/1.45 Display; color: #f3d9e4; }}
.tagline {{ left: 64px; top: 456px; font: 23px/1.4 Reading; color: #b9cdf2; }}
.domain {{ left: 64px; top: 548px; font: 700 24px/1.4 Reading; color: #f2c14e; }}
</style>
<img class="sky" src="{file('public/passage/astronaut-cover-v5.webp', 'image/webp')}">
<div class="veil"></div>
<img class="logo" src="{file('public/brand/logo-still.svg', 'image/svg+xml')}" width="70" height="70">
<div class="eyebrow">PORTFÓLIO / LABORATÓRIO AUTORAL</div>
<div class="name">Kauê Alencar</div>
<div class="roles">Creative Technologist<br>Scriptwriter<br>&amp; Information Architect</div>
<div class="tagline">Technology · Language · Aesthetics</div>
<div class="domain">indiolibanes.dev</div>'''

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 1200, 'height': 630})
    page.set_content(CARD)
    page.evaluate('Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode())])')
    page.screenshot(path=str(ROOT / 'assets/og-card.png'))

    def icon(path, size, pad=''):
        page.set_viewport_size({'width': size, 'height': size})
        page.set_content(f'<body style="margin:0{pad}"><img src="{file(path, "image/svg+xml")}" width="{size}" height="{size}" style="display:block">')
        page.evaluate('document.images[0].decode()')
        return Image.open(io.BytesIO(page.screenshot(omit_background=True))).convert('RGBA')

    # iOS rounds the corners itself, so the touch icon is a full opaque square.
    icon('public/brand/logo-still.svg', 180, ';background:#120e28').convert('RGB').save(ROOT / 'public/apple-touch-icon.png', optimize=True)
    icon('public/favicon.svg', 48).save(ROOT / 'public/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
    browser.close()
