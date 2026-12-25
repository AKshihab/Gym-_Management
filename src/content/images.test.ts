// @vitest-environment node
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { allImages, images } from "./images";

const PUBLIC = path.resolve(__dirname, "../../public");

/** Files the Task 3 seed and defaults point at. */
const DATA_PATHS = [
  ...["sajid", "tahmina", "rezaul", "imtiaz"].map((n) => `/images/trainers/${n}.webp`),
  ...["chest", "back", "shoulder", "biceps", "triceps", "legs", "abs", "cardio"].map((n) => `/images/exercises/${n}.webp`),
  ...Array.from({ length: 12 }, (_, i) => `/images/gallery/g${String(i + 1).padStart(2, "0")}.webp`),
];

function checkFile(src: string) {
  const file = path.join(PUBLIC, src);
  const size = statSync(file).size;
  expect(size, `${src} size`).toBeGreaterThanOrEqual(10 * 1024);
  expect(size, `${src} size`).toBeLessThanOrEqual(450 * 1024);
  const head = readFileSync(file).subarray(0, 12);
  if (src.endsWith(".jpg")) {
    expect(head[0], `${src} JPEG header`).toBe(0xff);
    expect(head[1], `${src} JPEG header`).toBe(0xd8);
  } else {
    expect(head.subarray(0, 4).toString("latin1"), `${src} RIFF`).toBe("RIFF");
    expect(head.subarray(8, 12).toString("latin1"), `${src} WEBP`).toBe("WEBP");
  }
}

describe("site images", () => {
  it.each(allImages().map((img) => [img.src, img] as const))("%s is a real, credited, well-described file", (src, img) => {
    checkFile(src);
    expect(img.alt.length).toBeGreaterThanOrEqual(8);
    expect(img.alt.toLowerCase()).not.toMatch(/^(image|photo) of/);
    expect(img.credit?.name.trim() ?? "").not.toBe("");
    expect(img.credit?.url).toMatch(/^https:\/\//);
    expect(img.width).toBeGreaterThan(0);
    expect(img.height).toBeGreaterThan(0);
  });

  it.each(DATA_PATHS)("%s exists for the seeded data", (src) => checkFile(src));

  it("uses each file once, apart from the fallback", () => {
    const srcs = allImages()
      .filter((img) => img !== images.fallback)
      .map((img) => img.src);
    expect(new Set(srcs).size).toBe(srcs.length);
  });

  it("ships a 1200x630 JPEG for social cards", () => {
    expect(images.og.src.endsWith(".jpg")).toBe(true);
    expect([images.og.width, images.og.height]).toEqual([1200, 630]);
  });
});
