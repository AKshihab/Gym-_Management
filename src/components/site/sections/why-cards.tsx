import { Clock3, ShieldCheck, Users, Zap } from "lucide-react";
import { WHY_US } from "@/content/site";
import { Accent, Eyebrow, UnderLink } from "../accents";
import { SectionTitle, Wrap } from "./section";

const ICONS = [ShieldCheck, Users, Clock3, Zap];

/** The one light section of the home page. /about tells the same four reasons with a photo. */
export function WhyCards() {
  return (
    <section aria-labelledby="why-title" className="bg-[#f0f1f2] py-20 text-[#56606a] lg:py-28">
      <Wrap className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
        <div>
          <Eyebrow tone="onLight">The natural way</Eyebrow>
          <SectionTitle id="why-title" className="mt-5 text-[#10151b]">
            Consistency is <br />
            <Accent>your superpower.</Accent>
          </SectionTitle>
          <p className="mt-6 max-w-[480px] text-base leading-relaxed">
            Show up, learn, move and keep going. We are here to make your training feel clear, motivating and sustainable.
          </p>
          <UnderLink href="/portal/login" className="mt-6 text-[#10151b]">
            Already a member? Visit your portal
          </UnderLink>
        </div>
        <ul className="grid gap-3 min-[480px]:grid-cols-2">
          {WHY_US.map((reason, i) => {
            const Icon = ICONS[i % ICONS.length];
            return (
              <li key={reason.title} className="border border-[#e2e4e7] bg-white p-6">
                <Icon className="size-6 text-red" aria-hidden />
                <h3 className="mt-3 text-sm font-bold uppercase tracking-wide text-[#10151b]">{reason.title}</h3>
                <p className="mt-2 text-sm leading-relaxed">{reason.body}</p>
              </li>
            );
          })}
        </ul>
      </Wrap>
    </section>
  );
}
