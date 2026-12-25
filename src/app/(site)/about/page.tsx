import type { Metadata } from "next";
import { PageHeader } from "@/components/site/page-header";
import { Wrap } from "@/components/site/sections/section";
import { SmartImage } from "@/components/site/smart-image";
import { WhyUs } from "@/components/site/sections/why-us";
import { getSiteImages, getSiteSettings } from "@/lib/data/public";

export const metadata: Metadata = {
  title: "About",
  description: "Why Natural Fitness Gym coaches drug-free training: our mission, vision and the way we train.",
};

export default async function AboutPage() {
  const [settings, media] = await Promise.all([getSiteSettings(), getSiteImages()]);
  const coaching = media.about[1];
  const blocks = [
    { title: "Mission", body: settings.mission },
    { title: "Vision", body: settings.vision },
    { title: "How we train", body: settings.philosophy },
  ].filter((b) => b.body);

  return (
    <>
      <PageHeader title="About the gym" intro="A training floor built around honest work, good coaching and no shortcuts." image={media.about[0]} />
      <section className="py-20 sm:py-28">
        <Wrap className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:gap-20">
          <div>
            {settings.about_body ? <p className="text-xl leading-relaxed text-chalk">{settings.about_body}</p> : null}
            <dl className="mt-10 divide-y divide-iron border-y border-iron">
              {blocks.map((b) => (
                <div key={b.title} className="py-6">
                  <dt className="heading text-2xl">{b.title}</dt>
                  <dd className="mt-2">{b.body}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative min-h-[420px] overflow-hidden bg-coal">
            <SmartImage src={coaching.src} alt={coaching.alt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
        </Wrap>
      </section>
      <WhyUs photo={media.whyUs} />
    </>
  );
}
