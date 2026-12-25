import type { SiteImage } from "@/content/images";
import { WHY_US } from "@/content/site";
import { SmartImage } from "../smart-image";
import { SectionTitle, Wrap } from "./section";

export function WhyUs({ photo }: { photo: SiteImage }) {
  return (
    <section aria-labelledby="why-title" className="bg-coal py-20 sm:py-28">
      <Wrap className="grid gap-12 lg:grid-cols-[1fr_0.85fr] lg:gap-20">
        <div>
          <SectionTitle id="why-title">Why members stay</SectionTitle>
          <dl className="mt-10 divide-y divide-iron border-y border-iron">
            {WHY_US.map((point) => (
              <div key={point.title} className="grid gap-2 py-6 sm:grid-cols-[minmax(0,15rem)_1fr] sm:gap-8">
                <dt className="heading text-xl text-chalk">{point.title}</dt>
                <dd>{point.body}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="reveal-wipe relative min-h-[420px] overflow-hidden bg-ink">
          <SmartImage src={photo.src} alt={photo.alt} fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
        </div>
      </Wrap>
    </section>
  );
}
