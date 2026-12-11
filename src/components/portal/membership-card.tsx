import { MembershipBadge } from "@/components/admin/member-badges";
import { Panel } from "@/components/ui/panel";
import type { PortalMembership } from "@/lib/data/portal";
import { daysLeft, membershipState } from "@/lib/domain/membership";
import { formatDate } from "@/lib/format";

/** The membership that matters now: plan, dates and how many days are left. */
export function MembershipCard({ membership, today }: { membership: PortalMembership | null; today: string }) {
  if (!membership) {
    return (
      <Panel className="p-5">
        <p className="text-sm text-smoke">Membership</p>
        <p className="mt-1 text-xl font-bold text-chalk">No membership yet</p>
        <p className="mt-1 text-sm text-ash">Ask at the front desk to choose a plan.</p>
      </Panel>
    );
  }
  const state = membershipState(membership.end_date, today);
  const left = daysLeft(membership.end_date, today);
  const upcoming = membership.start_date > today;
  return (
    <Panel className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-smoke">Membership</p>
          <p className="mt-1 text-2xl font-extrabold text-chalk">{membership.plan_name}</p>
        </div>
        {upcoming ? null : <MembershipBadge state={state} />}
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
        <div><dt className="text-smoke">Started</dt><dd className="mt-0.5 font-semibold text-chalk">{formatDate(membership.start_date)}</dd></div>
        <div><dt className="text-smoke">Ends</dt><dd className="mt-0.5 font-semibold text-chalk">{formatDate(membership.end_date)}</dd></div>
        <div>
          <dt className="text-smoke">{upcoming ? "Starts in" : "Days left"}</dt>
          <dd className="mt-0.5 font-semibold tabular-nums text-chalk">
            {upcoming ? `${daysLeft(membership.start_date, today)} days` : left < 0 ? "Ended" : left === 0 ? "Last day" : left}
          </dd>
        </div>
      </dl>
      {state === "expired" && !upcoming ? <p className="mt-4 text-sm text-red-bright">Your membership has ended. Renew at the front desk to keep training.</p> : state === "expiring" ? <p className="mt-4 text-sm text-partial">Ending soon. Renew at the front desk so your training isn&apos;t interrupted.</p> : null}
    </Panel>
  );
}
