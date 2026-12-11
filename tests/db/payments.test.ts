import { beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { todayInDhaka } from "@/lib/domain/membership";
import { DEMO, dhakaTomorrow, newCharge, newMember, serviceClient, signedIn } from "./helpers";

let admin: SupabaseClient;

beforeAll(async () => {
  admin = await signedIn(DEMO.admin.email, DEMO.admin.password);
});

function pay(client: SupabaseClient, chargeId: string, amount: number, extra: Record<string, unknown> = {}) {
  return client.rpc("record_payment", { p_charge_id: chargeId, p_amount: amount, p_method: "cash", ...extra });
}

async function chargeBalance(chargeId: string) {
  const { data, error } = await admin.from("charge_balances").select("balance, status").eq("id", chargeId).single();
  if (error) throw error;
  return { balance: Number(data.balance), status: data.status as string };
}

describe("record_payment", () => {
  let chargeId: string;
  let firstPaymentId: string;

  beforeAll(async () => {
    const member = await newMember();
    chargeId = await newCharge(member.id, 1500);
  });

  it("records a partial payment and keeps the balance", async () => {
    const { data, error } = await pay(admin, chargeId, 1000);
    expect(error).toBeNull();
    firstPaymentId = data.id;
    expect(Number(data.balance_after)).toBe(500);
    expect(Number(data.paid_before)).toBe(0);
    expect(Number(data.charge_amount)).toBe(1500);
    expect(await chargeBalance(chargeId)).toEqual({ balance: 500, status: "partial" });
  });

  it("rejects a payment above the balance", async () => {
    const { error } = await pay(admin, chargeId, 600);
    expect(error?.message).toBe("That is more than the ৳500 due.");
  });

  it("settles the charge with the remaining 500", async () => {
    const { data, error } = await pay(admin, chargeId, 500);
    expect(error).toBeNull();
    expect(Number(data.balance_after)).toBe(0);
    expect(await chargeBalance(chargeId)).toEqual({ balance: 0, status: "paid" });
    const { data: first } = await admin.from("payments").select("amount, balance_after").eq("id", firstPaymentId).single();
    expect(Number(first!.amount)).toBe(1000);
    expect(Number(first!.balance_after)).toBe(500);
  });

  it("refuses a payment on a fully paid charge", async () => {
    const { error } = await pay(admin, chargeId, 1);
    expect(error?.message).toBe("This charge is already paid in full.");
  });

  it("names transactions NFG-TXN-date-sequence", async () => {
    const { data } = await admin.from("payments").select("transaction_code").eq("id", firstPaymentId).single();
    expect(data!.transaction_code).toMatch(/^NFG-TXN-\d{8}-\d{5,}$/);
  });
});

describe("payment rules", () => {
  it("rejects an amount of zero", async () => {
    const member = await newMember();
    const chargeId = await newCharge(member.id, 1500);
    const { error } = await pay(admin, chargeId, 0);
    expect(error?.message).toBe("Enter an amount above zero.");
  });

  it("concurrent payments cannot over-pay a charge", async () => {
    const member = await newMember();
    const chargeId = await newCharge(member.id, 1500);
    const results = await Promise.all([pay(admin, chargeId, 1000), pay(admin, chargeId, 1000)]);
    expect(results.filter((r) => r.error === null)).toHaveLength(1);
    const { data } = await admin.from("payments").select("amount").eq("charge_id", chargeId).is("voided_at", null);
    expect(data!.reduce((sum, p) => sum + Number(p.amount), 0)).toBe(1000);
  });

  it("rejects future payment dates", async () => {
    const member = await newMember();
    const chargeId = await newCharge(member.id, 1500);
    const { error } = await pay(admin, chargeId, 100, { p_paid_on: dhakaTomorrow() });
    expect(error?.message).toBe("The payment date cannot be in the future.");
  });

  it("lets nobody edit or delete a payment", async () => {
    const member = await newMember();
    const chargeId = await newCharge(member.id, 1500);
    const { data: payment } = await pay(admin, chargeId, 300);

    const { data: changed } = await admin.from("payments").update({ amount: 1 }).eq("id", payment.id).select();
    expect(changed ?? []).toHaveLength(0);
    const { data: after } = await admin.from("payments").select("amount").eq("id", payment.id).single();
    expect(Number(after!.amount)).toBe(300);

    const service = serviceClient();
    const edit = await service.from("payments").update({ amount: 1 }).eq("id", payment.id);
    expect(edit.error?.message).toBe("Payments cannot be edited. Void the payment and record a new one.");
    const del = await service.from("payments").delete().eq("id", payment.id);
    expect(del.error?.message).toBe("Payments cannot be deleted. Void the payment instead.");
  });

  it("voids a payment, keeps the row and drops it from the balance", async () => {
    const member = await newMember();
    const chargeId = await newCharge(member.id, 1500);
    const { data: payment } = await pay(admin, chargeId, 1000);

    const short = await admin.rpc("void_payment", { p_payment_id: payment.id, p_reason: " oops " });
    expect(short.error?.message).toBe("Say why this payment is being voided.");

    const { data: voided, error } = await admin.rpc("void_payment", { p_payment_id: payment.id, p_reason: "Entered twice" });
    expect(error).toBeNull();
    expect(voided.voided_at).not.toBeNull();
    expect(await chargeBalance(chargeId)).toEqual({ balance: 1500, status: "due" });

    const again = await admin.rpc("void_payment", { p_payment_id: payment.id, p_reason: "Entered twice" });
    expect(again.error?.message).toBe("This payment is already voided.");
  });

  it("only admins record payments", async () => {
    const trainer = await signedIn(DEMO.trainer.email, DEMO.trainer.password);
    const member = await newMember();
    const chargeId = await newCharge(member.id, 1500);
    const { error } = await pay(trainer, chargeId, 100);
    expect(error?.message).toBe("Only admins can record payments.");
  });

  it("tells the member their payment was received", async () => {
    const service = serviceClient();
    const { data: demoMember } = await service.from("members").select("id, user_id").eq("member_code", "NFG-0001").single();
    const chargeId = await newCharge(demoMember!.id, 250);
    const { data: payment, error } = await pay(admin, chargeId, 250);
    expect(error).toBeNull();

    const memberClient = await signedIn(DEMO.member.email, DEMO.member.password);
    const { data: notes } = await memberClient
      .from("notifications")
      .select("kind, user_id, title, body, link")
      .eq("kind", "payment_received")
      .gte("created_at", payment.created_at);
    expect(notes!.length).toBeGreaterThan(0);
    expect(notes![0]).toMatchObject({
      user_id: demoMember!.user_id,
      title: "Payment received",
      body: "৳250 received for Test charge. Balance ৳0.",
      link: "/portal/payments",
    });
  });

  it("dashboard_stats excludes voided payments", async () => {
    const before = (await admin.rpc("dashboard_stats")).data;
    const member = await newMember();
    const chargeId = await newCharge(member.id, 1500);
    const { data: payment } = await pay(admin, chargeId, 700);
    const during = (await admin.rpc("dashboard_stats")).data;
    expect(Number(during.monthly_revenue)).toBe(Number(before.monthly_revenue) + 700);

    await admin.rpc("void_payment", { p_payment_id: payment.id, p_reason: "Entered twice" });
    const after = (await admin.rpc("dashboard_stats")).data;
    expect(Number(after.monthly_revenue)).toBe(Number(before.monthly_revenue));

    const trainer = await signedIn(DEMO.trainer.email, DEMO.trainer.password);
    const trainerStats = (await trainer.rpc("dashboard_stats")).data;
    expect(trainerStats.monthly_revenue).toBeNull();
    expect(trainerStats.total_members).toBeGreaterThan(0);
  });

  it("dhaka_today matches todayInDhaka", async () => {
    const { data } = await admin.rpc("dhaka_today");
    expect(data).toBe(todayInDhaka());
  });
});
