#!/usr/bin/env python3
"""Render the share card and the raster icons from the built site.

    npm run build && python3 scripts/render-og-card.py

Sophia is the Studio's own Three.js scene, captured on its stage, and the type
uses the Studio's fonts and colours. Writes assets/og-card.png, which the build
only converts, so it needs no browser, GPU or installed fonts.
"""
import base64, functools, io, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent

def uri(data, mime):
    return f'data:{mime};base64,' + base64.b64encode(data).decode()

def file(path, mime):
    return uri((ROOT / path).read_bytes(), mime)

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT / 'dist')))
threading.Thread(target=server.serve_forever, daemon=True).start()

with sync_playwright() as p:
    browser = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    studio = browser.new_page(viewport={'width': 1280, 'height': 900}, device_scale_factor=2, color_scheme='light')
    studio.goto(f'http://127.0.0.1:{server.server_port}/studio/')
    studio.wait_for_selector('[data-studio-fox][data-ready]', timeout=90000)
    # Only the stage: no page around the arch, so its corners stay transparent.
    studio.add_style_tag(content='*{background-color:transparent}.observatory .art{background-color:#180810;box-shadow:none}html,body{background:none!important}')
    stage = studio.locator('[data-studio-fox] .art').screenshot(omit_background=True)
    studio.close()

    card = f'''<style>
@font-face {{ font-family: Display; src: url("{file('assets/fonts/itc-benguiat-bold.woff2', 'font/woff2')}"); }}
@font-face {{ font-family: Reading; src: url("{file('public/rhea/fonts/atkinson-regular.woff', 'font/woff')}"); }}
@font-face {{ font-family: Reading; font-weight: 700; src: url("{file('public/rhea/fonts/atkinson-bold.woff', 'font/woff')}"); }}
body {{ margin: 0; width: 1200px; height: 630px; position: relative; background: #fbf6eb; color: #281d28; font-family: Reading; }}
div, img {{ position: absolute; white-space: nowrap; }}
.logo {{ left: 62px; top: 52px; border-radius: 50%; box-shadow: 0 0 0 4px #fbf6eb, 0 0 0 5px #b88646; }}
.eyebrow {{ left: 160px; top: 72px; font: 700 22px/1.4 Reading; color: #92223e; }}
.name {{ left: 60px; top: 158px; font: 81px/1.15 Display; background: linear-gradient(115deg, #8b2187, #9c1750 35%, #2b4c96 75%, #1565a5);
  -webkit-background-clip: text; background-clip: text; color: transparent; }}
.roles {{ left: 64px; top: 290px; font: 38px/1.34 Display; }}
.tagline {{ left: 64px; top: 466px; font: 24px/1.4 Reading; color: #51434b; }}
.rule {{ left: 64px; top: 530px; width: 560px; height: 1px; background: #d7c7b4; }}
.domain {{ left: 64px; top: 550px; font: 700 24px/1.4 Reading; color: #92223e; }}
.stage {{ left: 666px; top: 45px; width: 496px; height: 540px; overflow: hidden; background: #180810;
  border-radius: 248px 248px 20px 20px; box-shadow: 0 0 0 6px #fbf6eb, 0 0 0 8px #b88646, 0 20px 44px #3b080e38; }}
.stage img {{ left: 50%; top: 0; height: 100%; transform: translateX(-50%); }}
</style>
<img class="logo" src="{file('public/brand/logo-still.svg', 'image/svg+xml')}" width="74" height="74">
<div class="eyebrow">PORTFÓLIO / LABORATÓRIO AUTORAL</div>
<div class="name">Kauê Alencar</div>
<div class="roles">Creative Technologist<br>Scriptwriter<br>&amp; Information Architect</div>
<div class="tagline">Technology · Language · Aesthetics</div>
<div class="rule"></div>
<div class="domain">indiolibanes.dev</div>
<div class="stage"><img src="{uri(stage, 'image/png')}"></div>'''

    page = browser.new_page(viewport={'width': 1200, 'height': 630})
    page.set_content(card)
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
server.shutdown()
