"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { INITIAL_RESULT, type ActionResult } from "@/lib/actions";
import type { SiteSlot } from "@/content/site-slots";
import { videoUploadError } from "@/lib/site-media";
import { createBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { keepValues } from "@/components/ui/keep-values";
import { usePhotoPicker } from "@/components/ui/use-photo-picker";
import { ConfirmButton } from "./confirm-button";

type Action = (prev: ActionResult, form: FormData) => Promise<ActionResult>;

const ASPECT: Record<SiteSlot["shape"], string> = { wide: "aspect-[16/9]", tall: "aspect-[3/4]", card: "aspect-[4/3]" };
const VIDEO_FAILED = "The video didn't upload. Try again.";

/** One photo spot: what is showing now, where it shows, and a form to replace it. */
export function SitePhotoCard({
  slot,
  current,
  save,
  reset,
}: {
  slot: SiteSlot;
  current: { src: string; alt: string; replaced: boolean };
  save: Action;
  reset: () => Promise<ActionResult>;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const picker = usePhotoPicker((file) => setPreview(URL.createObjectURL(file)));
  const [state, formAction, pending] = useActionState(async (prev: ActionResult, form: FormData) => {
    const result = await save(prev, form);
    if (result.ok) {
      formRef.current?.reset();
      setPreview(null);
    }
    return result;
  }, INITIAL_RESULT);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const id = `sp-${slot.key}`;
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);
  return (
    <article className="flex flex-col overflow-hidden border border-iron bg-ink/40">
      <div className="relative bg-coal">
        {/* eslint-disable-next-line @next/next/no-img-element -- bundled photos, storage uploads and local previews */}
        <img src={preview ?? current.src} alt={current.alt} className={cn("w-full object-cover", ASPECT[slot.shape])} />
        <Badge tone={preview ? "partial" : current.replaced ? "paid" : "muted"} className="absolute left-2 top-2">
          {preview ? "Preview" : current.replaced ? "Your photo" : "Original photo"}
        </Badge>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <h3 className="font-semibold text-chalk">{slot.label}</h3>
          <p className="mt-1 text-xs leading-relaxed text-smoke">{slot.shownOn}</p>
        </div>
        <form ref={formRef} action={formAction} {...keepValues(formAction)} className="grid gap-3" noValidate>
          <Field label="New photo" htmlFor={`${id}-file`} error={picker.error ?? err("image")} hint="JPG, PNG or WebP. Big phone photos are made smaller automatically.">
            <Input
              id={`${id}-file`}
              name="image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                setPreview(null);
                picker.onChange(e);
              }}
              className="py-1.5 file:mr-3 file:border-0 file:bg-iron file:px-3 file:py-1 file:text-chalk"
            />
          </Field>
          <Field label="Description (optional)" htmlFor={`${id}-alt`} error={err("alt")} hint="A few words about the photo, for blind visitors and Google.">
            <Input id={`${id}-alt`} name="alt" maxLength={160} defaultValue={current.replaced ? current.alt : ""} />
          </Field>
          <Button type="submit" size="sm" disabled={pending || picker.busy}>
            {picker.busy ? "Making the photo smaller…" : pending ? "Uploading…" : preview || !current.replaced ? "Upload photo" : "Save description"}
          </Button>
          {!state.ok && !state.fieldErrors?.image ? (
            <p role="alert" className="text-sm text-red-bright">{state.error}</p>
          ) : state.ok && state.message ? (
            <p role="status" className="text-sm text-paid">{state.message}</p>
          ) : null}
        </form>
        {current.replaced ? (
          <div className="mt-auto border-t border-iron pt-3">
            <ConfirmButton action={reset} variant="ghost" label="Use original photo" title="Put the original photo back?" body="Your uploaded photo is deleted." confirmLabel="Use original photo" />
          </div>
        ) : null}
      </div>
    </article>
  );
}

/**
 * The Home banner video. The file goes straight from the browser to storage through a
 * one-time upload address, because it is too big for a server action.
 */
export function HeroVideoPanel({
  videoUrl,
  start,
  save,
  remove,
}: {
  videoUrl: string | null;
  start: (input: { type: string; size: number }) => Promise<{ ok: true; path: string; token: string } | { ok: false; error: string }>;
  save: (path: string) => Promise<ActionResult>;
  remove: () => Promise<ActionResult>;
}) {
  const router = useRouter();
  const [inputKey, setInputKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  // The file is read from the form when it is sent, not from a change event, so a file
  // picked before the page finished loading still counts.
  async function upload(form: HTMLFormElement) {
    const input = form.elements.namedItem("video");
    const file = input instanceof HTMLInputElement ? (input.files?.[0] ?? null) : null;
    if (!file) return setResult({ ok: false, text: "Choose a video to upload." });
    const problem = videoUploadError(file.type, file.size);
    if (problem) return setResult({ ok: false, text: problem });
    setBusy(true);
    setResult(null);
    try {
      const ticket = await start({ type: file.type, size: file.size });
      if (!ticket.ok) return setResult({ ok: false, text: ticket.error });
      const sent = await createBrowserClient().storage.from("public-media").uploadToSignedUrl(ticket.path, ticket.token, file, { contentType: file.type });
      if (sent.error) return setResult({ ok: false, text: VIDEO_FAILED });
      const saved = await save(ticket.path);
      setResult(saved.ok ? { ok: true, text: saved.message ?? "" } : { ok: false, text: saved.error });
      if (saved.ok) {
        setInputKey((k) => k + 1);
        router.refresh();
      }
    } catch {
      setResult({ ok: false, text: VIDEO_FAILED });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="hero-video-title" className="grid gap-4 border border-iron bg-ink/40 p-4 lg:grid-cols-[minmax(0,360px)_1fr]">
      <div className="bg-coal">
        {videoUrl ? (
          <video src={videoUrl} muted loop playsInline controls className="aspect-video w-full object-cover" />
        ) : (
          <div className="grid aspect-video place-items-center px-4 text-center text-sm text-smoke">No video. The banner shows the photo.</div>
        )}
      </div>
      <form
        className="grid content-start gap-3"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void upload(e.currentTarget);
        }}
      >
        <h3 id="hero-video-title" className="font-semibold text-chalk">Banner video</h3>
        <Field
          label="Video file"
          htmlFor="hero-video-file"
          hint="MP4 or WebM, up to 25 MB. Keep it short (10 to 30 seconds); it plays on a loop without sound. Phones, and visitors who turn off motion, see the photo instead."
        >
          <Input
            key={inputKey}
            id="hero-video-file"
            name="video"
            type="file"
            accept="video/mp4,video/webm"
            disabled={busy}
            onChange={() => setResult(null)}
            className="py-1.5 file:mr-3 file:border-0 file:bg-iron file:px-3 file:py-1 file:text-chalk"
          />
        </Field>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" size="sm" disabled={busy}>
            {busy ? "Uploading… keep this page open." : "Upload video"}
          </Button>
          {videoUrl ? (
            <ConfirmButton action={remove} variant="ghost" label="Remove video" title="Remove the banner video?" body="The banner shows the photo again." confirmLabel="Remove video" />
          ) : null}
        </div>
        {result ? (
          <p role={result.ok ? "status" : "alert"} className={cn("text-sm", result.ok ? "text-paid" : "text-red-bright")}>{result.text}</p>
        ) : null}
      </form>
    </section>
  );
}
