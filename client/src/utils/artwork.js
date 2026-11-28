// Album artwork for a song, as a CSS background-image value, or null if none.
// YouTube videos expose a thumbnail; other sources (uploads, Drive, local)
// currently have no artwork, so the caller falls back to the palette's default
// wallpaper. Used to drive the Aero now-playing backdrop (see Room.jsx).
export function songArtwork(song) {
  if (!song) return null;
  if (song.videoId) {
    return `url("https://i.ytimg.com/vi/${song.videoId}/hqdefault.jpg")`;
  }
  return null;
}
