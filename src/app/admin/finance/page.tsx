import Link from "next/link";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { ExpenseChart } from "@/components/admin/charts/expense-chart";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { ExpenseForm } from "@/components/admin/expense-form";
import { IncomeForm } from "@/components/admin/income-form";
import { PeriodPicker } from "@/components/admin/period-picker";
import { StatCard } from "@/components/admin/stat-card";
import { buttonVariants } from "@/components/ui/button";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { EmptyState, PanelSkeleton } from "@/components/ui/states";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { requireRole } from "@/lib/auth/session";
import { financeInput, listExpenses, listIncome } from "@/lib/data/admin/finance";
import { summarize } from "@/lib/domain/finance";
import { todayInDhaka } from "@/lib/domain/membership";
import { parsePeriodRange } from "@/lib/domain/period-range";
import { formatBDT, formatDate } from "@/lib/format";
import { EXPENSE_CATEGORY_LABEL, INCOME_CATEGORY_LABEL } from "@/lib/validation/schemas";
import { deleteExpense, deleteIncome, saveExpense, saveIncome } from "./actions";

export default function FinancePage({ searchParams }: PageProps<"/admin/finance">) {
  return (
    <AdminPage title="Income & expenses" description="Money in and out of the gym for the period you pick.">
      <Suspense fallback={<PanelSkeleton rows={8} />}>
        <Finance searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Finance({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole(["admin"]);
  const sp = await searchParams;
  const today = todayInDhaka();
  const range = parsePeriodRange((k) => first(sp[k]), today);
  const [input, expenses, income] = await Promise.all([financeInput(range), listExpenses(range), listIncome(range)]);
  const s = summarize(input);
  const years = Array.from({ length: 6 }, (_, i) => String(Number(today.slice(0, 4)) - i));
  const byCategory = Object.entries(s.expensesByCategory)
    .map(([k, amount]) => ({ category: EXPENSE_CATEGORY_LABEL[k as keyof typeof EXPENSE_CATEGORY_LABEL] ?? k, amount }))
    .sort((a, b) => b.amount - a.amount);
  const reportHref = `/api/reports/finance?period=${range.mode === "year" ? "month" : "day"}&from=${range.from}&to=${range.to}`;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PeriodPicker action="/admin/finance" range={range} years={years} />
        <div className="flex gap-2">
          <a href={`${reportHref}&format=pdf`} className={buttonVariants({ variant: "outline", size: "sm" })}>Download PDF</a>
          <a href={`${reportHref}&format=xlsx`} className={buttonVariants({ variant: "outline", size: "sm" })}>Download Excel</a>
        </div>
      </div>

      <section aria-label={`Totals for ${range.label}`} className="flex flex-col gap-2">
        <h2 className="text-sm text-smoke">{range.label}</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard label="Membership income" value={formatBDT(s.membershipIncome)} />
          <StatCard label="Joining fees" value={formatBDT(s.joiningIncome)} />
          <StatCard label="Other income" value={formatBDT(s.otherIncome)} />
          <StatCard label="Total income" value={formatBDT(s.totalIncome)} tone="good" />
          <StatCard label="Expenses" value={formatBDT(s.totalExpenses)} />
          <StatCard label="Net profit" value={formatBDT(s.net)} tone={s.net < 0 ? "bad" : "neutral"} hint={s.net < 0 ? "Spending was higher than income." : undefined} />
        </div>
        <p className="text-sm text-smoke">Membership and joining fees come from recorded payments. Add only other income here.</p>
      </section>

      <Panel>
        <PanelHeader title="Expenses by category" />
        <PanelBody>{byCategory.length === 0 ? <p className="text-smoke">No expenses in this period.</p> : <ExpenseChart data={byCategory} />}</PanelBody>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel>
          <PanelHeader title="Expenses" description={`${expenses.length} in ${range.label}`} actions={<ExpenseForm action={saveExpense.bind(null, null)} today={today} />} />
          {expenses.length === 0 ? <EmptyState title="No expenses yet." body="Add rent, salaries, bills and equipment as you pay them." /> : (
            <Table>
              <THead><Tr><Th>Date</Th><Th>Category</Th><Th>Note</Th><Th className="text-right">Amount</Th><Th><span className="sr-only">Actions</span></Th></Tr></THead>
              <TBody>
                {expenses.map((e) => (
                  <Tr key={e.id}>
                    <Td className="whitespace-nowrap">{formatDate(e.spent_on)}</Td>
                    <Td className="whitespace-nowrap">{EXPENSE_CATEGORY_LABEL[e.category]}</Td>
                    <Td className="text-ash">{e.description ?? ""}</Td>
                    <Td className="text-right tabular-nums text-chalk">{formatBDT(e.amount)}</Td>
                    <Td className="whitespace-nowrap text-right">
                      <ExpenseForm action={saveExpense.bind(null, e.id)} today={today} values={{ amount: Number(e.amount), category: e.category, date: e.spent_on, description: e.description }} />
                      <ConfirmButton action={deleteExpense.bind(null, e.id)} variant="ghost" label="Delete" title="Delete this expense?" body={`${EXPENSE_CATEGORY_LABEL[e.category]}, ${formatBDT(e.amount)} on ${formatDate(e.spent_on)}.`} confirmLabel="Delete expense" />
                    </Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          )}
        </Panel>
        <Panel>
          <PanelHeader title="Other income" description="Supplements, lockers, day passes and personal training" actions={<IncomeForm action={saveIncome.bind(null, null)} today={today} />} />
          {income.length === 0 ? <EmptyState title="No other income yet." body={<>Membership fees are counted from <Link href="/admin/payments" className="underline">payments</Link>.</>} /> : (
            <Table>
              <THead><Tr><Th>Date</Th><Th>Category</Th><Th>Note</Th><Th className="text-right">Amount</Th><Th><span className="sr-only">Actions</span></Th></Tr></THead>
              <TBody>
                {income.map((i) => (
                  <Tr key={i.id}>
                    <Td className="whitespace-nowrap">{formatDate(i.received_on)}</Td>
                    <Td className="whitespace-nowrap">{INCOME_CATEGORY_LABEL[i.category]}</Td>
                    <Td className="text-ash">{i.description ?? ""}</Td>
                    <Td className="text-right tabular-nums text-chalk">{formatBDT(i.amount)}</Td>
                    <Td className="whitespace-nowrap text-right">
                      <IncomeForm action={saveIncome.bind(null, i.id)} today={today} values={{ amount: Number(i.amount), category: i.category, date: i.received_on, description: i.description }} />
                      <ConfirmButton action={deleteIncome.bind(null, i.id)} variant="ghost" label="Delete" title="Delete this income?" body={`${INCOME_CATEGORY_LABEL[i.category]}, ${formatBDT(i.amount)} on ${formatDate(i.received_on)}.`} confirmLabel="Delete income" />
                    </Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          )}
        </Panel>
      </div>
    </>
  );
}
