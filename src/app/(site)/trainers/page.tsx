import type { Metadata } from "next";
import { PageHeader } from "@/components/site/page-header";
import { Wrap } from "@/components/site/sections/section";
import { TrainerCard } from "@/components/site/sections/trainers-row";
import { getPublicTrainers, getSiteImages } from "@/lib/data/public";

export const metadata: Metadata = {
  title: "Trainers",
  description: "Meet the Natural Fitness Gym coaches: strength, muscle building, fat loss and conditioning, all drug-free.",
};

export default async function TrainersPage() {
  const [trainers, media] = await Promise.all([getPublicTrainers(), getSiteImages()]);
  return (
    <>
      <PageHeader title="Trainers" intro="Every coach here trains natural and teaches technique before load." image={media.trainersBand} />
      <section className="py-20 sm:py-28">
        <Wrap>
          {trainers.length === 0 ? (
            <p className="text-ash">Our coaching team will be introduced here soon. Ask at the front desk to book a session.</p>
          ) : (
            <ul className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
              {trainers.map((t) => (
                <li key={t.id}>
                  <TrainerCard trainer={t} />
                  {t.bio ? <p className="mt-3 text-[15px]">{t.bio}</p> : null}
                </li>
              ))}
            </ul>
          )}
        </Wrap>
      </section>
    </>
  );
}
