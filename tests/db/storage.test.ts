import { beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DEMO, newMember, serviceClient, signedIn } from "./helpers";

// 1x1 transparent PNG.
const PNG = Uint8Array.from(
  atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="),
  (c) => c.charCodeAt(0),
);
const png = () => new Blob([PNG], { type: "image/png" });

let member: SupabaseClient;
let ownId: string;
let otherId: string;

beforeAll(async () => {
  member = await signedIn(DEMO.member.email, DEMO.member.password);
  const { data } = await serviceClient().from("members").select("id").eq("member_code", "NFG-0001").single();
  ownId = data!.id;
  otherId = (await newMember()).id;
});

describe("member photos", () => {
  it("a member uploads only into their own folder", async () => {
    const own = await member.storage.from("member-photos").upload(`${ownId}/a.png`, png(), { upsert: true });
    expect(own.error).toBeNull();
    const other = await member.storage.from("member-photos").upload(`${otherId}/a.png`, png(), { upsert: true });
    expect(other.error).not.toBeNull();
  });

  it("a member cannot read another member's photo", async () => {
    const put = await serviceClient().storage.from("member-photos").upload(`${otherId}/x.png`, png(), { upsert: true });
    expect(put.error).toBeNull();
    const { error } = await member.storage.from("member-photos").download(`${otherId}/x.png`);
    expect(error).not.toBeNull();
  });
});
