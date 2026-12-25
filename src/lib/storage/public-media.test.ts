import { beforeEach, describe, expect, it, vi } from "vitest";

const remove = vi.fn(async () => ({ data: [], error: null }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({ storage: { from: () => ({ remove }) } })),
}));
vi.mock("@/lib/env", () => ({ supabaseUrl: () => "https://proj.supabase.co" }));

import { removePublicImage } from "./public-media";

const ours = (path: string) => `https://proj.supabase.co/storage/v1/object/public/public-media/${path}`;

beforeEach(() => remove.mockClear());

describe("removePublicImage", () => {
  it("removes our own upload in the folder it was given", async () => {
    await removePublicImage(ours("gallery/abc-123.jpg"), "gallery");
    expect(remove).toHaveBeenCalledWith(["gallery/abc-123.jpg"]);
  });

  it("leaves a file in another folder alone (a plan photo URL pointing at the Home banner)", async () => {
    await removePublicImage(ours("site/hero-1.jpg"), "programs");
    expect(remove).not.toHaveBeenCalled();
  });

  it("leaves a look-alike URL on another host alone", async () => {
    await removePublicImage("https://evil.example/storage/v1/object/public/public-media/gallery/abc.jpg", "gallery");
    expect(remove).not.toHaveBeenCalled();
  });

  it("leaves a path that climbs out of the folder alone", async () => {
    await removePublicImage(ours("gallery/%2E%2E%2Fsite%2Fhero-1.jpg"), "gallery");
    expect(remove).not.toHaveBeenCalled();
  });

  it("ignores bundled photos and empty values", async () => {
    await removePublicImage("/images/hero-dumbbells.webp", "site");
    await removePublicImage(null, "site");
    await removePublicImage("not a url", "site");
    expect(remove).not.toHaveBeenCalled();
  });
});
