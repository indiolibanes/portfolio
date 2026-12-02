/** Accept only shareable Apple Music playlist URLs; never embed arbitrary hosts. */
export function appleMusicPlaylistEmbed(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.hostname !== 'music.apple.com' || url.port || url.username || url.password) return null;
    if (!/^\/(?:[a-z]{2}\/)?playlist\/(?:[^/]+\/)?pl\.[a-zA-Z0-9._-]+\/?$/.test(url.pathname)) return null;
    url.hostname = 'embed.music.apple.com';
    url.hash = '';
    url.search = '';
    return url.toString();
  } catch {
    return null;
  }
}
