"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dbErrorMessage, FORBIDDEN, type ActionResult } from "@/lib/actions";
import { requireActionRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const ids = z.array(z.uuid()).max(100);

/** RLS limits the update to notifications this user can see. */
export async function markNotificationsRead(list: string[]): Promise<ActionResult> {
  if (!(await requireActionRole(["admin", "trainer"]))) return { ok: false, error: FORBIDDEN };
  const parsed = ids.safeParse(list);
  if (!parsed.success || parsed.data.length === 0) return { ok: true };
  const supabase = await createClient();
  const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).in("id", parsed.data).is("read_at", null);
  if (error) return { ok: false, error: dbErrorMessage(error) };
  revalidatePath("/admin", "layout");
  return { ok: true };
}
