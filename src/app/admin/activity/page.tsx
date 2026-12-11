import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { Pagination } from "@/components/admin/pagination";
import { buttonVariants } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { Panel } from "@/components/ui/panel";
import { EmptyState, PanelSkeleton } from "@/components/ui/states";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { requireRole } from "@/lib/auth/session";
import { actionLabel, activityActions, listActivity } from "@/lib/data/admin/activity";
import { formatDateTime } from "@/lib/format";

const PAGE_SIZE = 30;

/** Where a logged record lives in the admin, when it has a page. */
function recordHref(type: string | null, id: string | null): string | null {
  if (!type || !id) return null;
  if (type === "member") return `/admin/members/${id}`;
  if (type === "trainer") return `/admin/trainers/${id}`;
  if (type === "workout_plan") return `/admin/workouts/plans/${id}`;
  if (type === "payment") return `/receipts/${id}`;
  return null;
}

function details(d: unknown): string {
  if (!d || typeof d !== "object") return "";
  return Object.entries(d as Record<string, unknown>)
    .filter(([, v]) => v !== null && v !== undefined && v !== "")
    .map(([k, v]) => `${k.replace(/_/g, " ")}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`)
    .join(", ");
}

export default function ActivityPage({ searchParams }: PageProps<"/admin/activity">) {
  return (
    <AdminPage title="Activity log" description="Every change staff made, newest first.">
      <Suspense fallback={<PanelSkeleton rows={10} />}>
        <Activity searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}

async function Activity({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole(["admin"]);
  const sp = await searchParams;
  const actions = await activityActions();
  const action = typeof sp.action === "string" && actions.includes(sp.action) ? sp.action : undefined;
  const n = Number.parseInt(typeof sp.page === "string" ? sp.page : "", 10);
  const page = Number.isFinite(n) && n >= 1 ? n : 1;
  const { rows, total } = await listActivity({ page, pageSize: PAGE_SIZE, action });
  return (
    <>
      <Form action="/admin/activity" className="flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ac-action" className="text-sm font-medium text-ash">Action</label>
          <Select id="ac-action" name="action" defaultValue={action ?? ""} className="w-64">
            <option value="">All actions</option>
            {actions.map((a) => <option key={a} value={a}>{actionLabel(a)}</option>)}
          </Select>
        </div>
        <button type="submit" className={buttonVariants({ variant: "outline" })}>Filter</button>
        {action ? <Link href="/admin/activity" className="h-10 px-2 text-sm leading-10 text-ash hover:text-chalk">Clear</Link> : null}
      </Form>
      <Panel>
        {rows.length === 0 ? <EmptyState title="Nothing recorded yet." /> : (
          <Table>
            <THead><Tr><Th>Time</Th><Th>Who</Th><Th>Action</Th><Th>Record</Th><Th>Details</Th></Tr></THead>
            <TBody>
              {rows.map((r) => {
                const href = recordHref(r.entity_type, r.entity_id);
                const label = r.entity_type ? r.entity_type.replace(/_/g, " ") : "";
                return (
                  <Tr key={r.id}>
                    <Td className="whitespace-nowrap text-ash">{formatDateTime(r.created_at)}</Td>
                    <Td className="whitespace-nowrap font-semibold text-chalk">{r.actor_name ?? "Someone"}</Td>
                    <Td className="whitespace-nowrap">{actionLabel(r.action)}</Td>
                    <Td className="whitespace-nowrap">{href ? <Link href={href} className="underline-offset-2 hover:underline">{label}</Link> : label}</Td>
                    <Td className="max-w-md truncate text-smoke" title={details(r.details)}>{details(r.details)}</Td>
                  </Tr>
                );
              })}
            </TBody>
          </Table>
        )}
      </Panel>
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} basePath="/admin/activity" params={action ? { action } : {}} />
    </>
  );
}
