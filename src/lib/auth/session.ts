import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { homeFor, type AppRole } from "./access";

export type Session = {
  userId: string;
  role: AppRole;
  fullName: string;
  memberId: string | null;
  trainerId: string | null;
};

/** The signed-in user with their role, read once per request. */
export const getSession = cache(async (): Promise<Session | null> => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (typeof userId !== "string") return null;

  const { data: profile } = await supabase.from("profiles").select("full_name, role").eq("id", userId).maybeSingle();
  if (!profile) return null;

  let memberId: string | null = null;
  let trainerId: string | null = null;
  if (profile.role === "member") {
    const { data } = await supabase.from("members").select("id").eq("user_id", userId).maybeSingle();
    memberId = data?.id ?? null;
  } else if (profile.role === "trainer") {
    const { data } = await supabase.from("trainers").select("id, status").eq("user_id", userId).maybeSingle();
    // An inactive or on-leave trainer has no staff access (the database enforces the same rule).
    if (data?.status !== "active") return null;
    trainerId = data.id;
  }
  return { userId, role: profile.role, fullName: profile.full_name, memberId, trainerId };
});

/** For pages and layouts: sends the visitor to sign in, or to their own home. */
export async function requireRole(roles: AppRole[], loginPath: "/login" | "/portal/login" = "/login"): Promise<Session> {
  const session = await getSession();
  if (!session) redirect(loginPath);
  if (!roles.includes(session.role)) redirect(homeFor(session.role));
  return session;
}

/** For server actions: null means "not allowed", and the action returns FORBIDDEN. */
export async function requireActionRole(roles: AppRole[]): Promise<Session | null> {
  const session = await getSession();
  return session && roles.includes(session.role) ? session : null;
}
