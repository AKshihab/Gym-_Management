import type { FacilityKey, SiteImage } from "@/content/images";
import { FACILITIES } from "@/content/site";
import { Accent, Eyebrow, UnderLink } from "../accents";
import { SmartImage } from "../smart-image";
import { SectionTitle, Wrap } from "./section";

const SHOWN: readonly FacilityKey[] = ["strength", "cardio", "free-weights"];

/** Home page pick of three areas. /facilities shows all six. */
export function FacilityCards({ photos }: { photos: Record<FacilityKey, SiteImage> }) {
  return (
    <section aria-labelledby="facilities-title" className="bg-coal py-20 lg:py-28">
      <Wrap>
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <Eyebrow>The training floor</Eyebrow>
            <SectionTitle id="facilities-title" className="mt-5">
              Room to <Accent>get stronger.</Accent>
            </SectionTitle>
          </div>
          <UnderLink href="/facilities" className="self-start md:self-auto">
            See every area
          </UnderLink>
        </div>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {FACILITIES.filter((f) => SHOWN.includes(f.key)).map((f, i) => {
            const photo = photos[f.key];
            return (
              <li key={f.key} className="border border-white/10 bg-panel">
                <div className="reveal-wipe relative h-[260px] overflow-hidden md:h-[280px]">
                  <SmartImage src={photo.src} alt={photo.alt} fill sizes="(min-width: 768px) 380px, 100vw" className="object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/15 to-transparent" aria-hidden />
                  <span className="absolute left-[18px] top-4 font-display text-[25px] font-bold leading-none text-chalk" aria-hidden>
                    0{i + 1}
                  </span>
                </div>
                <div className="p-6">
                  <h3 className="font-display text-[25px] font-bold leading-tight">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-smoke">{f.body}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </Wrap>
    </section>
  );
}
