import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { monthStart, todayInDhaka } from "@/lib/domain/membership";

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. Run the DB tests with npm run test:db.`);
  return value;
}

const options = { auth: { persistSession: false, autoRefreshToken: false } };

export function anonClient(): SupabaseClient {
  return createClient(env("SUPABASE_TEST_URL"), env("SUPABASE_TEST_ANON_KEY"), options);
}

export function serviceClient(): SupabaseClient {
  return createClient(env("SUPABASE_TEST_URL"), env("SUPABASE_TEST_SERVICE_KEY"), options);
}

export async function signedIn(email: string, password: string): Promise<SupabaseClient> {
  const client = anonClient();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`Sign-in failed for ${email}: ${error.message}`);
  return client;
}

export const DEMO = {
  admin: { email: "admin@naturalfitness.test", password: "NaturalAdmin#2026" },
  trainer: { email: "trainer@naturalfitness.test", password: "NaturalTrainer#2026" },
  member: { email: "member@naturalfitness.test", password: "NaturalMember#2026" },
} as const;

export function randomPhone(): string {
  return "017" + String(Math.floor(Math.random() * 1e8)).padStart(8, "0");
}

export async function newMember(
  overrides: Record<string, unknown> = {},
): Promise<{ id: string; member_code: string }> {
  const { data, error } = await serviceClient()
    .from("members")
    .insert({ full_name: "Test Member", phone: randomPhone(), gender: "male", ...overrides })
    .select("id, member_code")
    .single();
  if (error) throw new Error(`newMember: ${error.message}`);
  return data;
}

export async function newCharge(memberId: string, amount: number): Promise<string> {
  const { data, error } = await serviceClient()
    .from("charges")
    .insert({
      member_id: memberId,
      kind: "other",
      description: "Test charge",
      period_month: monthStart(todayInDhaka()),
      amount,
    })
    .select("id")
    .single();
  if (error) throw new Error(`newCharge: ${error.message}`);
  return data.id;
}

export function dhakaTomorrow(): string {
  const d = new Date(`${todayInDhaka()}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
