#!/usr/bin/env python3
"""Render the type and logo layer of the share card with the site's own fonts.

    python3 scripts/render-og-type.py

Writes assets/og-type.png (1200x630, transparent). The build only composites it,
so it does not need a browser or installed fonts. Also writes the raster icons.
"""
import base64, io
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent

def uri(path, mime):
    return f'data:{mime};base64,' + base64.b64encode((ROOT / path).read_bytes()).decode()

CARD = f'''<style>
@font-face {{ font-family: Benguiat; src: url("{uri('assets/fonts/itc-benguiat-bold.woff2', 'font/woff2')}"); }}
@font-face {{ font-family: Bookman; src: url("{uri('assets/fonts/Bookman Bold.woff2', 'font/woff2')}"); }}
@font-face {{ font-family: Atkinson; src: url("{uri('public/rhea/fonts/atkinson-regular.woff', 'font/woff')}"); }}
body {{ margin: 0; width: 1200px; height: 630px; position: relative; color: #fff8eb; }}
div {{ position: absolute; left: 64px; white-space: nowrap; }}
img {{ position: absolute; left: 60px; top: 46px; border-radius: 20px; }}
.eyebrow {{ left: 166px; top: 74px; font: 22px/1 Atkinson; letter-spacing: 3px; color: #e7d5a9; }}
.name {{ top: 164px; font: 82px/1.1 Benguiat; }}
.roles {{ top: 280px; font: 36px/1.38 Bookman; color: #f4e9d9; }}
.tagline {{ top: 456px; font: 24px/1 Atkinson; color: #c6d7ea; }}
.rule {{ top: 524px; width: 474px; height: 3px; background: linear-gradient(90deg,#f28fa5,#f7d488,#a4dddc,#8db7ed,#be9ee8); }}
.domain {{ top: 550px; font: 24px/1 Atkinson; color: #e7c993; }}
</style>
<img src="{uri('public/brand/logo-still.svg', 'image/svg+xml')}" width="84" height="84">
<div class="eyebrow">PORTFÓLIO / LABORATÓRIO AUTORAL</div>
<div class="name">Kauê Alencar</div>
<div class="roles">Creative Technologist<br>Scriptwriter<br>&amp; Information Architect</div>
<div class="tagline">Technology · Language · Aesthetics</div>
<div class="rule"></div>
<div class="domain">indiolibanes.dev</div>'''

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 1200, 'height': 630})
    page.set_content(CARD)
    page.evaluate('document.fonts.ready')
    page.screenshot(path=str(ROOT / 'assets/og-type.png'), omit_background=True)

    def icon(svg, size, pad=''):
        page.set_viewport_size({'width': size, 'height': size})
        page.set_content(f'<body style="margin:0{pad}"><img src="{uri(svg, "image/svg+xml")}" width="{size}" height="{size}" style="display:block">')
        page.wait_for_function('document.images[0].complete')
        return Image.open(io.BytesIO(page.screenshot(omit_background=True))).convert('RGBA')

    # iOS rounds the corners itself, so the touch icon is a full opaque square.
    icon('public/brand/logo-still.svg', 180, ';background:#120e28').convert('RGB').save(ROOT / 'public/apple-touch-icon.png', optimize=True)
    icon('public/favicon.svg', 48).save(ROOT / 'public/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
    browser.close()
