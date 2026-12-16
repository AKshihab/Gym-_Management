import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { PublicPlan } from "@/lib/data/public";
import { formatBDT } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ctaVariants } from "../cta";

function perMonth(plan: PublicPlan) {
  return plan.duration_months > 1 ? `${formatBDT(Math.round(Number(plan.price) / plan.duration_months))} a month` : "Billed monthly";
}

/** One or two plans sit centred; more fill the row. */
function columns(count: number) {
  if (count === 1) return "mx-auto max-w-sm";
  if (count === 2) return "mx-auto max-w-3xl sm:grid-cols-2";
  return count === 3 ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-4";
}

/** Side-by-side comparison of the active plans. The featured plan has a red edge and tag. */
export function PlansTable({ plans }: { plans: PublicPlan[] }) {
  if (plans.length === 0) {
    return <p className="border border-iron px-6 py-10 text-ash">Membership plans will be listed here soon.</p>;
  }
  return (
    <ul className={cn("grid gap-3.5", columns(plans.length))}>
      {plans.map((plan) => (
        <li
          key={plan.id}
          className={cn(
            "relative flex flex-col border bg-panel px-[22px] py-7",
            plan.is_featured ? "border-red bg-[linear-gradient(160deg,rgba(229,9,20,.12),#121a23_45%)]" : "border-white/10",
          )}
          aria-label={`${plan.name} plan`}
        >
          {plan.is_featured ? (
            <span className="absolute -top-px right-[18px] bg-red px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-white">Recommended</span>
          ) : null}
          <h3 className="mt-2 font-display text-lg font-bold uppercase leading-tight tracking-[1.5px] text-ash">{plan.name}</h3>
          <p className="mt-4 font-display text-[40px] font-extrabold leading-none tabular-nums text-chalk">{formatBDT(plan.price)}</p>
          <p className="mt-2 text-sm text-smoke">{perMonth(plan)}</p>
          {!plan.price_confirmed ? <p className="mt-1 text-xs font-semibold text-partial">Sample price</p> : null}
          {plan.description ? <p className="mt-4 text-sm leading-relaxed">{plan.description}</p> : null}
          <ul className="mt-5 flex flex-1 flex-col gap-2.5 border-t border-white/10 pt-5 text-sm">
            {plan.benefits.map((b) => (
              <li key={b} className="flex gap-2.5">
                <span className="font-black text-red" aria-hidden>
                  +
                </span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
          <Link
            href={`/contact?plan=${plan.id}`}
            className={ctaVariants({ variant: plan.is_featured ? "red" : "outline", size: "sm", className: "mt-7 w-full" })}
            aria-label={`Join Now with the ${plan.name} plan`}
          >
            Join Now
            <ArrowUpRight aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
