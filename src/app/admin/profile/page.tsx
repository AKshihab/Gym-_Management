import Link from "next/link";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { PasswordForm, ProfileForm } from "@/components/admin/profile-forms";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { EmptyState, PanelSkeleton } from "@/components/ui/states";
import { requireRole } from "@/lib/auth/session";
import { actionLabel, recentActivity } from "@/lib/data/admin/activity";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { changePassword, updateMyProfile } from "./actions";

export default function ProfilePage() {
  return (
    <AdminPage title="Your profile" description="Your name, phone and password.">
      <Suspense fallback={<PanelSkeleton rows={6} />}>
        <Profile />
      </Suspense>
    </AdminPage>
  );
}

async function Profile() {
  const session = await requireRole(["admin", "trainer"]);
  const supabase = await createClient();
  const [{ data: profile }, { data: user }] = await Promise.all([
    supabase.from("profiles").select("full_name, phone").eq("id", session.userId).single(),
    supabase.auth.getUser(),
  ]);
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Panel>
        <PanelHeader title="Details" />
        <PanelBody><ProfileForm action={updateMyProfile} email={user.user?.email ?? ""} values={{ full_name: profile?.full_name ?? session.fullName, phone: profile?.phone ?? null }} /></PanelBody>
      </Panel>
      <Panel>
        <PanelHeader title="Password" />
        <PanelBody><PasswordForm action={changePassword} /></PanelBody>
      </Panel>
      {session.role === "admin" ? <RecentActivity /> : null}
    </div>
  );
}

async function RecentActivity() {
  const rows = await recentActivity(8);
  return (
    <Panel className="xl:col-span-2">
      <PanelHeader title="Recent activity" description="The latest changes made by staff." actions={<Link href="/admin/activity" className="text-sm text-ash hover:text-chalk">Full activity log</Link>} />
      {rows.length === 0 ? <EmptyState title="Nothing recorded yet." /> : (
        <ul className="divide-y divide-iron">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap justify-between gap-2 px-5 py-3 text-sm">
              <span><span className="font-semibold text-chalk">{r.actor_name ?? "Someone"}</span> <span className="text-ash">{actionLabel(r.action).toLowerCase()}</span></span>
              <time dateTime={r.created_at} className="text-smoke">{formatDateTime(r.created_at)}</time>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
