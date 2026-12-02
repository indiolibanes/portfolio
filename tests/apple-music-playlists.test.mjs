import test from 'node:test';
import assert from 'node:assert/strict';
import { appleMusicPlaylistEmbed } from '../src/apple-music-playlists.mjs';

test('converts public playlist share URLs to the official embedded player', () => {
  assert.equal(appleMusicPlaylistEmbed('https://music.apple.com/br/playlist/my-mix/pl.u-abc123?l=pt-BR'), 'https://embed.music.apple.com/br/playlist/my-mix/pl.u-abc123');
  assert.equal(appleMusicPlaylistEmbed('https://music.apple.com/playlist/pl.123'), 'https://embed.music.apple.com/playlist/pl.123');
});

test('rejects unrelated, malformed or unsafe URLs', () => {
  for (const url of ['https://music.apple.com.evil.test/br/playlist/x/pl.123', 'http://music.apple.com/br/playlist/x/pl.123', 'https://user@music.apple.com/br/playlist/x/pl.123', 'https://music.apple.com/br/album/title/123', 'javascript:alert(1)', '']) {
    assert.equal(appleMusicPlaylistEmbed(url), null);
  }
});
