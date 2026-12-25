/** Rules for the Home banner video, shared by the dashboard (browser) and the server actions. */
export const MAX_VIDEO_BYTES = 25 * 1024 * 1024;
const VIDEO_TYPES: Record<string, "mp4" | "webm"> = { "video/mp4": "mp4", "video/webm": "webm" };

export function videoUploadError(type: string, size: number): string | null {
  if (!(type in VIDEO_TYPES)) return "Upload an MP4 or WebM video.";
  if (size > MAX_VIDEO_BYTES) return "Videos must be 25 MB or smaller.";
  return null;
}

export function heroVideoPath(type: string, id: string): string {
  return `site/hero-video-${id}.${VIDEO_TYPES[type] ?? "mp4"}`;
}

export function isHeroVideoPath(path: string): boolean {
  return /^site\/hero-video-[0-9a-f-]{36}\.(mp4|webm)$/.test(path);
}
