import { describe, expect, it } from "vitest";
import { addDays, todayInDhaka } from "@/lib/domain/membership";
import { DEMO, newMember, serviceClient, signedIn } from "./helpers";

describe("expiry notifications", () => {
  it("creates expiry notices once", async () => {
    const service = serviceClient();
    const admin = await signedIn(DEMO.admin.email, DEMO.admin.password);
    const { data: demoMember } = await service.from("members").select("user_id").eq("member_code", "NFG-0001").single();

    // A member with a login, whose membership ends in 3 days.
    const { data: user } = await service.auth.admin.createUser({
      email: `expiry-${Date.now()}@naturalfitness.test`,
      password: "Expiry#2026pass",
      email_confirm: true,
    });
    const m = await newMember({ user_id: user.user!.id });
    const end = addDays(todayInDhaka(), 3);
    const { data: membership } = await service
      .from("memberships")
      .insert({ member_id: m.id, plan_name: "1 Month", duration_months: 1, start_date: addDays(end, -29), end_date: end, price: 1500 })
      .select("id")
      .single();

    const first = await admin.rpc("refresh_expiry_notifications");
    expect(first.error).toBeNull();
    const { data: rows } = await service
      .from("notifications")
      .select("recipient_role, user_id, kind")
      .like("dedupe_key", `expiring:${membership!.id}:%`);
    expect(rows).toHaveLength(2);
    expect(rows).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ recipient_role: "admin", kind: "membership_expiring" }),
        expect.objectContaining({ user_id: user.user!.id, kind: "membership_expiring" }),
      ]),
    );

    await admin.rpc("refresh_expiry_notifications");
    const { data: again } = await service.from("notifications").select("id").like("dedupe_key", `expiring:${membership!.id}:%`);
    expect(again).toHaveLength(2);
    expect(demoMember).not.toBeNull();
  });
});
