import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

// The card is rendered once by scripts/render-og-card.py (astronaut Sophia on her rocket, from the Three.js flight).
await mkdir('public', { recursive: true });
await sharp('assets/og-card.png')
  .jpeg({ quality: 90, chromaSubsampling: '4:4:4', progressive: true })
  .toFile('public/og-portfolio.jpg');
console.log('Generated public/og-portfolio.jpg — astronaut Sophia card');
