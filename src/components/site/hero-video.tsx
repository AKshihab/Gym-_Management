"use client";

import { useEffect, useState } from "react";

/**
 * Wide screens only, and never for visitors who asked for less motion: phones keep the photo and their data.
 * The height check keeps out phones held sideways, which are wide but only about 360–430 px tall.
 */
export const HERO_VIDEO_QUERY = "(min-width: 768px) and (min-height: 500px) and (prefers-reduced-motion: no-preference)";

/** Silent looping banner video over the hero photo. Renders nothing until the browser says it may play. */
export function HeroVideo({ src }: { src: string }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(HERO_VIDEO_QUERY);
    const update = () => setShow(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  if (!show) return null;
  return (
    <video
      src={src}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden
      className="absolute inset-0 -z-10 size-full object-cover saturate-[.65]"
    />
  );
}
