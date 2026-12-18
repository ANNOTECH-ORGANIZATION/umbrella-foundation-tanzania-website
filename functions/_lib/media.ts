/**
 * Photos uploaded in the admin, stored in the R2 bucket bound as MEDIA and served at /media/.
 * The browser shrinks each photo before upload (admin.js: at most 1200 px wide, WebP, plus an
 * 800 px copy); without JavaScript the original is kept, up to 8 MB.
 */
export interface MediaEnv {
  MEDIA: R2Bucket;
}

export const MAX_BYTES = 8 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Width and height from the file header, or null if it is not a JPEG, PNG or WebP. */
export function imageInfo(b: Uint8Array): { type: string; width: number; height: number } | null {
  const u16 = (i: number) => (b[i]! << 8) | b[i + 1]!;
  const le16 = (i: number) => b[i]! | (b[i + 1]! << 8);
  const le24 = (i: number) => b[i]! | (b[i + 1]! << 8) | (b[i + 2]! << 16);
  // PNG
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47)
    return { type: "image/png", width: (u16(16) << 16) | u16(18), height: (u16(20) << 16) | u16(22) };
  // WebP
  if (String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") {
    const chunk = String.fromCharCode(...b.slice(12, 16));
    if (chunk === "VP8X") return { type: "image/webp", width: le24(24) + 1, height: le24(27) + 1 };
    if (chunk === "VP8 ") return { type: "image/webp", width: le16(26) & 0x3fff, height: le16(28) & 0x3fff };
    if (chunk === "VP8L") {
      const bits = b[21]! | (b[22]! << 8) | (b[23]! << 16) | (b[24]! << 24);
      return { type: "image/webp", width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
    return null;
  }
  // JPEG: walk the segments to the frame header
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return null;
      const marker = b[i + 1]!;
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
        return { type: "image/jpeg", height: u16(i + 5), width: u16(i + 7) };
      i += 2 + u16(i + 2);
    }
  }
  return null;
}

/** Stores a photo (and its small copy, if the browser made one). Returns the key, or an error. */
export async function storeImage(
  env: MediaEnv,
  file: File,
  small: File | null,
): Promise<{ key: string; width: number; height: number; bytes: number } | { error: string }> {
  if (file.size > MAX_BYTES) return { error: "The photo is larger than 8 MB." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const info = imageInfo(bytes);
  if (!info || !TYPES[info.type]) return { error: "Only JPEG, PNG or WebP photos can be uploaded." };
  const base = `img/${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}`;
  const key = `${base}.${TYPES[info.type]}`;
  const meta = {
    httpMetadata: { contentType: info.type, cacheControl: "public, max-age=31536000, immutable" },
  };
  await env.MEDIA.put(key, bytes, meta);
  if (small && small.size > 0 && small.size < file.size) {
    const sb = new Uint8Array(await small.arrayBuffer());
    const si = imageInfo(sb);
    if (si && si.type === info.type) await env.MEDIA.put(`${base}-800.${TYPES[info.type]}`, sb, meta);
  }
  return { key, width: info.width, height: info.height, bytes: file.size };
}
