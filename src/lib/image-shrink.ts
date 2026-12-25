/** Long edge and JPEG quality for photos shrunk in the browser before upload. */
export const SHRINK_MAX_EDGE = 2400;
const QUALITY = 0.85;

/** Scales width × height so the long edge fits `max`, keeping the shape. Never enlarges, never returns 0. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/**
 * Re-encodes a big phone photo as a smaller JPEG in the browser. On any failure (a format the
 * browser cannot draw, no canvas) it returns the original file, so the usual size message still shows.
 */
export async function shrinkPhoto(file: File, max = SHRINK_MAX_EDGE, quality = QUALITY): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const size = fitWithin(bitmap.width, bitmap.height, max);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.drawImage(bitmap, 0, 0, size.width, size.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.[^.]*$/, "") + ".jpg", { type: "image/jpeg", lastModified: Date.now() });
  } catch {
    return file;
  }
}
