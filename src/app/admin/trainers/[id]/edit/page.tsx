import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { TrainerForm } from "@/components/admin/trainer-form";
import { PanelSkeleton } from "@/components/ui/states";
import { requireRole } from "@/lib/auth/session";
import { getTrainer } from "@/lib/data/admin/trainers";
import { saveTrainer } from "../../actions";

export default function EditTrainerPage({ params }: PageProps<"/admin/trainers/[id]/edit">) {
  return (
    <AdminPage title="Edit trainer">
      <Suspense fallback={<PanelSkeleton rows={6} />}>
        <Form params={params} />
      </Suspense>
    </AdminPage>
  );
}

async function Form({ params }: { params: Promise<{ id: string }> }) {
  await requireRole(["admin"]);
  const { id } = await params;
  const d = await getTrainer(id);
  if (!d) notFound();
  const t = d.trainer;
  return (
    <TrainerForm
      action={saveTrainer.bind(null, id)}
      cancelHref={`/admin/trainers/${id}`}
      submitLabel="Save changes"
      values={{ full_name: t.full_name, specialization: t.specialization, experience_years: t.experience_years, phone: t.phone, email: t.email, bio: t.bio, status: t.status, show_on_website: t.show_on_website, sort_order: t.sort_order }}
    />
  );
}
