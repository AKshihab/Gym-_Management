import Link from "next/link";
import type { PublicGalleryImage } from "@/lib/data/public";
import { SmartImage } from "../smart-image";
import { SectionTitle, Wrap } from "./section";

export function GalleryStrip({ photos }: { photos: PublicGalleryImage[] }) {
  if (photos.length === 0) return null;
  return (
    <section aria-labelledby="gallery-title" className="pb-20 sm:pb-28">
      <Wrap>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle id="gallery-title">Inside the gym</SectionTitle>
          <Link href="/gallery" className="font-semibold text-chalk underline decoration-red decoration-2 underline-offset-8 hover:decoration-chalk">
            Open the gallery
          </Link>
        </div>
        <ul className="mt-10 columns-2 gap-2 md:columns-4 [&>li]:mb-2">
          {photos.slice(0, 8).map((p, i) => (
            <li key={p.id} className="break-inside-avoid">
              <Link href="/gallery" className="relative block overflow-hidden bg-coal" style={{ aspectRatio: i % 3 === 1 ? "3 / 4" : "3 / 2" }}>
                <SmartImage src={p.image_url} alt={p.caption ?? "Natural Fitness Gym"} fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover transition-opacity hover:opacity-85" />
              </Link>
            </li>
          ))}
        </ul>
      </Wrap>
    </section>
  );
}
