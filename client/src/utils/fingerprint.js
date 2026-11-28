// Content fingerprint for "Local Play". Two peers who select the same file must
// compute the SAME key, so this algorithm is mirrored byte-for-byte on Android
// (Fingerprint.kt): sha256("wojo-local-v1|" + uint64be(size) + first<=1MB + last<=1MB).
const CHUNK = 1024 * 1024; // 1MB
const PREFIX = 'wojo-local-v1|';

function toHex(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, '0');
  return out;
}

export async function fingerprintFile(file) {
  const size = file.size;
  const headLen = Math.min(size, CHUNK);
  const tailStart = Math.max(0, size - CHUNK);
  const head = new Uint8Array(await file.slice(0, headLen).arrayBuffer());
  const tail = new Uint8Array(await file.slice(tailStart, size).arrayBuffer());

  const prefix = new TextEncoder().encode(PREFIX);
  const sizeBytes = new Uint8Array(8);
  let s = size;
  for (let i = 7; i >= 0; i--) {
    sizeBytes[i] = s & 0xff;
    s = Math.floor(s / 256);
  }

  const buf = new Uint8Array(prefix.length + 8 + head.length + tail.length);
  let offset = 0;
  buf.set(prefix, offset); offset += prefix.length;
  buf.set(sizeBytes, offset); offset += 8;
  buf.set(head, offset); offset += head.length;
  buf.set(tail, offset);

  const digest = await crypto.subtle.digest('SHA-256', buf);
  return toHex(new Uint8Array(digest));
}
