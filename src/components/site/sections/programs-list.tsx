import Link from "next/link";
import { images } from "@/content/images";
import type { PublicProgram } from "@/lib/data/public";
import { SmartImage } from "../smart-image";
import { SectionTitle, Wrap } from "./section";

const LEVEL: Record<PublicProgram["level"], string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export function ProgramRows({ programs }: { programs: PublicProgram[] }) {
  return (
    <ul className="divide-y divide-iron border-y border-iron">
      {programs.map((p, i) => {
        const fallback = images.programs[i % images.programs.length];
        return (
          <li key={p.id} className="grid grid-cols-[96px_1fr] gap-5 py-5 sm:grid-cols-[180px_1fr_auto] sm:items-center sm:gap-8">
            <div className="relative aspect-[4/3] overflow-hidden bg-coal">
              <SmartImage src={p.image_url || fallback.src} fallbackSrc={fallback.src} alt={p.image_url ? p.name : fallback.alt} fill sizes="180px" className="object-cover" />
            </div>
            <div>
              <h3 className="heading text-2xl">{p.name}</h3>
              {p.summary || p.goal ? <p className="mt-1 max-w-2xl">{p.summary ?? p.goal}</p> : null}
            </div>
            <p className="col-start-2 text-sm text-smoke sm:col-start-3 sm:text-right">
              {LEVEL[p.level]}
              <br className="hidden sm:block" />
              <span className="sm:hidden">, </span>
              {p.daysPerWeek > 0 ? `${p.daysPerWeek} days a week` : "Flexible days"}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

export function ProgramsList({ programs }: { programs: PublicProgram[] }) {
  return (
    <section aria-labelledby="programs-title" className="py-20 sm:py-28">
      <Wrap>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle id="programs-title">Programs</SectionTitle>
          <Link href="/programs" className="font-semibold text-chalk underline decoration-red decoration-2 underline-offset-8 hover:decoration-chalk">
            All programs
          </Link>
        </div>
        <div className="mt-10">
          {programs.length === 0 ? (
            <p className="text-ash">Coach-written programs will be listed here soon. Ask a trainer for one on your first visit.</p>
          ) : (
            <ProgramRows programs={programs.slice(0, 4)} />
          )}
        </div>
      </Wrap>
    </section>
  );
}
