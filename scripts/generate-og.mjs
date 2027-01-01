import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

// The character is an existing public render, not a generated reinterpretation.
const background = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#0d0a20"/><stop offset=".55" stop-color="#1a1540"/><stop offset="1" stop-color="#120e28"/></linearGradient>
  <radialGradient id="halo"><stop stop-color="#7a66d6" stop-opacity=".45"/><stop offset="1" stop-color="#1a1540" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1200" height="630" fill="url(#sky)"/><circle cx="890" cy="310" r="340" fill="url(#halo)"/>
<g fill="none" stroke="#d3c18d" stroke-opacity=".24"><ellipse cx="890" cy="320" rx="250" ry="165" transform="rotate(-24 890 320)"/><ellipse cx="890" cy="320" rx="300" ry="205" transform="rotate(22 890 320)"/></g>
<g fill="#e9e6d6" opacity=".65"><circle cx="640" cy="98" r="2"/><circle cx="1090" cy="75" r="2"/><circle cx="1155" cy="204" r="2"/><circle cx="628" cy="474" r="2"/><circle cx="1124" cy="541" r="2"/><circle cx="582" cy="66" r="1.5"/><circle cx="690" cy="569" r="1.5"/></g>
</svg>`);
const sophia = await sharp('public/images/sophia/lab-single-tail.webp').resize(590, 590).png().toBuffer();
await mkdir('public', { recursive: true });
await sharp(background)
  .composite([{ input: sophia, left: 590, top: 24 }, { input: 'assets/og-type.png', left: 0, top: 0 }])
  .jpeg({ quality: 90, chromaSubsampling: '4:4:4', progressive: true })
  .toFile('public/og-portfolio.jpg');
console.log('Generated public/og-portfolio.jpg — cosmic Sophia card');
