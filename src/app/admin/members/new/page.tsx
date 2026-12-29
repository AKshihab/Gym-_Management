import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { MemberForm } from "@/components/admin/member-form";
import { PanelSkeleton } from "@/components/ui/states";
import { requireRole } from "@/lib/auth/session";
import { getMemberFormOptions } from "@/lib/data/admin/members";
import { todayInDhaka } from "@/lib/domain/membership";
import { createMember } from "../actions";

export default function NewMemberPage() {
  return (
    <AdminPage title="Add member" description="They get a member ID as soon as you save. Fields marked * are required.">
      <Suspense fallback={<PanelSkeleton rows={8} />}>
        <NewMemberForm />
      </Suspense>
    </AdminPage>
  );
}

async function NewMemberForm() {
  await requireRole(["admin"]);
  const { plans, trainers } = await getMemberFormOptions();
  return (
    <MemberForm
      action={createMember}
      plans={plans}
      trainers={trainers}
      cancelHref="/admin/members"
      submitLabel="Add member"
      withLogin
      values={{
        full_name: "",
        phone: "",
        email: null,
        gender: "",
        age: null,
        blood_group: null,
        address: null,
        joining_date: todayInDhaka(),
        monthly_fee: 0,
        emergency_contact_name: null,
        emergency_contact_phone: null,
        status: "active",
        notes: null,
        trainer_id: null,
      }}
    />
  );
}
