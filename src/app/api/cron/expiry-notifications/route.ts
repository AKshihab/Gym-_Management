import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

function authorized(header: string | null): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || !header) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Daily job: creates "membership ending / ended" notifications. Needs `Authorization: Bearer $CRON_SECRET`. */
export async function GET(request: Request) {
  if (!authorized(request.headers.get("authorization"))) return Response.json({ error: "Unauthorized." }, { status: 401 });
  const { data, error } = await createAdminClient().rpc("refresh_expiry_notifications");
  if (error) {
    console.error("expiry cron failed:", error.message);
    return Response.json({ error: "Could not refresh notifications." }, { status: 500 });
  }
  return Response.json({ created: data ?? 0 }, { headers: { "Cache-Control": "no-store" } });
}
