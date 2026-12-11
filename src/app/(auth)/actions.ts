"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActionResult } from "@/lib/actions";
import { homeFor, safeNext, type AppRole } from "@/lib/auth/access";
import { createClient } from "@/lib/supabase/server";

const SignInSchema = z.object({
  email: z.email("Enter a valid email address.").trim().toLowerCase(),
  password: z.string().min(1, "Enter your password."),
  next: z.string().optional(),
  audience: z.enum(["staff", "member"]).default("staff"),
});

const WRONG = "Email or password is incorrect.";

export async function signIn(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const parsed = SignInSchema.safeParse({
    email: form.get("email"),
    password: form.get("password"),
    next: form.get("next") || undefined,
    audience: form.get("audience") || undefined,
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { ok: false, error: "Check the highlighted fields.", fieldErrors };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
  if (error || !data.user) return { ok: false, error: WRONG };

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  if (!profile) {
    await supabase.auth.signOut();
    return { ok: false, error: "This login has no account attached. Ask the gym admin to set it up." };
  }

  const role = profile.role as AppRole;
  if (role === "member") {
    const { data: member } = await supabase.from("members").select("archived_at").eq("user_id", data.user.id).maybeSingle();
    if (member?.archived_at) {
      await supabase.auth.signOut();
      return { ok: false, error: "This membership is archived. Contact the gym front desk." };
    }
  }
  if (role === "trainer") {
    const { data: trainer } = await supabase.from("trainers").select("status").eq("user_id", data.user.id).maybeSingle();
    if (trainer?.status !== "active") {
      await supabase.auth.signOut();
      return { ok: false, error: "This trainer login is switched off. Ask the gym admin." };
    }
  }

  // A member who signs in on the staff page, or staff on the member page, still lands on their own home.
  const target = parsed.data.next ? safeNext(parsed.data.next, role) : homeFor(role);
  redirect(target);
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const { data: profile } = data?.claims?.sub
    ? await supabase.from("profiles").select("role").eq("id", data.claims.sub).maybeSingle()
    : { data: null };
  await supabase.auth.signOut();
  redirect(profile?.role === "member" ? "/portal/login" : "/login");
}
