import { Fragment } from "react";
import { cn } from "@/lib/utils";
import { Wrap } from "./section";

const PHRASES = ["Move with purpose", "Train with confidence", "Stay natural", "Grow together"];

/** Static red strip under the hero. Phones show the first two phrases. */
export function Ticker() {
  return (
    <section aria-label="What we stand for" className="bg-red py-4 text-chalk">
      <Wrap>
        <ul className="flex items-center justify-between gap-2 font-display text-[13px] font-bold uppercase tracking-[1px] sm:gap-4 sm:text-base sm:tracking-[2px]">
          {PHRASES.map((phrase, i) => (
            <Fragment key={phrase}>
              {i > 0 ? (
                <li aria-hidden className={cn(i > 1 && "hidden sm:block")}>
                  ✳
                </li>
              ) : null}
              <li className={cn("whitespace-nowrap", i > 1 && "hidden sm:block")}>{phrase}</li>
            </Fragment>
          ))}
        </ul>
      </Wrap>
    </section>
  );
}
