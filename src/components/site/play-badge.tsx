import { Play } from "lucide-react";

/** Round play mark over a video thumbnail. Decorative: the tile's label says it is a video. */
export function PlayBadge() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
      <span className="grid size-12 place-items-center rounded-full bg-red/90 text-white shadow-lg">
        <Play className="ml-0.5 size-5 fill-current" />
      </span>
    </span>
  );
}
