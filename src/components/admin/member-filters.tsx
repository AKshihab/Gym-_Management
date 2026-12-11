"use client";

import Form from "next/form";
import Link from "next/link";
import { Search } from "lucide-react";
import { Input, Select } from "@/components/ui/form";
import { cn } from "@/lib/utils";

const STATUS_CHIPS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "expiring", label: "Expiring soon" },
  { value: "expired", label: "Expired" },
  { value: "none", label: "No plan" },
  { value: "archived", label: "Archived" },
] as const;

type Current = { q: string; status: string; gender?: string; plan?: string; trainer?: string; sort: string };

export function MemberFilters({
  current,
  plans,
  trainers,
  sorts,
}: {
  current: Current;
  plans: Array<{ id: string; name: string }>;
  trainers: Array<{ id: string; full_name: string }>;
  sorts: Array<{ value: string; label: string }>;
}) {
  const chipHref = (status: string) => {
    const sp = new URLSearchParams();
    if (current.q) sp.set("q", current.q);
    if (status !== "all") sp.set("status", status);
    if (current.gender) sp.set("gender", current.gender);
    if (current.plan) sp.set("plan", current.plan);
    if (current.trainer) sp.set("trainer", current.trainer);
    if (current.sort !== "newest") sp.set("sort", current.sort);
    const s = sp.toString();
    return s ? `/admin/members?${s}` : "/admin/members";
  };
  const submit = (e: React.ChangeEvent<HTMLSelectElement>) => e.currentTarget.form?.requestSubmit();

  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Membership status" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
        {STATUS_CHIPS.map((c) => {
          const active = current.status === c.value;
          return (
            <Link
              key={c.value}
              href={chipHref(c.value)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex h-8 shrink-0 items-center rounded-xs border px-3 text-sm font-semibold transition-colors",
                active ? "border-chalk bg-chalk text-ink" : "border-steel text-ash hover:border-smoke hover:text-chalk",
              )}
            >
              {c.label}
            </Link>
          );
        })}
      </nav>

      <Form action="/admin/members" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(220px,1.6fr)_repeat(4,minmax(0,1fr))]">
        {current.status !== "all" ? <input type="hidden" name="status" value={current.status} /> : null}
        <div className="relative sm:col-span-2 lg:col-span-1">
          <label htmlFor="member-search" className="sr-only">
            Search members
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-smoke" aria-hidden />
          <Input id="member-search" name="q" type="search" defaultValue={current.q} placeholder="Name, phone or NFG-0042" className="pl-9" autoComplete="off" />
        </div>
        <label className="sr-only" htmlFor="f-gender">Gender</label>
        <Select id="f-gender" name="gender" defaultValue={current.gender ?? ""} onChange={submit}>
          <option value="">Any gender</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="other">Other</option>
        </Select>
        <label className="sr-only" htmlFor="f-plan">Plan</label>
        <Select id="f-plan" name="plan" defaultValue={current.plan ?? ""} onChange={submit}>
          <option value="">Any plan</option>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        <label className="sr-only" htmlFor="f-trainer">Trainer</label>
        <Select id="f-trainer" name="trainer" defaultValue={current.trainer ?? ""} onChange={submit}>
          <option value="">Any trainer</option>
          {trainers.map((t) => (
            <option key={t.id} value={t.id}>
              {t.full_name}
            </option>
          ))}
        </Select>
        <label className="sr-only" htmlFor="f-sort">Sort by</label>
        <Select id="f-sort" name="sort" defaultValue={current.sort} onChange={submit}>
          {sorts.map((s) => (
            <option key={s.value} value={s.value}>
              Sort: {s.label}
            </option>
          ))}
        </Select>
      </Form>
    </div>
  );
}
