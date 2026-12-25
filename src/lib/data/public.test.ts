import { afterEach, describe, expect, it, vi } from "vitest";

const cache = vi.hoisted(() => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock("next/cache", () => cache);
const result = vi.hoisted(() => ({ current: { data: null as unknown, error: null as null | { message: string } } }));
vi.mock("@/lib/supabase/public", () => ({
  createPublicClient: () => ({ from: () => ({ select: async () => result.current }) }),
}));

import { getSiteImages } from "./public";

afterEach(() => {
  cache.cacheLife.mockClear();
  vi.restoreAllMocks();
});

describe("getSiteImages", () => {
  it("keeps the bundled-photo fallback only for minutes when the photo table can't be read", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    result.current = { data: null, error: { message: "connection reset" } };
    const images = await getSiteImages();
    expect(images.hero.src).toBeTruthy();
    expect(cache.cacheLife).toHaveBeenCalledWith("minutes");
    expect(cache.cacheLife).not.toHaveBeenCalledWith("hours");
  });

  it("keeps the admin's photos for hours once they load", async () => {
    result.current = { data: [], error: null };
    await getSiteImages();
    expect(cache.cacheLife).toHaveBeenCalledWith("hours");
    expect(cache.cacheLife).not.toHaveBeenCalledWith("minutes");
  });
});
