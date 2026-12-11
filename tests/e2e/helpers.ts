import { expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

export const DEMO = {
  admin: { email: "admin@naturalfitness.test", password: "NaturalAdmin#2026" },
  trainer: { email: "trainer@naturalfitness.test", password: "NaturalTrainer#2026" },
  member: { email: "member@naturalfitness.test", password: "NaturalMember#2026" },
} as const;

/** Service-role client for test setup only (finding ids); never used to assert what users can see. */
export function serviceClient() {
  const url = process.env.SUPABASE_TEST_URL;
  const key = process.env.SUPABASE_TEST_SERVICE_KEY;
  if (!url || !key) throw new Error("Run the e2e tests with npm run test:e2e so global setup can read the local keys.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function signIn(page: Page, who: keyof typeof DEMO) {
  const portal = who === "member";
  await page.goto(portal ? "/portal/login" : "/login");
  await page.getByLabel("Email").fill(DEMO[who].email);
  await page.getByLabel("Password").fill(DEMO[who].password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(portal ? /\/portal$/ : /\/admin$/);
  await page.waitForLoadState("networkidle");
}

export function randomPhone(): string {
  return "017" + String(Math.floor(Math.random() * 1e8)).padStart(8, "0");
}

/** A payment that belongs to some member other than NFG-0001. */
export async function otherMembersPaymentId(): Promise<string> {
  const db = serviceClient();
  const { data: me } = await db.from("members").select("id").eq("member_code", "NFG-0001").single();
  const { data, error } = await db.from("payments").select("id").neq("member_id", me!.id).limit(1).single();
  if (error || !data) throw new Error(`No payment for another member in the seed: ${error?.message}`);
  return data.id as string;
}
