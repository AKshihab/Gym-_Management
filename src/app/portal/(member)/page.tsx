import Link from "next/link";
import { Suspense } from "react";
import { MemberQr } from "@/components/admin/member-qr";
import { DuesCard } from "@/components/portal/dues-card";
import { MemberIdLine } from "@/components/portal/member-id-line";
import { MembershipCard } from "@/components/portal/membership-card";
import { NotificationsList } from "@/components/portal/notifications-list";
import { Panel } from "@/components/ui/panel";
import { PanelSkeleton } from "@/components/ui/states";
import { requireRole } from "@/lib/auth/session";
import { getPortalData } from "@/lib/data/portal";
import { todayInDhaka } from "@/lib/domain/membership";
import { WEEKDAY_LABEL, weekdayOf } from "@/lib/domain/workouts";

export default function PortalHome() {
  return (
    <Suspense fallback={<PanelSkeleton rows={8} />}>
      <Home />
    </Suspense>
  );
}

async function Home() {
  const session = await requireRole(["member"], "/portal/login");
  const today = todayInDhaka();
  const d = await getPortalData(session, today);
  const day = weekdayOf(today);
  const todays = d.workout?.items.filter((i) => i.day_of_week === day).sort((a, b) => a.position - b.position) ?? [];
  const visitDays = new Set(d.monthVisits.map((v) => v.visit_date)).size;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="heading text-3xl sm:text-4xl">Hi, {d.member.full_name.split(" ")[0]}</h1>
        <MemberIdLine code={d.member.member_code} bloodGroup={d.member.blood_group} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <MembershipCard membership={d.current} today={today} />
        <DuesCard total={d.totalDue} charges={d.openCharges} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel className="p-5">
          <p className="text-sm text-smoke">Visits this month</p>
          <p className="mt-1 text-3xl font-extrabold tabular-nums text-chalk">{visitDays}</p>
          <Link href="/portal/attendance" className="mt-2 inline-block text-sm text-ash underline-offset-2 hover:text-chalk hover:underline">See every visit</Link>
        </Panel>
        <Panel className="p-5">
          <p className="text-sm text-smoke">Today, {WEEKDAY_LABEL[day]}</p>
          {!d.workout ? (
            <p className="mt-1 text-ash">No workout plan yet. Ask a trainer to set one up.</p>
          ) : todays.length === 0 ? (
            <p className="mt-1 text-lg font-semibold text-chalk">Rest day</p>
          ) : (
            <ul className="mt-2 flex flex-col gap-1 text-sm">
              {todays.map((i) => <li key={i.id} className="flex justify-between gap-3"><span className="text-chalk">{i.exercise.name}</span><span className="whitespace-nowrap text-smoke">{i.sets} × {i.reps}</span></li>)}
            </ul>
          )}
          {d.workout ? <Link href="/portal/workout" className="mt-2 inline-block text-sm text-ash underline-offset-2 hover:text-chalk hover:underline">Full week</Link> : null}
        </Panel>
      </div>

      <Panel className="p-5">
        <h2 className="mb-3 font-semibold text-chalk">Your check-in card</h2>
        <MemberQr code={d.member.member_code} name={d.member.full_name} />
      </Panel>

      <Panel><NotificationsList items={d.notifications.items} /></Panel>
    </div>
  );
}
