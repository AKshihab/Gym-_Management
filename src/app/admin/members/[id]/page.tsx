import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { Pencil } from "lucide-react";
import { AdminPage } from "@/components/admin/admin-page";
import { AddChargeDialog } from "@/components/admin/add-charge-dialog";
import { AssignMembershipDialog } from "@/components/admin/assign-membership-dialog";
import { ChargesTable } from "@/components/admin/charges-table";
import { RecordPaymentDialog } from "@/components/admin/record-payment-dialog";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { AccountStatusBadge, MemberAvatar, MembershipBadge } from "@/components/admin/member-badges";
import { MemberLoginDialog } from "@/components/admin/member-login-dialog";
import { MemberPhotoUpload } from "@/components/admin/member-photo-upload";
import { MemberQr } from "@/components/admin/member-qr";
import { AssignWorkoutDialog } from "@/components/admin/assign-workout-dialog";
import { buttonVariants } from "@/components/ui/button";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { EmptyState, Notice, PanelSkeleton, Skeleton } from "@/components/ui/states";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { requireRole } from "@/lib/auth/session";
import { getMember, getMemberFormOptions } from "@/lib/data/admin/members";
import { getMemberBilling, openCharges } from "@/lib/data/admin/payments";
import { memberPhotoUrl } from "@/lib/data/member-photo";
import { getPlan, listPlans, trainerOptions } from "@/lib/data/admin/workouts";
import { groupByDay } from "@/lib/domain/workouts";
import { daysLeft, nextStartDate, todayInDhaka } from "@/lib/domain/membership";
import { formatBDT, formatDate, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  archiveMember,
  assignMembership,
  createMemberLogin,
  deleteMember,
  resetMemberPassword,
  restoreMember,
  uploadMemberPhoto,
} from "../actions";
import { addCharge } from "../../payments/actions";

const TABS = [
  { key: "overview", label: "Overview", adminOnly: false },
  { key: "billing", label: "Billing", adminOnly: true },
  { key: "attendance", label: "Attendance", adminOnly: false },
  { key: "workout", label: "Workout", adminOnly: false },
] as const;
type TabKey = (typeof TABS)[number]["key"];

const load = cache(async (id: string) => {
  const session = await requireRole(["admin", "trainer"]);
  const detail = await getMember(id);
  if (!detail) notFound();
  return { session, detail, isAdmin: session.role === "admin" };
});

export default function MemberPage({ params, searchParams }: PageProps<"/admin/members/[id]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <MemberDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function DetailSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8">
      <Skeleton className="h-20 w-full max-w-md" />
      <div className="mt-6">
        <PanelSkeleton rows={6} />
      </div>
    </div>
  );
}

async function MemberDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { detail, isAdmin } = await load(id);
  const m = detail.member;
  const name = m.full_name ?? "Member";
  const archived = Boolean(m.archived_at);
  const rawTab = typeof sp.tab === "string" ? sp.tab : "overview";
  const tabs = TABS.filter((t) => isAdmin || !t.adminOnly);
  const tab: TabKey = tabs.some((t) => t.key === rawTab) ? (rawTab as TabKey) : "overview";
  const photo = await memberPhotoUrl(m.photo_path);

  return (
    <AdminPage
      title={name}
      description={
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-ash">{m.member_code}</span>
          <MembershipBadge state={m.membership_state} />
          {archived || m.status !== "active" ? <AccountStatusBadge status={m.status} archived={archived} /> : null}
        </span>
      }
      actions={
        isAdmin ? (
          <>
            <Link href={`/admin/members/${id}/edit`} className={buttonVariants({ variant: "outline", size: "sm" })}>
              <Pencil aria-hidden />
              Edit
            </Link>
            {archived ? (
              <ConfirmButton
                action={restoreMember.bind(null, id)}
                label="Restore"
                title={`Restore ${name}?`}
                body="They return to the member lists and can sign in to the portal again."
                confirmLabel="Restore member"
              />
            ) : (
              <ConfirmButton
                action={archiveMember.bind(null, id)}
                label="Archive"
                title={`Archive ${name}?`}
                body="They won't appear in lists; their history is kept."
                confirmLabel="Archive member"
              />
            )}
            <ConfirmButton
              action={deleteMember.bind(null, id)}
              variant="danger"
              label="Delete"
              title={`Delete ${name} for good?`}
              body="This removes the member, their visits and their portal login. Members with charges or payments can't be deleted; archive them instead."
              confirmLabel="Delete member"
            />
          </>
        ) : null
      }
    >
      {sp.notice === "plan-failed" ? <Notice tone="warn">The member was saved, but the membership wasn&apos;t added. Assign it from Billing.</Notice> : null}
      {(sp.notice === "login-mailed" || sp.login === "login-mailed") ? <Notice tone="success">Login created. The sign-in details were emailed to the member.</Notice> : null}
      {(sp.notice === "login-not-mailed" || sp.login === "login-not-mailed") ? <Notice tone="warn">Login created, but the email wasn&apos;t sent (email isn&apos;t set up). Share the password with the member in person.</Notice> : null}
      {(sp.notice === "login-mail-failed" || sp.login === "login-mail-failed") ? <Notice tone="warn">Login created, but the email couldn&apos;t be sent. Share the password with the member in person.</Notice> : null}

      <nav aria-label="Member sections" className="flex gap-1 overflow-x-auto border-b border-iron">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.key === "overview" ? `/admin/members/${id}` : `/admin/members/${id}?tab=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn(
              "-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors",
              tab === t.key ? "border-red text-chalk" : "border-transparent text-smoke hover:text-chalk",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "overview" ? <OverviewTab id={id} photo={photo} /> : null}
      {tab === "billing" ? <BillingTab id={id} /> : null}
      {tab === "attendance" ? <AttendanceTab id={id} /> : null}
      {tab === "workout" ? <WorkoutTab id={id} /> : null}
    </AdminPage>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-sm text-smoke">{label}</dt>
      <dd className="text-chalk">{children || <span className="text-smoke">Not given</span>}</dd>
    </div>
  );
}

async function OverviewTab({ id, photo }: { id: string; photo: string | null }) {
  const { detail, isAdmin } = await load(id);
  const m = detail.member;
  const today = todayInDhaka();
  const left = m.membership_end ? daysLeft(m.membership_end, today) : null;
  const plans = isAdmin ? (await getMemberFormOptions()).plans : [];

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_1.3fr]">
      <Panel>
        <PanelHeader title="Profile" />
        <PanelBody className="flex flex-col gap-5">
          <div className="flex items-center gap-4">
            <MemberAvatar name={m.full_name ?? ""} url={photo} size={96} />
            {isAdmin ? <MemberPhotoUpload action={uploadMemberPhoto.bind(null, id)} hasPhoto={Boolean(m.photo_path)} /> : null}
          </div>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Detail label="Phone">{m.phone}</Detail>
            <Detail label="Email">{m.email}</Detail>
            <Detail label="Gender">{m.gender ? m.gender[0].toUpperCase() + m.gender.slice(1) : null}</Detail>
            <Detail label="Age">{m.age}</Detail>
            <Detail label="Blood group">{m.blood_group}</Detail>
            <Detail label="Joined">{formatDate(m.joining_date)}</Detail>
            <Detail label="Trainer">{m.trainer_name}</Detail>
            <Detail label="Address">{m.address}</Detail>
            <Detail label="Emergency contact">{m.emergency_contact_name ? `${m.emergency_contact_name}${m.emergency_contact_phone ? `, ${m.emergency_contact_phone}` : ""}` : null}</Detail>
          </dl>
          {m.notes ? (
            <div>
              <p className="text-sm text-smoke">Staff notes</p>
              <p className="mt-0.5 whitespace-pre-line text-ash">{m.notes}</p>
            </div>
          ) : null}
        </PanelBody>
      </Panel>

      <div className="flex flex-col gap-6">
        <Panel>
          <PanelHeader
            title="Membership"
            actions={isAdmin ? <AssignMembershipDialog action={assignMembership.bind(null, id)} plans={plans} defaultStart={nextStartDate(m.membership_end, today)} label={m.membership_end ? "Renew or add" : "Assign membership"} /> : null}
          />
          <PanelBody>
            {m.membership_end ? (
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-lg font-semibold text-chalk">{m.current_plan_name}</p>
                  <p className="text-ash">
                    {formatDate(m.membership_start)} to {formatDate(m.membership_end)}
                  </p>
                </div>
                <p className={cn("text-sm", left !== null && left < 0 ? "text-red-bright" : left !== null && left <= 7 ? "text-partial" : "text-smoke")}>
                  {left === null ? "" : left < 0 ? `Expired ${-left} ${-left === 1 ? "day" : "days"} ago` : left === 0 ? "Last day today" : `${left} ${left === 1 ? "day" : "days"} left`}
                </p>
              </div>
            ) : (
              <p className="text-smoke">No membership yet.{isAdmin ? " Assign one to start charging." : ""}</p>
            )}
          </PanelBody>
        </Panel>

        {isAdmin ? (
          <Panel>
            <PanelHeader title="Money" actions={<Link href={`/admin/members/${id}?tab=billing`} className="text-sm text-ash hover:text-chalk">Billing</Link>} />
            <PanelBody className="flex flex-wrap gap-8">
              <div>
                <p className="text-sm text-smoke">Due now</p>
                <p className={cn("text-2xl font-semibold tabular-nums", Number(m.total_due) > 0 ? "text-red-bright" : "text-chalk")}>{formatBDT(m.total_due)}</p>
              </div>
              <div>
                <p className="text-sm text-smoke">Open charges</p>
                <p className="text-2xl font-semibold tabular-nums text-chalk">{detail.charges.filter((c) => Number(c.balance) > 0).length}</p>
              </div>
            </PanelBody>
          </Panel>
        ) : null}

        <Panel>
          <PanelHeader title="Check-in card" />
          <PanelBody>
            <MemberQr code={m.member_code ?? ""} name={m.full_name ?? ""} />
          </PanelBody>
        </Panel>

        {isAdmin ? (
          <Panel>
            <PanelHeader title="Member portal" />
            <PanelBody className="flex flex-col items-start gap-3">
              <p className="text-ash">
                {detail.hasLogin ? "This member can sign in to see their plan, payments and workout." : "No portal login yet. Create one so they can see their plan, payments and workout."}
              </p>
              <MemberLoginDialog
                mode={detail.hasLogin ? "reset" : "create"}
                action={detail.hasLogin ? resetMemberPassword.bind(null, id) : createMemberLogin.bind(null, id)}
                defaultEmail={m.email}
                memberName={m.full_name ?? "this member"}
              />
            </PanelBody>
          </Panel>
        ) : null}
      </div>
    </div>
  );
}

async function BillingTab({ id }: { id: string }) {
  const { detail } = await load(id);
  const today = todayInDhaka();
  const [plans, billing, open] = await Promise.all([getMemberFormOptions().then((o) => o.plans), getMemberBilling(id), openCharges(id)]);
  const m = detail.member;
  return (
    <div className="flex flex-col gap-6">
      <Panel>
        <PanelHeader
          title="Charges and payments"
          description={`Owes ${formatBDT(m.total_due)} in total. Each payment is listed under the charge it paid.`}
          actions={
            <>
              <AddChargeDialog action={addCharge.bind(null, id)} month={today.slice(0, 7)} />
              <RecordPaymentDialog member={{ id, member_code: m.member_code ?? "", full_name: m.full_name ?? "" }} charges={open} today={today} size="sm" />
            </>
          }
        />
        <ChargesTable charges={billing} />
      </Panel>

      <Panel>
        <PanelHeader
          title="Memberships"
          actions={<AssignMembershipDialog action={assignMembership.bind(null, id)} plans={plans} defaultStart={nextStartDate(detail.member.membership_end, today)} label="Renew or add" />}
        />
        {detail.memberships.length === 0 ? (
          <EmptyState title="No memberships yet." />
        ) : (
          <Table>
            <THead>
              <Tr>
                <Th>Plan</Th>
                <Th>From</Th>
                <Th>Until</Th>
                <Th className="text-right">Price</Th>
              </Tr>
            </THead>
            <TBody>
              {detail.memberships.map((ms) => (
                <Tr key={ms.id}>
                  <Td className="font-semibold text-chalk">{ms.plan_name}</Td>
                  <Td>{formatDate(ms.start_date)}</Td>
                  <Td>{formatDate(ms.end_date)}</Td>
                  <Td className="text-right">{formatBDT(ms.price)}</Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
      </Panel>
    </div>
  );
}

async function AttendanceTab({ id }: { id: string }) {
  const { detail } = await load(id);
  return (
    <Panel>
      <PanelHeader title="Recent visits" description="The last 30 check-ins." />
      {detail.visits.length === 0 ? (
        <EmptyState title="No visits yet." body="Check-ins from the Attendance page show up here." />
      ) : (
        <Table>
          <THead>
            <Tr>
              <Th>Date</Th>
              <Th>In</Th>
              <Th>Out</Th>
            </Tr>
          </THead>
          <TBody>
            {detail.visits.map((v) => (
              <Tr key={v.id}>
                <Td>{formatDate(v.visit_date)}</Td>
                <Td>{formatTime(v.check_in_at)}</Td>
                <Td className="text-ash">{v.check_out_at ? `${formatTime(v.check_out_at)}${v.auto_closed ? " (closed at night)" : ""}` : "Still inside"}</Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      )}
    </Panel>
  );
}

async function WorkoutTab({ id }: { id: string }) {
  const { detail } = await load(id);
  const w = detail.workout;
  if (!w) {
    const [plans, trainers] = await Promise.all([listPlans(), trainerOptions()]);
    return (
      <Panel>
        <PanelHeader title="Current workout" />
        <EmptyState
          title="No workout assigned."
          body="Give this member a weekly plan to follow."
          action={
            <AssignWorkoutDialog
            memberId={id}
            today={todayInDhaka()}
            members={[{ id, label: `${detail.member.full_name} (${detail.member.member_code})` }]}
            plans={plans.map((p) => ({ id: p.id, label: p.name }))}
            trainers={trainers.map((t) => ({ id: t.id, label: t.full_name }))}
          />
          }
        />
      </Panel>
    );
  }
  const plan = await getPlan(w.plan_id);
  const days = plan ? groupByDay(plan.items).filter((d) => d.items.length > 0) : [];
  return (
    <Panel>
      <PanelHeader
        title="Current workout"
        actions={
          <>
            <Link href={`/admin/workouts/progress?member=${id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>Progress</Link>
            <Link href={`/admin/workouts/plans/${w.plan_id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>Open plan</Link>
          </>
        }
      />
      <PanelBody className="flex flex-col gap-5">
        <div>
          <p className="text-lg font-semibold text-chalk">{w.plan_name}</p>
          <p className="text-ash">
            From {formatDate(w.start_date)}
            {w.end_date ? ` to ${formatDate(w.end_date)}` : ""}
            {w.trainer_name ? `, with ${w.trainer_name}` : ""}
          </p>
          {w.notes ? <p className="mt-2 text-smoke">{w.notes}</p> : null}
        </div>
        {days.length === 0 ? <p className="text-smoke">This plan has no exercises yet.</p> : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {days.map((d) => (
              <div key={d.day} className="rounded-panel border border-iron p-4">
                <p className="font-semibold text-chalk">{d.label}</p>
                <ul className="mt-2 flex flex-col gap-1.5 text-sm">
                  {d.items.map((it) => (
                    <li key={it.id} className="flex justify-between gap-3">
                      <span className="text-ash">{it.exercise.name}</span>
                      <span className="whitespace-nowrap text-smoke">{it.sets} × {it.reps}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </PanelBody>
    </Panel>
  );
}
