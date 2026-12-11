import type { SiteImage } from "@/content/images";
import { SmartImage } from "./smart-image";

/** Photo-backed page title for the inner public pages. */
export function PageHeader({ title, intro, image }: { title: string; intro?: string; image: SiteImage }) {
  return (
    <header className="relative isolate -mt-16 flex min-h-[52svh] items-end overflow-hidden bg-ink">
      <SmartImage src={image.src} alt={image.alt} fill priority sizes="100vw" className="-z-10 object-cover" style={{ objectPosition: image.position }} />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/60 to-ink/20" aria-hidden />
      <div className="mx-auto w-full max-w-[1440px] px-5 pb-12 pt-32 sm:px-8 sm:pb-16">
        <h1 className="display text-[clamp(3.5rem,10vw,8.5rem)] text-chalk">
          <span className="rise-line">
            <span>{title}</span>
          </span>
        </h1>
        {intro ? <p className="fade-in-late mt-5 max-w-2xl text-lg text-ash">{intro}</p> : null}
      </div>
    </header>
  );
}
