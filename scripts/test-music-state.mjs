// Static playlist shelf contract: the music shelf no longer depends on Last.fm API.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const source = read('../src/components/MusicShelf.astro');
const config = read('../src/config.ts');
const dictionary = JSON.parse(read('../src/data/portfolio-en.json'));

assert.match(source, /aria-labelledby="music-title"/);
assert.match(source, /<Heading id="music-title">Minhas playlists favoritas<\/Heading>/);
assert.match(source, /href=\{SOCIALS\.lastfm\}[^>]*aria-label="Last.fm \(abre em nova aba\)"[^>]*>[\s\S]*?<svg/);
assert.match(config, /lastfm: 'https:\/\/last\.fm\/user\/kauealencar123'/);
assert.doesNotMatch(source, /data-recent-card|music-listening-panel|\/api\/music\/|hydrateMusic|setInterval\(|cover-fx\.js/);
assert.match(source, /playlists\.map\(/);
assert.match(source, /src=\{playlist\.embedUrl\}/);
assert.match(source, /href=\{playlist\.url\}/);
assert.match(source, /loading="lazy"/);
assert.equal(dictionary['Minhas playlists favoritas'], 'My favorite playlists');

console.log('Music shelf: static playlists, accessible Last.fm link and no listening API polling PASS');
