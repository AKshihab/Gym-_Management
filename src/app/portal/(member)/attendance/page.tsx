import Form from "next/form";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { Panel } from "@/components/ui/panel";
import { EmptyState, PanelSkeleton } from "@/components/ui/states";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { requireRole } from "@/lib/auth/session";
import { portalVisits } from "@/lib/data/portal";
import { monthlyAttendanceSummary, visitDuration } from "@/lib/domain/attendance";
import { todayInDhaka } from "@/lib/domain/membership";
import { formatDate, formatMonth, formatTime } from "@/lib/format";

export default function PortalAttendance({ searchParams }: PageProps<"/portal/attendance">) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="heading text-3xl sm:text-4xl">Visits</h1>
        <p className="mt-1 text-smoke">When you checked in and out.</p>
      </div>
      <Suspense fallback={<PanelSkeleton rows={6} />}>
        <Visits searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Visits({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await requireRole(["member"], "/portal/login");
  const memberId = session.memberId!;
  const sp = await searchParams;
  const today = todayInDhaka();
  const month = typeof sp.month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.month) && sp.month <= today.slice(0, 7) ? sp.month : today.slice(0, 7);
  const visits = await portalVisits(memberId, month);
  const summary = monthlyAttendanceSummary(visits.map((v) => ({ member_id: memberId, visit_date: v.visit_date })), `${month}-01`);
  const days = summary.daysByMember[memberId] ?? 0;
  return (
    <>
      <Form action="/portal/attendance" className="flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="pa-month" className="text-sm font-medium text-ash">Month</label>
          <Input id="pa-month" name="month" type="month" defaultValue={month} max={today.slice(0, 7)} className="w-44" />
        </div>
        <button type="submit" className={buttonVariants({ variant: "outline" })}>Show</button>
      </Form>
      <div className="grid gap-3 sm:grid-cols-2">
        <Panel className="p-5"><p className="text-sm text-smoke">Days you came in {formatMonth(`${month}-01`)}</p><p className="mt-1 text-3xl font-extrabold tabular-nums text-chalk">{days}</p></Panel>
        <Panel className="p-5"><p className="text-sm text-smoke">Check-ins</p><p className="mt-1 text-3xl font-extrabold tabular-nums text-chalk">{visits.length}</p></Panel>
      </div>
      <Panel>
        {visits.length === 0 ? <EmptyState title="No visits this month." /> : (
          <Table>
            <THead><Tr><Th>Date</Th><Th>In</Th><Th>Out</Th><Th>Time inside</Th></Tr></THead>
            <TBody>
              {visits.map((v) => (
                <Tr key={v.id}>
                  <Td className="whitespace-nowrap">{formatDate(v.visit_date)}</Td>
                  <Td className="whitespace-nowrap">{formatTime(v.check_in_at)}</Td>
                  <Td className="whitespace-nowrap">{v.check_out_at ? formatTime(v.check_out_at) : v.auto_closed ? "Closed at end of day" : "Still inside"}</Td>
                  <Td className="whitespace-nowrap">{visitDuration(v.check_in_at, v.check_out_at, v.auto_closed)}</Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
      </Panel>
    </>
  );
}
