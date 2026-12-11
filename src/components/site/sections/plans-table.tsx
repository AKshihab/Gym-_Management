import { Check } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import type { PublicPlan } from "@/lib/data/public";
import { formatBDT } from "@/lib/format";
import { cn } from "@/lib/utils";

function perMonth(plan: PublicPlan) {
  return plan.duration_months > 1 ? `${formatBDT(Math.round(Number(plan.price) / plan.duration_months))} a month` : "Billed monthly";
}

/** Side-by-side comparison of the active plans. The featured plan is set in red. */
export function PlansTable({ plans }: { plans: PublicPlan[] }) {
  if (plans.length === 0) {
    return <p className="border border-iron px-6 py-10 text-ash">Membership plans will be listed here soon.</p>;
  }
  return (
    <ul className={cn("grid gap-px bg-iron sm:grid-cols-2", plans.length >= 4 ? "xl:grid-cols-4" : "xl:grid-cols-3")}>
      {plans.map((plan) => (
        <li
          key={plan.id}
          className={cn("flex flex-col p-7", plan.is_featured ? "bg-red text-chalk" : "bg-coal")}
          aria-label={`${plan.name} plan`}
        >
          <div className="flex min-h-7 items-center justify-between gap-3">
            <h3 className="heading text-2xl">{plan.name}</h3>
            {plan.is_featured ? (
              <span className="rounded-xs bg-ink px-2 py-0.5 text-xs font-semibold text-chalk">Recommended</span>
            ) : null}
          </div>
          <p className="mt-6 text-5xl font-extrabold tabular-nums text-chalk">{formatBDT(plan.price)}</p>
          <p className={cn("mt-1 text-sm", plan.is_featured ? "text-chalk/85" : "text-smoke")}>{perMonth(plan)}</p>
          {!plan.price_confirmed ? (
            <p className={cn("mt-2 text-xs font-semibold", plan.is_featured ? "text-chalk" : "text-partial")}>Sample price</p>
          ) : null}
          {plan.description ? <p className={cn("mt-5 text-sm", plan.is_featured ? "text-chalk/90" : "")}>{plan.description}</p> : null}
          <ul className="mt-6 flex flex-1 flex-col gap-2.5 text-[15px]">
            {plan.benefits.map((b) => (
              <li key={b} className="flex gap-2.5">
                <Check className={cn("mt-1 size-4 shrink-0", plan.is_featured ? "text-chalk" : "text-red")} aria-hidden />
                <span>{b}</span>
              </li>
            ))}
          </ul>
          <Link
            href={`/contact?plan=${plan.id}`}
            className={buttonVariants({ variant: plan.is_featured ? "secondary" : "outline", className: "mt-8 w-full" })}
            aria-label={`Join Now with the ${plan.name} plan`}
          >
            Join Now
          </Link>
        </li>
      ))}
    </ul>
  );
}
