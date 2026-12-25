"use client";

import { useRef, useState } from "react";
import type { PublicGalleryImage } from "@/lib/data/public";
import { Lightbox } from "./lightbox";
import { PlayBadge } from "./play-badge";
import { SmartImage } from "./smart-image";

const RATIOS = ["3 / 2", "3 / 4", "1 / 1", "3 / 2", "4 / 5"];

/** Masonry of thumbnails. Closing the viewer returns focus to the thumbnail that opened it. */
export function GalleryGrid({ photos }: { photos: PublicGalleryImage[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const items = photos.map((p) => ({ src: p.image_url, alt: p.caption ?? "Inside Natural Fitness Gym", youtubeId: p.youtube_id }));

  return (
    <>
      <ul className="columns-2 gap-2 md:columns-3 xl:columns-4 [&>li]:mb-2">
        {photos.map((p, i) => (
          <li key={p.id} className="break-inside-avoid">
            <button
              type="button"
              className="relative block w-full overflow-hidden bg-coal"
              style={{ aspectRatio: RATIOS[i % RATIOS.length] }}
              aria-label={`${p.youtube_id ? "Play video" : "Open photo"}: ${items[i].alt}`}
              onClick={(e) => {
                opener.current = e.currentTarget;
                setIndex(i);
              }}
            >
              <SmartImage src={p.image_url} alt={items[i].alt} fill sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw" className="object-cover transition-opacity hover:opacity-85" />
              {p.youtube_id ? <PlayBadge /> : null}
            </button>
          </li>
        ))}
      </ul>
      <Lightbox
        photos={items}
        index={index}
        onIndex={setIndex}
        onClose={() => {
          setIndex(null);
          opener.current?.focus();
        }}
      />
    </>
  );
}
