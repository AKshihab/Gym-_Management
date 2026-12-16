import { Asterisk } from "lucide-react";
import { Fragment } from "react";

const PHRASES = ["Move with purpose", "Train with confidence", "Stay natural", "Grow together"];

/** Red strip under the hero. Two identical lists slide left together, so the loop has no seam. */
export function Ticker() {
  return (
    <section
      aria-label="What we stand for"
      className="ticker flex overflow-hidden bg-red py-4 font-display text-[13px] font-bold uppercase tracking-[1px] text-white md:text-base md:tracking-[2px]"
    >
      <Phrases />
      <Phrases copy />
    </section>
  );
}

function Phrases({ copy = false }: { copy?: boolean }) {
  return (
    <ul aria-hidden={copy || undefined} className="ticker-run">
      {PHRASES.map((phrase) => (
        <Fragment key={phrase}>
          <li className="whitespace-nowrap">{phrase}</li>
          <li aria-hidden>
            <Asterisk className="size-4" />
          </li>
        </Fragment>
      ))}
    </ul>
  );
}
