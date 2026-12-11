"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { images } from "@/content/images";

/** next/image that swaps to a fallback photo once if the source fails to load. */
export function SmartImage({ fallbackSrc, src, alt, onError, ...props }: ImageProps & { fallbackSrc?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <Image
      {...props}
      alt={alt}
      src={failed ? (fallbackSrc ?? images.fallback.src) : src}
      onError={(event) => {
        if (!failed) setFailed(true);
        onError?.(event);
      }}
    />
  );
}
