"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dbErrorMessage, fieldErrors, FORBIDDEN, type ActionResult } from "@/lib/actions";
import { logActivity } from "@/lib/activity";
import { requireActionRole } from "@/lib/auth/session";
import { openCharges, type OpenCharge } from "@/lib/data/admin/payments";
import { validatePaymentAmount } from "@/lib/domain/billing";
import { looksLikeMemberCode } from "@/lib/domain/member-code";
import { todayInDhaka } from "@/lib/domain/membership";
import { formatBDT } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { paymentSchema, voidPaymentSchema } from "@/lib/validation/schemas";

const CHECK_FIELDS = "Check the highlighted fields.";

function touch(memberId?: string) {
  revalidatePath("/admin/payments");
  revalidatePath("/admin/dues");
  revalidatePath("/admin");
  if (memberId) revalidatePath(`/admin/members/${memberId}`);
}

export type RecordedPayment = { paymentId: string; transactionCode: string; balanceAfter: number };

export async function recordPayment(_prev: ActionResult<RecordedPayment>, form: FormData): Promise<ActionResult<RecordedPayment>> {
  const session = await requireActionRole(["admin"]);
  if (!session) return { ok: false, error: FORBIDDEN };

  const parsed = paymentSchema.safeParse({
    charge_id: form.get("charge_id"),
    amount: form.get("amount"),
    method: form.get("method"),
    paid_on: form.get("paid_on"),
    reference: form.get("reference"),
    note: form.get("note"),
  });
  if (!parsed.success) return { ok: false, error: CHECK_FIELDS, fieldErrors: fieldErrors(parsed.error.issues) };
  const input = parsed.data;
  if (input.paid_on > todayInDhaka()) return { ok: false, error: CHECK_FIELDS, fieldErrors: { paid_on: "The payment date can't be in the future." } };

  const supabase = await createClient();
  const { data: charge } = await supabase.from("charge_balances").select("member_id, balance").eq("id", input.charge_id).maybeSingle();
  if (!charge) return { ok: false, error: "That charge no longer exists." };

  const check = validatePaymentAmount(charge.balance, input.amount);
  if (!check.ok) return { ok: false, error: check.error, fieldErrors: { amount: check.error } };

  const { data, error } = await supabase.rpc("record_payment", {
    p_charge_id: input.charge_id,
    p_amount: input.amount,
    p_method: input.method,
    p_paid_on: input.paid_on,
    p_reference: input.reference ?? undefined,
    p_note: input.note ?? undefined,
  });
  if (error || !data) return { ok: false, error: error ? dbErrorMessage(error) : "The payment wasn't saved. Try again." };

  const balanceAfter = Number(data.balance_after);
  await logActivity("payment.recorded", { type: "payment", id: data.id }, { code: data.transaction_code, amount: input.amount, method: input.method, member_id: data.member_id });
  touch(data.member_id);
  return {
    ok: true,
    message: balanceAfter > 0 ? `Payment recorded. Balance ${formatBDT(balanceAfter)}.` : "Payment recorded. Paid in full.",
    data: { paymentId: data.id, transactionCode: data.transaction_code, balanceAfter },
  };
}

export async function voidPayment(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await requireActionRole(["admin"]);
  if (!session) return { ok: false, error: FORBIDDEN };

  const parsed = voidPaymentSchema.safeParse({ payment_id: form.get("payment_id"), reason: form.get("reason") });
  if (!parsed.success) return { ok: false, error: CHECK_FIELDS, fieldErrors: fieldErrors(parsed.error.issues) };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("void_payment", { p_payment_id: parsed.data.payment_id, p_reason: parsed.data.reason });
  if (error || !data) return { ok: false, error: error ? dbErrorMessage(error) : "The payment wasn't voided. Try again." };

  await logActivity("payment.voided", { type: "payment", id: data.id }, { code: data.transaction_code, amount: Number(data.amount), reason: parsed.data.reason });
  touch(data.member_id);
  return { ok: true, message: `${data.transaction_code} voided. Its amount is owed again.` };
}

const chargeSchema = z.object({
  description: z.string().trim().min(2, { error: "Say what this charge is for." }).max(200),
  period_month: z.string().regex(/^\d{4}-\d{2}$/, { error: "Pick a month." }),
  amount: z.coerce.number({ error: "Enter the amount in taka." }).finite().gt(0, { error: "Enter an amount above zero." }).max(10_000_000).transform((v) => Math.round(v * 100) / 100),
  due_date: z.preprocess((v) => (v === "" || v === null ? null : v), z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable()),
});

export async function addCharge(memberId: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await requireActionRole(["admin"]);
  if (!session) return { ok: false, error: FORBIDDEN };
  if (!z.uuid().safeParse(memberId).success) return { ok: false, error: "That member no longer exists." };

  const parsed = chargeSchema.safeParse({
    description: form.get("description"),
    period_month: form.get("period_month"),
    amount: form.get("amount"),
    due_date: form.get("due_date"),
  });
  if (!parsed.success) return { ok: false, error: CHECK_FIELDS, fieldErrors: fieldErrors(parsed.error.issues) };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("charges")
    .insert({
      member_id: memberId,
      kind: "other",
      description: parsed.data.description,
      period_month: `${parsed.data.period_month}-01`,
      amount: parsed.data.amount,
      due_date: parsed.data.due_date,
      created_by: session.userId,
    })
    .select("id")
    .single();
  if (error) return { ok: false, error: dbErrorMessage(error) };

  await logActivity("charge.added", { type: "charge", id: data.id }, { member_id: memberId, amount: parsed.data.amount, description: parsed.data.description });
  touch(memberId);
  return { ok: true, message: `Charge of ${formatBDT(parsed.data.amount)} added.` };
}

/** For the record-payment dialog: members matching the search who owe money. */
export async function findPayableMembers(q: string): Promise<Array<{ id: string; member_code: string; full_name: string; total_due: number }>> {
  const session = await requireActionRole(["admin"]);
  if (!session) return [];
  const term = q.trim().slice(0, 80);
  if (term.length < 2) return [];
  const supabase = await createClient();
  let query = supabase.from("member_overview").select("id, member_code, full_name, total_due").is("archived_at", null).gt("total_due", 0);
  const code = looksLikeMemberCode(term);
  if (/^\d+$/.test(term)) query = code ? query.or(`member_code.eq.${code},phone.ilike.%${term}%`) : query.ilike("phone", `%${term}%`);
  else if (code) query = query.eq("member_code", code);
  else query = query.ilike("full_name", `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
  const { data } = await query.order("full_name").limit(8);
  return (data ?? []).map((m) => ({ id: m.id as string, member_code: m.member_code as string, full_name: m.full_name as string, total_due: Number(m.total_due) }));
}

export async function loadOpenCharges(memberId: string): Promise<OpenCharge[]> {
  const session = await requireActionRole(["admin"]);
  if (!session || !z.uuid().safeParse(memberId).success) return [];
  return openCharges(memberId);
}
