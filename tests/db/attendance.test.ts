import { beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DEMO, newMember, serviceClient, signedIn } from "./helpers";

let admin: SupabaseClient;

beforeAll(async () => {
  admin = await signedIn(DEMO.admin.email, DEMO.admin.password);
});

describe("attendance", () => {
  it("checks a member in and out", async () => {
    const m = await newMember();
    const checkIn = await admin.rpc("check_in", { p_member_id: m.id });
    expect(checkIn.error).toBeNull();
    expect(checkIn.data.check_out_at).toBeNull();
    const checkOut = await admin.rpc("check_out", { p_member_id: m.id });
    expect(checkOut.error).toBeNull();
    expect(checkOut.data.id).toBe(checkIn.data.id);
    expect(checkOut.data.check_out_at).not.toBeNull();
    const again = await admin.rpc("check_in", { p_member_id: m.id });
    expect(again.error).toBeNull();
  });

  it("rejects a second check-in while inside", async () => {
    const m = await newMember();
    await admin.rpc("check_in", { p_member_id: m.id });
    const { error } = await admin.rpc("check_in", { p_member_id: m.id });
    expect(error?.message).toMatch(/^Already checked in at \d{1,2}:\d{2} (AM|PM)\.$/);
  });

  it("rejects check-out when not inside", async () => {
    const m = await newMember();
    const { error } = await admin.rpc("check_out", { p_member_id: m.id });
    expect(error?.message).toBe("This member is not checked in.");
  });

  it("closes a visit left open on an earlier day", async () => {
    const m = await newMember();
    const yesterday = new Date(Date.now() - 86_400_000);
    const { data: old } = await serviceClient()
      .from("attendance")
      .insert({
        member_id: m.id,
        visit_date: yesterday.toISOString().slice(0, 10),
        check_in_at: yesterday.toISOString(),
      })
      .select("id, check_in_at")
      .single();
    const { error } = await admin.rpc("check_in", { p_member_id: m.id });
    expect(error).toBeNull();
    const { data: closed } = await admin.from("attendance").select("auto_closed, check_in_at, check_out_at").eq("id", old!.id).single();
    expect(closed!.auto_closed).toBe(true);
    expect(closed!.check_out_at).toBe(closed!.check_in_at);
  });

  it("refuses archived members", async () => {
    const m = await newMember({ archived_at: new Date().toISOString() });
    const { error } = await admin.rpc("check_in", { p_member_id: m.id });
    expect(error?.message).toBe("This member is archived.");
  });

  it("refuses suspended members", async () => {
    const m = await newMember({ status: "suspended" });
    const { error } = await admin.rpc("check_in", { p_member_id: m.id });
    expect(error?.message).toBe("This member's account is suspended.");
  });
});
