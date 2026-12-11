import "server-only";
import { getSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/database.types";

/** Records a staff write in admin_activity_logs. Never throws: a log failure must not undo the work. */
export async function logActivity(action: string, entity?: { type: string; id: string }, details?: Record<string, unknown>): Promise<void> {
  try {
    const session = await getSession();
    if (!session || session.role === "member") return;
    const supabase = await createClient();
    const { error } = await supabase.from("admin_activity_logs").insert({
      action,
      actor_id: session.userId,
      actor_name: session.fullName,
      entity_type: entity?.type ?? null,
      entity_id: entity?.id ?? null,
      details: (details ?? {}) as NonNullable<Json>,
    });
    if (error) console.error("logActivity failed:", error.message);
  } catch (error) {
    console.error("logActivity failed:", error);
  }
}
