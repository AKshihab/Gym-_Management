import { Accent, Eyebrow, UnderLink } from "@/components/site/accents";
import { AboutSplit } from "@/components/site/sections/about-split";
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
import { getActivePlans, getGallery, getPublicPrograms, getPublicTrainers, getSiteImages, getSiteSettings, getTestimonials } from "@/lib/data/public";
import { formatBDT } from "@/lib/format";

export default async function HomePage() {
  const [settings, plans, trainers, programs, gallery, testimonials, media] = await Promise.all([
    getSiteSettings(),
    getActivePlans(),
    getPublicTrainers(),
    getPublicPrograms(),
    getGallery(),
    getTestimonials(),
    getSiteImages(),
  ]);

  return (
    <>
      <Hero subtext={settings.hero_subtext} photo={media.hero} video={media.heroVideo} />
      <Ticker />
      <AboutSplit body={settings.about_body} philosophy={settings.philosophy} photo={media.about[0]} />
      <FacilityCards photos={media.facilities} />
      <section aria-labelledby="plans-title" className="py-20 lg:py-28">
        <Wrap>
          <div className="mx-auto max-w-[650px] text-center">
            <Eyebrow>Find your fit</Eyebrow>
            <SectionTitle id="plans-title" className="mt-5">
              Membership <Accent>options.</Accent>
            </SectionTitle>
            <p className="mt-5 text-base text-smoke">Pick the length that suits you. Longer plans cost less per month.</p>
          </div>
          <div className="mt-12">
            <PlansTable plans={plans} />
          </div>
          <div className="mt-8 flex flex-col items-center gap-5 text-center">
            {Number(settings.joining_fee) > 0 ? (
              <p className="text-sm text-smoke">A one-time joining fee of {formatBDT(settings.joining_fee)} applies to new members.</p>
            ) : null}
            <UnderLink href="/membership">Compare plans</UnderLink>
          </div>
        </Wrap>
      </section>
      <TrainersRow trainers={trainers} band={media.trainersBand} />
      <ProgramsList programs={programs} />
      <GalleryStrip photos={gallery} />
      <TestimonialsBand testimonials={testimonials} photo={media.testimonials} />
      <WhyCards />
    </>
  );
}
