import type { Metadata } from "next";
import { PageHeader } from "@/components/site/page-header";
import { PlansTable } from "@/components/site/sections/plans-table";
import { Wrap } from "@/components/site/sections/section";
import { images } from "@/content/images";
import { getActivePlans, getSiteSettings } from "@/lib/data/public";
import { formatBDT } from "@/lib/format";

export const metadata: Metadata = {
  title: "Membership",
  description: "Monthly, 3, 6 and 12 month memberships at Natural Fitness Gym, priced in BDT.",
};

const QUESTIONS = [
  { q: "How do I pay?", a: "Pay at the front desk in cash, bKash, Nagad or by bank transfer. You get a receipt for every payment." },
  { q: "Can I pay part now and the rest later?", a: "Yes. The front desk records part payments, and your member portal shows what is still due." },
  { q: "What happens when my plan ends?", a: "You'll get a reminder before it expires. Renew at the desk and your new period starts the day after the old one ends." },
];

export default async function MembershipPage() {
  const [plans, settings] = await Promise.all([getActivePlans(), getSiteSettings()]);
  return (
    <>
      <PageHeader title="Membership" intro="Pick the length that suits you. Longer plans cost less per month." image={images.plans} />
      <section className="py-20 sm:py-28">
        <Wrap>
          <PlansTable plans={plans} />
          {Number(settings.joining_fee) > 0 ? (
            <p className="mt-5 text-sm text-smoke">A one-time joining fee of {formatBDT(settings.joining_fee)} applies to new members.</p>
          ) : null}
          <dl className="mt-20 grid gap-10 md:grid-cols-3">
            {QUESTIONS.map((item) => (
              <div key={item.q}>
                <dt className="heading text-xl">{item.q}</dt>
                <dd className="mt-2">{item.a}</dd>
              </div>
            ))}
          </dl>
        </Wrap>
      </section>
    </>
  );
}
