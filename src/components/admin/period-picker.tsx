"use client";

import Form from "next/form";
import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import type { PeriodRange, RangeMode } from "@/lib/domain/period-range";

/** A GET form: a month (default), a whole year, or a custom range. Only the chosen mode's inputs are sent. */
export function PeriodPicker({ action, range, years, hidden }: { action: string; range: PeriodRange; years: string[]; hidden?: Record<string, string> }) {
  const [mode, setMode] = useState<RangeMode>(range.mode);
  return (
    <Form action={action} className="flex flex-wrap items-end gap-2">
      {Object.entries(hidden ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="pp-mode" className="text-sm font-medium text-ash">Show</label>
        <Select id="pp-mode" name="mode" value={mode} onChange={(e) => setMode(e.target.value as RangeMode)} className="w-36">
          <option value="month">A month</option>
          <option value="year">A year</option>
          <option value="range">Custom dates</option>
        </Select>
      </div>
      {mode === "month" ? (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="pp-month" className="text-sm font-medium text-ash">Month</label>
          <Input id="pp-month" name="month" type="month" defaultValue={range.month} className="w-44" required />
        </div>
      ) : mode === "year" ? (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="pp-year" className="text-sm font-medium text-ash">Year</label>
          <Select id="pp-year" name="year" defaultValue={range.year} className="w-28">
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </Select>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="pp-from" className="text-sm font-medium text-ash">From</label>
            <Input id="pp-from" name="from" type="date" defaultValue={range.from} className="w-44" required />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="pp-to" className="text-sm font-medium text-ash">To</label>
            <Input id="pp-to" name="to" type="date" defaultValue={range.to} className="w-44" required />
          </div>
        </>
      )}
      <button type="submit" className={buttonVariants({ variant: "outline" })}>Show</button>
    </Form>
  );
}
