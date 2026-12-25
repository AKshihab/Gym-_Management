"use client";

import { useActionState, useRef } from "react";
import { Camera } from "lucide-react";
import { INITIAL_RESULT, type ActionResult } from "@/lib/actions";
import { buttonVariants } from "@/components/ui/button";
import { usePhotoPicker } from "@/components/ui/use-photo-picker";

/** Picking a file uploads it straight away; the bytes are checked on the server. */
export function MemberPhotoUpload({ action, hasPhoto }: { action: (prev: ActionResult, form: FormData) => Promise<ActionResult>; hasPhoto: boolean }) {
  const [state, formAction, pending] = useActionState(action, INITIAL_RESULT);
  const formRef = useRef<HTMLFormElement>(null);
  const picker = usePhotoPicker(() => formRef.current?.requestSubmit());
  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-1.5">
      <label className={buttonVariants({ variant: "outline", size: "sm", className: "cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-chalk" })}>
        <Camera aria-hidden />
        {picker.busy ? "Making the photo smaller…" : pending ? "Uploading…" : hasPhoto ? "Change photo" : "Add photo"}
        <input
          type="file"
          name="photo"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          disabled={pending || picker.busy}
          onChange={picker.onChange}
        />
      </label>
      {picker.error || !state.ok ? (
        <p role="alert" className="text-sm text-red-bright">
          {picker.error ?? (state.ok ? null : state.error)}
        </p>
      ) : state.message ? (
        <p role="status" className="text-sm text-paid">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
