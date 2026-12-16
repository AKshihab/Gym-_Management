import { Fragment } from "react";
import { cn } from "@/lib/utils";
import { Wrap } from "./section";

const PHRASES = ["Move with purpose", "Train with confidence", "Stay natural", "Grow together"];

/** Static red strip under the hero. Phones show the first two phrases. */
export function Ticker() {
  return (
    <section aria-label="What we stand for" className="bg-red py-4 text-chalk">
      <Wrap>
        <ul className="flex items-center justify-between gap-4 font-display text-sm font-bold uppercase tracking-[2px] sm:text-base">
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
