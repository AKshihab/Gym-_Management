import Link from "next/link";
import { images } from "@/content/images";
import type { PublicTrainer } from "@/lib/data/public";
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

export function TrainersRow({ trainers }: { trainers: PublicTrainer[] }) {
  return (
    <section aria-labelledby="trainers-title" className="bg-coal py-20 sm:py-28">
      <Wrap>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle id="trainers-title">Your coaches</SectionTitle>
          <Link href="/trainers" className="font-semibold text-chalk underline decoration-red decoration-2 underline-offset-8 hover:decoration-chalk">
            Meet the team
          </Link>
        </div>
        {trainers.length === 0 ? (
          <p className="mt-10 text-ash">Our coaching team will be introduced here soon.</p>
        ) : (
          <ul className="-mx-5 mt-10 flex snap-x scroll-px-5 gap-5 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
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
