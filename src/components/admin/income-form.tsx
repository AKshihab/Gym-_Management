"use client";

import type { ActionResult } from "@/lib/actions";
import { INCOME_CATEGORIES, INCOME_CATEGORY_LABEL } from "@/lib/validation/schemas";
import { LedgerEntryForm, type EntryValues } from "./expense-form";

const INCOME_OPTIONS = INCOME_CATEGORIES.map((c) => ({ value: c, label: INCOME_CATEGORY_LABEL[c] }));

export function IncomeForm({ action, values, today }: { action: (p: ActionResult, f: FormData) => Promise<ActionResult>; values?: EntryValues; today: string }) {
  return <LedgerEntryForm action={action} values={values} today={today} noun="income" dateField="received_on" dateLabel="Received on" categories={INCOME_OPTIONS} />;
}
