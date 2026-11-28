// Album artwork for a song. `songArtworkUrl` returns a raw image URL (used for
// the <img> in the player and for the Aero wallpaper crossfade); `songArtwork`
// returns the same thing as a CSS background-image value for convenience.
// Non-YouTube sources (uploads, Drive, local) currently have no artwork, so the
// caller falls back to the theme's default wallpaper.
export function songArtworkUrl(song) {
  if (!song) return null;
  if (song.videoId) {
    return `https://i.ytimg.com/vi/${song.videoId}/hqdefault.jpg`;
  }
  if (typeof song.thumbnail === 'string' && song.thumbnail) {
    return song.thumbnail;
  }
  return null;
}

export function songArtwork(song) {
  const url = songArtworkUrl(song);
  return url ? `url("${url}")` : null;
}
