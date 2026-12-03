import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

// The character is an existing public 3D render, not a generated reinterpretation.
const background = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#090e28"/><stop offset=".55" stop-color="#151b42"/><stop offset="1" stop-color="#0b1028"/></linearGradient>
  <radialGradient id="halo"><stop stop-color="#5667ae" stop-opacity=".42"/><stop offset="1" stop-color="#1a214d" stop-opacity="0"/></radialGradient>
  <linearGradient id="prism"><stop stop-color="#f28fa5"/><stop offset=".27" stop-color="#f7d488"/><stop offset=".55" stop-color="#a4dddc"/><stop offset=".78" stop-color="#8db7ed"/><stop offset="1" stop-color="#be9ee8"/></linearGradient>
</defs>
<rect width="1200" height="630" fill="url(#sky)"/><circle cx="945" cy="295" r="320" fill="url(#halo)"/>
<g fill="none" stroke="#d3c18d" stroke-opacity=".22"><ellipse cx="935" cy="320" rx="235" ry="160" transform="rotate(-24 935 320)"/><ellipse cx="935" cy="320" rx="288" ry="202" transform="rotate(22 935 320)"/></g>
<g fill="#e9e6d6" opacity=".65"><circle cx="724" cy="98" r="2"/><circle cx="1030" cy="75" r="2"/><circle cx="1155" cy="204" r="2"/><circle cx="680" cy="474" r="2"/><circle cx="1110" cy="521" r="2"/><circle cx="582" cy="66" r="1.5"/><circle cx="755" cy="559" r="1.5"/></g>
<path d="M64 104 H538" stroke="url(#prism)" stroke-width="3"/><text x="64" y="79" font-family="DejaVu Sans, sans-serif" font-size="20" letter-spacing="2" fill="#e7d5a9">PORTFÓLIO / LABORATÓRIO AUTORAL</text>
<text x="60" y="201" font-family="DejaVu Serif, serif" font-weight="bold" font-size="62" fill="#fff8eb">Kauê Alencar</text>
<text x="64" y="249" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="33" fill="#f4e9d9">Information Architect</text>
<text x="64" y="291" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="33" fill="#f4e9d9">Creative Technologist</text>
<text x="64" y="333" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="33" fill="#f4e9d9">&amp; Scriptwriter</text>
<text x="64" y="385" font-family="DejaVu Sans, sans-serif" font-size="21" fill="#c6d7ea">Technology · Language · Aesthetics</text>
<text x="64" y="477" font-family="DejaVu Sans, sans-serif" font-size="33" fill="#8ed1f5">não ironicamente</text>
<path d="M64 526 H538" stroke="#e3c890" stroke-opacity=".5"/><text x="64" y="568" font-family="DejaVu Sans, sans-serif" font-size="22" fill="#e7c993">indiolibanes.dev</text>
</svg>`);
const sophia = await sharp('public/assets/characters/sophia/lab/r3/sophia-lab-v121-write-384-r3.png')
  .resize(570, 570, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
await mkdir('public', { recursive: true });
await sharp(background).composite([{ input: sophia, left: 640, top: 30 }])
  .jpeg({ quality: 90, chromaSubsampling: '4:4:4', progressive: true })
  .toFile('public/og-portfolio.jpg');
console.log('Generated public/og-portfolio.jpg — cosmic Sophia card');
