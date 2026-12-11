import { Panel } from "@/components/ui/panel";
import type { BillingCharge } from "@/lib/data/admin/payments";
import { formatBDT, formatMonth } from "@/lib/format";

/** What the member still owes, charge by charge. */
export function DuesCard({ total, charges }: { total: number; charges: BillingCharge[] }) {
  return (
    <Panel className="p-5">
      <p className="text-sm text-smoke">Due</p>
      <p className={total > 0 ? "mt-1 text-2xl font-extrabold tabular-nums text-red-bright" : "mt-1 text-2xl font-extrabold tabular-nums text-paid"}>{total > 0 ? formatBDT(total) : "Nothing due"}</p>
      {charges.length > 0 ? (
        <ul className="mt-3 divide-y divide-iron text-sm">
          {charges.map((c) => (
            <li key={c.id} className="flex justify-between gap-3 py-2">
              <span className="text-ash">{c.description}<span className="block text-xs text-smoke">{formatMonth(c.period_month)}</span></span>
              <span className="whitespace-nowrap tabular-nums text-chalk">{formatBDT(c.balance)}</span>
            </li>
          ))}
        </ul>
      ) : <p className="mt-1 text-sm text-ash">You&apos;re all paid up.</p>}
      {total > 0 ? <p className="mt-3 text-xs text-smoke">Pay at the front desk by cash, bKash, Nagad or bank transfer.</p> : null}
    </Panel>
  );
}
