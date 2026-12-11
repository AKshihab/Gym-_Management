import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { MembershipBadge } from "@/components/admin/member-badges";
import { Pagination } from "@/components/admin/pagination";
import { RecordPaymentDialog } from "@/components/admin/record-payment-dialog";
import { StatCard } from "@/components/admin/stat-card";
import { buttonVariants } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { EmptyState, PanelSkeleton } from "@/components/ui/states";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { requireRole } from "@/lib/auth/session";
import { DUE_SORTS, expiryAlerts, listDues, parseDueFilter } from "@/lib/data/admin/dues";
import { parseListParams, type SearchParams } from "@/lib/data/admin/list-params";
import { openCharges } from "@/lib/data/admin/payments";
import { addDays, daysLeft, todayInDhaka } from "@/lib/domain/membership";
import { formatBDT, formatDate, formatMonth } from "@/lib/format";

export default function DuesPage({ searchParams }: PageProps<"/admin/dues">) {
  return (
    <AdminPage title="Due management" description="Who owes money, how much, and since when. Record a payment straight from the list.">
      <Suspense fallback={<PanelSkeleton rows={10} />}>
        <DueList searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<PanelSkeleton rows={5} />}>
        <ExpiryAlerts />
      </Suspense>
    </AdminPage>
  );
}

async function DueList({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRole(["admin"]);
  const sp = await searchParams;
  const params = parseListParams(sp, { sorts: DUE_SORTS, defaultSort: "amount" });
  const filter = parseDueFilter(sp);
  const { rows, total, sum } = await listDues(params, filter);
  const today = todayInDhaka();
  const chargesById = Object.fromEntries(await Promise.all(rows.map(async (r) => [r.id, await openCharges(r.id)] as const)));
  const filtered = Boolean(params.q || filter.min !== undefined || filter.max !== undefined || filter.state);

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <StatCard label={filtered ? "Outstanding (matching)" : "Total outstanding"} value={formatBDT(sum)} tone={sum > 0 ? "bad" : "neutral"} hint={`${total} ${total === 1 ? "member owes" : "members owe"}`} />
      </div>
      <Panel>
        <Form action="/admin/dues" className="grid gap-3 border-b border-iron p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-[minmax(200px,1.4fr)_repeat(4,minmax(0,1fr))_auto]">
          <label htmlFor="due-q" className="sr-only">Search</label>
          <Input id="due-q" name="q" type="search" defaultValue={params.q} placeholder="Name, phone or NFG-0042" autoComplete="off" className="sm:col-span-2 lg:col-span-1" />
          <label htmlFor="due-min" className="sr-only">Owes at least</label>
          <Input id="due-min" name="min" type="number" min={0} placeholder="Min ৳" defaultValue={filter.min ?? ""} />
          <label htmlFor="due-max" className="sr-only">Owes at most</label>
          <Input id="due-max" name="max" type="number" min={0} placeholder="Max ৳" defaultValue={filter.max ?? ""} />
          <label htmlFor="due-state" className="sr-only">Membership</label>
          <Select id="due-state" name="state" defaultValue={filter.state ?? ""}>
            <option value="">Any membership</option>
            <option value="active">Active</option>
            <option value="expiring">Expiring soon</option>
            <option value="expired">Expired</option>
          </Select>
          <label htmlFor="due-sort" className="sr-only">Sort</label>
          <Select id="due-sort" name="sort" defaultValue={params.sort}>
            <option value="amount">Sort: most due</option>
            <option value="oldest">Sort: oldest unpaid</option>
          </Select>
          <button type="submit" className={buttonVariants({ variant: "outline" })}>
            Filter
          </button>
        </Form>
        {rows.length === 0 ? (
          filtered ? (
            <EmptyState title="No one matches." body="Widen the amount range or clear the filters." action={<Link href="/admin/dues" className={buttonVariants({ variant: "outline", size: "sm" })}>Clear filters</Link>} />
          ) : (
            <EmptyState title="Nobody owes anything." body="Unpaid charges show up here as soon as a membership is assigned." />
          )
        ) : (
          <Table>
            <THead>
              <Tr>
                <Th>Member</Th>
                <Th>Plan</Th>
                <Th>Membership</Th>
                <Th>Unpaid since</Th>
                <Th>Last paid</Th>
                <Th className="text-right">Due</Th>
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              </Tr>
            </THead>
            <TBody>
              {rows.map((r) => (
                <Tr key={r.id}>
                  <Td>
                    <Link href={`/admin/members/${r.id}`} className="font-semibold text-chalk hover:underline">
                      {r.full_name}
                    </Link>
                    <span className="block text-xs text-smoke">
                      {r.member_code}, {r.phone}
                    </span>
                  </Td>
                  <Td className="text-ash">{r.current_plan_name ?? "None"}</Td>
                  <Td>
                    <div className="flex flex-wrap items-center gap-2">
                      <MembershipBadge state={r.membership_state} />
                      {r.membership_end ? <span className="text-xs text-smoke">{formatDate(r.membership_end)}</span> : null}
                    </div>
                  </Td>
                  <Td className="whitespace-nowrap">{r.oldest_due_month ? formatMonth(r.oldest_due_month) : ""}</Td>
                  <Td className="whitespace-nowrap text-ash">{r.last_paid_on ? formatDate(r.last_paid_on) : "Never"}</Td>
                  <Td className="text-right font-semibold text-red-bright">{formatBDT(r.total_due)}</Td>
                  <Td>
                    <div className="flex justify-end gap-2">
                      <RecordPaymentDialog member={{ id: r.id, member_code: r.member_code, full_name: r.full_name }} charges={chargesById[r.id]} today={today} size="sm" variant="outline" label="Record payment" />
                      <Link href={`/admin/members/${r.id}?tab=billing`} className={buttonVariants({ variant: "ghost", size: "sm" })}>
                        History
                      </Link>
                    </div>
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
        <Pagination
          page={params.page}
          pageSize={params.pageSize}
          total={total}
          basePath="/admin/dues"
          params={{ q: params.q || undefined, min: filter.min?.toString(), max: filter.max?.toString(), state: filter.state, sort: params.sort === "amount" ? undefined : params.sort }}
        />
      </Panel>
    </>
  );
}

async function ExpiryAlerts() {
  await requireRole(["admin"]);
  const today = todayInDhaka();
  const { ending, lapsed } = await expiryAlerts(today, addDays(today, 7), addDays(today, -30));
  const list = (rows: typeof ending, empty: string) =>
    rows.length === 0 ? (
      <EmptyState title={empty} className="py-6" />
    ) : (
      <ul className="divide-y divide-iron">
        {rows.map((r) => {
          const left = daysLeft(r.membership_end, today);
          return (
            <li key={r.id} className="flex items-center justify-between gap-3 px-5 py-3">
              <div className="min-w-0">
                <Link href={`/admin/members/${r.id}`} className="font-semibold text-chalk hover:underline">
                  {r.full_name}
                </Link>
                <p className="text-sm text-smoke">
                  {r.member_code}
                  {r.current_plan_name ? `, ${r.current_plan_name}` : ""}
                  {r.total_due > 0 ? `, owes ${formatBDT(r.total_due)}` : ""}
                </p>
              </div>
              <p className={left < 0 ? "text-sm whitespace-nowrap text-red-bright" : "text-sm whitespace-nowrap text-partial"}>
                {left < 0 ? `Ended ${formatDate(r.membership_end)}` : left === 0 ? "Ends today" : `Ends ${formatDate(r.membership_end)}`}
              </p>
            </li>
          );
        })}
      </ul>
    );
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel>
        <PanelHeader title="Ending in the next 7 days" description="Remind them to renew before the last day." />
        {list(ending, "No memberships end this week.")}
      </Panel>
      <Panel>
        <PanelHeader title="Ended in the last 30 days" description="Lapsed members who may come back with a call." />
        {list(lapsed, "No memberships ended this month.")}
      </Panel>
    </div>
  );
}
