export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const TOO_LARGE = "Photos must be 5 MB or smaller.";

/** Size check the browser can run before uploading, so an oversize photo never reaches the server. */
export function photoSizeError(file: File | null | undefined): string | null {
  return file && file.size > MAX_PHOTO_BYTES ? TOO_LARGE : null;
}

type UploadCheck = { ok: true; ext: "jpg" | "png" | "webp"; contentType: string } | { ok: false; error: string };

/** Trusts the file's bytes, not its name or the browser's claimed type. */
export async function validateImageUpload(file: File): Promise<UploadCheck> {
  if (!file || file.size === 0) return { ok: false, error: "Choose a photo to upload." };
  if (file.size > MAX_PHOTO_BYTES) return { ok: false, error: TOO_LARGE };

  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const at = (i: number, bytes: number[]) => bytes.every((b, j) => head[i + j] === b);

  if (at(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { ok: true, ext: "png", contentType: "image/png" };
  if (at(0, [0xff, 0xd8, 0xff])) return { ok: true, ext: "jpg", contentType: "image/jpeg" };
  if (at(0, [0x52, 0x49, 0x46, 0x46]) && at(8, [0x57, 0x45, 0x42, 0x50])) return { ok: true, ext: "webp", contentType: "image/webp" };
  return { ok: false, error: "Upload a JPG, PNG or WebP image." };
}
