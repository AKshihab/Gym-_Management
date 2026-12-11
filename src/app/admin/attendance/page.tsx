import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { Download, ScanLine } from "lucide-react";
import { AdminPage } from "@/components/admin/admin-page";
import { AttendanceTable } from "@/components/admin/attendance-table";
import { AttendanceChart } from "@/components/admin/charts/attendance-chart";
import { CheckInSearch } from "@/components/admin/check-in-search";
import { Pagination } from "@/components/admin/pagination";
import { StatCard } from "@/components/admin/stat-card";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { EmptyState, PanelSkeleton } from "@/components/ui/states";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { getSession, requireRole } from "@/lib/auth/session";
import { attendanceStats, HISTORY_SORTS, listAttendance, monthVisits, parseHistoryFilter, todayVisits } from "@/lib/data/admin/attendance";
import { parseListParams, type SearchParams } from "@/lib/data/admin/list-params";
import { monthlyAttendanceSummary } from "@/lib/domain/attendance";
import { todayInDhaka } from "@/lib/domain/membership";
import { formatDate, formatMonth } from "@/lib/format";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "today", label: "Today" },
  { key: "history", label: "History" },
  { key: "report", label: "Monthly report" },
] as const;
type Tab = (typeof TABS)[number]["key"];

export default function AttendancePage({ searchParams }: PageProps<"/admin/attendance">) {
  return (
    <AdminPage
      title="Attendance"
      description="Check members in at the desk or by scanning their card."
      actions={
        <Link href="/admin/attendance/scan" className={buttonVariants({ variant: "outline" })}>
          <ScanLine aria-hidden />
          Scan cards
        </Link>
      }
    >
      <Suspense fallback={<PanelSkeleton rows={8} />}>
        <Body searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}

async function Body({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRole(["admin", "trainer"]);
  const sp = await searchParams;
  const raw = typeof sp.tab === "string" ? sp.tab : "today";
  const tab: Tab = TABS.some((t) => t.key === raw) ? (raw as Tab) : "today";
  return (
    <>
      <nav aria-label="Attendance sections" className="flex gap-1 overflow-x-auto border-b border-iron">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.key === "today" ? "/admin/attendance" : `/admin/attendance?tab=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn("-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors", tab === t.key ? "border-red text-chalk" : "border-transparent text-smoke hover:text-chalk")}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {tab === "today" ? <TodayTab /> : tab === "history" ? <HistoryTab sp={sp} /> : <ReportTab sp={sp} />}
    </>
  );
}

async function TodayTab() {
  const today = todayInDhaka();
  const [stats, visits] = await Promise.all([attendanceStats(today), todayVisits(today)]);
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Visitors today" value={stats.today} />
        <StatCard label="Inside now" value={stats.insideNow} tone={stats.insideNow > 0 ? "good" : "neutral"} />
        <StatCard label="Daily average this month" value={stats.monthlyAverage} />
      </div>
      <Panel>
        <PanelHeader title="Check in" description="Expired members can still come in; the desk sees the date it ended." />
        <PanelBody>
          <CheckInSearch />
        </PanelBody>
      </Panel>
      <Panel>
        <PanelHeader title={`Today, ${formatDate(today)}`} />
        {visits.length === 0 ? <EmptyState title="No one has checked in yet today." /> : <AttendanceTable rows={visits} />}
      </Panel>
    </>
  );
}

async function HistoryTab({ sp }: { sp: SearchParams }) {
  const params = parseListParams(sp, { sorts: HISTORY_SORTS, defaultSort: "newest", pageSize: 25 });
  const filter = parseHistoryFilter(params.get);
  const { rows, total } = await listAttendance(params, filter);
  return (
    <Panel>
      <Form action="/admin/attendance" className="grid gap-3 border-b border-iron p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-[minmax(200px,1.5fr)_1fr_1fr_auto]">
        <input type="hidden" name="tab" value="history" />
        {filter.memberId ? <input type="hidden" name="member" value={filter.memberId} /> : null}
        <label htmlFor="h-q" className="sr-only">Member</label>
        <Input id="h-q" name="q" type="search" defaultValue={params.q} placeholder="Member name or NFG-0042" autoComplete="off" className="sm:col-span-2 lg:col-span-1" />
        <label htmlFor="h-from" className="sr-only">From</label>
        <Input id="h-from" name="from" type="date" defaultValue={filter.from ?? ""} aria-label="From date" />
        <label htmlFor="h-to" className="sr-only">To</label>
        <Input id="h-to" name="to" type="date" defaultValue={filter.to ?? ""} aria-label="To date" />
        <button type="submit" className={buttonVariants({ variant: "outline" })}>
          Filter
        </button>
      </Form>
      {rows.length === 0 ? <EmptyState title="No visits in this range." body="Widen the dates or clear the member search." /> : <AttendanceTable rows={rows} showDate />}
      <Pagination
        page={params.page}
        pageSize={params.pageSize}
        total={total}
        basePath="/admin/attendance"
        params={{ tab: "history", q: params.q || undefined, from: filter.from, to: filter.to, member: filter.memberId }}
      />
    </Panel>
  );
}

async function ReportTab({ sp }: { sp: SearchParams }) {
  const raw = typeof sp.month === "string" && /^\d{4}-\d{2}$/.test(sp.month) ? sp.month : todayInDhaka().slice(0, 7);
  const month = `${raw}-01`;
  const { rows, names } = await monthVisits(month);
  const s = monthlyAttendanceSummary(rows, month);
  const members = Object.entries(s.daysByMember)
    .map(([id, days]) => ({ id, days, ...names[id] }))
    .sort((a, b) => b.days - a.days || a.full_name.localeCompare(b.full_name));
  const session = await getSession();

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Form action="/admin/attendance" className="flex items-end gap-2">
          <input type="hidden" name="tab" value="report" />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="r-month" className="text-sm font-medium text-ash">Month</label>
            <Input id="r-month" name="month" type="month" defaultValue={raw} className="w-48" />
          </div>
          <button type="submit" className={buttonVariants({ variant: "outline" })}>Show</button>
        </Form>
        {session?.role === "admin" ? (
          <a href={`/api/reports/attendance?month=${raw}`} className={buttonVariants({ variant: "outline" })}>
            <Download aria-hidden />
            Download Excel
          </a>
        ) : null}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Visits" value={s.totalVisits} />
        <StatCard label="Members who came" value={s.uniqueMembers} />
        <StatCard label="Busiest day" value={s.busiestDay ? formatDate(s.busiestDay.date) : "None"} hint={s.busiestDay ? `${s.busiestDay.count} members` : undefined} />
        <StatCard label="Average per open day" value={(() => { const open = s.daily.filter((d) => d.count > 0); return open.length ? Math.round((open.reduce((a, d) => a + d.count, 0) / open.length) * 10) / 10 : 0; })()} />
      </div>
      <Panel>
        <PanelHeader title={`Members per day, ${formatMonth(month)}`} />
        <PanelBody>
          <AttendanceChart data={s.daily} />
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-ash hover:text-chalk">Show as table</summary>
            <Table className="mt-2">
              <THead>
                <Tr>
                  <Th>Date</Th>
                  <Th className="text-right">Members</Th>
                </Tr>
              </THead>
              <TBody>
                {s.daily.map((d) => (
                  <Tr key={d.date}>
                    <Td>{formatDate(d.date)}</Td>
                    <Td className="text-right">{d.count}</Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          </details>
        </PanelBody>
      </Panel>
      <Panel>
        <PanelHeader title="Days attended" description="Each member counts once per day." />
        {members.length === 0 ? (
          <EmptyState title="No visits this month." />
        ) : (
          <Table>
            <THead>
              <Tr>
                <Th>Member</Th>
                <Th>Member ID</Th>
                <Th className="text-right">Days</Th>
              </Tr>
            </THead>
            <TBody>
              {members.map((m) => (
                <Tr key={m.id}>
                  <Td>
                    <Link href={`/admin/members/${m.id}?tab=attendance`} className="font-semibold text-chalk hover:underline">{m.full_name}</Link>
                  </Td>
                  <Td className="text-ash">{m.member_code}</Td>
                  <Td className="text-right font-semibold">{m.days}</Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
      </Panel>
    </>
  );
}

