import { ArrowRight, ArrowUpRight, Dumbbell } from "lucide-react";
import Link from "next/link";
import type { SiteImage } from "@/content/images";
import { Accent, Eyebrow } from "../accents";
import { ctaVariants } from "../cta";
import { HeroVideo } from "../hero-video";
import { SmartImage } from "../smart-image";
import { Wrap } from "./section";

/** The photo stays underneath as the cover; a video, when set, plays over it on wide screens. */
export function Hero({ subtext, photo, video }: { subtext: string; photo: SiteImage; video: string | null }) {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate -mt-(--site-header) flex min-h-[max(650px,min(100svh,760px))] items-center overflow-hidden bg-ink"
    >
      <SmartImage
        src={photo.src}
        alt={photo.alt}
        fill
        priority
        sizes="100vw"
        className="hero-settle -z-10 object-cover saturate-[.65]"
        style={{ objectPosition: photo.position }}
      />
      {video ? <HeroVideo src={video} /> : null}
      <div className="photo-shade absolute inset-0 -z-10" aria-hidden />
      <Wrap className="pb-12 pt-[calc(var(--site-header)+2rem)]">
        <Eyebrow tone="plain" className="flex items-center gap-3">
          <span className="size-[7px] rotate-45 bg-red" aria-hidden />
          Natural Fitness Gym
          <span className="h-px w-12 bg-red" aria-hidden />
        </Eyebrow>
        <h1 id="hero-title" className="display mt-6 max-w-[800px] text-[clamp(3rem,7.4vw,6.4rem)] text-chalk">
          <span className="rise-line">
            <span>Build your body.</span>
          </span>{" "}
          <span className="rise-line">
            <span>
              <Accent>Transform</Accent> your life.
            </span>
          </span>
        </h1>
        <div className="fade-in-late">
          {subtext ? <p className="mt-6 max-w-[490px] text-base leading-relaxed text-ash">{subtext}</p> : null}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/membership" className={ctaVariants({ className: "max-[420px]:w-full" })}>
              Explore Membership
              <ArrowUpRight aria-hidden />
            </Link>
            <Link href="/about" className={ctaVariants({ variant: "outline", className: "max-[420px]:w-full" })}>
              Discover Our Gym
              <ArrowRight aria-hidden />
            </Link>
          </div>
          <div className="mt-12 flex items-center gap-3.5">
            <span className="grid size-11 shrink-0 place-items-center border border-white/30 text-red-bright">
              <Dumbbell className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-[1.5px] text-chalk">Train hard. Stay natural.</p>
              <p className="mt-1 text-xs text-ash">Strength • Consistency • Community</p>
            </div>
          </div>
        </div>
      </Wrap>
    </section>
  );
}
