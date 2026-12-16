import Image from "next/image";
import { cn } from "@/lib/utils";

/** Logo tile with the gym's name beside it. The name is real text, so the image needs no alt. */
export function BrandMark({ size = "sm" }: { size?: "sm" | "lg" }) {
  const large = size === "lg";
  return (
    <span className="flex items-center gap-3">
      <Image
        src="/images/logo/natural-fitness-gym.webp"
        alt=""
        width={84}
        height={84}
        // Eager, or the copy inside the closed mobile menu would only start loading when the menu opens.
        loading="eager"
        className={cn("shrink-0 rounded-[8px]", large ? "size-[84px]" : "size-12 lg:size-[58px]")}
      />
      <span className="flex flex-col gap-1.5 font-display uppercase leading-none">
        <span className="text-[22px] font-extrabold tracking-[1.5px] text-chalk lg:text-[25px]">Natural</span>{" "}
        <span className="text-xs font-bold tracking-[3px] text-ash">Fitness Gym</span>
      </span>
    </span>
  );
}
