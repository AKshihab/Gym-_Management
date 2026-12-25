import { Award, HeartPulse, ShieldCheck } from "lucide-react";
import type { SiteImage } from "@/content/images";
import { Accent, Eyebrow, UnderLink } from "../accents";
import { SmartImage } from "../smart-image";
import { SectionTitle, Wrap } from "./section";

const VALUES = [
  { icon: ShieldCheck, title: "Supportive", note: "People-first training" },
  { icon: Award, title: "Purposeful", note: "Progress at your pace" },
  { icon: HeartPulse, title: "Balanced", note: "Healthy habits for life" },
];

export function AboutSplit({ body, philosophy, photo: room }: { body: string; philosophy: string; photo: SiteImage }) {
  return (
    <section aria-labelledby="about-title" className="py-20 lg:py-28">
      <Wrap className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
        <div className="reveal-wipe relative h-[380px] overflow-hidden bg-coal lg:h-[530px]">
          <SmartImage src={room.src} alt={room.alt} fill sizes="(min-width: 1024px) 550px, 100vw" className="object-cover" />
          <div className="absolute bottom-[22px] left-[22px] grid size-[105px] content-center bg-red text-center text-white" aria-hidden>
            <span className="font-display text-4xl font-black leading-none">NF</span>
            <span className="mt-1 text-xs font-bold uppercase leading-tight tracking-[1.5px]">
              Train
              <br />
              natural
            </span>
          </div>
        </div>
        <div>
          <Eyebrow>Who we are</Eyebrow>
          <SectionTitle id="about-title" className="mt-5">
            More than a gym. <br />
            <Accent>A place to grow.</Accent>
          </SectionTitle>
          {body ? <p className="mt-6 text-base leading-relaxed text-chalk">{body}</p> : null}
          {philosophy ? <p className="mt-4 text-sm leading-relaxed text-ash">{philosophy}</p> : null}
          <UnderLink href="/about" className="mt-7">
            Read our story
          </UnderLink>
          <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-6 border-t border-white/10 pt-6">
            {VALUES.map(({ icon: Icon, title, note }) => (
              <li key={title}>
                <Icon className="size-5 text-red" aria-hidden />
                <p className="mt-2 text-sm font-bold text-chalk">{title}</p>
                <p className="text-xs text-smoke">{note}</p>
              </li>
            ))}
          </ul>
        </div>
      </Wrap>
    </section>
  );
}
