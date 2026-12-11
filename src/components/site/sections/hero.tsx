import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { images } from "@/content/images";
import { SmartImage } from "../smart-image";

export function Hero({ subtext }: { subtext: string }) {
  const photo = images.hero;
  return (
    <section aria-labelledby="hero-title" className="relative isolate -mt-16 flex min-h-[100svh] items-end overflow-hidden bg-ink">
      <SmartImage
        src={photo.src}
        alt={photo.alt}
        fill
        priority
        sizes="100vw"
        className="hero-settle -z-10 object-cover"
        style={{ objectPosition: photo.position }}
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/55 to-ink/10" aria-hidden />
      <div className="mx-auto w-full max-w-[1440px] px-5 pb-14 pt-32 sm:px-8 sm:pb-20">
        <p className="font-semibold uppercase tracking-[0.18em] text-ash">Natural Fitness Gym</p>
        <h1 id="hero-title" className="display mt-4 text-[clamp(3.6rem,12.5vw,10.5rem)] text-chalk">
          <span className="rise-line">
            <span>Build your body.</span>
          </span>
          <span className="rise-line">
            <span>Transform your life.</span>
          </span>
        </h1>
        <div className="fade-in-late mt-8 flex max-w-xl flex-col gap-7">
          {subtext ? <p className="text-lg text-ash">{subtext}</p> : null}
          <div className="flex flex-wrap gap-3">
            <Link href="/contact" className={buttonVariants({ size: "lg" })}>
              Join Now
            </Link>
            <Link href="/membership" className={buttonVariants({ variant: "outline", size: "lg" })}>
              Explore Membership
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
