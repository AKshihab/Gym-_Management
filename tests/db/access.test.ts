import { beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { anonClient, DEMO, newMember, serviceClient, signedIn } from "./helpers";

let member: SupabaseClient;
let ownId: string;
let otherId: string;

beforeAll(async () => {
  member = await signedIn(DEMO.member.email, DEMO.member.password);
  const { data } = await serviceClient().from("members").select("id").eq("member_code", "NFG-0001").single();
  ownId = data!.id;
  otherId = (await newMember()).id;
});

describe("member access", () => {
  it("a member reads only their own rows", async () => {
    const { data: rows } = await member.from("members").select("id");
    expect(rows).toEqual([{ id: ownId }]);
    for (const table of ["payments", "charges", "attendance"]) {
      const { data } = await member.from(table).select("member_id");
      expect(data!.every((r) => r.member_id === ownId)).toBe(true);
    }
    const { data: other } = await member.from("charges").select("id").eq("member_id", otherId);
    expect(other).toEqual([]);
  });

  it("a member cannot read finance", async () => {
    expect((await member.from("expenses").select("id")).data).toEqual([]);
    expect((await member.from("income").select("id")).data).toEqual([]);
  });

  it("a member can change their phone but not their fee", async () => {
    const phone = await member.from("members").update({ phone: "01811111111" }).eq("id", ownId).select("phone");
    expect(phone.error).toBeNull();
    expect(phone.data).toEqual([{ phone: "01811111111" }]);
    const fee = await member.from("members").update({ monthly_fee: 1 }).eq("id", ownId);
    expect(fee.error?.message).toBe("You can only change your contact details.");
  });

  it("a member's photo path must stay inside their own folder", async () => {
    const { data: before } = await serviceClient().from("members").select("photo_path").eq("id", ownId).single();
    const theirs = await member.from("members").update({ photo_path: `${otherId}/x.jpg` }).eq("id", ownId);
    expect(theirs.error).not.toBeNull();
    const own = await member.from("members").update({ photo_path: `${ownId}/x.jpg` }).eq("id", ownId);
    expect(own.error).toBeNull();
    await serviceClient().from("members").update({ photo_path: before!.photo_path }).eq("id", ownId);
  });

  it("a member cannot make themselves admin", async () => {
    const { data: user } = await member.auth.getUser();
    const { error } = await member.from("profiles").update({ role: "admin" }).eq("id", user.user!.id);
    expect(error?.message).toBe("Only an admin can change roles.");
  });
});

describe("trainer access", () => {
  let trainer: SupabaseClient;
  beforeAll(async () => {
    trainer = await signedIn(DEMO.trainer.email, DEMO.trainer.password);
  });

  it("a trainer reads members but not money", async () => {
    const { data } = await trainer.from("members").select("id");
    expect(data!.length).toBeGreaterThan(0);
    for (const table of ["payments", "charges", "expenses", "income"]) {
      expect((await trainer.from(table).select("id")).data).toEqual([]);
    }
  });

  it("a trainer can check a member in", async () => {
    const target = await newMember();
    const { error } = await trainer.rpc("check_in", { p_member_id: target.id });
    expect(error).toBeNull();
  });
});

describe("inactive trainer", () => {
  it("a trainer marked inactive loses staff access until reactivated", async () => {
    const admin = serviceClient();
    const trainer = await signedIn(DEMO.trainer.email, DEMO.trainer.password);
    const { data: who } = await trainer.auth.getUser();
    const target = await newMember();
    await admin.from("trainers").update({ status: "inactive" }).eq("user_id", who.user!.id);
    try {
      expect((await trainer.from("members").select("id")).data).toEqual([]);
      const { error } = await trainer.rpc("check_in", { p_member_id: target.id });
      expect(error).not.toBeNull();
    } finally {
      await admin.from("trainers").update({ status: "active" }).eq("user_id", who.user!.id);
    }
    expect((await trainer.from("members").select("id")).data!.length).toBeGreaterThan(0);
  });
});

describe("visitor access", () => {
  it("visitors see only public data", async () => {
    const anon = anonClient();
    const all = await anon.from("trainers").select("*");
    expect(all.error).not.toBeNull();

    const { data: trainers, error } = await anon.from("trainers").select("id, full_name");
    expect(error).toBeNull();
    const { data: visible } = await serviceClient()
      .from("trainers")
      .select("id")
      .eq("show_on_website", true)
      .eq("status", "active");
    expect(trainers!.map((t) => t.id).sort()).toEqual(visible!.map((t) => t.id).sort());

    expect((await anon.from("members").select("id")).data).toEqual([]);
    expect((await anon.from("payments").select("id")).data).toEqual([]);

    const sent = await anon.from("contact_messages").insert({ name: "Visitor", phone: "01700000000", message: "Hello there" });
    expect(sent.error).toBeNull();
    expect((await anon.from("contact_messages").select("id")).data).toEqual([]);
  });
});
