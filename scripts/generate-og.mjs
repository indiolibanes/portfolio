import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

// The card is rendered once by scripts/render-og-card.py (Studio fonts, colours and Three.js Sophia).
await mkdir('public', { recursive: true });
await sharp('assets/og-card.png')
  .jpeg({ quality: 90, chromaSubsampling: '4:4:4', progressive: true })
  .toFile('public/og-portfolio.jpg');
console.log('Generated public/og-portfolio.jpg — Studio card with Sophia');
