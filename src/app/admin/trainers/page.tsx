import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { AdminPage } from "@/components/admin/admin-page";
import { MemberAvatar, TrainerStatusBadge } from "@/components/admin/member-badges";
import { buttonVariants } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { EmptyState, PanelSkeleton } from "@/components/ui/states";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { getSession, requireRole } from "@/lib/auth/session";
import { listTrainers } from "@/lib/data/admin/trainers";

export default function TrainersPage() {
  return (
    <AdminPage title="Trainers" description="Who coaches here, what they coach and how many members each one looks after." actions={<Suspense fallback={null}><AddLink /></Suspense>}>
      <Suspense fallback={<PanelSkeleton rows={6} />}>
        <TrainerList />
      </Suspense>
    </AdminPage>
  );
}

async function AddLink() {
  const s = await getSession();
  return s?.role === "admin" ? <Link href="/admin/trainers/new" className={buttonVariants()}><Plus aria-hidden />Add trainer</Link> : null;
}

async function TrainerList() {
  await requireRole(["admin", "trainer"]);
  const trainers = await listTrainers();
  return (
    <Panel>
      {trainers.length === 0 ? (
        <EmptyState title="No trainers yet." body="Add your coaches so members can be assigned to them." />
      ) : (
        <Table>
          <THead>
            <Tr>
              <Th className="w-14"><span className="sr-only">Photo</span></Th>
              <Th>Name</Th>
              <Th>Coaches</Th>
              <Th className="text-right">Experience</Th>
              <Th>Phone</Th>
              <Th className="text-right">Members</Th>
              <Th>Status</Th>
            </Tr>
          </THead>
          <TBody>
            {trainers.map((t) => (
              <Tr key={t.id}>
                <Td><MemberAvatar name={t.full_name} url={t.photo_url} size={40} /></Td>
                <Td>
                  <Link href={`/admin/trainers/${t.id}`} className="font-semibold text-chalk hover:underline">{t.full_name}</Link>
                  {t.show_on_website ? null : <span className="block text-xs text-smoke">Hidden from the website</span>}
                </Td>
                <Td className="text-ash">{t.specialization}</Td>
                <Td className="text-right">{t.experience_years} {t.experience_years === 1 ? "year" : "years"}</Td>
                <Td className="text-ash">{t.phone ?? ""}</Td>
                <Td className="text-right font-semibold">{t.member_count}</Td>
                <Td><TrainerStatusBadge status={t.status} /></Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      )}
    </Panel>
  );
}
