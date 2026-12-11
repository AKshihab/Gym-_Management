"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dbErrorMessage, FORBIDDEN, type ActionResult } from "@/lib/actions";
import { logActivity } from "@/lib/activity";
import { requireActionRole } from "@/lib/auth/session";
import { findMembersForCheckIn as find, type CheckInCandidate } from "@/lib/data/admin/attendance";
import { looksLikeMemberCode } from "@/lib/domain/member-code";
import type { MembershipState } from "@/lib/domain/membership";
import { formatTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export type CheckInResult = { memberName: string; time: string; membershipState: MembershipState; membershipEnd: string | null };

function touch(memberId: string) {
  revalidatePath("/admin/attendance");
  revalidatePath("/admin");
  revalidatePath(`/admin/members/${memberId}`);
}

export async function findMembersForCheckIn(q: string): Promise<CheckInCandidate[]> {
  if (!(await requireActionRole(["admin", "trainer"]))) return [];
  return find(q);
}

export async function checkIn(memberId: string, method: "manual" | "qr" = "manual"): Promise<ActionResult<CheckInResult>> {
  if (!(await requireActionRole(["admin", "trainer"]))) return { ok: false, error: FORBIDDEN };
  if (!z.uuid().safeParse(memberId).success) return { ok: false, error: "That member was not found." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("check_in", { p_member_id: memberId, p_method: method === "qr" ? "qr" : "manual" });
  if (error || !data) return { ok: false, error: error ? dbErrorMessage(error) : "Check-in didn't save. Try again." };

  const { data: m } = await supabase.from("member_overview").select("full_name, membership_state, membership_end").eq("id", memberId).maybeSingle();
  const state = (m?.membership_state ?? "none") as MembershipState;
  await logActivity("attendance.check_in", { type: "member", id: memberId }, { method });
  touch(memberId);
  const name = m?.full_name ?? "Member";
  const time = formatTime(data.check_in_at);
  return {
    ok: true,
    message: `${name} checked in at ${time}.`,
    data: { memberName: name, time, membershipState: state, membershipEnd: m?.membership_end ?? null },
  };
}

export async function checkInByCode(code: string, method: "manual" | "qr" = "qr"): Promise<ActionResult<CheckInResult>> {
  if (!(await requireActionRole(["admin", "trainer"]))) return { ok: false, error: FORBIDDEN };
  const memberCode = looksLikeMemberCode(code);
  if (!memberCode) return { ok: false, error: "That isn't a member ID. It looks like NFG-0042." };
  const supabase = await createClient();
  const { data } = await supabase.from("members").select("id, archived_at").eq("member_code", memberCode).maybeSingle();
  if (!data) return { ok: false, error: `No member has the ID ${memberCode}.` };
  return checkIn(data.id, method);
}

export async function checkOut(memberId: string): Promise<ActionResult> {
  if (!(await requireActionRole(["admin", "trainer"]))) return { ok: false, error: FORBIDDEN };
  if (!z.uuid().safeParse(memberId).success) return { ok: false, error: "That member was not found." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("check_out", { p_member_id: memberId });
  if (error || !data) return { ok: false, error: error ? dbErrorMessage(error) : "Check-out didn't save. Try again." };
  await logActivity("attendance.check_out", { type: "member", id: memberId });
  touch(memberId);
  return { ok: true, message: `Checked out at ${formatTime(data.check_out_at)}.` };
}
