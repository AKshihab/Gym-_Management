import "server-only";
import type { Session } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type NotificationItem = { id: string; title: string; body: string | null; link: string | null; kind: string; created_at: string; read: boolean };

/** What the signed-in user can see (RLS decides): their own plus their role's. Admins refresh expiry alerts first. */
export async function getNotifications(session: Session): Promise<{ items: NotificationItem[]; unread: number }> {
  const supabase = await createClient();
  if (session.role === "admin") {
    const { error } = await supabase.rpc("refresh_expiry_notifications");
    if (error) console.error("refresh_expiry_notifications failed:", error.message);
  }
  const [list, unread] = await Promise.all([
    supabase.from("notifications").select("id, title, body, link, kind, created_at, read_at").order("created_at", { ascending: false }).limit(20),
    supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
  ]);
  if (list.error) throw new Error(`Could not load notifications: ${list.error.message}`);
  return {
    items: (list.data ?? []).map((n) => ({ id: n.id, title: n.title, body: n.body, link: n.link, kind: n.kind, created_at: n.created_at, read: n.read_at !== null })),
    unread: unread.count ?? 0,
  };
}
