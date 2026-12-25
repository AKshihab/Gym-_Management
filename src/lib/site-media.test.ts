// @vitest-environment node
import { describe, expect, it } from "vitest";
import { heroVideoPath, isHeroVideoPath, videoUploadError } from "./site-media";

describe("banner video rules", () => {
  it("accepts MP4 and WebM up to 25 MB", () => {
    expect(videoUploadError("video/mp4", 25 * 1024 * 1024)).toBeNull();
    expect(videoUploadError("video/webm", 1)).toBeNull();
    expect(videoUploadError("video/quicktime", 1)).toBe("Upload an MP4 or WebM video.");
    expect(videoUploadError("video/mp4", 25 * 1024 * 1024 + 1)).toBe("Videos must be 25 MB or smaller.");
  });

  it("builds and recognises only banner video paths", () => {
    const id = "0b8f9c4e-1d2a-4c3b-9e8f-7a6b5c4d3e2f";
    expect(heroVideoPath("video/webm", id)).toBe(`site/hero-video-${id}.webm`);
    expect(isHeroVideoPath(heroVideoPath("video/mp4", id))).toBe(true);
    expect(isHeroVideoPath(`gallery/${id}.mp4`)).toBe(false);
    expect(isHeroVideoPath(`site/hero-video-${id}.mp4/../x`)).toBe(false);
  });
});
