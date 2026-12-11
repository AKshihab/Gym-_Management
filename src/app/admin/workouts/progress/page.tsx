import Form from "next/form";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { ProgressChart } from "@/components/admin/progress-chart";
import { ProgressLogForm } from "@/components/admin/progress-log-form";
import { WorkoutNav } from "@/components/admin/workout-nav";
import { buttonVariants } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { EmptyState, PanelSkeleton } from "@/components/ui/states";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { requireRole } from "@/lib/auth/session";
import { listExercises, memberOptions, memberProgress } from "@/lib/data/admin/workouts";
import { todayInDhaka } from "@/lib/domain/membership";
import { bestLiftSeries } from "@/lib/domain/workouts";
import { formatDate } from "@/lib/format";

export default function ProgressPage({ searchParams }: PageProps<"/admin/workouts/progress">) {
  return (
    <AdminPage title="Progress" description="Log what a member lifted and watch their best lift climb.">
      <WorkoutNav current="/admin/workouts/progress" />
      <Suspense fallback={<PanelSkeleton rows={6} />}>
        <Body searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}

async function Body({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole(["admin", "trainer"]);
  const sp = await searchParams;
  const memberId = typeof sp.member === "string" ? sp.member : "";
  const [members, exercises] = await Promise.all([memberOptions(), listExercises()]);
  const member = members.find((m) => m.id === memberId);
  const logs = member ? await memberProgress(member.id) : [];
  const logged = [...new Map(logs.filter((l) => l.exercise_id && l.weight_kg !== null).map((l) => [l.exercise_id!, l.exercise_name ?? "Exercise"])).entries()];
  const chartEx = typeof sp.exercise === "string" && logged.some(([id]) => id === sp.exercise) ? sp.exercise : logged[0]?.[0];
  const series = chartEx ? bestLiftSeries(logs, chartEx) : [];
  const chartName = logged.find(([id]) => id === chartEx)?.[1] ?? "";

  return (
    <>
      <Form action="/admin/workouts/progress" className="flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="pr-member" className="text-sm font-medium text-ash">Member</label>
          <Select id="pr-member" name="member" defaultValue={member?.id ?? ""} className="w-72">
            <option value="" disabled>Choose a member</option>
            {members.map((m) => <option key={m.id} value={m.id}>{m.full_name} ({m.member_code})</option>)}
          </Select>
        </div>
        <button type="submit" className={buttonVariants({ variant: "outline" })}>Open</button>
      </Form>

      {!member ? <Panel><EmptyState title="Choose a member to see their progress." /></Panel> : (
        <>
          <Panel>
            <PanelHeader title={`Log for ${member.full_name}`} />
            <PanelBody><ProgressLogForm memberId={member.id} exercises={exercises} today={todayInDhaka()} /></PanelBody>
          </Panel>
          {series.length > 0 ? (
            <Panel>
              <PanelHeader
                title={`Best lift: ${chartName}`}
                actions={logged.length > 1 ? (
                  <Form action="/admin/workouts/progress" className="flex items-center gap-2">
                    <input type="hidden" name="member" value={member.id} />
                    <label htmlFor="pr-ex" className="sr-only">Exercise</label>
                    <Select id="pr-ex" name="exercise" defaultValue={chartEx} className="h-8 w-52 text-sm">
                      {logged.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                    </Select>
                    <button type="submit" className={buttonVariants({ variant: "outline", size: "sm" })}>Show</button>
                  </Form>
                ) : null}
              />
              <PanelBody><ProgressChart data={series} exercise={chartName} /></PanelBody>
            </Panel>
          ) : null}
          <Panel>
            <PanelHeader title="History" />
            {logs.length === 0 ? <EmptyState title="Nothing logged yet." /> : (
              <Table>
                <THead><Tr><Th>Date</Th><Th>Exercise</Th><Th className="text-right">Sets</Th><Th>Reps</Th><Th className="text-right">Weight</Th><Th>Notes</Th></Tr></THead>
                <TBody>
                  {logs.map((l) => (
                    <Tr key={l.id}>
                      <Td className="whitespace-nowrap">{formatDate(l.logged_on)}</Td>
                      <Td className="font-semibold text-chalk">{l.exercise_name ?? "Note"}</Td>
                      <Td className="text-right">{l.sets ?? ""}</Td>
                      <Td>{l.reps ?? ""}</Td>
                      <Td className="text-right">{l.weight_kg !== null ? `${l.weight_kg} kg` : ""}</Td>
                      <Td className="text-ash">{l.notes ?? ""}</Td>
                    </Tr>
                  ))}
                </TBody>
              </Table>
            )}
          </Panel>
        </>
      )}
    </>
  );
}
