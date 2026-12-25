import type { FacilityKey, SiteImage } from "@/content/images";
import { FACILITIES } from "@/content/site";
import { cn } from "@/lib/utils";
import { SmartImage } from "../smart-image";
import { SectionTitle, Wrap } from "./section";

// Tile shapes on a 4-column grid: one large, one tall, the rest single.
const SHAPES = [
  "md:col-span-2 md:row-span-2",
  "md:row-span-2",
  "",
  "",
  "md:col-span-2",
  "md:col-span-2",
];

/** All six areas, for /facilities. The page header already shows the title. */
export function FacilitiesMosaic({ photos }: { photos: Record<FacilityKey, SiteImage> }) {
  return (
    <section aria-labelledby="facilities-title" className="py-20 sm:py-28">
      <Wrap>
        <SectionTitle id="facilities-title" className="sr-only">
          Facilities
        </SectionTitle>
        <ul className="grid auto-rows-[220px] gap-2 md:auto-rows-[240px] md:grid-cols-4">
          {FACILITIES.map((f, i) => {
            const photo = photos[f.key];
            return (
              <li key={f.key} className={cn("reveal-wipe group relative overflow-hidden bg-coal", SHAPES[i])}>
                <SmartImage src={photo.src} alt={photo.alt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/30 to-transparent" aria-hidden />
                <div className="absolute inset-x-0 bottom-0 p-5">
                  <h3 className="heading text-2xl">{f.title}</h3>
                  <p className="mt-1 max-w-md text-sm text-ash">{f.body}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </Wrap>
    </section>
  );
}
