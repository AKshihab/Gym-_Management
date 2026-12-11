import { Suspense } from "react";
import { Check } from "lucide-react";
import { AdminPage } from "@/components/admin/admin-page";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { PlanForm } from "@/components/admin/plan-form";
import { Badge } from "@/components/ui/badge";
import { Panel } from "@/components/ui/panel";
import { EmptyState, Notice, PanelSkeleton } from "@/components/ui/states";
import { requireRole } from "@/lib/auth/session";
import { formatBDT } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { deletePlan, savePlan, setPlanActive } from "./actions";

export default function PlansPage() {
  return (
    <AdminPage
      title="Membership plans"
      description="What members can buy. Changes show on the website within a minute."
      actions={<PlanForm mode="create" action={savePlan.bind(null, null)} />}
    >
      <Suspense fallback={<PanelSkeleton rows={6} />}>
        <PlanGrid />
      </Suspense>
    </AdminPage>
  );
}

async function PlanGrid() {
  await requireRole(["admin"]);
  const supabase = await createClient();
  const [{ data: plans, error }, { data: counts }] = await Promise.all([
    supabase.from("membership_plans").select("*").order("sort_order").order("duration_months"),
    supabase.from("memberships").select("plan_id"),
  ]);
  if (error) throw new Error(`Could not load plans: ${error.message}`);
  const used = new Map<string, number>();
  for (const row of counts ?? []) if (row.plan_id) used.set(row.plan_id, (used.get(row.plan_id) ?? 0) + 1);
  const samples = (plans ?? []).filter((p) => !p.price_confirmed).length;

  if (!plans || plans.length === 0) {
    return (
      <Panel>
        <EmptyState title="No plans yet." body="Add the plans you sell, with their real prices." />
      </Panel>
    );
  }

  return (
    <>
      {samples > 0 ? (
        <Notice tone="warn">
          {samples === 1 ? "One plan still shows a sample price" : `${samples} plans still show sample prices`} on the website. Edit each plan and tick &ldquo;This is the real price&rdquo;.
        </Notice>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {plans.map((p) => {
          const memberships = used.get(p.id) ?? 0;
          return (
            <Panel key={p.id} className={p.is_active ? undefined : "opacity-70"}>
              <div className="flex h-full flex-col gap-4 p-5">
                <div className="flex flex-wrap items-center gap-2">
                  {p.is_featured ? <Badge tone="info">Recommended</Badge> : null}
                  {p.price_confirmed ? null : <Badge tone="partial">Sample price</Badge>}
                  {p.is_active ? null : <Badge tone="muted">Hidden</Badge>}
                </div>
                <div>
                  <h2 className="heading text-2xl text-chalk">{p.name}</h2>
                  {p.name.toLowerCase().startsWith(String(p.duration_months)) ? null : (
                    <p className="text-sm text-smoke">
                      {p.duration_months} {p.duration_months === 1 ? "month" : "months"}
                    </p>
                  )}
                </div>
                <p className="text-3xl font-semibold tabular-nums text-chalk">{formatBDT(p.price)}</p>
                {p.benefits.length > 0 ? (
                  <ul className="flex flex-col gap-1.5 text-sm text-ash">
                    {p.benefits.map((b) => (
                      <li key={b} className="flex gap-2">
                        <Check className="mt-0.5 size-4 shrink-0 text-paid" aria-hidden />
                        {b}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-smoke">No benefits listed.</p>
                )}
                <p className="mt-auto text-sm text-smoke">
                  {memberships === 0 ? "Not sold yet" : `Sold ${memberships} ${memberships === 1 ? "time" : "times"}`}
                </p>
                <div className="flex flex-wrap gap-2 border-t border-iron pt-4">
                  <PlanForm
                    mode="edit"
                    action={savePlan.bind(null, p.id)}
                    values={{
                      name: p.name,
                      duration_months: p.duration_months,
                      price: Number(p.price),
                      price_confirmed: p.price_confirmed,
                      benefits: p.benefits,
                      description: p.description,
                      is_featured: p.is_featured,
                      is_active: p.is_active,
                      sort_order: p.sort_order,
                    }}
                  />
                  {p.is_active ? (
                    <ConfirmButton
                      action={setPlanActive.bind(null, p.id, false)}
                      label="Hide"
                      title={`Hide ${p.name}?`}
                      body="It disappears from the website and can't be chosen for new memberships. Current members keep it."
                      confirmLabel="Hide plan"
                    />
                  ) : (
                    <ConfirmButton
                      action={setPlanActive.bind(null, p.id, true)}
                      label="Show"
                      title={`Put ${p.name} back on sale?`}
                      body="It shows on the website again and can be chosen for new memberships."
                      confirmLabel="Show plan"
                    />
                  )}
                  <ConfirmButton
                    action={deletePlan.bind(null, p.id)}
                    variant="danger"
                    label="Delete"
                    title={`Delete ${p.name}?`}
                    body={memberships > 0 ? "Members have bought this plan, so it will be hidden instead of deleted." : "This can't be undone."}
                    confirmLabel={memberships > 0 ? "Hide plan" : "Delete plan"}
                  />
                </div>
              </div>
            </Panel>
          );
        })}
      </div>
    </>
  );
}
