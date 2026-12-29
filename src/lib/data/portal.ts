import "server-only";
import type { Session } from "@/lib/auth/session";
import { getMemberBilling, type BillingCharge } from "@/lib/data/admin/payments";
import { getPlan, listExercises, memberProgress, type PlanItem, type ProgressLog } from "@/lib/data/admin/workouts";
import { memberPhotoUrl } from "@/lib/data/member-photo";
import { getNotifications, type NotificationItem } from "@/lib/data/notifications";
import { addMonths } from "@/lib/domain/membership";
import { currentMembership } from "@/lib/domain/portal";
import { paymentStatus, type PaymentStatus } from "@/lib/receipts/receipt";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

/*
 * Every read here runs under the member's own login, so RLS already limits it to their rows.
 * Each query still filters on member_id so the intent is visible in the code.
 */

type T = Database["public"]["Tables"];
export type PortalMember = Pick<
  T["members"]["Row"],
  "id" | "member_code" | "full_name" | "phone" | "email" | "address" | "emergency_contact_name" | "emergency_contact_phone" | "photo_path" | "joining_date" | "status" | "blood_group"
> & { photoUrl: string | null };
export type PortalMembership = { id: string; plan_name: string; start_date: string; end_date: string };
export type PortalVisit = { id: string; visit_date: string; check_in_at: string; check_out_at: string | null; auto_closed: boolean };
export type PortalWorkout = { planId: string; planName: string; trainerName: string | null; startDate: string; endDate: string | null; notes: string | null; items: PlanItem[] } | null;
export type PortalPayment = {
  id: string;
  transaction_code: string;
  paid_on: string;
  amount: number;
  balance_after: number;
  method: Database["public"]["Enums"]["payment_method"];
  description: string;
  period_month: string;
  voided_at: string | null;
  status: PaymentStatus;
};

export type PortalData = {
  member: PortalMember;
  memberships: PortalMembership[];
  current: PortalMembership | null;
  openCharges: BillingCharge[];
  totalDue: number;
  payments: PortalPayment[];
  monthVisits: PortalVisit[];
  workout: PortalWorkout;
  notifications: { items: NotificationItem[]; unread: number };
};

function check<D>(what: string, r: { data: D | null; error: { message: string } | null }): D {
  if (r.error) throw new Error(`Could not load ${what}: ${r.error.message}`);
  return r.data as D;
}

const MEMBER_COLUMNS = "id, member_code, full_name, phone, email, address, emergency_contact_name, emergency_contact_phone, photo_path, joining_date, status, blood_group";

export async function portalMember(memberId: string): Promise<PortalMember> {
  const supabase = await createClient();
  const { data: m, error } = await supabase.from("members").select(MEMBER_COLUMNS).eq("id", memberId).single();
  if (error || !m) throw new Error(`Could not load your profile: ${error?.message ?? "not found"}`);
  return { ...m, photoUrl: await memberPhotoUrl(m.photo_path) };
}

export async function portalMemberships(memberId: string): Promise<PortalMembership[]> {
  const supabase = await createClient();
  return check("memberships", await supabase.from("memberships").select("id, plan_name, start_date, end_date").eq("member_id", memberId).order("end_date", { ascending: false })) ?? [];
}

export async function portalPayments(memberId: string, limit = 100): Promise<PortalPayment[]> {
  const supabase = await createClient();
  const rows = check(
    "payments",
    await supabase
      .from("payments")
      .select("id, transaction_code, paid_on, amount, balance_after, method, voided_at, charges!inner(description, period_month)")
      .eq("member_id", memberId)
      .order("paid_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(limit),
  ) ?? [];
  return rows.map((p) => ({
    id: p.id,
    transaction_code: p.transaction_code,
    paid_on: p.paid_on,
    amount: Number(p.amount),
    balance_after: Number(p.balance_after),
    method: p.method,
    voided_at: p.voided_at,
    description: p.charges.description,
    period_month: p.charges.period_month,
    status: paymentStatus({ balance_after: p.balance_after, voided_at: p.voided_at }),
  }));
}

/** Visits in a month (YYYY-MM), newest first. */
export async function portalVisits(memberId: string, month: string): Promise<PortalVisit[]> {
  const supabase = await createClient();
  const start = `${month}-01`;
  return check(
    "visits",
    await supabase
      .from("attendance")
      .select("id, visit_date, check_in_at, check_out_at, auto_closed")
      .eq("member_id", memberId)
      .gte("visit_date", start)
      .lt("visit_date", addMonths(start, 1))
      .order("check_in_at", { ascending: false }),
  ) ?? [];
}

export async function portalWorkout(memberId: string): Promise<PortalWorkout> {
  const supabase = await createClient();
  const { data: a, error } = await supabase
    .from("workout_assignments")
    .select("plan_id, start_date, end_date, notes, workout_plans(name), trainers(full_name)")
    .eq("member_id", memberId)
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw new Error(`Could not load your workout: ${error.message}`);
  if (!a) return null;
  const plan = await getPlan(a.plan_id);
  return { planId: a.plan_id, planName: a.workout_plans?.name ?? plan?.plan.name ?? "Your plan", trainerName: a.trainers?.full_name ?? null, startDate: a.start_date, endDate: a.end_date, notes: a.notes, items: plan?.items ?? [] };
}

export async function portalProgress(memberId: string): Promise<{ logs: ProgressLog[]; exercises: Array<{ id: string; name: string }> }> {
  const [logs, exercises] = await Promise.all([memberProgress(memberId), listExercises()]);
  return { logs, exercises: exercises.map((e) => ({ id: e.id, name: e.name })) };
}

/** Everything the portal home shows. */
export async function getPortalData(session: Session, today: string): Promise<PortalData> {
  const memberId = session.memberId;
  if (!memberId) throw new Error("This login is not linked to a member.");
  const [member, memberships, billing, payments, monthVisits, workout, notifications] = await Promise.all([
    portalMember(memberId),
    portalMemberships(memberId),
    getMemberBilling(memberId),
    portalPayments(memberId, 5),
    portalVisits(memberId, today.slice(0, 7)),
    portalWorkout(memberId),
    getNotifications(session),
  ]);
  const openCharges = billing.filter((c) => c.balance > 0);
  return {
    member,
    memberships,
    current: currentMembership(memberships, today),
    openCharges,
    totalDue: Math.round(openCharges.reduce((s, c) => s + c.balance * 100, 0)) / 100,
    payments,
    monthVisits,
    workout,
    notifications,
  };
}
