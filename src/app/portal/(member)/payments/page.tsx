import { Suspense } from "react";
import { DuesCard } from "@/components/portal/dues-card";
import { Badge } from "@/components/ui/badge";
import { Panel } from "@/components/ui/panel";
import { EmptyState, PanelSkeleton } from "@/components/ui/states";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { requireRole } from "@/lib/auth/session";
import { getMemberBilling } from "@/lib/data/admin/payments";
import { portalPayments } from "@/lib/data/portal";
import { formatBDT, formatDate, formatMonth } from "@/lib/format";
import { PAYMENT_STATUS_LABEL } from "@/lib/receipts/receipt";
import { PAYMENT_METHOD_LABEL } from "@/lib/validation/schemas";

const TONE = { paid: "paid", partial: "partial", voided: "muted" } as const;

export default function PortalPayments() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="heading text-3xl sm:text-4xl">Payments</h1>
        <p className="mt-1 text-smoke">Every payment you&apos;ve made, with its receipt.</p>
      </div>
      <Suspense fallback={<PanelSkeleton rows={6} />}>
        <List />
      </Suspense>
    </div>
  );
}

async function List() {
  const session = await requireRole(["member"], "/portal/login");
  const memberId = session.memberId!;
  const [payments, billing] = await Promise.all([portalPayments(memberId), getMemberBilling(memberId)]);
  const open = billing.filter((c) => c.balance > 0);
  const total = Math.round(open.reduce((s, c) => s + c.balance * 100, 0)) / 100;
  return (
    <>
      <DuesCard total={total} charges={open} />
      <Panel>
        {payments.length === 0 ? <EmptyState title="No payments yet." body="Payments made at the front desk show up here with a receipt." /> : (
          <Table>
            <THead><Tr><Th>Date</Th><Th>For</Th><Th>Method</Th><Th className="text-right">Paid</Th><Th>Status</Th><Th><span className="sr-only">Receipt</span></Th></Tr></THead>
            <TBody>
              {payments.map((p) => (
                <Tr key={p.id} className={p.voided_at ? "text-smoke" : undefined}>
                  <Td className="whitespace-nowrap">{formatDate(p.paid_on)}</Td>
                  <Td>{p.description}<span className="block text-xs text-smoke">{formatMonth(p.period_month)}, {p.transaction_code}</span></Td>
                  <Td className="whitespace-nowrap">{PAYMENT_METHOD_LABEL[p.method]}</Td>
                  <Td className={p.voided_at ? "text-right tabular-nums line-through" : "text-right tabular-nums text-chalk"}>{formatBDT(p.amount)}</Td>
                  <Td><Badge tone={TONE[p.status]}>{PAYMENT_STATUS_LABEL[p.status]}</Badge></Td>
                  <Td className="whitespace-nowrap text-right text-sm">
                    <a href={`/receipts/${p.id}`} className="text-ash underline-offset-2 hover:text-chalk hover:underline">Receipt</a>
                    <a href={`/api/receipts/${p.id}/pdf`} className="ml-3 text-ash underline-offset-2 hover:text-chalk hover:underline">PDF</a>
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
      </Panel>
    </>
  );
}
