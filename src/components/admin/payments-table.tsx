import Link from "next/link";
import { VoidPaymentDialog } from "@/components/admin/void-payment-dialog";
import { Badge } from "@/components/ui/badge";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import type { PaymentRow } from "@/lib/data/admin/payments";
import { formatBDT, formatDate, formatMonth } from "@/lib/format";
import { paymentStatus, PAYMENT_STATUS_LABEL } from "@/lib/receipts/receipt";
import { cn } from "@/lib/utils";
import { PAYMENT_METHOD_LABEL } from "@/lib/validation/schemas";

const TONE = { paid: "paid", partial: "partial", voided: "muted" } as const;

export function PaymentsTable({ rows }: { rows: PaymentRow[] }) {
  return (
    <Table>
      <THead>
        <Tr>
          <Th>Transaction ID</Th>
          <Th>Member ID</Th>
          <Th>Member name</Th>
          <Th>Payment date</Th>
          <Th>Payment month</Th>
          <Th className="text-right">Total fee</Th>
          <Th className="text-right">Paid amount</Th>
          <Th className="text-right">Due amount</Th>
          <Th>Method</Th>
          <Th>Status</Th>
          <Th>
            <span className="sr-only">Actions</span>
          </Th>
        </Tr>
      </THead>
      <TBody>
        {rows.map((p) => {
          const status = paymentStatus(p);
          const voided = status === "voided";
          return (
            <Tr key={p.id} className={voided ? "text-smoke" : undefined}>
              <Td className={cn("whitespace-nowrap", voided && "line-through")}>{p.transaction_code}</Td>
              <Td className="whitespace-nowrap text-ash">{p.member_code}</Td>
              <Td>
                <Link href={`/admin/members/${p.member_id}?tab=billing`} className="font-semibold whitespace-nowrap text-chalk hover:underline">
                  {p.member_name}
                </Link>
              </Td>
              <Td className="whitespace-nowrap">{formatDate(p.paid_on)}</Td>
              <Td className="whitespace-nowrap">{formatMonth(p.period_month)}</Td>
              <Td className="text-right">{formatBDT(p.charge_amount)}</Td>
              <Td className={cn("text-right font-semibold", voided ? "line-through" : "text-chalk")}>{formatBDT(p.amount)}</Td>
              <Td className={cn("text-right", !voided && p.balance_after > 0 ? "text-red-bright" : "text-smoke")}>{formatBDT(p.balance_after)}</Td>
              <Td className="whitespace-nowrap">{PAYMENT_METHOD_LABEL[p.method]}</Td>
              <Td>
                <Badge tone={TONE[status]}>{PAYMENT_STATUS_LABEL[status]}</Badge>
                {voided && p.void_reason ? <span className="mt-1 block max-w-48 text-xs">{p.void_reason}</span> : null}
              </Td>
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
    </Table>
  );
}
