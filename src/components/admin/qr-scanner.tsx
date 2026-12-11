"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { checkInByCode } from "@/app/admin/attendance/actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Notice } from "@/components/ui/states";
import { formatDate } from "@/lib/format";
import type { ActionResult } from "@/lib/actions";
import type { CheckInResult } from "@/app/admin/attendance/actions";

type Detector = { detect(source: CanvasImageSource): Promise<Array<{ rawValue: string }>> };
declare global {
  interface Window {
    BarcodeDetector?: new (opts: { formats: string[] }) => Detector;
  }
}

const REPEAT_MS = 5000;
type Flash = { tone: "success" | "warn" | "error"; text: string } | null;

function toFlash(r: ActionResult<CheckInResult>): Flash {
  if (!r.ok) return { tone: "error", text: r.error };
  const d = r.data;
  if (d && (d.membershipState === "expired" || d.membershipState === "none"))
    return { tone: "warn", text: `${r.message} ${d.membershipState === "expired" && d.membershipEnd ? `Membership expired on ${formatDate(d.membershipEnd)}.` : "They have no membership."}` };
  return { tone: "success", text: r.message ?? "Checked in." };
}

/** Reads member QR cards with the camera. Falls back to typing the member ID where the browser can't scan. */
export function QrScanner() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const last = useRef<{ code: string; at: number }>({ code: "", at: 0 });
  const [supported, setSupported] = useState<boolean | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [flash, setFlash] = useState<Flash>(null);
  const [code, setCode] = useState("");
  const [pending, start] = useTransition();

  useEffect(() => {
    const canScan = typeof window !== "undefined" && "BarcodeDetector" in window && Boolean(navigator.mediaDevices?.getUserMedia);
    // Feature detection has to run in the browser, after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(canScan);
    if (!canScan) return;

    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;
    let stopped = false;
    const detector = new window.BarcodeDetector!({ formats: ["qr_code"] });

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" } })
      .then(async (s) => {
        if (stopped) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        const video = videoRef.current!;
        video.srcObject = s;
        await video.play();
        timer = setInterval(async () => {
          if (video.readyState < 2) return;
          const found = await detector.detect(video).catch(() => []);
          const value = found[0]?.rawValue?.trim();
          if (!value) return;
          const now = Date.now();
          if (value === last.current.code && now - last.current.at < REPEAT_MS) return;
          last.current = { code: value, at: now };
          start(async () => setFlash(toFlash(await checkInByCode(value, "qr"))));
        }, 400);
      })
      .catch(() => setCameraError("The camera couldn't start. Allow camera access, or type the member ID below."));

    return () => {
      stopped = true;
      if (timer) clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="flex flex-col gap-5">
      {supported ? (
        <div className="relative aspect-[4/3] w-full max-w-xl overflow-hidden bg-ink">
          <video ref={videoRef} className="size-full object-cover" muted playsInline aria-label="Camera view" />
          <div aria-hidden className="pointer-events-none absolute inset-[18%] border-2 border-chalk/70" />
        </div>
      ) : supported === false ? (
        <Notice tone="info">This browser can&apos;t read QR codes. Type the member ID instead.</Notice>
      ) : null}
      {cameraError ? <Notice tone="warn">{cameraError}</Notice> : null}

      <div aria-live="polite">{flash ? <Notice tone={flash.tone}>{flash.text}</Notice> : null}</div>

      <form
        className="flex max-w-xl flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const value = code.trim();
          if (!value) return;
          start(async () => {
            const r = await checkInByCode(value, "manual");
            setFlash(toFlash(r));
            if (r.ok) setCode("");
          });
        }}
      >
        <Field label="Member ID" htmlFor="scan-code" className="min-w-56 flex-1">
          <Input id="scan-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="NFG-0042" autoComplete="off" spellCheck={false} autoFocus={supported === false} />
        </Field>
        <Button type="submit" disabled={pending}>
          {pending ? "Checking in…" : "Check in"}
        </Button>
      </form>
    </div>
  );
}
