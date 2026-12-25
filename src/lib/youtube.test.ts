// @vitest-environment node
import { describe, expect, it } from "vitest";
import { youtubeEmbed, youtubeId, youtubeThumb } from "./youtube";

const ID = "dQw4w9WgXcQ";

describe("youtubeId", () => {
  it.each([
    `https://youtu.be/${ID}?si=abc`,
    `https://www.youtube.com/watch?v=${ID}&t=30s`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://youtube.com/shorts/${ID}?feature=share`,
    `https://www.youtube.com/embed/${ID}`,
    `  youtu.be/${ID} `,
  ])("finds the id in %s", (url) => expect(youtubeId(url)).toBe(ID));

  it.each([
    "https://vimeo.com/123",
    `https://evil.com/watch?v=${ID}`,
    `https://youtube.com.evil.com/watch?v=${ID}`,
    "https://www.youtube.com/watch?v=short",
    "not a url",
    "",
  ])("refuses %s", (url) => expect(youtubeId(url)).toBeNull());
});

it("builds the thumbnail and the privacy-friendly player address", () => {
  expect(youtubeThumb(ID)).toBe(`https://i.ytimg.com/vi/${ID}/hqdefault.jpg`);
  expect(youtubeEmbed(ID)).toBe(`https://www.youtube-nocookie.com/embed/${ID}?autoplay=1&rel=0`);
});
