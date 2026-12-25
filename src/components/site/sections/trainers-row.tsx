import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { images, type SiteImage } from "@/content/images";
import type { PublicTrainer } from "@/lib/data/public";
import { Accent, Eyebrow } from "../accents";
import { ctaVariants } from "../cta";
import { SmartImage } from "../smart-image";
import { SectionTitle, Wrap } from "./section";

export function TrainerCard({ trainer }: { trainer: PublicTrainer }) {
  return (
    <article>
      <div className="relative aspect-[3/4] overflow-hidden bg-coal">
        <SmartImage
          src={trainer.photo_url || images.fallback.src}
          alt={`${trainer.full_name}, ${trainer.specialization ?? "trainer"}`}
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 45vw, 80vw"
          className="object-cover"
        />
      </div>
      <h3 className="heading mt-4 text-2xl">{trainer.full_name}</h3>
      {trainer.specialization ? <p className="text-ash">{trainer.specialization}</p> : null}
      {trainer.experience_years ? (
        <p className="text-sm text-smoke">
          {trainer.experience_years} {trainer.experience_years === 1 ? "year" : "years"} coaching
        </p>
      ) : null}
    </article>
  );
}

export function TrainersRow({ trainers, band }: { trainers: PublicTrainer[]; band: SiteImage }) {
  return (
    <section aria-labelledby="trainers-title" className="bg-coal">
      <div className="relative isolate flex min-h-[490px] items-center overflow-hidden lg:min-h-[520px]">
        <SmartImage src={band.src} alt={band.alt} fill sizes="100vw" className="-z-10 object-cover opacity-50" />
        <div
          className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,var(--color-ink)_0%,rgba(9,13,19,.9)_38%,rgba(9,13,19,.12)_100%)]"
          aria-hidden
        />
        <Wrap className="py-16">
          <div className="max-w-[470px]">
            <Eyebrow tone="plain">Guidance that moves you</Eyebrow>
            <SectionTitle id="trainers-title" className="mt-5">
              Good coaching. <br />
              <Accent>Better habits.</Accent>
            </SectionTitle>
            <p className="mt-6 text-base leading-relaxed">Every coach here trains natural and teaches technique before load.</p>
            <Link href="/trainers" className={ctaVariants({ className: "mt-7" })}>
              Meet the team
              <ArrowUpRight aria-hidden />
            </Link>
          </div>
        </Wrap>
      </div>
      <Wrap className="py-16 lg:py-20">
        {trainers.length === 0 ? (
          <p className="text-ash">Our coaching team will be introduced here soon.</p>
        ) : (
          <ul className="-mx-5 flex snap-x scroll-px-5 gap-5 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
            {trainers.slice(0, 4).map((t) => (
              <li key={t.id} className="w-[72vw] shrink-0 snap-start sm:w-auto">
                <TrainerCard trainer={t} />
              </li>
            ))}
          </ul>
        )}
      </Wrap>
    </section>
  );
}
