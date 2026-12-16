import type { SiteImage } from "@/content/images";
import { Eyebrow } from "./accents";
import { Wrap } from "./sections/section";
import { SmartImage } from "./smart-image";

/** Photo-backed page title for the inner public pages. */
export function PageHeader({ title, intro, image }: { title: string; intro?: string; image: SiteImage }) {
  return (
    <header className="relative isolate -mt-(--site-header) flex min-h-[52svh] items-end overflow-hidden bg-ink">
      <SmartImage src={image.src} alt={image.alt} fill priority sizes="100vw" className="-z-10 object-cover" style={{ objectPosition: image.position }} />
      <div
        className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,var(--color-ink)_0%,transparent_35%),linear-gradient(90deg,rgba(3,9,16,.97)_0%,rgba(3,9,16,.83)_42%,rgba(3,9,16,.3)_100%)] max-sm:bg-[linear-gradient(0deg,var(--color-ink)_0%,transparent_60%),linear-gradient(90deg,rgba(3,9,16,.94),rgba(3,9,16,.6))]"
        aria-hidden
      />
      <Wrap className="pb-12 pt-[calc(var(--site-header)+3rem)] sm:pb-16">
        <Eyebrow tone="plain">Natural Fitness Gym</Eyebrow>
        <h1 className="display mt-5 text-[clamp(3rem,7.4vw,6.4rem)] text-chalk">
          <span className="rise-line">
            <span>{title}</span>
          </span>
        </h1>
        {intro ? <p className="fade-in-late mt-5 max-w-2xl text-base leading-relaxed text-ash sm:text-lg">{intro}</p> : null}
      </Wrap>
    </header>
  );
}
