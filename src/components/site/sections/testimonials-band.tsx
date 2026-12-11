import { images } from "@/content/images";
import type { PublicTestimonial } from "@/lib/data/public";
import { SmartImage } from "../smart-image";
import { Wrap } from "./section";

export function TestimonialsBand({ testimonials }: { testimonials: PublicTestimonial[] }) {
  if (testimonials.length === 0) return null;
  const photo = images.testimonials;
  return (
    <section aria-labelledby="voices-title" className="relative isolate overflow-hidden py-24 sm:py-32">
      <SmartImage src={photo.src} alt="" fill sizes="100vw" className="-z-10 object-cover opacity-35" />
      <div className="absolute inset-0 -z-10 bg-ink/70" aria-hidden />
      <Wrap>
        <h2 id="voices-title" className="sr-only">
          What members say
        </h2>
        <ul className="grid gap-14 lg:grid-cols-2">
          {testimonials.slice(0, 4).map((t) => (
            <li key={t.id}>
              <figure>
                <blockquote className="heading text-2xl leading-snug text-chalk sm:text-3xl">“{t.quote}”</blockquote>
                <figcaption className="mt-5 flex flex-wrap items-center gap-3 text-ash">
                  <span className="font-semibold text-chalk">{t.author_name}</span>
                  {t.author_detail ? <span className="text-smoke">{t.author_detail}</span> : null}
                  {t.is_sample ? <span className="rounded-xs border border-steel px-1.5 py-0.5 text-xs text-smoke">Sample</span> : null}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </Wrap>
    </section>
  );
}
