import type { ReceiptView as View } from "@/lib/receipts/receipt";
import { formatBDT } from "@/lib/format";
import { cn } from "@/lib/utils";

function Line({ label, value, strong }: { label: string; value: React.ReactNode; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-6 py-1.5">
      <dt className="text-neutral-500">{label}</dt>
      <dd className={cn("text-right tabular-nums", strong ? "font-bold text-neutral-950" : "text-neutral-900")}>{value}</dd>
    </div>
  );
}

/** The paper receipt. Same on screen and in print; no site footer and no developer credit. */
export function ReceiptView({ view }: { view: View }) {
  const voided = view.status === "voided";
  return (
    <article className="relative mx-auto w-full max-w-[560px] bg-white p-8 text-[15px] text-neutral-900 shadow-[0_1px_0_#0001,0_12px_40px_#0006] print:max-w-none print:p-0 print:shadow-none sm:p-10">
      <header className="flex items-start justify-between gap-6 border-b border-neutral-200 pb-5">
        <div>
          <p className="display text-3xl leading-none text-neutral-950">Natural Fitness Gym</p>
          <div className="mt-2 space-y-0.5 text-sm text-neutral-500">
            {view.gym.address ? <p>{view.gym.address}</p> : null}
            <p>{[view.gym.phone, view.gym.email].filter(Boolean).join(", ")}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm text-neutral-500">Receipt</p>
          <p className="font-semibold whitespace-nowrap">{view.transactionCode}</p>
          <p className="text-sm text-neutral-500">{view.issuedOn}</p>
        </div>
      </header>

      <dl className="border-b border-neutral-200 py-4">
        <Line label="Member" value={`${view.memberName}`} strong />
        <Line label="Member ID" value={view.memberCode} />
        <Line label="Phone" value={view.memberPhone} />
      </dl>

      <dl className="border-b border-neutral-200 py-4">
        <Line label="For" value={view.description} />
        <Line label="Month" value={view.periodLabel} />
        <Line label="Method" value={view.method} />
        {view.reference ? <Line label="Reference" value={view.reference} /> : null}
        {view.note ? <Line label="Note" value={view.note} /> : null}
      </dl>

      <dl className="border-b border-neutral-200 py-4">
        <Line label="Charge" value={formatBDT(view.chargeAmount)} />
        <Line label="Paid before" value={formatBDT(view.paidBefore)} />
        <Line label="Paid now" value={<span className={voided ? "line-through" : undefined}>{formatBDT(view.amountPaid)}</span>} strong />
        <Line label="Balance due" value={formatBDT(view.balanceAfter)} strong />
      </dl>

      <div className="flex items-end justify-between gap-6 pt-5">
        <div>
          <p className={cn("text-xl font-bold", voided ? "text-red-700" : view.status === "paid" ? "text-green-700" : "text-amber-700")}>{view.statusLabel}</p>
          {view.voidReason ? <p className="mt-1 text-sm text-neutral-600">Reason: {view.voidReason}</p> : null}
        </div>
        <p className="text-right text-sm text-neutral-500">{view.receivedBy ? `Received by ${view.receivedBy}` : "Received at the front desk"}</p>
      </div>
    </article>
  );
}
