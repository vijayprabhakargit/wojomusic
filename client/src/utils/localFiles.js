// In-memory store of the local files this client has selected for "Local Play",
// keyed by their fingerprint. Object URLs are cached so the <audio> element
// keeps a stable `src` (otherwise it would reload on every render).
const files = new Map();
const urls = new Map();

export function setLocalFile(mediaKey, file) {
  if (!mediaKey) return;
  const prev = urls.get(mediaKey);
  if (prev) {
    URL.revokeObjectURL(prev);
    urls.delete(mediaKey);
  }
  files.set(mediaKey, file);
}

export function hasLocalFile(mediaKey) {
  return Boolean(mediaKey && files.has(mediaKey));
}

export function getLocalObjectUrl(mediaKey) {
  if (!mediaKey) return null;
  const cached = urls.get(mediaKey);
  if (cached) return cached;
  const file = files.get(mediaKey);
  if (!file) return null;
  const url = URL.createObjectURL(file);
  urls.set(mediaKey, url);
  return url;
}
