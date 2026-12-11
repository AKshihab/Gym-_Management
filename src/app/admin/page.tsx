import Link from "next/link";
import { cache, Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { PlanMixChart } from "@/components/admin/charts/plan-mix-chart";
import { RevenueChart } from "@/components/admin/charts/revenue-chart";
import { StatCard } from "@/components/admin/stat-card";
import { Badge } from "@/components/ui/badge";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { EmptyState, PanelSkeleton, Skeleton } from "@/components/ui/states";
import { requireRole } from "@/lib/auth/session";
import { getOverview } from "@/lib/data/admin/overview";
import { formatBDT, formatDate } from "@/lib/format";

const load = cache(async () => {
  const session = await requireRole(["admin", "trainer"]);
  return { session, overview: await getOverview(session) };
});

const METHOD: Record<string, string> = { cash: "Cash", bkash: "bKash", nagad: "Nagad", bank_transfer: "Bank Transfer" };

export default function AdminOverviewPage() {
  return (
    <AdminPage title="Overview" description="Today at the gym, this month's money and who needs a renewal.">
      <Suspense fallback={<StatsSkeleton />}>
        <Stats />
      </Suspense>
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Suspense fallback={<PanelSkeleton rows={6} />}>
          <Revenue />
        </Suspense>
        <Suspense fallback={<PanelSkeleton rows={4} />}>
          <PlanMix />
        </Suspense>
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <Suspense fallback={<PanelSkeleton />}>
          <RecentPayments />
        </Suspense>
        <Suspense fallback={<PanelSkeleton />}>
          <RecentMembers />
        </Suspense>
        <Suspense fallback={<PanelSkeleton />}>
          <Expiring />
        </Suspense>
      </div>
    </AdminPage>
  );
}

function StatsSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <Skeleton key={i} className="h-[92px]" />
      ))}
    </div>
  );
}

async function Stats() {
  const { session, overview } = await load();
  const s = overview.stats;
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Total members" value={s.total_members} />
      <StatCard label="Active" value={s.active_members} tone="good" hint="Membership covers today" />
      <StatCard label="Expired" value={s.expired_members} tone={s.expired_members > 0 ? "warn" : "neutral"} hint="No current membership" />
      <StatCard label="New this month" value={s.new_members_month} />
      <StatCard label="Today's attendance" value={s.today_attendance} hint={`${s.inside_now} inside now`} />
      {session.role === "admin" ? (
        <>
          <StatCard label="Monthly revenue" value={formatBDT(s.monthly_revenue)} hint="Payments and other income" />
          <StatCard label="Total due" value={formatBDT(s.total_due)} tone={Number(s.total_due) > 0 ? "bad" : "neutral"} hint="Unpaid across all members" />
          <StatCard label="Monthly expenses" value={formatBDT(s.monthly_expenses)} />
        </>
      ) : null}
    </div>
  );
}

async function Revenue() {
  const { overview } = await load();
  if (!overview.revenue) return null;
  return (
    <Panel>
      <PanelHeader title="Income and expenses, last 12 months" />
      <PanelBody>
        <RevenueChart data={overview.revenue} />
      </PanelBody>
    </Panel>
  );
}

async function PlanMix() {
  const { overview } = await load();
  return (
    <Panel>
      <PanelHeader title="Active members by plan" />
      <PanelBody>
        {overview.planMix.length === 0 ? (
          <EmptyState title="No active memberships yet." body="Assign a plan from a member's page and it will show here." />
        ) : (
          <PlanMixChart data={overview.planMix} />
        )}
      </PanelBody>
    </Panel>
  );
}

function Row({ href, primary, secondary, right }: { href: string; primary: string; secondary: string; right: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-iron/50">
        <span className="min-w-0">
          <span className="block truncate font-medium text-chalk">{primary}</span>
          <span className="block truncate text-sm text-smoke">{secondary}</span>
        </span>
        <span className="shrink-0 text-right text-sm tabular-nums">{right}</span>
      </Link>
    </li>
  );
}

async function RecentPayments() {
  const { overview } = await load();
  if (!overview.recentPayments) return null;
  return (
    <Panel>
      <PanelHeader title="Recent payments" actions={<Link href="/admin/payments" className="text-sm text-ash hover:text-chalk">All payments</Link>} />
      {overview.recentPayments.length === 0 ? (
        <EmptyState title="No payments yet." body="Record one from a member's page." />
      ) : (
        <ul className="divide-y divide-iron">
          {overview.recentPayments.map((p) => (
            <Row
              key={p.id}
              href={`/admin/members/${p.member_id}`}
              primary={p.member_name}
              secondary={`${METHOD[p.method] ?? p.method}, ${formatDate(p.paid_on)}`}
              right={<span className="font-semibold text-chalk">{formatBDT(p.amount)}</span>}
            />
          ))}
        </ul>
      )}
    </Panel>
  );
}

async function RecentMembers() {
  const { overview } = await load();
  return (
    <Panel>
      <PanelHeader title="New registrations" actions={<Link href="/admin/members" className="text-sm text-ash hover:text-chalk">All members</Link>} />
      {overview.recentMembers.length === 0 ? (
        <EmptyState title="No members yet." body="Add the first member from the Members page." />
      ) : (
        <ul className="divide-y divide-iron">
          {overview.recentMembers.map((m) => (
            <Row
              key={m.id}
              href={`/admin/members/${m.id}`}
              primary={m.full_name}
              secondary={`${m.member_code}${m.current_plan_name ? `, ${m.current_plan_name}` : ", no plan yet"}`}
              right={<span className="text-smoke">{formatDate(m.joining_date)}</span>}
            />
          ))}
        </ul>
      )}
    </Panel>
  );
}

async function Expiring() {
  const { overview } = await load();
  return (
    <Panel>
      <PanelHeader title="Expiring in 14 days" />
      {overview.expiring.length === 0 ? (
        <EmptyState title="No memberships end in the next 14 days." body="Members whose plan is about to end will be listed here." />
      ) : (
        <ul className="divide-y divide-iron">
          {overview.expiring.map((m) => (
            <Row
              key={m.id}
              href={`/admin/members/${m.id}`}
              primary={m.full_name}
              secondary={`${m.member_code}${m.current_plan_name ? `, ${m.current_plan_name}` : ""}`}
              right={<Badge tone="partial">Ends {formatDate(m.membership_end)}</Badge>}
            />
          ))}
        </ul>
      )}
    </Panel>
  );
}
