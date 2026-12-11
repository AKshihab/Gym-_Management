import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Pencil } from "lucide-react";
import { AdminPage } from "@/components/admin/admin-page";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { MemberAvatar, MembershipBadge, TrainerStatusBadge } from "@/components/admin/member-badges";
import { MemberLoginDialog } from "@/components/admin/member-login-dialog";
import { MemberPhotoUpload } from "@/components/admin/member-photo-upload";
import { AddTrainerMember, RemoveTrainerMember } from "@/components/admin/trainer-member-picker";
import { buttonVariants } from "@/components/ui/button";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { EmptyState, PanelSkeleton } from "@/components/ui/states";
import { requireRole } from "@/lib/auth/session";
import { getTrainer } from "@/lib/data/admin/trainers";
import { createTrainerLogin, deleteTrainer, setTrainerStatus, uploadTrainerPhoto } from "../actions";

export default function TrainerPage({ params }: PageProps<"/admin/trainers/[id]">) {
  return (
    <Suspense fallback={<div className="p-6"><PanelSkeleton rows={6} /></div>}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireRole(["admin", "trainer"]);
  const { id } = await params;
  const d = await getTrainer(id);
  if (!d) notFound();
  const t = d.trainer;
  const isAdmin = session.role === "admin";

  return (
    <AdminPage
      title={t.full_name}
      description={<span className="flex flex-wrap items-center gap-2"><span className="text-ash">{t.specialization}</span><TrainerStatusBadge status={t.status} /></span>}
      actions={
        isAdmin ? (
          <>
            <Link href={`/admin/trainers/${id}/edit`} className={buttonVariants({ variant: "outline", size: "sm" })}><Pencil aria-hidden />Edit</Link>
            {t.status === "active" ? (
              <ConfirmButton action={setTrainerStatus.bind(null, id, "on_leave")} label="Mark on leave" title={`Mark ${t.full_name} on leave?`} body="They stay on the website and keep their members." confirmLabel="Mark on leave" />
            ) : (
              <ConfirmButton action={setTrainerStatus.bind(null, id, "active")} label="Mark active" title={`Mark ${t.full_name} active?`} body="They can be chosen for new members again." confirmLabel="Mark active" />
            )}
            <ConfirmButton action={deleteTrainer.bind(null, id)} variant="danger" label="Delete" title={`Delete ${t.full_name}?`} body="Their members keep their plans but lose this trainer. Their login is removed too." confirmLabel="Delete trainer" />
          </>
        ) : null
      }
    >
      <div className="grid gap-6 xl:grid-cols-[1fr_1.3fr]">
        <Panel>
          <PanelHeader title="Profile" />
          <PanelBody className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <MemberAvatar name={t.full_name} url={t.photo_url} size={96} />
              {isAdmin ? <MemberPhotoUpload action={uploadTrainerPhoto.bind(null, id)} hasPhoto={Boolean(t.photo_url)} /> : null}
            </div>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div><dt className="text-sm text-smoke">Experience</dt><dd className="text-chalk">{t.experience_years} {t.experience_years === 1 ? "year" : "years"}</dd></div>
              <div><dt className="text-sm text-smoke">Website</dt><dd className="text-chalk">{t.show_on_website ? "Shown" : "Hidden"}</dd></div>
              <div><dt className="text-sm text-smoke">Phone</dt><dd className="text-chalk">{t.phone ?? <span className="text-smoke">Not given</span>}</dd></div>
              <div><dt className="text-sm text-smoke">Email</dt><dd className="break-all text-chalk">{t.email ?? <span className="text-smoke">Not given</span>}</dd></div>
            </dl>
            {t.bio ? <p className="whitespace-pre-line text-ash">{t.bio}</p> : null}
            {isAdmin ? (
              <div className="flex flex-col items-start gap-2 border-t border-iron pt-4">
                <p className="text-sm text-ash">{t.user_id ? "Has a staff login and sees members, attendance and workouts." : "No login yet. With one, they can check members in and manage workouts."}</p>
                {t.user_id ? null : (
                  <MemberLoginDialog mode="create" action={createTrainerLogin.bind(null, id)} defaultEmail={t.email} memberName={t.full_name} description="They sign in at /login with this email and password, as a trainer." />
                )}
              </div>
            ) : null}
          </PanelBody>
        </Panel>
        <Panel>
          <PanelHeader title={`Members (${d.members.length})`} actions={isAdmin ? <AddTrainerMember trainerId={id} options={d.unassigned} /> : null} />
          {d.members.length === 0 ? (
            <EmptyState title="No members assigned." body={isAdmin ? "Add members from the list above." : undefined} />
          ) : (
            <ul className="divide-y divide-iron">
              {d.members.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <Link href={`/admin/members/${m.id}`} className="font-semibold text-chalk hover:underline">{m.full_name}</Link>
                    <p className="text-sm text-smoke">{m.member_code}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <MembershipBadge state={m.membership_state} />
                    {isAdmin ? <RemoveTrainerMember memberId={m.id} name={m.full_name} /> : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </AdminPage>
  );
}
