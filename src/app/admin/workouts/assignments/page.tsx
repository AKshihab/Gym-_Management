import Link from "next/link";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { AssignWorkoutDialog } from "@/components/admin/assign-workout-dialog";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { WorkoutNav } from "@/components/admin/workout-nav";
import { Badge } from "@/components/ui/badge";
import { Panel } from "@/components/ui/panel";
import { EmptyState, PanelSkeleton } from "@/components/ui/states";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { requireRole } from "@/lib/auth/session";
import { listAssignments, listPlans, memberOptions, trainerOptions } from "@/lib/data/admin/workouts";
import { todayInDhaka } from "@/lib/domain/membership";
import { formatDate } from "@/lib/format";
import { endAssignment } from "../actions";

export default function AssignmentsPage() {
  return (
    <AdminPage title="Workout assignments" description="Which member follows which plan, and with whom.">
      <WorkoutNav current="/admin/workouts/assignments" />
      <Suspense fallback={<PanelSkeleton rows={8} />}>
        <List />
      </Suspense>
    </AdminPage>
  );
}

async function List() {
  await requireRole(["admin", "trainer"]);
  const [rows, plans, members, trainers] = await Promise.all([listAssignments(false), listPlans(), memberOptions(), trainerOptions()]);
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <AssignWorkoutDialog
          today={todayInDhaka()}
          members={members.map((m) => ({ id: m.id, label: `${m.full_name} (${m.member_code})` }))}
          plans={plans.map((p) => ({ id: p.id, label: p.name }))}
          trainers={trainers.map((t) => ({ id: t.id, label: t.full_name }))}
        />
      </div>
      <Panel>
        {rows.length === 0 ? <EmptyState title="No one has a plan yet." body="Assign one with the button above." /> : (
          <Table>
            <THead><Tr><Th>Member</Th><Th>Plan</Th><Th>Trainer</Th><Th>From</Th><Th>Until</Th><Th>Status</Th><Th><span className="sr-only">Actions</span></Th></Tr></THead>
            <TBody>
              {rows.map((a) => (
                <Tr key={a.id} className={a.is_active ? undefined : "text-smoke"}>
                  <Td>
                    <Link href={`/admin/members/${a.member_id}?tab=workout`} className="font-semibold text-chalk hover:underline">{a.member_name}</Link>
                    <span className="block text-xs text-smoke">{a.member_code}</span>
                  </Td>
                  <Td><Link href={`/admin/workouts/plans/${a.plan_id}`} className="hover:underline">{a.plan_name}</Link></Td>
                  <Td>{a.trainer_name ?? ""}</Td>
                  <Td className="whitespace-nowrap">{formatDate(a.start_date)}</Td>
                  <Td className="whitespace-nowrap">{a.end_date ? formatDate(a.end_date) : "Open"}</Td>
                  <Td>{a.is_active ? <Badge tone="paid">Active</Badge> : <Badge tone="muted">Ended</Badge>}</Td>
                  <Td className="text-right">
                    {a.is_active ? <ConfirmButton action={endAssignment.bind(null, a.id)} variant="ghost" label="End" title={`End ${a.member_name}'s plan?`} body="It stays in their history." confirmLabel="End assignment" /> : null}
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
      </Panel>
    </>
  );
}
