import { beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { membershipEnd } from "@/lib/domain/membership";
import { DEMO, newMember, serviceClient, signedIn } from "./helpers";

let admin: SupabaseClient;
const planIds: Record<string, { id: string; price: number }> = {};

beforeAll(async () => {
  admin = await signedIn(DEMO.admin.email, DEMO.admin.password);
  const { data } = await admin.from("membership_plans").select("id, name, price");
  for (const plan of data ?? []) planIds[plan.name] = { id: plan.id, price: Number(plan.price) };
});

function assign(memberId: string, plan: string, start: string, extra: Record<string, unknown> = {}) {
  return admin.rpc("assign_membership", {
    p_member_id: memberId,
    p_plan_id: planIds[plan].id,
    p_start_date: start,
    ...extra,
  });
}

describe("members", () => {
  it("gives a new member the next NFG code", async () => {
    const a = await newMember();
    const b = await newMember();
    expect(a.member_code).toMatch(/^NFG-\d{4,}$/);
    expect(Number(b.member_code.slice(4))).toBeGreaterThan(Number(a.member_code.slice(4)));
  });

  it("assign_membership creates the membership and its charge", async () => {
    const member = await newMember();
    const { data, error } = await assign(member.id, "3 Months", "2026-03-15");
    expect(error).toBeNull();
    expect(data.end_date).toBe("2026-06-14");
    const { data: charges } = await admin.from("charges").select("kind, amount, period_month").eq("membership_id", data.id);
    expect(charges).toHaveLength(1);
    expect(charges![0].kind).toBe("membership");
    expect(Number(charges![0].amount)).toBe(planIds["3 Months"].price);
    expect(charges![0].period_month).toBe("2026-03-01");
  });

  it("ends memberships on the same day as the app", async () => {
    for (const [start, plan, months] of [
      ["2026-01-31", "1 Month", 1],
      ["2026-03-01", "12 Months", 12],
    ] as const) {
      const member = await newMember();
      const { data } = await assign(member.id, plan, start);
      expect(data.end_date).toBe(membershipEnd(start, months));
    }
  });

  it("rejects an overlapping membership", async () => {
    const member = await newMember();
    await assign(member.id, "3 Months", "2026-01-01");
    const { error } = await assign(member.id, "1 Month", "2026-02-01");
    expect(error?.message).toBe(
      "This member already has a membership until 31 Mar 2026. Start the new one on 1 Apr 2026 or later.",
    );
  });

  it("adds the joining fee charge when asked", async () => {
    const member = await newMember();
    const { data } = await assign(member.id, "1 Month", "2026-05-01", { p_charge_joining_fee: true });
    const { data: joining } = await admin.from("charges").select("amount, description").eq("membership_id", data.id).eq("kind", "joining");
    expect(joining).toHaveLength(1);
    expect(Number(joining![0].amount)).toBe(1000);
    expect(joining![0].description).toBe("Joining fee");
  });

  it("keeps members with payment history from being deleted", async () => {
    const member = await newMember();
    const { data } = await assign(member.id, "1 Month", "2026-05-01");
    const { data: charge } = await admin.from("charges").select("id").eq("membership_id", data.id).single();
    await admin.rpc("record_payment", { p_charge_id: charge!.id, p_amount: 500, p_method: "bkash", p_paid_on: "2026-05-01" });
    const { error } = await admin.from("members").delete().eq("id", member.id);
    expect(error?.code).toBe("23503");
    const { data: still } = await serviceClient().from("members").select("id").eq("id", member.id);
    expect(still).toHaveLength(1);
  });
});

describe("blood group", () => {
  it("stores a blood group and shows it in member_overview", async () => {
    const member = await newMember({ blood_group: "AB-" });
    const { data, error } = await admin.from("member_overview").select("blood_group").eq("id", member.id).single();
    expect(error).toBeNull();
    expect(data!.blood_group).toBe("AB-");
  });

  it("rejects a blood group outside the eight groups", async () => {
    const { error } = await serviceClient()
      .from("members")
      .insert({ full_name: "Bad Group", phone: "01712345678", gender: "male", blood_group: "Z+" });
    expect(error?.code).toBe("23514");
  });

  it("a member cannot change their own blood group", async () => {
    const member = await signedIn(DEMO.member.email, DEMO.member.password);
    const { data: own } = await serviceClient().from("members").select("id").eq("member_code", "NFG-0001").single();
    const { error } = await member.from("members").update({ blood_group: "O+" }).eq("id", own!.id);
    expect(error?.message).toBe("You can only change your contact details.");
  });
});
