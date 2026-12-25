import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { anonClient, DEMO, serviceClient, signedIn } from "./helpers";

let admin: SupabaseClient;
let trainer: SupabaseClient;
let member: SupabaseClient;
const tag = String(Date.now()).slice(-6);
const slot = `test_${tag}`;
const files = [`site/test-${tag}.mp4`, `site/m-${tag}.mp4`];

beforeAll(async () => {
  [admin, trainer, member] = await Promise.all([
    signedIn(DEMO.admin.email, DEMO.admin.password),
    signedIn(DEMO.trainer.email, DEMO.trainer.password),
    signedIn(DEMO.member.email, DEMO.member.password),
  ]);
});

afterAll(async () => {
  const service = serviceClient();
  await service.from("site_media").delete().eq("slot", slot);
  await service.storage.from("public-media").remove(files);
});

describe("site_media", () => {
  it("anyone can read the photo spots", async () => {
    const { error } = await anonClient().from("site_media").select("slot");
    expect(error).toBeNull();
  });

  it("a trainer cannot change a spot; an admin can", async () => {
    const row = { slot, image_url: "https://example.com/a.jpg" };
    expect((await trainer.from("site_media").upsert(row)).error).not.toBeNull();
    expect((await admin.from("site_media").upsert(row)).error).toBeNull();
  });

  it("rejects a badly formed spot name", async () => {
    expect((await admin.from("site_media").upsert({ slot: "Bad Name!" })).error).not.toBeNull();
  });
});

describe("public-media videos", () => {
  it("an admin can upload an MP4 under site/; a member cannot", async () => {
    const mp4 = () => new Blob([new Uint8Array(64)], { type: "video/mp4" });
    expect((await admin.storage.from("public-media").upload(files[0], mp4())).error).toBeNull();
    expect((await member.storage.from("public-media").upload(files[1], mp4())).error).not.toBeNull();
  });
});

describe("gallery youtube_id", () => {
  it("rejects an id that is not 11 YouTube characters", async () => {
    const { error } = await admin
      .from("gallery_images")
      .insert({ image_url: "https://i.ytimg.com/vi/x/hqdefault.jpg", category: "training", youtube_id: "bad" });
    expect(error).not.toBeNull();
  });

  it("stores a real 11-character id", async () => {
    const { data, error } = await admin
      .from("gallery_images")
      .insert({ image_url: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg", category: "training", youtube_id: "dQw4w9WgXcQ", is_published: false })
      .select("id")
      .single();
    expect(error).toBeNull();
    await serviceClient().from("gallery_images").delete().eq("id", data!.id);
  });
});
