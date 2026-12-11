import Link from "next/link";
import { ChargeBadge } from "@/components/admin/member-badges";
import { VoidPaymentDialog } from "@/components/admin/void-payment-dialog";
import { EmptyState } from "@/components/ui/states";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import type { BillingCharge } from "@/lib/data/admin/payments";
import { formatBDT, formatDate, formatMonth } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PAYMENT_METHOD_LABEL } from "@/lib/validation/schemas";

/** Charges with their payments listed underneath. Voided payments stay visible, struck through, with the reason. */
export function ChargesTable({ charges }: { charges: BillingCharge[] }) {
  if (charges.length === 0) return <EmptyState title="No charges yet." body="Assigning a membership adds its charge here." />;
  return (
    <Table>
      <THead>
        <Tr>
          <Th>Month</Th>
          <Th>For</Th>
          <Th className="text-right">Amount</Th>
          <Th className="text-right">Paid</Th>
          <Th className="text-right">Balance</Th>
          <Th>Status</Th>
          <Th>
            <span className="sr-only">Actions</span>
          </Th>
        </Tr>
      </THead>
      {charges.map((c) => (
        <TBody key={c.id} className="border-t border-iron first:border-t-0">
          <Tr>
            <Td className="whitespace-nowrap font-semibold text-chalk">{formatMonth(c.period_month)}</Td>
            <Td className="text-ash">
              {c.description}
              {c.due_date ? <span className="block text-xs text-smoke">Due by {formatDate(c.due_date)}</span> : null}
            </Td>
            <Td className="text-right">{formatBDT(c.amount)}</Td>
            <Td className="text-right text-ash">{formatBDT(c.paid)}</Td>
            <Td className={cn("text-right", c.balance > 0 ? "font-semibold text-red-bright" : "text-smoke")}>{formatBDT(c.balance)}</Td>
            <Td>
              <ChargeBadge status={c.status} />
            </Td>
            <Td />
          </Tr>
          {c.payments.map((p) => {
            const voided = Boolean(p.voided_at);
            return (
              <Tr key={p.id} className="text-sm">
                <Td />
                <Td colSpan={2} className={cn("pl-6", voided ? "text-smoke" : "text-ash")}>
                  <span className={voided ? "line-through" : undefined}>
                    {formatDate(p.paid_on)}, {PAYMENT_METHOD_LABEL[p.method]}
                    {p.reference ? ` (${p.reference})` : ""}, {p.transaction_code}
                  </span>
                  {voided ? <span className="block text-xs text-red-bright">Voided: {p.void_reason}</span> : null}
                </Td>
                <Td className={cn("text-right", voided ? "text-smoke line-through" : "text-paid")}>{formatBDT(p.amount)}</Td>
                <Td colSpan={2} />
                <Td>
                  <div className="flex justify-end gap-1">
                    <Link href={`/receipts/${p.id}`} target="_blank" className="inline-flex h-8 items-center rounded-xs px-3 text-sm font-semibold text-ash hover:bg-white/5 hover:text-chalk">
                      Receipt
                    </Link>
                    {voided ? null : <VoidPaymentDialog paymentId={p.id} transactionCode={p.transaction_code} amount={p.amount} />}
                  </div>
                </Td>
              </Tr>
            );
          })}
        </TBody>
      ))}
    </Table>
  );
}
