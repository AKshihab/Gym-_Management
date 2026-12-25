import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HERO_VIDEO_QUERY, HeroVideo } from "./hero-video";

const original = window.matchMedia;
function stubMatchMedia(matches: boolean) {
  const spy = vi.fn(() => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  window.matchMedia = spy as unknown as typeof window.matchMedia;
  return spy;
}
afterEach(() => {
  window.matchMedia = original;
});

describe("HeroVideo", () => {
  it("plays the video on wide screens that allow motion", () => {
    stubMatchMedia(true);
    const { container } = render(<HeroVideo src="https://x/v.mp4" />);
    const video = container.querySelector("video")!;
    expect(video).toHaveAttribute("src", "https://x/v.mp4");
    expect(video.muted).toBe(true);
    expect(video).toHaveAttribute("loop");
    expect(video).toHaveAttribute("playsinline");
  });

  it("renders no video on phones or with reduced motion", () => {
    stubMatchMedia(false);
    const { container } = render(<HeroVideo src="https://x/v.mp4" />);
    expect(container.querySelector("video")).toBeNull();
  });

  it("asks the browser with the agreed query", () => {
    const spy = stubMatchMedia(false);
    render(<HeroVideo src="https://x/v.mp4" />);
    expect(spy).toHaveBeenCalledWith(HERO_VIDEO_QUERY);
  });
});
