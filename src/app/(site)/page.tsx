import { AboutSplit } from "@/components/site/sections/about-split";
import { ContactStrip } from "@/components/site/sections/contact-strip";
import { FacilityCards } from "@/components/site/sections/facility-cards";
import { GalleryStrip } from "@/components/site/sections/gallery-strip";
import { Hero } from "@/components/site/sections/hero";
import { PlansTable } from "@/components/site/sections/plans-table";
import { ProgramsList } from "@/components/site/sections/programs-list";
import { SectionTitle, Wrap } from "@/components/site/sections/section";
import { TestimonialsBand } from "@/components/site/sections/testimonials-band";
import { Ticker } from "@/components/site/sections/ticker";
import { TrainersRow } from "@/components/site/sections/trainers-row";
import { WhyCards } from "@/components/site/sections/why-cards";
import { getActivePlans, getGallery, getPublicPrograms, getPublicTrainers, getSiteSettings, getTestimonials } from "@/lib/data/public";
import { formatBDT } from "@/lib/format";
import Link from "next/link";

export default async function HomePage() {
  const [settings, plans, trainers, programs, gallery, testimonials] = await Promise.all([
    getSiteSettings(),
    getActivePlans(),
    getPublicTrainers(),
    getPublicPrograms(),
    getGallery(),
    getTestimonials(),
  ]);

  return (
    <>
      <Hero subtext={settings.hero_subtext} />
      <Ticker />
      <AboutSplit body={settings.about_body} philosophy={settings.philosophy} />
      <FacilityCards />
      <section aria-labelledby="plans-title" className="bg-coal py-20 sm:py-28">
        <Wrap>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionTitle id="plans-title">Membership</SectionTitle>
            <Link href="/membership" className="font-semibold text-chalk underline decoration-red decoration-2 underline-offset-8 hover:decoration-chalk">
              Compare plans
            </Link>
          </div>
          <div className="mt-10">
            <PlansTable plans={plans} />
          </div>
          {Number(settings.joining_fee) > 0 ? (
            <p className="mt-5 text-sm text-smoke">A one-time joining fee of {formatBDT(settings.joining_fee)} applies to new members.</p>
          ) : null}
        </Wrap>
      </section>
      <TrainersRow trainers={trainers} />
      <ProgramsList programs={programs} />
      <GalleryStrip photos={gallery} />
      <TestimonialsBand testimonials={testimonials} />
      <ContactStrip settings={settings} />
      <WhyCards />
    </>
  );
}
