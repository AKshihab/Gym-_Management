import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type TrainerRow = Database["public"]["Tables"]["trainers"]["Row"] & { member_count: number };

export async function listTrainers(): Promise<TrainerRow[]> {
  const supabase = await createClient();
  const [trainers, members] = await Promise.all([
    supabase.from("trainers").select("*").order("sort_order").order("full_name"),
    supabase.from("members").select("trainer_id").is("archived_at", null).not("trainer_id", "is", null),
  ]);
  if (trainers.error) throw new Error(`Could not load trainers: ${trainers.error.message}`);
  const counts = new Map<string, number>();
  for (const m of members.data ?? []) if (m.trainer_id) counts.set(m.trainer_id, (counts.get(m.trainer_id) ?? 0) + 1);
  return (trainers.data ?? []).map((t) => ({ ...t, member_count: counts.get(t.id) ?? 0 }));
}

export type TrainerDetail = {
  trainer: Database["public"]["Tables"]["trainers"]["Row"];
  members: Array<{ id: string; full_name: string; member_code: string; membership_state: string | null }>;
  unassigned: Array<{ id: string; full_name: string; member_code: string }>;
};

export async function getTrainer(id: string): Promise<TrainerDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data: trainer, error } = await supabase.from("trainers").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not load the trainer: ${error.message}`);
  if (!trainer) return null;
  const [members, unassigned] = await Promise.all([
    supabase.from("member_overview").select("id, full_name, member_code, membership_state").eq("trainer_id", id).is("archived_at", null).order("full_name"),
    supabase.from("members").select("id, full_name, member_code").is("trainer_id", null).is("archived_at", null).order("full_name").limit(500),
  ]);
  return {
    trainer,
    members: (members.data ?? []).map((m) => ({ id: m.id as string, full_name: m.full_name as string, member_code: m.member_code as string, membership_state: m.membership_state })),
    unassigned: unassigned.data ?? [],
  };
}
