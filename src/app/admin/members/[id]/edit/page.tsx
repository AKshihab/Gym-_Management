import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { MemberForm } from "@/components/admin/member-form";
import { PanelSkeleton } from "@/components/ui/states";
import { requireRole } from "@/lib/auth/session";
import { getMember, getMemberFormOptions } from "@/lib/data/admin/members";
import { updateMember } from "../../actions";

export default function EditMemberPage({ params }: PageProps<"/admin/members/[id]/edit">) {
  return (
    <AdminPage title="Edit member">
      <Suspense fallback={<PanelSkeleton rows={8} />}>
        <EditForm params={params} />
      </Suspense>
    </AdminPage>
  );
}

async function EditForm({ params }: { params: Promise<{ id: string }> }) {
  await requireRole(["admin"]);
  const { id } = await params;
  const [detail, { trainers }] = await Promise.all([getMember(id), getMemberFormOptions()]);
  if (!detail) notFound();
  const m = detail.member;
  return (
    <MemberForm
      action={updateMember.bind(null, id)}
      trainers={trainers}
      cancelHref={`/admin/members/${id}`}
      submitLabel="Save changes"
      values={{
        full_name: m.full_name ?? "",
        phone: m.phone ?? "",
        email: m.email,
        gender: m.gender ?? "",
        age: m.age,
        blood_group: m.blood_group,
        address: m.address,
        joining_date: m.joining_date ?? "",
        monthly_fee: Number(m.monthly_fee ?? 0),
        emergency_contact_name: m.emergency_contact_name,
        emergency_contact_phone: m.emergency_contact_phone,
        status: m.status ?? "active",
        notes: m.notes,
        trainer_id: m.trainer_id,
      }}
    />
  );
}
