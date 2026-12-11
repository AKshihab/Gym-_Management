import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { Pagination } from "@/components/admin/pagination";
import { PaymentsTable } from "@/components/admin/payments-table";
import { RecordPaymentDialog } from "@/components/admin/record-payment-dialog";
import { StatCard } from "@/components/admin/stat-card";
import { buttonVariants } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { Panel } from "@/components/ui/panel";
import { EmptyState, PanelSkeleton, Skeleton } from "@/components/ui/states";
import { requireRole } from "@/lib/auth/session";
import { parseListParams, type SearchParams } from "@/lib/data/admin/list-params";
import { listPayments, monthlyCollection, parsePaymentFilter, PAYMENT_SORTS } from "@/lib/data/admin/payments";
import { todayInDhaka } from "@/lib/domain/membership";
import { formatBDT, formatMonth } from "@/lib/format";
import { PAYMENT_METHOD_LABEL, PAYMENT_METHODS } from "@/lib/validation/schemas";

export default function PaymentsPage({ searchParams }: PageProps<"/admin/payments">) {
  return (
    <AdminPage
      title="Payments"
      description="Every payment, newest first. Mistakes are voided with a reason, never deleted."
      actions={
        <Suspense fallback={null}>
          <RecordButton />
        </Suspense>
      }
    >
      <Suspense fallback={<Skeleton className="h-[92px]" />}>
        <Summary searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<PanelSkeleton rows={10} />}>
        <PaymentList searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}

async function RecordButton() {
  await requireRole(["admin"]);
  return <RecordPaymentDialog today={todayInDhaka()} />;
}

async function Summary({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRole(["admin"]);
  const sp = await searchParams;
  const filter = parsePaymentFilter((k) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined));
  const month = filter.month ?? todayInDhaka().slice(0, 7);
  const c = await monthlyCollection(month);
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <StatCard label={`Collected in ${formatMonth(`${month}-01`)}`} value={formatBDT(c.total)} tone="good" hint={`${c.count} ${c.count === 1 ? "payment" : "payments"}`} />
      {PAYMENT_METHODS.map((m) => (
        <StatCard key={m} label={PAYMENT_METHOD_LABEL[m]} value={formatBDT(c.byMethod[m])} />
      ))}
    </div>
  );
}

async function PaymentList({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRole(["admin"]);
  const sp = await searchParams;
  const params = parseListParams(sp, { sorts: PAYMENT_SORTS, defaultSort: "newest" });
  const filter = parsePaymentFilter(params.get);
  const { rows, total } = await listPayments(params, filter);
  const filtered = Boolean(params.q || filter.method || filter.status || filter.month);

  return (
    <Panel>
      <Form action="/admin/payments" className="grid gap-3 border-b border-iron p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-[minmax(220px,1.5fr)_repeat(3,minmax(0,1fr))_auto]">
        <label htmlFor="pay-q" className="sr-only">
          Search payments
        </label>
        <Input id="pay-q" name="q" type="search" defaultValue={params.q} placeholder="Name, NFG-0042 or TXN-…" autoComplete="off" className="sm:col-span-2 lg:col-span-1" />
        <label htmlFor="pay-method" className="sr-only">
          Method
        </label>
        <Select id="pay-method" name="method" defaultValue={filter.method ?? ""}>
          <option value="">Any method</option>
          {PAYMENT_METHODS.map((m) => (
            <option key={m} value={m}>
              {PAYMENT_METHOD_LABEL[m]}
            </option>
          ))}
        </Select>
        <label htmlFor="pay-status" className="sr-only">
          Status
        </label>
        <Select id="pay-status" name="status" defaultValue={filter.status ?? ""}>
          <option value="">Any status</option>
          <option value="paid">Paid in full</option>
          <option value="partial">Partly paid</option>
          <option value="voided">Voided</option>
        </Select>
        <label htmlFor="pay-month" className="sr-only">
          Paid in month
        </label>
        <Input id="pay-month" name="month" type="month" defaultValue={filter.month ?? ""} />
        <button type="submit" className={buttonVariants({ variant: "outline" })}>
          Filter
        </button>
      </Form>
      {rows.length === 0 ? (
        filtered ? (
          <EmptyState
            title="No payments match."
            body="Try another month or fewer filters."
            action={
              <Link href="/admin/payments" className={buttonVariants({ variant: "outline", size: "sm" })}>
                Clear filters
              </Link>
            }
          />
        ) : (
          <EmptyState title="No payments yet." body="Record one with the Record payment button, or from a member's Billing tab." />
        )
      ) : (
        <PaymentsTable rows={rows} />
      )}
      <Pagination
        page={params.page}
        pageSize={params.pageSize}
        total={total}
        basePath="/admin/payments"
        params={{ q: params.q || undefined, method: filter.method, status: filter.status, month: filter.month, sort: params.sort === "newest" ? undefined : params.sort }}
      />
    </Panel>
  );
}
