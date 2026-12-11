import Link from "next/link";
import { images } from "@/content/images";
import { SmartImage } from "../smart-image";
import { SectionTitle, Wrap } from "./section";

export function AboutSplit({ body, philosophy }: { body: string; philosophy: string }) {
  const [room] = images.about;
  return (
    <section aria-labelledby="about-title" className="py-20 sm:py-28">
      <Wrap className="grid items-center gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <div className="reveal-wipe relative aspect-[4/3] overflow-hidden bg-coal">
          <SmartImage src={room.src} alt={room.alt} fill sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover" />
        </div>
        <div className="max-w-xl">
          <SectionTitle id="about-title">A gym for people who train clean</SectionTitle>
          {body ? <p className="mt-6 text-lg">{body}</p> : null}
          {philosophy ? <p className="mt-4 text-smoke">{philosophy}</p> : null}
          <Link href="/about" className="mt-8 inline-block font-semibold text-chalk underline decoration-red decoration-2 underline-offset-8 hover:decoration-chalk">
            Read our story
          </Link>
        </div>
      </Wrap>
    </section>
  );
}
