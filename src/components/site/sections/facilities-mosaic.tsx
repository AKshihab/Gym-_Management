import Link from "next/link";
import { images } from "@/content/images";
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

export function FacilitiesMosaic({ withLink = true }: { withLink?: boolean }) {
  return (
    <section aria-labelledby="facilities-title" className="py-20 sm:py-28">
      <Wrap>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle id="facilities-title" className={withLink ? undefined : "sr-only"}>
            Facilities
          </SectionTitle>
          {withLink ? (
            <Link href="/facilities" className="font-semibold text-chalk underline decoration-red decoration-2 underline-offset-8 hover:decoration-chalk">
              See every area
            </Link>
          ) : null}
        </div>
        <ul className={cn(withLink ? "mt-10" : "mt-0", "grid auto-rows-[220px] gap-2 md:grid-cols-4 md:auto-rows-[240px]")}>
          {FACILITIES.map((f, i) => {
            const photo = images.facilities[f.key];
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
