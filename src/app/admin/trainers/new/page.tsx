import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { TrainerForm } from "@/components/admin/trainer-form";
import { PanelSkeleton } from "@/components/ui/states";
import { requireRole } from "@/lib/auth/session";
import { saveTrainer } from "../actions";

export default function NewTrainerPage() {
  return (
    <AdminPage title="Add trainer">
      <Suspense fallback={<PanelSkeleton rows={6} />}>
        <Form />
      </Suspense>
    </AdminPage>
  );
}

async function Form() {
  await requireRole(["admin"]);
  return (
    <TrainerForm
      action={saveTrainer.bind(null, null)}
      cancelHref="/admin/trainers"
      submitLabel="Add trainer"
      values={{ full_name: "", specialization: "", experience_years: 0, phone: null, email: null, bio: null, status: "active", show_on_website: true, sort_order: 0 }}
    />
  );
}
