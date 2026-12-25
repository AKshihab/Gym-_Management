import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HERO_VIDEO_QUERY, HeroVideo } from "./hero-video";

const original = window.matchMedia;
function stubMatchMedia(matches: boolean) {
  const spy = vi.fn(() => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  window.matchMedia = spy as unknown as typeof window.matchMedia;
  return spy;
}
/** Answers media queries the way a browser on the given screen would. */
function stubScreen(screen: { width: number; height: number; reducedMotion?: boolean }) {
  window.matchMedia = ((query: string) => {
    const matches = query.split(/\s+and\s+/).every((part) => {
      const m = part.match(/^\((min-width|min-height|prefers-reduced-motion):\s*([\w-]+?)(?:px)?\)$/);
      if (!m) throw new Error(`stub can't read ${part}`);
      const [, feature, value] = m;
      if (feature === "min-width") return screen.width >= Number(value);
      if (feature === "min-height") return screen.height >= Number(value);
      return value === (screen.reducedMotion ? "reduce" : "no-preference");
    });
    return { matches, addEventListener: vi.fn(), removeEventListener: vi.fn() };
  }) as unknown as typeof window.matchMedia;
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

  it("keeps the video off a phone held sideways (wide but short)", () => {
    stubScreen({ width: 844, height: 390 });
    const { container } = render(<HeroVideo src="https://x/v.mp4" />);
    expect(container.querySelector("video")).toBeNull();
  });

  it("still plays on a small laptop and on a tablet", () => {
    stubScreen({ width: 1366, height: 620 });
    expect(render(<HeroVideo src="https://x/v.mp4" />).container.querySelector("video")).not.toBeNull();
    stubScreen({ width: 768, height: 1024 });
    expect(render(<HeroVideo src="https://x/v.mp4" />).container.querySelector("video")).not.toBeNull();
  });
});
