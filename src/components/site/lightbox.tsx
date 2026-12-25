"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { stepIndex } from "@/lib/lightbox";
import { youtubeEmbed } from "@/lib/youtube";
import { SmartImage } from "./smart-image";

/** A photo, or a YouTube video when youtubeId is set (src is then its thumbnail). */
export type LightboxPhoto = { src: string; alt: string; youtubeId?: string | null };

/** Full-screen viewer on a native dialog: arrow keys and swipes move, Escape closes. */
export function Lightbox({
  photos,
  index,
  onIndex,
  onClose,
}: {
  photos: LightboxPhoto[];
  index: number | null;
  onIndex: (next: number) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);
  const open = index !== null;

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  const move = (delta: number) => {
    if (index !== null) onIndex(stepIndex(index, delta, photos.length));
  };
  const photo = index !== null ? photos[index] : null;

  return (
    <dialog
      ref={dialog}
      aria-label="Photo viewer"
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") move(1);
        if (e.key === "ArrowLeft") move(-1);
      }}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 40) move(dx < 0 ? 1 : -1);
        touchX.current = null;
      }}
      className="dialog-fade m-0 h-dvh max-h-none w-screen max-w-none bg-ink/95 p-0 text-chalk backdrop:bg-ink/80"
    >
      {photo ? (
        <div className="relative flex h-full flex-col">
          <div className="flex h-14 items-center justify-between px-4">
            <p className="text-sm text-ash tabular-nums">
              {index! + 1} of {photos.length}
            </p>
            <button type="button" className="grid size-11 place-items-center" aria-label="Close viewer" onClick={() => dialog.current?.close()}>
              <X className="size-6" />
            </button>
          </div>
          <div className="relative flex-1">
            {photo.youtubeId ? (
              // Unmounts when the viewer moves on or closes, which stops playback.
              <iframe
                key={photo.youtubeId}
                src={youtubeEmbed(photo.youtubeId)}
                title={photo.alt}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                className="absolute inset-0 m-auto aspect-video max-h-full w-full max-w-5xl border-0"
              />
            ) : (
              <SmartImage src={photo.src} alt={photo.alt} fill sizes="100vw" className="object-contain" />
            )}
          </div>
          <p className="px-4 py-4 text-center text-ash">{photo.alt}</p>
          {photos.length > 1 ? (
            <>
              <button type="button" aria-label="Previous photo" onClick={() => move(-1)} className="absolute left-2 top-1/2 grid size-12 -translate-y-1/2 place-items-center bg-ink/60 hover:bg-ink">
                <ChevronLeft className="size-7" />
              </button>
              <button type="button" aria-label="Next photo" onClick={() => move(1)} className="absolute right-2 top-1/2 grid size-12 -translate-y-1/2 place-items-center bg-ink/60 hover:bg-ink">
                <ChevronRight className="size-7" />
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </dialog>
  );
}
