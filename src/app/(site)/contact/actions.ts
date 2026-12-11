"use server";

import { fieldErrors, type ActionResult } from "@/lib/actions";
import { createPublicClient } from "@/lib/supabase/public";
import { contactSchema } from "@/lib/validation/schemas";

export async function sendContactMessage(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  // Bots fill every field; people never see this one.
  if (String(form.get("website") ?? "").trim() !== "") return { ok: true, message: "Message sent. The front desk will reply soon." };

  const parsed = contactSchema.safeParse({
    name: form.get("name"),
    phone: form.get("phone"),
    email: form.get("email"),
    message: form.get("message"),
  });
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error.issues) };

  const { error } = await createPublicClient().from("contact_messages").insert(parsed.data);
  if (error) return { ok: false, error: "Your message didn't send. Try again, or call the front desk." };
  return { ok: true, message: "Message sent. The front desk will reply soon." };
}
